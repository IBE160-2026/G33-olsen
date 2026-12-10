---
name: ProsjektMelk
description: Neutral, professional decision-support workspace for weekly dairy procurement planning.
status: final
created: 2026-11-29
updated: 2026-11-29
sources:
  - ../../prds/prd-G33-Olsen-2026-10-18/prd.md
  - ../../briefs/brief-G33-Olsen-2026-09-19/brief.md
  - ../../briefs/brief-G33-Olsen-2026-09-19/calculation-rules.md
  - ../../briefs/brief-G33-Olsen-2026-09-19/ai-explanation-plan.md
colors:
  canvas: '#F7F8FA'
  surface: '#FFFFFF'
  surface-subtle: '#F2F5F7'
  ink: '#172033'
  ink-muted: '#526477'
  border: '#DDE4EA'
  primary: '#315E7D'
  primary-foreground: '#FFFFFF'
  focus: '#174A6D'
  info: '#315E7D'
  success: '#246B4A'
  warning: '#9A6200'
  danger: '#A83D3D'
  danger-surface: '#FBECEC'
  warning-surface: '#FFF5E5'
  completed-foreground: '#526477'
typography:
  display:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.25'
  title:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: 18px
    fontWeight: '650'
    lineHeight: '1.3'
  body:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.45'
  label:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1.35'
    letterSpacing: '0.02em'
  numeric:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    fontSize: 14px
    fontWeight: '600'
    lineHeight: '1.4'
rounded:
  sm: 4px
  md: 6px
  lg: 8px
  full: 9999px
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '5': 24px
  '6': 32px
  gutter: 24px
components:
  app-shell:
    canvas: '{colors.canvas}'
    surface: '{colors.surface}'
    border: '{colors.border}'
  context-bar:
    background: '{colors.ink}'
    foreground: '{colors.primary-foreground}'
  button-primary:
    background: '{colors.primary}'
    foreground: '{colors.primary-foreground}'
    radius: '{rounded.md}'
  button-secondary:
    background: '{colors.surface}'
    foreground: '{colors.ink}'
    border: '{colors.border}'
    radius: '{rounded.md}'
  navigation-item:
    active-background: '#E6EFF5'
    active-foreground: '{colors.focus}'
    radius: '{rounded.md}'
  production-row:
    background: '{colors.surface}'
    border: '{colors.border}'
    completed-foreground: '{colors.completed-foreground}'
  action-list-item:
    overdue-background: '{colors.danger-surface}'
    order-today-background: '{colors.warning-surface}'
    radius: '{rounded.md}'
  state-label:
    radius: '{rounded.sm}'
    font: '{typography.label}'
  side-pane:
    background: '{colors.surface}'
    border: '{colors.border}'
  dialog:
    background: '{colors.surface}'
    border: '{colors.border}'
    radius: '{rounded.lg}'
---

## Brand & Style

ProsjektMelk is an operational workbench, not a consumer dashboard. It should make a buyer feel oriented, not entertained: the week, scenario, Planning Date and the current material evidence are always visible while the production plan remains the central working surface. The tone is calm, factual and audit-friendly.

The selected visual direction is [Operational Workbench](mockups/direction-operational-workbench.html): a compact desktop workspace with left navigation, a dark context bar, a central planning table and a right-hand evidence pane. Both UX spines win if this reference mock conflicts with them.

## Colors

- `{colors.canvas}` and `{colors.surface}` make the workspace light-only and neutral in v1.
- `{colors.ink}` carries the fixed context bar and primary text; `{colors.primary}` is the one restrained action accent.
- `{colors.success}`, `{colors.warning}` and `{colors.danger}` communicate state only alongside plain-language labels and icons. They never carry meaning alone.
- `{colors.danger-surface}` and `{colors.warning-surface}` may identify high-priority action-list rows, never decorate the general plan table.

Core text on `{colors.canvas}` or `{colors.surface}` meets WCAG 2.2 AA normal-text contrast (at least 4.5:1); control borders and focus states meet the 3:1 UI-component target.

## Typography

