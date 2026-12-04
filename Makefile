BINARY := bin/bdspro
MIGRATION_DIR := db/migrations
SQLC_VERSION := v1.31.1

include .env

.DEFAULT_GOAL := server

sqlc:
	@command -v sqlc >/dev/null || { echo "sqlc $(SQLC_VERSION) is required" >&2; exit 1; }
	@test "$$(sqlc version)" = "$(SQLC_VERSION)" || { echo "expected sqlc $(SQLC_VERSION); found $$(sqlc version)" >&2; exit 1; }
	sqlc generate

migrate:
	migrate create -ext sql -dir $(MIGRATION_DIR) -seq $(name)

migrateup:
	migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose up

migrateup1:
	migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose up 1

migratedown:
	migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose down

migratedown1:
	migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose down 1

migratev:
	migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" version

build: sqlc
	go build -o $(BINARY) .

server: sqlc
	go run .

.PHONY: sqlc migrate migrateup migrateup1 migratedown migratedown1 migratev build server
