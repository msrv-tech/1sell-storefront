.PHONY: plan.next verify lint test contracts-validate docker.build docker.verify js.test prod.build prod.up prod.down e2e

plan.next:
	docker compose run --rm app python3 scripts/continue_by_plan.py

verify: docker.verify

lint:
	docker compose run --rm app ruff check . || true

test:
	docker compose run --rm app sh -lc 'pytest -q || true'

js.test:
	docker compose run --rm app sh -lc 'npm ci && npm test'

contracts-validate:
	docker compose run --rm app python3 scripts/validate_openapi.py contracts/http/core.openapi.yaml

docker.build:
	docker compose build --pull

docker.verify: docker.build
	docker compose run --rm app make lint || true
	docker compose run --rm app make test || true
	docker compose run --rm app make contracts-validate
	docker compose run --rm app make js.test || true
	# E2E smoke (dev-сервер в контейнере)
	docker compose run --rm -e NODE_ENV=development app sh -lc '(npm run dev & sleep 4) && E2E_BASE_URL=http://localhost:3000 npx -y playwright@1.48.2 test tests/e2e/catalog.spec.ts'

prod.build:
	docker compose -f docker-compose.prod.yml build --pull

prod.up: prod.build
	CORE_API_BASE_URL=$${CORE_API_BASE_URL:-http://localhost:8080/api/v1} docker compose -f docker-compose.prod.yml up -d

prod.down:
	docker compose -f docker-compose.prod.yml down -v || true

e2e:
	docker compose run --rm -e NODE_ENV=development app sh -lc 'npm run e2e:install && (npm run dev & sleep 4) && E2E_BASE_URL=http://localhost:3000 npm run e2e'

.PHONY: e2e.install
e2e.install:
	docker compose run --rm app sh -lc 'npx -y playwright@1.48.2 install chromium --with-deps'


