---
name: review
description: Strict review of the current changes in an isolated context, against the ADR, glossary, types and project rules.
argument-hint: "[arquivos, pasta, ou vazio para todas as mudanças]"
disable-model-invocation: true
context: fork
agent: reviewer
background: false
---

# Review

Scope: $ARGUMENTS (empty = all uncommitted changes).

## Changed files
!`git status --short`

## Diff summary
!`git diff HEAD --stat`

Read the full diff of the scope (`git diff HEAD -- <paths>`, plus the untracked files listed above),
then follow your review procedure and output format.
