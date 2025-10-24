#!/usr/bin/env bash
set -euo pipefail

# codex-pr-sync-gh.sh
# Requires: gh, git, jq
# Auth: gh auth login   (должен быть доступ READ/WRITE к репо)

DRY_RUN=true
DELETE_REMOTE=false
AUTHOR_FILTER="codex"         # автор PR (логин), можно "" чтобы не фильтровать по автору
LABEL_FILTER=""               # метка PR (например "codex"), можно несколько через запятую
MAIN_BRANCH="main"
REPO_OVERRIDE=""              # формат owner/repo ; если пусто — берём из origin
TMP_PREFIX="codex-pr"

for arg in "$@"; do
  case "$arg" in
    --run) DRY_RUN=false ;;
    --delete-remote-branch) DELETE_REMOTE=true ;;
    --author=*) AUTHOR_FILTER="${arg#*=}" ;;
    --label=*) LABEL_FILTER="${arg#*=}" ;;
    --main=*) MAIN_BRANCH="${arg#*=}" ;;
    --repo=*) REPO_OVERRIDE="${arg#*=}" ;;
    -h|--help)
      echo "Usage: $0 [--run] [--delete-remote-branch] [--author=codex] [--label=codex] [--main=main] [--repo=owner/repo]"
      exit 0
      ;;
    *) echo "Unknown arg: $arg"; exit 1 ;;
  esac
done

# Проверки
command -v gh >/dev/null || { echo "ERROR: gh (GitHub CLI) не установлен"; exit 1; }
command -v jq >/dev/null || { echo "ERROR: jq не установлен"; exit 1; }
gh auth status >/dev/null || { echo "ERROR: gh не авторизован. Выполни: gh auth login"; exit 1; }

# Определяем owner/repo
if [ -n "$REPO_OVERRIDE" ]; then
  OWNER_REPO="$REPO_OVERRIDE"
