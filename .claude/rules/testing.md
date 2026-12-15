---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
---

# Testing rules (Jest + jest-expo)

## Structure
- Tests sit next to the file they test (`projection.ts` → `projection.test.ts`).
- Test names state the business rule in English, citing the ADR when there is one:
  `it('moves unconfirmed real occurrences to the next month as overdue (ADR-007)')`.
- Use `it.each` (table-driven) for calendar and recurrence cases.

## Domain tests
- No mocks: pure inputs, exact outputs.
- Build data with builders from `src/domain/__tests__/builders.ts` (`makeRule()`, `makeOneOff()`,
  `makeCycle()`…) with sensible defaults; override only what the test is about.
- Money as literal cents (`120000` for R$ 1.200,00), with a comment when it isn't obvious.
- Fixed timestamps (`const now = '2026-02-05T14:30:00-03:00'`). No real clock.

## Edge cases to cover whenever the code touches them
- Day 29/30/31 in February, leap and non-leap years (ADR-016)
- First month of use: no balance adjustment (ADR-013)
- Simulated data: out of the frozen balance, never overdue, never resolved (ADR-004, ADR-012)
- Waived vs cancelled (ADR-010)
- Refusals in a closed month (ADR-011)
- Overdue of an overdue keeps the first `pendingSince` (ADR-016)
- Rule edit migrates keys from the chosen month onward, not before (ADR-011)

## Other layers
- Application: in-memory fake repositories that implement the domain interfaces.
- Components (React Native Testing Library): query by role, label or visible text — `testID`
  only when there is no accessible alternative.

## Integrity
- Never delete a test, add `.skip` / `.only`, or loosen an assertion to make a test pass.
  If a test looks wrong, explain why and ask.
