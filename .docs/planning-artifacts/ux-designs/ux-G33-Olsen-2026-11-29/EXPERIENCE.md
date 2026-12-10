---
name: ProsjektMelk
title: ProsjektMelk Experience
status: final
created: 2026-11-29
updated: 2026-11-29
sources:
  - ../../prds/prd-G33-Olsen-2026-10-18/prd.md
  - ../../briefs/brief-G33-Olsen-2026-09-19/brief.md
  - ../../briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md
  - ../../briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md
---

# ProsjektMelk — Experience Spine

`DESIGN.md` is the visual identity reference; this document owns behavior. [Operational Workbench](mockups/direction-operational-workbench.html) illustrates the selected desktop direction. Both spines win on conflict with the mock.

## Foundation

Responsive browser application, desktop-first for a graded local demonstration and readable down to tablet and phone. The primary user is the procurement buyer; the production planner can inspect the same views without a separate role or permissions flow. The complete interface and all microcopy are English. The product remains usable without sign-in, provider configuration or an API key.

The app is decision support: it calculates and explains, but never orders, contacts suppliers, approves work or changes a plan automatically. `DESIGN.md` supplies the visual system.

## Information Architecture

| Surface | Reached from | Purpose | Release |
|---|---|---|---|
| Plan & Alerts | App open; navigation | Weekly Production Plan, action list, Material results and right-side calculation basis | Increment 1 |
| Edit production panel | Outstanding-row action | Change planned cups or date within the selected ISO week | Increment 1 |
| Material detail | Action-list item or Material row | Shortage/no-shortage result, calculation basis, Standard Explanation and buyer options | Increment 1 |
| Reset demo data confirmation | Demo settings | Restore the baseline after an explicit destructive confirmation | Increment 1 |
| Recovery state | Cold open after corrupt/incompatible local state | Explain that calculations are blocked and route to Reset demo data | Increment 1 |
| Stock Movements | Navigation | Goods receipt, receipt outcome/history and Complete production preview | Increment 2 |
| Allocation-conflict confirmation | Complete production preview | Explain impact on another outstanding production; cancel or explicitly proceed | Increment 2 |
| Suppliers | Navigation | Descriptive Delivery Records and side-by-side Yogurt lid comparison | Increment 3 |
| AI Explanation | Material detail | Optional, explicitly requested explanation beneath Standard Explanation | Increment 4 |

The app opens in `scenario-plan-increase`. Navigation is persistent at desktop width, a compact rail at tablet width, and a top-bar sheet on phone width. The right evidence pane is visible on desktop and opens as a sheet on smaller screens. Dialogs never stack more than one level deep.

## Voice and Tone

Professional, plain and evidence-led. Use exact domain labels from the requirements: **On-hand Inventory**, **Allocated Quantity**, **Available Quantity**, **Fixed Lead Time**, **Latest Safe Order Date**, **Order Sent Date**, **Confirmed Delivery Date**, **Actual Receipt Date**, and **Completed**.

| Do | Don't |
|---|---|
| “Yogurt cup has a shortage of 150 cups.” | “Uh-oh, cups are running low!” |
| “Order today.” | “Act fast!” |
| “Fixed Lead Time is a planning assessment, not supplier confirmation.” | “Delivery is guaranteed.” |
| “AI explanation unavailable; showing the standard explanation.” | Expose a provider, credential or validation error |
| “Reset demo data?” | “Start over” without explaining the consequence |

## Component Patterns

