# What if — personal finance forecasting app

Mobile app (React Native + Expo) for forecasting personal finances. The core idea is a big "What if?":
the user registers expected income and expenses (recurring rules and one-offs), confirms what actually
happened month by month, and simulates hypotheses without touching real data.

## Language
- Talk to me in Portuguese (pt-BR). Explain the *what* and the *why* behind every recommendation.
- Code, identifiers, file/folder names, code comments and commit messages: English.
- UI text shown to the user: pt-BR.
- ADR and glossary prose: pt-BR (code names inside them stay in English, between backticks).

## Commands
- `npm run typecheck` — TypeScript strict, no emit
- `npm run lint` — ESLint (includes the architecture boundaries)
- `npm test` — Jest (`npm test -- <path>` for a single file)
- `npx expo run:android` — development build. No Expo Go: WatermelonDB is a native module (ADR-017)

## Sources of truth — read before deciding
| Question | Where |
|---|---|
| Why is it built this way? | `docs/ADR.md` |
| What does this term mean? | `docs/GLOSSARY.md` |
| Shape of the data and engine signatures | `docs/types.ts` (moves to `src/domain/types.ts` when the project is scaffolded; after that, src is the source and docs/types.ts is deleted) |
| What is in the MVP | `docs/ADR.md`, section "Escopo do MVP" |

These files are not loaded by default: read the relevant ADRs when a task touches the concept.
If code and docs disagree, stop and tell me — never silently pick one.

## Architecture (Clean Architecture)
```
src/
  domain/        Entities, pure engine (projection, closing, promotion), repository interfaces. Depends on nothing.
  application/   Use cases: load via repository interfaces → call domain → persist. Depends on domain only.
  data/          WatermelonDB schema, models, migrations, repository implementations, mappers. Depends on domain.
  presentation/  Components (Atomic Design), hooks, formatters, messages. Depends on application and domain types.
  main/          Composition root: wires data implementations into use cases. The only place that imports everything.
app/             Expo Router routes. Thin screens that compose templates.
```
Dependency rule: presentation → application → domain ← data. ESLint enforces it.
A lint error on an import is an architecture error, not a style issue: fix the design, never disable the rule.

## Non-negotiables
- Money is always integer cents (`Cents`). No floats, no `toFixed` in calculations.
- Months are `YearMonth` strings ("2026-02"), never `Date`.
- Derived state is never stored (occurrences, occurrence status, month status).
- Closed months are immutable (ADR-011).
- Simulated data never reaches real balances; it only counts in expected values while the simulation is active (ADR-004, ADR-012).
- Business refusals return `{ ok: false, reason: RefusalReason }`; exceptions are for bugs only.
- Every new domain term must exist in the glossary. Accepted ADRs are never rewritten — use `/new-adr`.

## Workflow
- `/implement-feature <descrição>` — layer by layer, tests first in the domain.
- `/investigate-bug <sintoma>` — reproduce in a failing test before fixing.
- `/review [escopo]` — strict review in an isolated context (agent `reviewer`).
- `/new-adr <decisão>` — record a decision following the ADR convention.
- Agent `architect` — compare alternatives before any structural decision.

## Git
You don't commit, push or change branches (blocked in settings). At the end of a task, suggest a commit
message in Conventional Commits, in English — e.g. `feat(domain): generate overdue items on month closing`.

## Definition of done
1. `npm run typecheck`, `npm run lint` and `npm test` pass.
2. Domain behavior covered by tests, including the edge cases of the ADRs involved.
3. Docs updated when the change touches a concept (glossary, types, ADR).
4. Review done (`/review` or the `reviewer` agent) with no open blocker or major findings.

## Open decisions (need an ADR before implementing)
- UI state management beyond WatermelonDB observables
- Styling approach and design tokens
- Navigation structure of the MVP screens
