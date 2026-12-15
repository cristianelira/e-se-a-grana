---
paths:
  - "src/domain/**"
---

# Domain layer rules

The domain is the heart of the app: the projection engine, month closing and simulation promotion.
It must be pure, deterministic and fully unit-testable without mocks.

## Purity
- No imports from React, React Native, Expo, WatermelonDB or other layers (ESLint enforces it).
- No I/O, no `Date.now()` / `new Date()` without arguments, no `Math.random()`.
  Receive `now: IsoTimestamp` and generated ids as parameters (see `closeMonth`).
- Never mutate inputs. Return new objects and arrays.
- Repository *interfaces* (ports) live here; their implementations live in `src/data/`.
- Functions that decide a multi-record change return a change set (like `PromotionChangeSet`);
  the repository applies it. The domain never persists.

## Model
- Types come from the types file (`docs/types.ts` until it moves to `src/domain/types.ts`).
  Don't redefine or duplicate them; change them through `/new-adr` when the model needs to evolve.
- `Cents` is an integer. Add and subtract integers only. Any multiplication or percentage
  rounds once, explicitly, and the rounding rule is written in the JSDoc.
- `YearMonth` is `"YYYY-MM"`. Use month helpers (`addMonths`, `compareYearMonth`, `effectiveDay`)
  — never `Date` for month logic.
- Derived values are computed, never stored: occurrences, `OccurrenceStatus`, `MonthStatus`.
- Occurrence identity only through `occurrenceKey()` (ADR-009). Never build a key by hand.

## Business rules — where to look
| Topic | ADR |
|---|---|
| Rules vs occurrences, rule editing and versions | 001, 011 |
| Recurrence, calendar, overdue stacking | 003, 016 |
| Simulations, hypothetical overrides, promotion | 004, 005, 008, 020 |
| Resolution (confirmed / waived), early payment | 010, 019 |
| Month cycle, balances, adjustment, reopening | 006, 007, 012, 013, 015 |
| Categories | 002, 014 |

Read the ADRs of the topic before changing it. If the code needs a rule the ADRs don't define,
stop and propose `/new-adr` — don't invent business rules.

## Errors
- Business refusals return `{ ok: false, reason: RefusalReason }`. New reasons go into the
  `RefusalReason` union (and into the glossary when they introduce a concept).
- `throw` only for programmer errors (broken invariants), with a message that says which invariant.

## Documentation
- JSDoc on every exported function: what it does, the business rule, the ADRs (`@see ADR-012`),
  and an example when the rule isn't obvious.
- Names in English and identical to the glossary.
