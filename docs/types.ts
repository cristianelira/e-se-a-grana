/**
 * Types for the financial projection engine.
 *
 * Conventions:
 * - Every monetary value is an integer amount of CENTS (never a float).
 * - Month references use the "YYYY-MM" string format, never Date, to avoid
 *   time zone issues when comparing "month X".
 * - Instants (when something happened) are ISO 8601 strings — audit only,
 *   never used in balance calculations.
 * - Every type here must match a term in GLOSSARY.md.
 *   If a field has no definition there, the glossary is incomplete.
 * - State that can be derived is NOT stored (e.g. month status, occurrence
 *   status). That way no inconsistent state can exist.
 */

// ==========================================
// Base types
// ==========================================

/** Monetary value in integer cents. E.g. R$ 12,50 => 1250 */
type Cents = number;

/** Month reference in the "YYYY-MM" format. E.g. "2026-09" */
type YearMonth = string;

/** ISO 8601 instant. E.g. "2026-02-05T14:30:00-03:00". Audit only. */
type IsoTimestamp = string;

type TransactionType = "income" | "expense";

// ==========================================
// Category (ADR-002, ADR-014)
// An entity with an id, not a fixed union. The list is fixed for now
// (DEFAULT_CATEGORIES), but the rest of the model already references it by
// `categoryId`, so letting users create categories later changes no other type.
// Independent of TransactionType: the same category works for income and expense.
// ==========================================

interface Category {
  /** Defaults: stable "cat-<name>" slug. User-created (future): uuid. */
  id: string;
  /** Display name, in the app's UI language. */
  name: string;
  /**
   * Internal category — never offered in the creation form.
   * E.g. "Balance adjustment", used only by the adjustment occurrence (ADR-013).
   */
  system: boolean;
  /**
   * Archived categories are hidden from new entries but stay valid on old
   * records. A category in use is never deleted (future).
   */
  archived?: boolean;
}

// ==========================================
// Recurrence (ADR-003)
// "Bimonthly/quarterly/semiannual" are just "specific-months" with the right
// months (e.g. semiannual = months [1, 7]).
// ==========================================

type Recurrence = { frequency: "monthly" } | { frequency: "specific-months"; months: number[] }; // 1 to 12, unique, at least 1

// ==========================================
// Simulation ("What if?") (ADR-004, ADR-005)
// A NAMED group of hypothetical data. Rules, overrides and one-off
// transactions with a `simulationId` only enter the projection while that
// simulation is active. A simulation is never confirmed, waived or closed.
// ==========================================

interface Simulation {
  id: string;
  name: string;
  description?: string;
}

// ==========================================
// Recurring rule (ADR-001, ADR-011)
// Template that generates occurrences. Editing a rule from a given month does
// NOT change the existing rule: it ends the current one (`activeUntil` = the
// previous month) and creates a new version (`activeFrom` = the chosen month,
// `previousRuleId` pointing to the old one). Closed months never change.
// Delete = end. Hard delete only if the rule never touched a closed month.
// ==========================================

interface RecurringRule {
  id: string;
  description: string;
  type: TransactionType;
  categoryId: string;
  /** Day of the month (1-31). Shorter months use their last day (ADR-016). */
  dayOfMonth: number;
  amountCents: Cents;
  recurrence: Recurrence;
  /** First month the rule applies to. */
  activeFrom: YearMonth;
  /** Last month the rule applies to (inclusive). Absent = no end. */
  activeUntil?: YearMonth;
  /** Previous version of this rule, when it was created by an edit (ADR-011). */
  previousRuleId?: string;
  /** Present only if the rule belongs to a simulation (not real data). */
  simulationId?: string;
}

// ==========================================
// Rule override (ADR-008, ADR-010)
// Changes the FORECAST of one rule occurrence in one month, without changing
// the rule. E.g. "January's power bill will be higher" or "gym paused in
// March". Decided BEFORE the fact — which is why it can be hypothetical.
// Different from Resolution, which records what ACTUALLY happened.
// ==========================================

