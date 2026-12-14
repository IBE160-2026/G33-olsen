# Epic 3 Context: Follow up supplier risk descriptively

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Give the procurement buyer trustworthy, descriptive evidence about supplier delivery performance and current supplier risk, with a side-by-side supplier comparison. Preserve the keyless planning and stock workflows: historical observations inform a human decision but never select a supplier or alter material requirements.

## Stories

- Story 3.1: Inspect valid supplier delivery history
- Story 3.2: Surface qualified supplier risk without changing MRP
- Story 3.3: Compare available suppliers descriptively

## Requirements & Constraints

- Summarize delivery records separately for each supplier and material. Show the valid delivery count, average actual lead time in calendar days rounded decimal-half-up to one decimal, number of late deliveries and greatest delay. No valid records produces `No valid delivery history`.
- Classify records deterministically: missing order-sent or actual-receipt date is incomplete; a malformed supplied Gregorian date or a promised/receipt date before the order date is invalid. Keep incomplete and invalid records visible as excluded evidence; never infer or repair missing dates or count them in statistics and risk.
- For a valid complete record, actual lead time is receipt date minus order-sent date. When a confirmed delivery date exists, a receipt is late only if it follows that date. Without a confirmed date, compare actual lead time with the configured fixed lead time. Delay is the excess in calendar days. A promised date after receipt is valid and represents an early delivery.
- If a valid record lacks a promised date and a valid fixed lead time, keep valid count and average but make late count, greatest delay and supplier risk unavailable. Show `Late-delivery statistics are unavailable: lead time is required for <supplier> and <material> when promised date is absent.`
- Qualify a Supplier Risk warning only for the same supplier–material pair with a positive current net need, a valid current latest safe order date and at least one valid late delivery with positive delay. Explain historical evidence without claiming a prediction or confirmed delivery. When history and need qualify but the current deadline is unavailable, suppress risk, retain the summary and show `Supplier Risk is unavailable: a valid current deadline is required to compare historical delay.`
- Assess the historical risk against the affected production date by adding greatest recorded delay to the current fixed-lead-time deadline; explain whether a repeat could reach or miss production. Do not fabricate a missing deadline, delay, date or supplier fact.
- Compare the two documented Yogurt-lid suppliers using factual lead-time context and validated history. Make the configured supplier and alternative distinguishable; never score, rank, automatically select, contact or switch a supplier.
- History, risk and comparison must not modify physical stock, allocations, fixed lead time, recommended quantity or latest safe order date. Only the separate confirmed receipt operation may change stock. Shared descriptive history may be visible across scenarios without transferring physical stock.
- Seeded example checks: DairyPack AS has one valid Yogurt-lid delivery with 6.0 days actual lead time and a 3-day delay; PackForm AS has two valid Yogurt-lid deliveries averaging 4.5 days, one late, with greatest delay 1 day. The delayed-delivery baseline retains its 100-lid recommendation and 2026-11-07 deadline.

## Technical Decisions

- Keep delivery classification, statistics and risk deterministic and independently testable in the domain. Application queries combine current results and descriptive history; UI renders facts without embedding business arithmetic or mutating planning state.
- Read the application's versioned shared delivery records, including seeded records and linked receipts. An explicitly unknown order date remains incomplete and excluded, even when the physical receipt itself was valid. Reset restores baseline history with scenario data.
- Use date-only Gregorian calendar arithmetic and exact decimal rounding; avoid wall-clock dependence. Keep the existing functional-core/imperative-shell boundaries and keyless local operation. Provider configuration and optional AI do not gate these flows.
- Test pure classification, rounding, qualification and supplier matching; separately exercise UI and browser behavior with controlled fixtures. Verify that changing only descriptive history leaves MRP facts and persisted physical state unchanged.

## UX & Interaction Patterns

- From material detail, provide an identifiable supplier-history route. Present the current shortage and deadline alongside clearly labelled historical evidence, while keeping the two kinds of facts visually distinct.
- Present incomplete, invalid and unavailable states in text rather than color alone. Retain valid partial facts when lateness statistics cannot be calculated.
- The supplier comparison is a descriptive side-by-side view on wider screens and remains legible and operable on mobile and at 200% browser zoom. Use semantic labels, keyboard navigation, visible focus and accessible feedback; do not hide content or introduce primary-flow horizontal scrolling.

## Cross-Story Dependencies

- The history summary supplies validated facts for the risk view and comparison. The risk guard additionally consumes current deterministic material assessment and deadline facts, but does not feed changes back into MRP.
- Receipt-linked records from Epic 2 join shared history only after their atomic posting succeeds. Scenario isolation and reset semantics from the earlier epics remain in force.
- The deterministic Standard Explanation remains available; later optional AI may describe validated risk facts but cannot change calculations or take operational action.