| Component | Use | Behavioral rules |
|---|---|---|
| Context bar | Every planning surface | Shows named Demo Scenario, selected ISO week and seeded Planning Date. It updates atomically on scenario/week change and never uses the computer clock. |
| App shell | Every surface | Keeps navigation, context and working region structurally distinct; it never lets a selected calculation obscure scenario context. |
| Navigation item | App shell | Routes to a named surface; the active destination is announced and remains visible at desktop width. |
| Action list | Plan & Alerts | Contains only positive shortages and blocked/deadline states needing attention; sorted Overdue, Order today, Order soon, Deadline unavailable, Calculation blocked. Each item has text, icon, Material, quantity or blocked reason, and production context. |
| Action list item | Plan & Alerts | Selects the relevant Material result in the calculation pane; it does not post an order or change a plan. |
| Button | Every actionable surface | Uses a native button with an explicit action name; posting, completing and resetting never rely on an icon-only control. |
| Production row | Weekly plan | Outstanding rows open the edit panel and calculation detail. Completed rows show **Completed**, remain readable and route only to recorded consumption/history. |
| Edit production panel | Outstanding row | Prepopulates current values. Save validates; a rejected date retains the previously valid date. Cancel changes nothing. |
| Material result | Detail pane | Shows Product, production date/quantity, BOM quantity, Gross Need, On-hand Inventory, Allocated Quantity, Available Quantity, Net Need, Material unit, and applicable supplier, Fixed Lead Time, Recommended Order Quantity and Latest Safe Order Date. |
| Side pane | Plan & Alerts | Retains the selected Material while the plan stays visible on desktop; on smaller widths it opens as a labelled dismissible sheet. |
| Standard Explanation | Detail pane | Immediate for valid and blocked results. It remains visible throughout all optional-AI states. |
| Buyer options | Positive-shortage detail | Presents only the applicable choices; none trigger order placement, supplier contact or plan changes automatically. |
| Goods-receipt form | Stock Movements | One form owns receipt ID, scenario, Material, supplier, canonical unit, quantities, Actual Receipt Date, known/unknown Order Sent Date and optional Confirmed Delivery Date. |
| Completion preview | Stock Movements | Shows BOM-derived consumption, physical-stock validation, allocation conflict if any, then requires confirmation. |
| Supplier comparison | Suppliers | Shows descriptive history only; no score, rank, automatic supplier selection or MRP change. |
| Reset confirmation | Demo settings/recovery | Names the destructive effect. Cancel preserves all current local state; confirm restores the documented baseline and activates `scenario-plan-increase`. |
| State label | Action list, plan row and detail | Always pairs a plain-language state with an icon and color; it is never the sole source of meaning. |
| Dialog | Edit, receipt, completion and reset | Is labelled by purpose, traps focus, never stacks above another dialog, and restores focus to its invoking control on close. |

## State Patterns

| State | Surface | Treatment |
|---|---|---|
| Cold load | Plan & Alerts | Render structural loading rows; retain context-bar structure. Do not show invented quantities. |
| No shortage | Material detail / plan row | Show calculated Net Need `0` and “No purchase recommendation.” Omit from action list. |
| Overdue | Action list/detail | State label “Overdue by N calendar days”; retain quantity and deadline. |
| Order today | Action list/detail | State label “Order today”; retain quantity and Latest Safe Order Date. |
| Order soon | Action list/detail | State label “Order soon” and the valid deadline. |
| Deadline unavailable | Action list/detail | Keep valid quantity and supplier; show the deterministic lead-time message and do not infer a deadline. |
| Calculation blocked | Plan/detail | Show all applicable deterministic validation messages in prescribed order; do not substitute zero, a supplier, recommendation or deadline. |
| Invalid week-date edit | Edit panel | Keep the previous date visible and announce `Cannot update production date: date must remain within selected week <week>.` |
| Form validation | Edit and receipt panels | Set the invalid state and programmatically associate every invalid field with its own error text. If multiple errors apply, provide an in-panel linked error summary; focus stays in the active field until the user moves it. |
| Selected row/detail | Plan & Alerts | Use a native button or link for every selectable action-list item and row action. Its accessible name includes Material and production context; selected and expanded detail state are exposed programmatically. Desktop retains semantic table headers; mobile cards retain equivalent label/value structure. |
| Corrupt local state | Recovery state | Block calculations, explain the local state cannot be used, and offer Reset demo data. |
| Receipt pending/success/failure | Goods receipt | Preview accepted quantity and stock impact before post; success shows one posted outcome; cancel/failure/replay never duplicates stock or history. |
| Incomplete delivery record | Receipt/history | Keep physical receipt outcome visible; label linked history **Incomplete delivery record** and exclude it from statistics/risk. |
| Insufficient physical stock | Completion preview | Identify every insufficient Material; confirmation is unavailable and no state changes. |
| Allocation conflict | Completion preview | State the Material, conflicting allocation, affected production and resulting shortage. Buyer can Cancel or Proceed; Proceed requires a second explicit confirmation. |
| Completed | Plan/history | Visible read-only row with recorded consumption; excluded from outstanding demand and optional AI eligibility. |
| AI unavailable/generating/stale | Material detail | Hide Generate AI explanation when ineligible/configuration absent. During generation, retain Standard Explanation. Failure, rate limit or stale response shows `AI explanation unavailable; showing the standard explanation.` and never overwrites current context. |
| Empty receipt history | Stock Movements | Show “No receipt records for this scenario yet.” and retain the **Record goods receipt** action. |
| Supplier records unavailable | Suppliers | Show “No valid delivery records are available for this comparison.” Explain that incomplete records are excluded; do not show a zero statistic or risk conclusion. |
| Reset complete | Demo settings | Announce “Demo data restored.” Return focus to the restored `scenario-plan-increase` context and show the baseline plan. |