interface RuleOverride {
  /** Rule whose occurrence is being changed. */
  ruleId: string;
  month: YearMonth;
  /** If set, replaces the expected amount for this month only. */
  amountCents?: Cents;
  /** If set, replaces the day for this month only. */
  dayOfMonth?: number;
  /**
   * The occurrence is not generated this month (it does not show up).
   * Different from waiving (Resolution), where it shows up struck through.
   */
  cancelled?: boolean;
  reason?: string;
  /** Present only if the override is hypothetical (counts only with the simulation active). */
  simulationId?: string;
}

// ==========================================
// One-off transaction
// Not generated by any rule — it exists only in that month (may be a future month).
// ==========================================

interface OneOffTransaction {
  id: string;
  type: TransactionType;
  categoryId: string;
  month: YearMonth;
  dayOfMonth: number;
  amountCents: Cents;
  description: string;
  /** Present only if it belongs to a simulation (not real data). */
  simulationId?: string;
}

// ==========================================
// Occurrence identity (ADR-009)
// Occurrences are not persisted, so they have no generated id. Identity is
// source + source id + month, always recomputable.
// Anything that points to an occurrence (Resolution, OverdueItem) uses this key.
// ==========================================

type OccurrenceSource = "rule" | "one-off" | "overdue" | "adjustment";

/**
 * E.g. "rule:abc123:2026-02", "overdue:xyz789:2026-03", "adjustment:2026-03:2026-03".
 * For the 'adjustment' source, sourceId is the month itself (one adjustment per month).
 */
type OccurrenceKey = `${OccurrenceSource}:${string}:${YearMonth}`;

// ==========================================
// Resolution (ADR-010, ADR-019)
// What actually happened to a REAL occurrence.
// Persisted separately because occurrences are computed.
// - confirmed: money came in/went out (the actual amount may differ from the
//   expected one). Only in an OPEN month.
// - waived: the occurrence was settled without touching the balance
//   (e.g. a bill paid by someone else). Not counted and never becomes overdue.
//   In an OPEN or NOT STARTED month — the latter covers early payment:
//   a confirmed one-off in the current month + waiving the future occurrence
//   with the reason "paid early" (ADR-019).
// No resolution = the occurrence stays 'expected'.
// ==========================================

type Resolution =
  | {
      key: OccurrenceKey;
      kind: "confirmed";
      resolvedAt: IsoTimestamp;
      /** Amount that actually came in/went out, if different from expected. */
      actualAmountCents?: Cents;
    }
  | {
      key: OccurrenceKey;
      kind: "waived";
      resolvedAt: IsoTimestamp;
      /** E.g. "paid by the company", "reimbursed by João". */
      reason?: string;
    };

/** Status of an occurrence — derived from its Resolution, never stored. */
type OccurrenceStatus = "expected" | "confirmed" | "waived";

// ==========================================
// Occurrence
// The computed PROJECTION of a rule, one-off, overdue item or adjustment in a month.
// Not persisted — the engine generates it on every read.
// ==========================================

interface Occurrence {
  key: OccurrenceKey;
  source: OccurrenceSource;
  /** Id of the rule, one-off or OverdueItem; for adjustments, the month itself. */
  sourceId: string;
  type: TransactionType;
  categoryId: string;
  month: YearMonth;
  /** Effective day, already fitted to the month length. Overdue and adjustment = 1 (ADR-016). */
  dayOfMonth: number;
  /** Expected amount (rule/one-off, with any override applied). */
  amountCents: Cents;
  /** Set when confirmed with an amount different from expected. */
  actualAmountCents?: Cents;
  description: string;
  status: OccurrenceStatus;
  /** Overdue items only: the month this pending item first appeared. */
  pendingSince?: YearMonth;
  /** Copied from the source — lets the UI highlight what is hypothetical. */
  simulationId?: string;
}

// ==========================================
// Overdue item (ADR-007, ADR-016)
// Snapshot of a REAL occurrence that was still 'expected' when its month was
// closed. Becomes an occurrence (source 'overdue') in the next month.
// If it is not resolved either, it creates a new overdue item in the next
// month, keeping the first `pendingSince` (it stacks, with no limit).
// Waived and simulated occurrences never become overdue.
// ==========================================

