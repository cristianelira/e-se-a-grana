---
name: new-adr
description: Record a new architecture decision in docs/ADR.md following the project convention, and propagate it to the glossary, types and MVP scope.
argument-hint: "[decisão em uma frase]"
disable-model-invocation: true
---

# New ADR

Decision: $ARGUMENTS

If the decision still has open alternatives, ask the `architect` subagent to analyze them first
and use its draft as the starting point.

## Convention (from docs/ADR.md)
- An accepted ADR is never rewritten. When a new decision changes or complements an old one,
  the old one only gets its **Status** line updated, pointing to the new one
  (e.g. `aceito · complementado por ADR-021 (motivo curto)`).
- Format: `## ADR-NNN — Título`, then **Status**, **Contexto**, **Decisão**, **Consequência**.
  Prose in pt-BR; code names in English, between backticks.
- Every code name must exist in `docs/GLOSSARY.md` and in the types file
  (`docs/types.ts` or `src/domain/types.ts`).

## Steps
1. Read `docs/ADR.md` in full. Find the next number and every ADR this decision touches
   (changes, complements or depends on). Check "Questões em aberto" too.
2. Check for conflicts. If the decision contradicts an accepted ADR without saying it supersedes it,
   stop and ask how to resolve it.
3. Draft — don't write yet — and show me:
   - the new ADR;
   - the Status line changes in the affected ADRs;
   - glossary entries to add or change;
   - type and signature changes;
   - changes to "Escopo do MVP" or "Questões em aberto", if any;
   - code that now disagrees with the docs (list the files; don't change them).
   Anything still uncertain goes under "Questões em aberto" instead of being decided here.
4. After my OK, apply only the documentation changes. Code changes go through `/implement-feature`.
5. If types changed, run `npm run typecheck` and report what broke.
