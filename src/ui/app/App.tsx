import { useEffect, useRef, useState } from 'react';
import { createLocalStorage } from '../../adapters/browser-storage/local-storage';
import { initialize, resetDemoData, selectScenario, type AppState } from '../../application/scenario-state';
import { calculateWeeklyAssessment } from '../../application/weekly-assessment';
import type { MaterialAssessment } from '../../domain/mrp/types';
import { scenarioIds } from '../../domain/types/demo';
import type { StoragePort } from '../../ports/storage';

const unavailableStorage: StoragePort = {
  load: () => ({ kind: 'unusable', reason: 'Local demo data cannot be read.' }),
  save: () => ({ ok: false, reason: 'Local demo data could not be saved. Check browser storage and try again.' }),
};
const browserStorage = (() => {
  try { return createLocalStorage(window.localStorage); } catch { return unavailableStorage; }
})();

export function App({ storage = browserStorage }: { storage?: StoragePort } = {}): React.JSX.Element {
  const [state, setState] = useState<AppState>(() => initialize(storage));
  const [confirming, setConfirming] = useState(false);
  const resetButton = useRef<HTMLButtonElement>(null);
  const closeDialog = () => {
    setConfirming(false);
    queueMicrotask(() => resetButton.current?.focus());
  };
  const reset = () => {
    setState((current) => resetDemoData(current, storage));
    closeDialog();
  };

  if (state.kind === 'recovery') {
    return <main className="recovery"><div inert={confirming}><h1>ProsjektMelk</h1><p role="alert">{state.message}</p><button ref={resetButton} onClick={() => setConfirming(true)}>Reset demo data</button></div>{confirming && <ResetDialog onCancel={closeDialog} onConfirm={reset} />}</main>;
  }

  const scenario = state.root.scenarios[state.root.activeScenarioId];
  const assessment = calculateWeeklyAssessment(scenario);
  return <main>
    <div inert={confirming}>
    <header className="context"><p><strong>Demo Scenario:</strong> {scenario.name} ({scenario.id})</p><p><strong>ISO week:</strong> {scenario.isoWeek}</p><p><strong>Planning Date:</strong> {scenario.planningDate}</p><p>Current-state demo</p></header>
    <section className="shell"><nav aria-label="Primary"><strong>Plan &amp; Alerts</strong></nav><section><h1>Operational Workbench</h1><label htmlFor="scenario">Demo Scenario</label><select id="scenario" value={scenario.id} onChange={(event) => setState((current) => selectScenario(current, storage, event.target.value))}>{scenarioIds.map((id) => <option key={id} value={id}>{state.root.scenarios[id].name}</option>)}</select><h2>Weekly Production Plan</h2><table><thead><tr><th>Product</th><th>Production date</th><th>Planned cups</th><th>Status</th></tr></thead><tbody>{scenario.plans.map((plan) => <tr key={plan.id}><td>{plan.product}</td><td>{plan.productionDate}</td><td>{plan.quantity}</td><td>Outstanding</td></tr>)}</tbody></table><WeeklyAssessment materials={assessment.materials} scenarioName={scenario.name} /><section className="settings"><h2>Demo settings</h2><button ref={resetButton} onClick={() => setConfirming(true)}>Reset demo data</button></section></section></section>
    <p role="status" aria-live="polite">{state.notice}</p></div>{confirming && <ResetDialog onCancel={closeDialog} onConfirm={reset} />}
  </main>;
}

function WeeklyAssessment({ materials, scenarioName }: { materials: MaterialAssessment[]; scenarioName: string }): React.JSX.Element {
  return <section className="assessment" aria-labelledby="assessment-title"><h2 id="assessment-title">Weekly material assessment</h2><p className="sr-only" aria-live="polite">Weekly material assessment updated for {scenarioName}.</p>{materials.map((material) => <article className="material-assessment" key={material.materialId}><h3>{material.material}</h3><dl className="assessment-summary"><div><dt>Recommended Order Quantity</dt><dd>{material.recommendedOrderQuantity ? `${material.recommendedOrderQuantity} ${material.unit}` : 'No purchase recommendation'}</dd></div><div><dt>State</dt><dd>{stateLabel(material)}</dd></div><div><dt>Latest Safe Order Date</dt><dd>{material.latestSafeOrderDate ?? (material.urgency === 'deadline-unavailable' ? 'Deadline unavailable' : 'Not applicable')}</dd></div></dl><table className="assessment-trace"><caption>Calculation trace for {material.material}</caption><thead><tr><th>Production Date</th><th>Gross Need</th><th>Allocated Quantity</th><th>Available Quantity</th><th>Net Need</th></tr></thead><tbody>{material.rows.map((row) => <><tr key={row.planId}><td data-label="Production Date">{row.productionDate}</td><td data-label="Gross Need">{row.grossNeed === undefined ? 'Calculation blocked' : `${row.grossNeed} ${material.unit}`}</td><td data-label="Allocated Quantity">{row.allocatedQuantity === undefined ? 'Calculation blocked' : `${row.allocatedQuantity} ${material.unit}`}</td><td data-label="Available Quantity">{row.availableQuantity === undefined ? 'Calculation blocked' : `${row.availableQuantity} ${material.unit}`}</td><td data-label="Net Need">{row.netNeed === undefined ? 'Calculation blocked' : `${row.netNeed} ${material.unit}`}</td></tr>{row.diagnostics.length > 0 && <tr className="row-diagnostics" key={`${row.planId}-diagnostics`}><td colSpan={5}><ul>{row.diagnostics.map((message) => <li key={message}>{message}</li>)}</ul></td></tr>}</>)}</tbody></table>{material.diagnostics.length > 0 && <ul className="diagnostics">{[...new Set(material.diagnostics)].map((message) => <li key={message}>{message}</li>)}</ul>}</article>)}</section>;
}

function stateLabel(material: MaterialAssessment): string {
  if (material.urgency === 'no-shortage') return 'No purchase recommendation';
  if (material.urgency === 'order-today') return 'Order today';
  if (material.urgency === 'overdue') return `Overdue by ${material.overdueDays} calendar days`;
  if (material.urgency === 'deadline-unavailable') return 'Deadline unavailable';
  if (material.urgency === 'calculation-blocked') return 'Calculation blocked';
  return 'Order scheduled';
}

function ResetDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }): React.JSX.Element {
  const dialog = useRef<HTMLElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    confirm.current?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCancel(); return; }
      if (event.key !== 'Tab') return;
      const focusable = dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', trap);
    return () => window.removeEventListener('keydown', trap);
  }, [onCancel]);
  return <div className="backdrop"><section ref={dialog} className="dialog" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Reset demo data?</h2><p>This restores all fictional plans, scenario state, and Delivery Records to the baseline.</p><button onClick={onCancel}>Cancel</button><button ref={confirm} onClick={onConfirm}>Confirm reset demo data</button></section></div>;
}
