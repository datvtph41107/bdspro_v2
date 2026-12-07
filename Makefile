BINARY := bin/bdspro
MIGRATION_DIR := db/migrations
# SQL generation and drift checks do not need runtime secrets.
ifneq ($(filter-out sqlc sqlc-check,$(or $(MAKECMDGOALS),server)),)
include .env
endif

.DEFAULT_GOAL := server

sqlc:
	bash scripts/sqlc.sh generate

sqlc-check:
	bash scripts/sqlc.sh check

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

.PHONY: sqlc sqlc-check migrate migrateup migrateup1 migratedown migratedown1 migratev build server
