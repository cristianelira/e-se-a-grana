---
paths:
  - "src/data/**"
---

# Data layer rules (WatermelonDB)

Local persistence is the source of truth in the MVP (ADR-018). This layer stores and loads data;
it never decides business rules.

## Boundaries
- Implement the repository interfaces defined in `src/domain/`. Nothing outside `src/data/` and
  `src/main/` imports WatermelonDB models.
- Mappers convert Model ↔ domain entity explicitly (`toDomain` / `toRaw`). Domain objects never
  carry WatermelonDB types, and models never leak into use cases.
- No business logic in repositories: no filtering by simulation, no status calculation,
  no balance math. If you need it, it belongs in the domain.

## What is persisted
- Only what the ADRs say is stored: rules, overrides, one-offs, resolutions, month cycles
  (opening, closing and its overdue items), simulations, categories.
- Never persist occurrences, statuses or anything derivable. The closing's `finalBalanceCents`
  is the one intended snapshot (ADR-012).
- Seed `DEFAULT_CATEGORIES` with their fixed ids (ADR-014). Never generate ids for them.

## Column types
- Money: integer cents (`number`). Never decimal, float or string.
- Months: `YearMonth` string. Instants: ISO 8601 string.
- Optional domain fields map to optional/nullable columns — don't invent sentinel values.

## Schema and migrations
- Any schema change bumps the schema version and adds a step in `schemaMigrations`.
- Never edit a migration that has already shipped; add a new one.
- Describe the migration in the PR/commit message and check that the mapper handles old records.

## Atomic changes
- Multi-record changes run inside a single `database.write()` using `database.batch()`, so they
  either fully apply or not at all. Examples: applying a `PromotionChangeSet` (ADR-020); editing
  a rule, which ends the old version, creates the new one and migrates its overrides and
  resolutions (ADR-011).

## Tests
- Mappers and change-set application have tests. Use a test database adapter (in-memory) when
  feasible; at minimum, test mappers as pure functions.
