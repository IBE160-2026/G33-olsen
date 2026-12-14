# Epic 2 Context: Register physical stock movement

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Enable a procurement buyer to review and record actual goods receipts and production consumption against scenario-local physical stock, with explicit decisions, reliable history and recalculation of only remaining demand. The keyless fictional planning core remains usable.

## Stories

- Story 2.1: Validate and preview a goods receipt
- Story 2.2: Post one linked goods receipt exactly once
- Story 2.3: Preview production completion and allocation impact
- Story 2.4: Confirm production and retain Completed history

## Requirements & Constraints

- Current physical stock is opening balance plus accepted posted receipts minus posted physical consumption. Planning allocations are not physical consumption. Each scenario owns its balances, receipts, production status and consumption history; shared supplier delivery records are descriptive and never transfer stock between scenarios.
- A goods receipt identifies its scenario, stable receipt ID, material, supplier, canonical unit, actual receipt date, total and rejected quantities, order sent date or explicitly unknown choice, and optional confirmed delivery date. Accepted quantity equals total less rejected; preview must show this and projected physical stock before any commit. Expected or promised future goods never increase stock.
- Require actual receipt date and seeded scenario Planning Date to be valid Gregorian dates, with actual receipt no later than Planning Date. A known order sent date cannot follow the actual receipt, and a supplied confirmed date cannot precede a known order date; a later confirmed date is allowed. Malformed supplied values must be corrected or cleared, never silently converted to unknown. Unknown order date can produce an explicitly incomplete delivery record excluded from statistics.
- Validate canonical units and finite exact decimals with at most three fractional places. Total receipt is positive and at most 1,000,000,000,000.000; rejected lies between zero and total inclusive; accepted quantity and resulting stock must remain within supported bounds. Invalid or cancelled operations leave all state unchanged.
- Before completing outstanding production, preview exact BOM-derived material consumption and its effect on physical stock. Insufficient physical stock for any material blocks the entire operation. When enough physical stock exists but an earlier outstanding allocation would become under-covered, name the affected material, allocation, production and shortage; the buyer may cancel or explicitly proceed, with a second explicit confirmation. Confirmation revalidates current context and facts.
- A completed row remains visible with read-only quantity, date and recorded consumption; exclude it from outstanding gross and net demand, allocation, recommendation and deadline. No individual undo or reopen is offered in the first version; confirmed full-demo reset remains separate. Actual consumption equals the confirmed BOM-derived quantity, with waste, adjustments and batch tracking deferred.
- Scenario switch, reload, replay and reset must not duplicate stock or history. Reset confirmation restores the full fictional baseline, including the original plans, physical balances and shared delivery records. Calculations use current stock for the selected week; they do not reconstruct past balances or time-phased future supply.

## Technical Decisions

- Use a functional core and imperative shell: pure domain logic validates inputs and produces previews and facts; application commands coordinate immutable snapshots; adapters own persistence and effects; the UI renders state and dispatches intents. Use exact base-10 arithmetic and canonical decimal strings.
- Persist one versioned root containing isolated scenario snapshots and shared descriptive delivery history. A successful whole-root storage write is the commit point; failures preserve prior visible and persisted state. Receipt and linked delivery history commit atomically; completion records all material deductions and history atomically.
- Bind mutations to scenario, expected revision and command identity, with reset epoch protection. An exact replay returns its original outcome before applying current-state validation; conflicting identities, stale revisions, scenario changes and retired reset contexts leave all state untouched. A previously recorded receipt submitted under a different command ID is rejected without a write; distinct valid receipt identities represent distinct receipts.
- Test pure validation and exact arithmetic, fake-port command and storage behavior, and accessible browser flows independently with controlled IDs, dates and storage. Do not depend on live services, credentials or paid infrastructure.

## UX & Interaction Patterns

- Use the Stock Movements entry point and clearly identify the active scenario and seeded Planning Date. Receipt fields have visible semantic labels, including **Order Sent Date**, **Confirmed Delivery Date**, and **Actual Receipt Date**. Show accepted quantity, projected stock and delivery-record status before any posting.
- Validation presents deterministic associated field errors and an in-panel linked summary when multiple errors apply. Incomplete history is clearly labelled. Actions and status use text as well as visual cues; dynamic outcomes and blocking errors are announced appropriately.
- Label dialogs, trap and restore focus, avoid stacking, and provide keyboard-operable cancel. At mobile width and 200% zoom, content and controls reflow without horizontal scrolling in the primary flow. Destructive changes require explicit confirmation; cancelling a preview changes nothing.

## Cross-Story Dependencies

- Receipt validation and preview precede atomic posting. Completion preview and conflict handling precede atomic completion and read-only history. Posting must preserve the accepted Epic 1 scenario isolation, reset, MRP and deterministic explanations.
- Descriptive delivery history can later support supplier summaries and risk without changing material requirements. Optional AI remains separate from stock commands and is not a prerequisite for this epic.