Use `{typography.display}` only for surface titles, `{typography.title}` for panels and dialogs, and `{typography.body}` for working text. Use `{typography.label}` for table headers, field labels and state labels; sentence case is preferred over all caps. Numeric quantities, dates and units use `{typography.numeric}` so comparisons are scan-friendly without turning the interface into a console.

## Layout & Spacing

The desktop workspace at 1280px and above uses a three-region frame: 200–224px navigation, flexible central plan workspace, and a 320–360px right evidence pane. The fixed context bar sits above all three regions. `{spacing.gutter}` separates major regions; `{spacing.4}` separates related controls; `{spacing.2}` is reserved for tightly coupled label/value pairs.

At 768–1279px, navigation becomes a compact icon-and-label rail and the evidence pane becomes a dismissible sheet. Below 768px, navigation opens from the top bar, the plan becomes stacked row cards, and the evidence pane opens as a full-height sheet. The core flow must remain usable at 390×844 and 200% zoom without horizontal scrolling.

## Elevation & Depth

Use borders and tonal layering first. `{components.app-shell}` has no floating card effect; `{components.side-pane}` and `{components.dialog}` can use a subtle shadow only when they overlay the plan. Do not use shadows as a status signal.

## Shapes

Corners are deliberately restrained: `{rounded.sm}` for labels, `{rounded.md}` for controls and navigation, `{rounded.lg}` for dialogs and sheets. `{rounded.full}` is limited to compact non-interactive state pills. Avoid oversized rounding, gradients and decorative containers.

## Components

| Component | Visual specification |
|---|---|
| App shell | `{components.app-shell}`; light canvas, white working surfaces, hairline borders. |
| Context bar | `{components.context-bar}`; contains Scenario, selected ISO week and Planning Date in a stable order. |
| Navigation item | `{components.navigation-item}`; active item is a restrained blue-tinted surface, not a strong colored block. |
| Action list item | `{components.action-list-item}`; severity label and icon precede a concise material/quantity/deadline summary. |
| Production row | `{components.production-row}`; dense, aligned numeric columns; Completed rows use `{colors.completed-foreground}` at 4.5:1 or better against their surface and remain readable. |
| Side pane | `{components.side-pane}`; label/value sections with a clear material heading and `{typography.numeric}` values. |
| Button | `{components.button-primary}` for the one primary action in a local context; `{components.button-secondary}` for inspect, cancel and non-destructive actions. |
| Edit production panel | Uses `{components.dialog}` or a right-side sheet; field labels remain visible above inputs. |
| Dialog | Uses `{components.dialog}`; destructive confirmation has a distinct final action and a safe Cancel action. |
| State label | `{components.state-label}`; text plus an icon; no color-only labels. |
| Action list | `{components.app-shell}`; compact vertically ordered list with a visible heading and consistent item spacing. |
| Material result | `{components.side-pane}`; the selected Material heading and numeric evidence use aligned label/value sections. |
| Standard Explanation | `{components.side-pane}`; neutral evidence block, visibly present before and during any optional AI state. |
| Buyer options | `{components.side-pane}`; secondary, text-led choices that never resemble completed system actions. |
| Goods-receipt form | `{components.dialog}`; grouped receipt identity, quantity, date and preview fields with visible labels. |
| Completion preview | `{components.dialog}`; consumption and stock consequences precede its explicit confirmation action. |
| Supplier comparison | `{components.side-pane}`; paired factual columns, never a scorecard or recommendation surface. |
| Reset confirmation | `{components.dialog}`; clear destructive consequence, safe Cancel and separate final confirmation. |

## Do's and Don'ts

| Do | Don't |
|---|---|
| Keep scenario, week and Planning Date persistently visible | Let a calculation appear without its scenario context |
| Put the plan table and calculation evidence ahead of decorative summaries | Replace audit-friendly data with charts or trend cards |
| Use one restrained blue action color | Use a colorful dashboard or gradients |
| Mark urgency with text, icon and color | Use red/amber alone to communicate risk |
| Preserve Completed history as visibly read-only | Hide completed production or present it as current demand |
| Use small functional transitions only | Add decorative animation, confetti or persistent motion |
