---
name: implement-feature
description: Implement a feature of the What if app layer by layer (domain → application → data → presentation), tests first in the domain, aligned with the ADR and glossary.
argument-hint: "[descrição da funcionalidade]"
disable-model-invocation: true
---

# Implement feature

Feature: $ARGUMENTS

## 1. Understand (no code yet)
- Restate the feature in 2–3 lines, in Portuguese.
- Find the ADRs, glossary terms and types involved (search `docs/ADR.md` and `docs/GLOSSARY.md`
  for the concepts) and list them.
- Check the MVP scope ("Escopo do MVP"). If the feature is under "Depois do MVP", say so and ask
  before continuing.
- If the feature needs a term that isn't in the glossary, or contradicts or extends an accepted
  ADR: stop, explain the gap and suggest `/new-adr`. Don't invent business rules.

## 2. Plan
Present a plan grouped by layer: files to create or change, and the test cases you will write
(happy path plus the ADR edge cases that apply: day 31 / February, first month of use, closed
month, simulated data, waived occurrence, overdue of overdue…).

Wait for my OK before writing code if the plan touches more than one layer or changes an existing
public signature.

## 3. Domain — test first
1. Write the tests next to the file. Run them and show they fail for the right reason.
2. Implement the minimum to make them pass: pure functions, JSDoc citing the ADRs.
3. Refactor with the tests green.

## 4. Application
Use case that loads through repository interfaces, calls the domain and persists the result.
Test it with in-memory fakes of the repositories (no WatermelonDB).

## 5. Data
Only if persistence changes: schema + migration + model + mapper + repository implementation.
Multi-record changes in a single write transaction.

## 6. Presentation
Reuse existing atoms and molecules before creating new ones. Screens in `app/` stay thin.
If there is a Figma link, read it through the Figma MCP first.

## 7. Verify
Run `npm run typecheck`, `npm run lint` and `npm test`, and fix until everything is green.
Never weaken a test or disable a lint rule to get there — if a test seems wrong, explain and ask.

## 8. Review and close
- Ask the `reviewer` subagent to review the changes, then address blocker and major findings.
- Update the docs if a concept changed (glossary, types).
- Finish with, in Portuguese: what changed and why, how to test it manually, and a suggested
  commit message (Conventional Commits, in English).