interface OverdueItem {
  id: string;
  /** Key of the occurrence left unresolved (may be another overdue item). */
  sourceKey: OccurrenceKey;
  /** Month the pending item first appeared. E.g. "overdue since Jan". */
  pendingSince: YearMonth;
  type: TransactionType;
  categoryId: string;
  amountCents: Cents;
  description: string;
}

// ==========================================
// Month cycle (ADR-006, ADR-012, ADR-013, ADR-015)
// - No MonthCycle: month "not started" — projection only.
// - Opening without closing: month "open".
// - With closing: month "closed" (immutable).
// The status is derived from which fields exist, never stored — so a
// "closed" month without a final balance cannot exist, for example.
// ==========================================

interface MonthOpening {
  /**
   * Real balance the user reported when starting the month. The screen
   * pre-fills it with the previous month's final balance; if the user changes
   * it, the difference becomes the adjustment occurrence (ADR-013). In the
   * first month of use it is the starting point and creates no adjustment.
   */
  reportedBalanceCents: Cents;
  openedAt: IsoTimestamp;
}

interface MonthClosing {
  /**
   * Opening balance + confirmed occurrences (income − expenses, adjustment
   * included). Expected, waived and simulated occurrences are left out (ADR-012).
   */
  finalBalanceCents: Cents;
  /** Real occurrences still 'expected' at closing → next month. */
  overdueItems: OverdueItem[];
  closedAt: IsoTimestamp;
}

interface MonthCycle {
  month: YearMonth;
  opening: MonthOpening;
  closing?: MonthClosing;
}

/** Month status — derived from MonthCycle, never stored. */
type MonthStatus = "not-started" | "open" | "closed";

interface MonthSummary {
  /** Income − expenses of everything not waived (active simulations included). */
  expectedNetCents: Cents;
  /** Income − expenses of confirmed occurrences only (actual amount when present). */
  actualNetCents: Cents;
  /** Opening balance + expected net. May include simulations — not real money. */
  expectedEndBalanceCents: Cents;
  /** Opening balance + actual net. Never includes simulations. */
  actualBalanceSoFarCents: Cents;
  /** Real occurrences still 'expected'. */
  pendingCount: number;
}

// ==========================================
// Simulation promotion (ADR-005, ADR-020)
// When a "What if?" becomes real, each RULE of the simulation gets a target
// chosen by the user. Only active real rules of the same type can be chosen
// as existing rules.
// ==========================================

type PromotionTarget =
  /** The simulated rule just loses its simulationId. */
  | { mode: "create-new" }
  /** The existing rule is ended; the simulated one becomes real from the start month. */
  | { mode: "replace"; existingRuleId: string }
  /**
   * The simulated amount is added to the existing rule, which gets a new
   * version (ADR-011). The simulated rule is removed. Recurrence, day and
   * category stay those of the existing rule.
   */
  | { mode: "add-to-existing"; existingRuleId: string };

interface PromotionChoice {
  simulatedRuleId: string;
  target: PromotionTarget;
  /** Default: the later of the simulated rule's activeFrom and the first non-closed month. */
  fromMonth: YearMonth;
}

/**
 * Change set returned by the promotion. The function is pure: the repository
 * applies it, in a single transaction.
 */
interface PromotionChangeSet {
  rulesToCreate: RecurringRule[];
  rulesToUpdate: RecurringRule[];
  ruleIdsToDelete: string[];
  oneOffsToUpdate: OneOffTransaction[];
  overridesToUpdate: RuleOverride[];
  /** Real overrides replaced by promoted ones (same rule and month). */
  overridesToDelete: Pick<RuleOverride, "ruleId" | "month">[];
  simulationIdToDelete: string;
}

/** Why a business rule refused an operation. The UI maps each code to a message. */
type RefusalReason =
  | "not-last-closed-month"
  | "overdue-item-already-resolved"
  | "type-mismatch"
  | "rule-not-active"
  | "rule-is-simulated"
  | "month-closed";

// ==========================================
// Expected engine signatures (implemented later, test first)
// ==========================================

/** Builds the identity key of an occurrence (ADR-009). */
declare function occurrenceKey(
  source: OccurrenceSource,
  sourceId: string,
  month: YearMonth,
): OccurrenceKey;

