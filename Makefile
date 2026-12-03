BINARY := bin/bdspro
MIGRATION_DIR := db/migrations

include .env

.DEFAULT_GOAL := server

sqlc:
	sqlc generate

migrate:
	@case '$(name)' in create_*) ;; *) echo 'Use make migrate name=create_table_name'; exit 1;; esac
	migrate create -ext sql -dir $(MIGRATION_DIR) -seq -digits 6 $(name)

schema-check:
	bash scripts/check-schema-baseline.sh "$(MIGRATION_DIR)"

migrateup migrateup1 migratedown migratedown1:
	@DATABASE_URL="$(DATABASE_URL)" MIGRATION_DIR="$(MIGRATION_DIR)" ALLOW_SCHEMA_DOWN="$(ALLOW_SCHEMA_DOWN)" bash scripts/schema-migrate.sh $(patsubst migrate%,%,$@)

migratev:
	@migrate -path $(MIGRATION_DIR) -database "$(DATABASE_URL)" version

build: sqlc
	go build -o $(BINARY) .

server: sqlc
	go run .

.PHONY: sqlc migrate schema-check migrateup migratedown migrateup1 migratedown1 migratev build server
