# Runtime compatibility (temporary, development only)

Table migrations contain only independent CREATE/DROP TABLE pairs. The existing application still requires a session validity view, identity uniqueness, security events and cleanup of former cascade dependents. The migration wrapper attaches these objects only after all tables are present and detaches them before down. No foreign key or CHECK is installed. The adapter is not a claim of equivalent integrity to the old schema. See docs/tasks/RQ-DB-BASELINE-001.md for pending application-owned replacements.

Use `make migrateup-tables` on a fresh database to inspect the strictly table-only baseline. Use `make migrateup` to attach runtime compatibility for application execution. Stop the old backend during schema operations. The adapter cannot be used as a production integrity substitute.
