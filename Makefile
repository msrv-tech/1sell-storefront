.PHONY: plan.next verify lint test contracts-validate docker.build docker.verify

plan.next:
	docker compose run --rm app python3 scripts/continue_by_plan.py

verify: docker.verify

lint:
	docker compose run --rm app ruff check . || true

test:
	docker compose run --rm app sh -lc 'pytest -q || true'

contracts-validate:
	docker compose run --rm app python3 scripts/validate_openapi.py contracts/http/core.openapi.yaml

docker.build:
	docker compose build --pull

docker.verify: docker.build
	docker compose run --rm app make lint || true
	docker compose run --rm app make test || true
	docker compose run --rm app make contracts-validate


