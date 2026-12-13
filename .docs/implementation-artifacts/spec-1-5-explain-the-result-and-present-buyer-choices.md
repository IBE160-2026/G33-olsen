---
title: 'Explain the result and present buyer choices'
type: 'feature'
created: '2026-12-13'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'd86ee276c82162686505efa5e225016db80bfe7d'
context:
  - '.docs/implementation-artifacts/epic-1-context.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md'
  - '.docs/planning-artifacts/briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A buyer can inspect calculated material facts but lacks an immediate, consistent explanation and clearly framed choices.

**Approach:** Render an English Standard Explanation and applicable buyer options from validated assessment facts in the existing material detail view. The standard result works locally without provider configuration or network access.

## Boundaries & Constraints

Use pure deterministic domain logic and the Standard rendering rules and templates in `ai-explanation-plan.md`. Use the existing assessment as the source of truth. Preserve the distinction between weekly aggregates and sequential rows, and include all applicable validation diagnostics in the contract's deterministic order. Show only validated quantities, supplier and dates, keeping valid partial facts visible when a downstream input is unavailable.

For a positive shortage, identify material, quantity, affected production dates and applicable deadline state. Append a concise fixed-lead-time caveat to the prescribed weekly template and explicitly show the date's future, today or overdue state, including overdue days when known. The estimate does not establish confirmed supplier availability. When all required facts are present, present the contract's three ordered options as text suggestions. Do not imply an option was performed. Use the no-purchase sentence only when the facts establish zero shortage. For incomplete calculations, preserve independent validated facts and diagnostics without inventing quantities, deadlines, suppliers, options or risk.

When a supplier is missing, preserve the calculated shortage quantity and show the exact missing-supplier diagnostic without asserting a supplier-specific purchase option. Invalid lead time makes the deadline unavailable while retaining valid quantity and supplier. Invalid Planning Date retains a valid deadline while suppressing urgency. For a positive shortage with a valid supplier but unavailable deadline or urgency, offer `Change the production plan` followed by `Verify usable inventory`; omit the deadline-dependent order option. This is the approved AI-ineligible partial-result policy in the explanation contract.

Explain Outstanding rows in production-date, product-name, stable-ID order. Weekly gross and per-row inventory-after must be produced in the domain with exact decimal arithmetic and supplied only when their source facts are valid. Use structured diagnostic identity and the MRP-R3 table order, then material name and stable field ID, deduplicating repeated material-level messages while preserving distinct row-specific failures.

Recompute the explanation when the scenario or plan changes and preserve the existing detail-pane keyboard and responsive behavior. Do not add a provider, API key, network call, automatic order, supplier contact, stock mutation, supplier-risk calculation or other operational action.

## I/O & Edge-Case Matrix

| State | Expected result |
|---|---|
| Weekly positive shortage with complete facts | Explain the week, material, relevant production dates, gross need, starting inventory, ordered allocation facts, recommendation and applicable deadline. Show the three permitted options in contract order. |
| Order today / overdue / future | Describe the valid deadline and correct urgency. State fixed lead time is an estimate, not confirmed availability. |
| No shortage | State the validated gross and available facts, zero net need and no recommendation. |
| Invalid lead time | Preserve valid quantity and supplier, show the diagnostic and leave the deadline unavailable. Offer plan change and inventory verification, in that order. |
| Invalid Planning Date | Preserve the valid quantity and deadline, show the diagnostic and leave urgency unavailable. Offer plan change and inventory verification, in that order. |
| Missing supplier | Keep the calculated shortage quantity and show the exact missing-supplier diagnostic without inventing supplier or supplier-specific option. |
| Blocked calculation | Preserve independent facts and render all applicable messages without manufacturing a recommendation, option or deadline. |
| Several rows or scenario change | Explain ordered row facts and the correct weekly aggregate; update immediately without leaking prior scenario facts. |

</frozen-after-approval>

## Code Map

- `src/domain/mrp/assess-week.ts`, `src/domain/mrp/types.ts` — expose exact weekly gross, row inventory-after and structured diagnostic identity. Fix the existing branch that emits a derived-quantity maximum error solely because a production date is invalid, and add a regression test.
- `src/domain/mrp/standard-explanation.ts` — implement deterministic standard rendering and option eligibility as pure functions, with English templates and no provider dependency.
- `src/application/weekly-assessment.ts` — pass current scenario/week context to the explanation boundary without adding mutation or persistence.
- `src/ui/app/App.tsx`, `src/ui/app/app.css` — render the explanation and non-operational options in the existing selected material detail.
- `src/test/domain/weekly-material-assessment.test.ts`, new domain explanation tests and `src/test/ui/app.test.tsx` — verify the matrix, option order, precise facts and update behavior.

## Tasks & Acceptance

**Execution:**
- [x] `src/domain/mrp/standard-explanation.ts` and assessment types — implement pure deterministic, contract-based explanation and option selection.
- [x] `src/application/weekly-assessment.ts` — expose the explanation against the current scenario result.
- [x] `src/ui/app/App.tsx`, `src/ui/app/app.css` — display Standard Explanation and eligible options in the existing detail pane as readable, accessible text.
- [x] Domain and UI test files — cover matrix cases, changed scenario/plan, ordering, and absence of provider calls.
- [x] `src/domain/mrp/assess-week.ts` and domain tests — fix the false maximum diagnostic for invalid dates with otherwise valid gross quantities.

**Acceptance Criteria:**
- Given a valid or blocked material assessment, when its detail opens, then its immediate Standard Explanation contains only applicable validated facts and diagnostics.
- Given a positive shortage with complete applicable facts, when the buyer inspects it, then the three permitted options appear in contract order without performing an action.
- Given a positive shortage and valid supplier with unavailable deadline or urgency, when the buyer inspects it, then the plan-change and inventory-verification suggestions appear in that order and the deadline-dependent order suggestion is absent.
- Given a plan edit or scenario switch, when the material detail updates, then the explanation uses the new assessment and never presents stale facts.

## Implementation Notes

- Verified with 84 passing tests, production build, lint and whitespace check. Review fixes cover aggregate overflow, diagnostic identity and simultaneous row errors.

## Review Triage Log

- Aggregate gross overflow retaining deadline — fixed and tested.
- Invalid date and fractional quantity losing one message — fixed and tested.
- Diagnostic code inferred from names in message text — fixed with structured identities at source.
- Distinct row failures lacking row identity — fixed and tested.
- Blocked explanation and aggregate overflow test gaps — regression tests added.
- Invalid date retaining gross need — maintained as an independently valid partial fact per the accepted Story 1.4 behavior; MRP-R3 wording should be reconciled with that decision.
- Unrepresentable deadline lacking a diagnostic — existing date-boundary case remains unavailable; a dedicated message requires a contract decision.
- Missing supplier and invalid lead time together — missing supplier diagnostic is retained; the prescribed lead-time message requires a named supplier.

## Verification

- `npm run test`, `npm run build`, `npm run lint`, `git diff --check`.
- Assert exact approved English templates and option order, documented decimal formatting, simultaneous diagnostic order, duplicate material messages, same-date row tie-breaking and Completed exclusion.
- Exercise shortage, no-shortage and both unavailable-deadline causes, sequential rows and updated scenario state. If a selected material disappears, clear the detail and explanation. Announce updated explanations without moving focus.