## Interaction Primitives

- Click/tap a row or action-list item to select it; the right pane updates without hiding the plan.
- Use explicit buttons for **Calculate material need**, **Edit plan**, **Save**, **Cancel**, **Post receipt**, **Complete production**, **Reset demo data**, and, only when eligible, **Generate AI explanation**.
- `Esc` closes the currently open sheet, panel or dialog without saving. `Enter` submits only when focus is inside a valid single-purpose form; destructive confirmations require an explicit focused confirmation button.
- Table actions are never hover-only. Hover may reveal a visual affordance at desktop width, but the action is always available to keyboard and touch users through a labelled native control.
- All pointer-operable controls provide at least a 24×24 CSS-pixel visible target and a 44×44 CSS-pixel hit area or equivalent surrounding spacing. Compact row actions may use the larger hit area without enlarging the visible table density.
- No drag-and-drop, automatic posting, automatic ordering, automatic plan changes, external notification, decorative motion or modal stacking in v1.

## Accessibility Floor

- Meet WCAG 2.2 AA on core journeys; visual contrast and focus colors are defined in `DESIGN.md` as `{colors.ink}`, `{colors.focus}` and related tokens.
- Every control has a visible semantic label. Status always has text and icon in addition to color.
- Keyboard order follows: context bar → navigation → action list → plan table → selected calculation pane. A visible focus ring uses `{colors.focus}`.
- Dynamic calculation results, successful posts, reset completion and AI availability changes use a polite live region. Blocking validation and posting failures use an assertive live region; loading skeleton changes are never announced. Errors do not steal focus from the field that needs correction.
- Dialogs and sheets trap focus while open, announce their title, restore focus to their invoking control on close, and expose a keyboard-operable Cancel where cancellation is valid.
- At 200% zoom and 390×844, content reflows into one column; quantity, unit and label stay together, and no core action requires horizontal scrolling.
- Respect reduced-motion preferences: panels/dialogs appear immediately rather than transitioning.

## Responsive & Platform

| Width | Behavior |
|---|---|
| ≥1280px | Persistent navigation, central plan table, persistent right calculation pane. |
| 768–1279px | Compact navigation rail; plan retains table semantics; calculation pane becomes a dismissible sheet. |
| 390–767px | Top-bar navigation sheet; action list precedes stacked plan rows; detail/edit panes open full-height. |

The desktop layout is the assessment priority. Mobile supports inspection and simple, labelled edit/confirmation actions; it does not sacrifice data clarity for a dashboard-card aesthetic.

## Inspiration & Anti-patterns

- **Selected reference — Operational Workbench:** compact central table, persistent context and evidence pane; adopted as the visual direction.
- **Rejected — editorial ledger:** too document-like for frequent plan edits.
- **Rejected — system console:** too technical and monospaced for an operational buyer.
- **Rejected — trend dashboard:** trends, charts and decorative KPI cards do not help the required weekly decision.
- **Rejected — AI-led interaction:** Standard Explanation always appears first; AI is never the calculation or operational-control surface.

## Key Flows

### Flow 0 — Confirm the planning context (Jarle, preparing a weekly review)

1. Jarle opens ProsjektMelk and sees the preselected `scenario-plan-increase`, its ISO week and seeded Planning Date in the context bar.
2. Before reviewing a different fixture, he opens the Demo Scenario control and chooses another named scenario; its own plan and scenario-local stock load together.
3. He selects a different ISO week where available; the plan, action list and calculation pane refresh as one context.
4. **Climax:** the context bar and selected scenario's plan agree, so Jarle can explain exactly which fictional planning snapshot he is reviewing.

Failure: if local scenario state is corrupt or incompatible, calculations remain blocked and the recovery state routes him to **Reset demo data**; no stale calculation remains selected.

### Flow 1 — UJ-1: Recalculate after a plan change (Jarle, procurement buyer, preparing the selected week)

