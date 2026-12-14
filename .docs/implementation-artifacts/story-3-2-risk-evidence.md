# Story 3.2: Supplier risk evidence

The assessment combines the current weekly shortage with validated same-pair delivery statistics after MRP calculation. It does not write planning, stock, history or provider state. The first positive sequential shortage is the risk basis; the comparison uses the existing date-only arithmetic and suppresses an unrepresentable result.

- FR-7 and FR-11: the existing weekly assessment and deterministic Standard Explanation retain the quantity, deadline and ordered allocation facts; supplier risk adds historical facts and the four specified buyer choices.
- FR-15, FR-16, FR-17 and FR-18: supplier and material matching, history classification, current shortage and deadline guards determine whether descriptive risk is displayed. Alternatives remain suggestions with no operational effects.
- NFR-1 and NFR-3: the deterministic, keyless path runs locally without a provider; no AI call is introduced.
- NFR-5 and NFR-8: the same semantic material detail and explanatory text are available in desktop and mobile layouts; existing browser layout and keyboard checks remain applicable.
- DAR-1 and DAR-2: the history count, average, late count, greatest delay, affected production row and date comparison are visible separately from MRP. Invalid/incomplete or unavailable history does not qualify risk.

Verification: domain tests cover seeded unchanged MRP, exact explanation and option order, equality and earlier comparisons, missing deadline, wrong pair, incomplete and unavailable history, and the date range limit. The mobile browser flow checks risk and explanation while checking that inspection does not persist changes. Existing suites cover scenario, receipt and reset behavior. A date comparison beyond the supported calendar range is suppressed without inventing a date or a risk category.

Review corrections: the unavailable deadline is now also included in Standard Explanation, and the existing partial-result options remain when urgency is unavailable. Tests additionally cover first positive allocation, wrong material, changed history without changing MRP, and the rendered unavailable message. All 144 unit/integration and 18 browser tests passed. A dedicated browser test of risk updating after a history change was not added; the recomputation is covered at domain level.
