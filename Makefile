
BINARY := bin/bdspro
MIGRATION_DIR := db/migrations

include .env

.DEFAULT_GOAL := server

sqlc:
	sqlc generate

migrate:
	migrate create -ext sql -dir $(MIGRATION_DIR) -seq $(name)

migrateup:
	@migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose up

migratedown:
	@migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose down

migrateup1:
	@migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose up 1

migratedown1:
	@migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" -verbose down 1

migratev:
	@migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" version

build:
	go build -o $(BINARY) .

server:
	go run .

.PHONY: sqlc migrate migrateup migratedown migrateup1 migratedown1 migratev build server