else
  origin_url=$(git remote get-url origin 2>/dev/null || true)
  [[ -z "$origin_url" ]] && { echo "ERROR: Нет origin. Запусти в корне git-репозитория."; exit 1; }
  if [[ "$origin_url" =~ ^git@github.com:(.+)/(.+)\.git$ ]]; then
    OWNER_REPO="${BASH_REMATCH[1]}/${BASH_REMATCH[2]}"
  elif [[ "$origin_url" =~ ^https://github.com/(.+)/(.+)(\.git)?$ ]]; then
    OWNER_REPO="${BASH_REMATCH[1]}/${BASH_REMATCH[2]}"
  else
    echo "ERROR: Не удалось распарсить origin URL: $origin_url"; exit 1;
  fi
fi

echo "Repo: $OWNER_REPO"
echo "Main branch: $MAIN_BRANCH"
echo "Filters: author='${AUTHOR_FILTER}', label='${LABEL_FILTER}'"
echo "Dry-run: $DRY_RUN, delete remote branch: $DELETE_REMOTE"
echo

# Сборка поискового запроса для gh
SEARCH="is:open is:pr"
[ -n "$AUTHOR_FILTER" ] && SEARCH="$SEARCH author:$AUTHOR_FILTER"
if [ -n "$LABEL_FILTER" ]; then
  IFS=',' read -ra labels <<< "$LABEL_FILTER"
  for lb in "${labels[@]}"; do
    SEARCH="$SEARCH label:\"${lb}\""
  done
fi

# Получаем PR
echo "Получаю список PR…"
PRS_JSON=$(gh pr list -R "$OWNER_REPO" --search "$SEARCH" --json number,title,author,headRefName,isCrossRepository,headRepositoryOwner --limit 200)
COUNT=$(echo "$PRS_JSON" | jq 'length')
echo "Найдено PR: $COUNT"
echo

[ "$COUNT" -eq 0 ] && { echo "Нечего делать 👍"; exit 0; }

# Обновим ссылки
git fetch origin --prune

SUMMARY=()

for ((i=0; i<COUNT; i++)); do
  PR=$(echo "$PRS_JSON" | jq ".[$i]")
  NUM=$(echo "$PR" | jq -r '.number')
  TITLE=$(echo "$PR" | jq -r '.title')
  AUTHOR=$(echo "$PR" | jq -r '.author.login')
  HEAD_REF=$(echo "$PR" | jq -r '.headRefName')
  CROSS=$(echo "$PR" | jq -r '.isCrossRepository')
  HEAD_OWNER=$(echo "$PR" | jq -r '.headRepositoryOwner.login')

  echo "PR #$NUM: $TITLE"
  echo "  author: $AUTHOR"
  echo "  head:   $HEAD_OWNER:$HEAD_REF  (crossRepo=$CROSS)"

  # безопасность — не трогаем очевидно защищённые ветки
  if [[ "$HEAD_REF" =~ ^(main|master|develop|release)$ ]]; then
    echo "  SKIP: защищённое имя ветки '$HEAD_REF'"
    SUMMARY+=("PR #$NUM SKIPPED(protected-branch)")
    echo
    continue
  fi

  # Создаём локальную временную ветку из PR
  LOC_BRANCH="${TMP_PREFIX}-${NUM}-${HEAD_REF}"
  if git show-ref --verify --quiet "refs/heads/${LOC_BRANCH}"; then
    git branch -D "$LOC_BRANCH" >/dev/null 2>&1 || true
  fi

  echo "  -> checkout PR в локальную ветку: $LOC_BRANCH"
  if $DRY_RUN; then
    echo "     [DRY] gh pr checkout $NUM --branch $LOC_BRANCH"
  else
    gh pr checkout "$NUM" -R "$OWNER_REPO" --branch "$LOC_BRANCH" >/dev/null
  fi

  # Мержим в main локально без push
  echo "  -> merge $LOC_BRANCH -> $MAIN_BRANCH (локально)"
  if $DRY_RUN; then
    echo "     [DRY] git checkout $MAIN_BRANCH"
    echo "     [DRY] git merge --no-ff --no-commit $LOC_BRANCH"
  else
    git checkout "$MAIN_BRANCH" >/dev/null
    # пытаемся подтянуть свежую main (не критично)
    git pull --ff-only origin "$MAIN_BRANCH" >/dev/null || true

    set +e
    git merge --no-ff --no-commit "$LOC_BRANCH"
    MERGE_STATUS=$?
    set -e
    if [ "$MERGE_STATUS" -ne 0 ]; then
      echo "     ⚠️  Конфликт. Отменяю merge."
      git merge --abort || true
      SUMMARY+=("PR #$NUM MERGE_CONFLICT")
      # чистим локальную ветку PR
      git branch -D "$LOC_BRANCH" >/dev/null 2>&1 || true
      echo
      continue
    fi
    # НЕ коммитим автоматически - оставляем изменения для ручного коммита
    echo "     ✓ Изменения подготовлены для ручного коммита"
  fi

  # Закрываем PR на GitHub
  echo "  -> close PR #$NUM на GitHub"
  if $DRY_RUN; then
    echo "     [DRY] gh pr close $NUM -R $OWNER_REPO --delete-branch=${DELETE_REMOTE}"
  else
    # Если PR из форка — gh pr close не сможет удалить ветку в чужом репо;
    # тогда просто закроем PR, а удаление ветки пропустим.
    if [ "$CROSS" = "true" ]; then
      gh pr close "$NUM" -R "$OWNER_REPO" --delete-branch=false >/dev/null
      echo "     PR закрыт. Ветка из форка — удаление пропущено."
    else
      gh pr close "$NUM" -R "$OWNER_REPO" --delete-branch=$DELETE_REMOTE >/dev/null
      echo "     PR закрыт. Удаление ветки на удалённом: $DELETE_REMOTE"
    fi
  fi

  # Чистим локальную временную ветку
  echo "  -> delete local temp branch $LOC_BRANCH"
  if $DRY_RUN; then
    echo "     [DRY] git branch -D $LOC_BRANCH"
  else
    git branch -D "$LOC_BRANCH" >/dev/null 2>&1 || true
  fi

  SUMMARY+=("PR #$NUM MERGED_LOCALLY & CLOSED (del-remote=$DELETE_REMOTE cross=$CROSS)")
  echo
done

echo "=== SUMMARY ==="
for s in "${SUMMARY[@]}"; do echo "- $s"; done

echo
if $DRY_RUN; then
  echo "NOTE: это был dry-run. Запусти с --run для выполнения."
else
  echo "Готово. Изменения в '$MAIN_BRANCH' подготовлены для коммита."
  echo "Проверьте изменения в VS Code, закоммитьте и запушьте:"
  echo "  git add ."
  echo "  git commit -m 'Merge codex PRs'"
  echo "  git push origin $MAIN_BRANCH"
fi
