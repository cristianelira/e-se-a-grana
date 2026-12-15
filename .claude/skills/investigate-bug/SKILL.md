---
name: investigate-bug
description: Investigate a bug in the What if app — reproduce it in a failing test, find the root cause against the ADRs, then apply the smallest fix.
argument-hint: "[sintoma ou passos para reproduzir]"
disable-model-invocation: true
---

# Investigate bug

Symptom: $ARGUMENTS

Rule: no fix before the root cause is confirmed by a failing test.

## 1. Bug or specification?
Find what the ADRs and glossary say the correct behavior is. If the reported behavior is what the
ADR specifies, stop and tell me — it may be a problem in the ADR, not in the code.

## 2. Locate
Trace the flow from the screen to the domain: route in `app/` → hook in `presentation/hooks` →
use case → domain function → repository. Find where the value first diverges from the expected one.
Prefer reading and reasoning over adding logs; if you add logs, remove them at the end.

## 3. Reproduce
Write a test at the lowest layer where the bug shows up — the domain whenever possible, since pure
functions need no mocks. Run it and show it failing, with actual vs expected values.

## 4. Root cause
Explain in Portuguese: what the code does, what it should do and why (cite the ADR), and which
change likely introduced it, if `git log` makes it visible. If there is more than one hypothesis,
list them and say which test rules each one in or out.

## 5. Fix
Make the smallest change that makes the test pass. Then search for the same pattern elsewhere
(the same mistake in sibling functions) and add a regression test for each place found.

## 6. Verify and report
Run `npm run typecheck`, `npm run lint` and `npm test`. Report in Portuguese: root cause, fix,
tests added, regression risk, and a suggested commit message (`fix(<scope>): ...`, in English).