/** min(day, last day of month). E.g. day 31 in "2026-02" => 28 (ADR-016). */
declare function effectiveDay(dayOfMonth: number, month: YearMonth): number;

/** Month status from its cycle (or the lack of one). */
declare function getMonthStatus(cycle: MonthCycle | undefined): MonthStatus;

/**
 * Opening balance of a started month (ADR-012, ADR-013):
 * - previous month closed: its frozen final balance (the adjustment covers
 *   the difference to the reported balance);
 * - first month of use (no previous): the balance reported at opening.
 */
declare function getOpeningBalance(
  cycle: MonthCycle,
  previousClosing: MonthClosing | undefined,
): Cents;

/**
 * Generates a month's occurrences from ALL registered rules/one-offs
 * (real + simulated), including simulated ones only if their id is in
 * `activeSimulationIds`. Applies overrides (real always, hypothetical only
 * with the simulation active) and resolutions (real occurrences only).
 * Adds the balance adjustment when `opening` and `inheritedBalanceCents`
 * exist and differ.
 */
declare function generateMonthOccurrences(params: {
  rules: RecurringRule[];
  overrides: RuleOverride[];
  oneOffs: OneOffTransaction[];
  resolutions: Resolution[];
  month: YearMonth;
  /** Ids of the simulations to include. Empty = real data only. */
  activeSimulationIds: string[];
  /** Overdue items from the previous month's closing. */
  previousOverdueItems: OverdueItem[];
  /** Absent = month not started (no adjustment). */
  opening?: MonthOpening;
  /** Previous month's frozen final balance. Absent = first month (no adjustment). */
  inheritedBalanceCents?: Cents;
}): Occurrence[];

/** Totals shown on the home and month screens. */
declare function summarizeMonth(
  occurrences: Occurrence[],
  openingBalanceCents: Cents,
): MonthSummary;

/**
 * Closes a month (ADR-007, ADR-012): freezes opening balance + confirmed and
 * creates OverdueItem[] from real occurrences still 'expected'. Ignores
 * simulated and waived occurrences. An overdue item of an overdue item keeps
 * `pendingSince`.
 */
declare function closeMonth(params: {
  month: YearMonth;
  occurrences: Occurrence[];
  openingBalanceCents: Cents;
  now: IsoTimestamp;
}): MonthClosing;

/**
 * Checks whether a closed month can be reopened (ADR-015): it must be the
 * last closed month and none of its overdue items may have a Resolution in
 * the next month.
 */
declare function canReopenMonth(params: {
  cycle: MonthCycle;
  lastClosedMonth: YearMonth;
  nextMonthResolutions: Resolution[];
}): { ok: true } | { ok: false; reason: RefusalReason };

/**
 * Promotes a simulation to real data (ADR-020). Rules follow their chosen
 * target; the simulation's one-offs and overrides just lose the simulationId.
 * Fails if a choice points to a rule of another type, an inactive rule or a
 * simulated rule, or if `fromMonth` falls in a closed month.
 */
declare function promoteSimulation(params: {
  simulationId: string;
  choices: PromotionChoice[];
  rules: RecurringRule[];
  overrides: RuleOverride[];
  oneOffs: OneOffTransaction[];
  firstNonClosedMonth: YearMonth;
}): { ok: true; changes: PromotionChangeSet } | { ok: false; reason: RefusalReason };

export {
    canReopenMonth,
    closeMonth,
    effectiveDay,
    generateMonthOccurrences,
    getMonthStatus,
    getOpeningBalance,
    occurrenceKey,
    promoteSimulation,
    summarizeMonth
};
export type {
    Category,
    Cents,
    IsoTimestamp,
    MonthClosing,
    MonthCycle,
    MonthOpening,
    MonthStatus,
    MonthSummary,
    Occurrence,
    OccurrenceKey,
    OccurrenceSource,
    OccurrenceStatus,
    OneOffTransaction,
    OverdueItem,
    PromotionChangeSet,
    PromotionChoice,
    PromotionTarget,
    Recurrence,
    RecurringRule,
    RefusalReason,
    Resolution,
    RuleOverride,
    Simulation,
    TransactionType,
    YearMonth
};