1. Jarle opens ProsjektMelk. `scenario-plan-increase`, its selected ISO week and seeded Planning Date are visible in the context bar.
2. He scans the action list, then selects an Outstanding Blueberry Yogurt row in the weekly plan.
3. He chooses **Edit plan**; the small panel shows the current cups and production date.
4. He changes planned cups, saves, and the app deterministically recalculates the Material rows.
5. He selects the highlighted Material. The right pane shows On-hand Inventory, Allocated Quantity, Available Quantity, Gross Need, Net Need, supplier, Fixed Lead Time and Latest Safe Order Date.
6. The Standard Explanation and buyer options make clear that the app has not placed an order.
7. **Climax:** Jarle can state the shortage, affected production date and safe manual next action without doing arithmetic.

Failure: an out-of-week production date is rejected, the former valid date remains visible, and the exact week-boundary message is announced. A blocked calculation shows all applicable messages and no invented recommendation.

### Flow 2 — UJ-5: Receive materials and complete production — record a goods receipt and reassess stock (Jarle, receiving cups for an active scenario)

1. Jarle opens **Stock Movements** and chooses **Record goods receipt**.
2. He enters receipt identity, Material, supplier, unit, total/rejected quantities, Actual Receipt Date, and either Order Sent Date or **Order Sent Date unknown**; he may add Confirmed Delivery Date.
3. The form previews accepted quantity and the scenario-local On-hand Inventory effect.
4. He selects **Post receipt**.
5. **Climax:** one receipt outcome confirms accepted stock and linked history; the plan recalculates with the new Available Quantity.

Failure: a receipt after Planning Date, invalid quantity/date or conflicting receipt identity leaves stock and history unchanged with the exact deterministic message. Unknown order date may post physical stock, but resulting history is visibly **Incomplete delivery record**.

### Flow 3 — UJ-5: Receive materials and complete production — complete production safely (Jarle, confirming an already produced run)

1. Jarle selects an Outstanding production row and chooses **Complete production**.
2. The preview lists planned cups, date and BOM-derived consumption by Material.
3. The app validates current physical stock. If another outstanding row is affected, it explains the allocation conflict and resulting shortage.
4. Jarle cancels or explicitly proceeds; a stale preview refreshes before it can post.
5. **Climax:** after confirmation, the row becomes **Completed**, recorded consumption stays inspectable, and only outstanding production is recalculated.

Failure: insufficient physical stock blocks the complete operation; cancel, replay, scenario switch or reset cannot cause duplicate consumption.

### Flow 4 — UJ-4: Restore the assessment baseline (Jarle, before an assessor walkthrough)

1. Jarle opens **Demo settings** and chooses **Reset demo data**.
2. The confirmation names that local plan changes, receipts, consumption and Delivery Records will be restored to the fictional baseline.
3. He cancels or confirms.
4. **Climax:** on confirmation, `scenario-plan-increase` is active and its baseline plan, stock and global supplier history are visibly restored.

Failure: cancel keeps the active scenario and all local changes exactly as they were. A pending receipt or completion from before reset cannot post afterwards.

### Flow 5 — UJ-2: Investigate supplier risk (Jarle, evaluating a Yogurt lid shortage)

1. Jarle opens the Material detail for Yogurt lid and chooses the descriptive supplier-history link.
2. He sees the current positive shortage and Latest Safe Order Date alongside valid delivery-history facts.
3. In **Suppliers**, he compares DairyPack AS and PackForm AS side by side without a score or automatic supplier choice.
4. **Climax:** the historical warning helps him choose a manual follow-up while the original quantity and Fixed Lead Time deadline remain unchanged.

Failure: incomplete/invalid history is excluded from statistics and risk; a missing current deadline suppresses Supplier Risk without suppressing valid quantity information.

### Flow 6 — UJ-3: Request an optional AI explanation (Jarle, asking for a second explanation)

1. Jarle opens an eligible current Material detail where Standard Explanation is already visible.
2. He selects **Generate AI explanation**.
3. Standard Explanation remains visible while the request is in progress.
4. **Climax:** a validated AI Explanation appears as a distinct, secondary explanation of the same current facts.

Failure: unavailable configuration, provider failure, rate limit, scenario change, reset, stock event or stale result leaves the current Standard Explanation visible and shows the generic unavailable message. Receipt, completion and reset controls never trigger an AI call.
