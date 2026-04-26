.PHONY: up down build logs api-shell db-shell test migrate worker

# Start all services
up:
	docker compose up --build

# Start detached
up-d:
	docker compose up --build -d

# Stop all services
down:
	docker compose down

# Rebuild without cache
build:
	docker compose build --no-cache

# Stream logs for all services
logs:
	docker compose logs -f

# Shell into the API container
api-shell:
	docker compose exec api bash

# Connect to PostgreSQL
db-shell:
	docker compose exec db psql -U lifelens -d lifelens_db

# Run tests inside container
test:
	docker compose exec api pytest tests/ -v

# Run tests locally
test-local:
	cd backend && pytest tests/ -v

# Generate Alembic migration
migrate:
	docker compose exec api alembic revision --autogenerate -m "$(MSG)"

# Apply migrations
upgrade:
	docker compose exec api alembic upgrade head

# Celery worker (local)
worker:
	cd backend && celery -A app.tasks.celery_app.celery_app worker --loglevel=info

# Install frontend deps
frontend-install:
	cd frontend && npm install

# Run frontend dev server
frontend-dev:
	cd frontend && npm run dev
