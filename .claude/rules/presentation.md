---
paths:
  - "src/presentation/**"
  - "app/**"
---

# Presentation rules (React Native + Expo Router, Atomic Design)

## Atomic Design levels
| Level | Folder | Can | Cannot |
|---|---|---|---|
| Atom | `presentation/components/atoms` | Render one UI element (Text, Button, MoneyText, Badge). Props only. | Know domain entities or use data hooks |
| Molecule | `presentation/components/molecules` | Combine atoms (OccurrenceRow, CategoryPicker). Receive domain types as props. | Load data or call use cases |
| Organism | `presentation/components/organisms` | Screen sections with local UI state (OccurrenceList, MonthSummaryCard). | Call use cases directly |
| Template | `presentation/components/templates` | Page layout with slots. | Know where the data comes from |
| Screen | `app/` (Expo Router) | Connect hooks from `presentation/hooks` to a template. | Hold business logic or styling beyond layout |

Before creating a component, search for an existing one at the same level. Move a component to a
more generic level only when it is actually reused.

## Business logic stays out of the UI
- Totals, balances and statuses come from domain functions (`summarizeMonth`, `getMonthStatus`)
  through hooks and use cases. Components never sum money or compare months.
- The `RefusalReason` → message mapping lives in one place (`presentation/messages`), in pt-BR.

## Money and dates on screen
- Format cents with the single formatter `formatCents`
  (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`). Never divide by 100 inline.
- Parse user input into integer cents in one tested helper (`parseCurrencyInput`).
- Month labels come from a `YearMonth` formatter (e.g. "fev 2026").

## UX rules that come from the ADRs
- Simulated items look different from real ones (`Occurrence.simulationId`) (ADR-004).
- Waived occurrences appear struck through; cancelled overrides don't appear at all (ADR-010).
- Overdue items show "pendente desde <mês>" (ADR-016).
- Closed months are read-only. After a reopening, the following month is read-only until the
  reopened month is closed again (ADR-015).
- Starting a month asks for the current balance, pre-filled with the previous frozen balance (ADR-013).

## Quality
- Typed props (`type Props = { ... }`), no `any`, named exports.
- Lists use `FlatList` with a stable `keyExtractor` (`OccurrenceKey` is a natural key).
- Use `memo` / `useCallback` where a list or profiling shows the need — not by default everywhere.
- Accessibility: `accessibilityRole` and `accessibilityLabel` on interactive elements; amounts read
  in full (e.g. "R$ 1.200,00, saída, pendente"); touch targets of at least 44pt.
- UI text in pt-BR; identifiers in English.

## Figma
When a Figma link is provided, read the design through the Figma MCP first, map it to existing
atoms, molecules and tokens, and list what is new before writing code.
