# Accessibility Review — ProsjektMelk UX

- **Reviewed:** `DESIGN.md` and `EXPERIENCE.md`
- **Basis:** PRD NFR-5/NFR-6 and the core planning, receipt, completion, reset, and optional-AI flows.
- **Scope:** UX contract review, not implementation or assistive-technology testing.

## Overall verdict

**Adequate, with three medium contract gaps to close before implementation.** The spines make WCAG 2.2 AA an explicit target, retain non-colour status cues, define responsive reflow, keyboard order, focus containment/restoration for dialogs, reduced motion, and live status updates. Those are strong foundations for the assessed core journeys.

The remaining gaps are not visual polish: downstream implementation still needs unambiguous rules for programmatic error association, keyboard semantics for interactive table/list rows, and minimum target sizes. Without those rules, a nominally accessible implementation can easily become keyboard- or touch-incomplete.

## Findings

### Medium

- **[medium] Validation errors lack an explicit programmatic association rule** (`EXPERIENCE.md` — *State Patterns: Calculation blocked / Invalid week-date edit*; *Accessibility Floor*). The contract requires live announcements and says errors do not steal focus, but does not require that each invalid control references its own message (for example, native validation semantics or `aria-describedby`/`aria-errormessage`) or that an error summary links to the first invalid field. Screen-reader users may hear a generic status update but not know which input needs correction.
  **Fix:** Require each invalid field to expose its error text programmatically, set the relevant invalid state, keep focus in the field, and provide an in-panel error summary that links to the first invalid field when more than one error applies.

- **[medium] Interactive row semantics are not explicit** (`EXPERIENCE.md` — *Component Patterns: Action list item / Production row*; *Interaction Primitives*). “Click/tap a row” and “table actions are never hover-only” does not state whether a selected action-list item, production-row action, or mobile stacked row is a native button/link with an accessible name and selected/expanded state. Keyboard navigation can otherwise reach a visual row that is not operable or has no announced selection state.
  **Fix:** Specify native button or link controls for row actions; expose selected state and any pane expansion (`aria-current`, `aria-selected`, or `aria-expanded` as appropriate); give each control a name containing Material and production context; retain semantic table headers on desktop and equivalent label/value structure on mobile cards.

- **[medium] Minimum pointer target dimensions are not specified** (`DESIGN.md` — *Components*; `EXPERIENCE.md` — *Responsive & Platform / Interaction Primitives*). The design constrains compact dense tables but gives no minimum size for row actions, icon navigation, close controls, date controls, or confirm/cancel buttons. The 390×844 requirement makes this especially important.
  **Fix:** Require at least 24×24 CSS px target size and a 44×44 CSS px interactive hit area (or sufficient spacing) for touch-accessible controls; preserve a visible text label for destructive and posting actions.

### Low

- **[low] The “Completed rows are muted” rule needs a contrast guard** (`DESIGN.md` — *Components: Production row*). “Muted” is not tokenized or bounded, risking a low-contrast historical row despite the general contrast statement.
  **Fix:** Name the foreground/background token pair for Completed rows and require the normal-text 4.5:1 threshold for their visible values.

- **[low] Live-region urgency is left to implementer judgment** (`EXPERIENCE.md` — *Accessibility Floor*). “Appropriate polite or assertive” is directionally correct but not mapped to outcomes. A receipt post, destructive reset completion, and a validation error have different urgency.
  **Fix:** Specify assertive announcements for blocking validation/post failures; polite announcements for recalculation, successful posts, reset completion, and AI availability; never announce loading skeleton changes.

## Confirmed strengths

- English visible labels, status text/icon in addition to colour, and the specified 4.5:1 text / 3:1 UI contrast targets directly support PRD NFR-5.
- Keyboard order, visible focus, dialog focus trapping/restoration, and `Esc` cancellation are defined for the primary workflow.
- The desktop table is explicitly transformed into labelled mobile cards; the 390×844 and 200% zoom no-horizontal-scroll requirement is retained.
- Standard Explanation remains available throughout optional-AI states; provider failures do not hide the deterministic decision basis.
- Receipt, completion, allocation conflict, and reset behaviours preserve confirmation/cancel paths and avoid automatic operational actions.

## Suggested verification after implementation

1. Keyboard-only walkthrough for all six Key Flows, including side panes, dialogs, and recovery/reset.
2. Screen-reader walkthrough of a multi-error plan edit, receipt date rejection, allocation conflict, successful reset, and stale AI result.
3. Browser zoom at 200% and responsive checks at 1280×720 and 390×844 for every core control and confirmation action.
4. Automated contrast checks for default, focus, warning, danger, and Completed-row token combinations.
