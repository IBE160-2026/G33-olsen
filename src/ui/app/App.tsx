import { useEffect, useRef, useState } from 'react';
import { createLocalStorage } from '../../adapters/browser-storage/local-storage';
import { initialize, resetDemoData, selectScenario, type AppState } from '../../application/scenario-state';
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
  return <main>
    <div inert={confirming}>
    <header className="context"><p><strong>Demo Scenario:</strong> {scenario.name} ({scenario.id})</p><p><strong>ISO week:</strong> {scenario.isoWeek}</p><p><strong>Planning Date:</strong> {scenario.planningDate}</p><p>Current-state demo</p></header>
    <section className="shell"><nav aria-label="Primary"><strong>Plan &amp; Alerts</strong></nav><section><h1>Operational Workbench</h1><label htmlFor="scenario">Demo Scenario</label><select id="scenario" value={scenario.id} onChange={(event) => setState((current) => selectScenario(current, storage, event.target.value))}>{scenarioIds.map((id) => <option key={id} value={id}>{state.root.scenarios[id].name}</option>)}</select><h2>Weekly Production Plan</h2><p>Planning and material assessment will appear here in the next story. This shell does not create orders or calculate results.</p><table><thead><tr><th>Product</th><th>Production date</th><th>Planned cups</th><th>Status</th></tr></thead><tbody>{scenario.plans.map((plan) => <tr key={plan.id}><td>{plan.product}</td><td>{plan.productionDate}</td><td>{plan.quantity}</td><td>Outstanding</td></tr>)}</tbody></table><section className="settings"><h2>Demo settings</h2><button ref={resetButton} onClick={() => setConfirming(true)}>Reset demo data</button></section></section></section>
    <p role="status" aria-live="polite">{state.notice}</p></div>{confirming && <ResetDialog onCancel={closeDialog} onConfirm={reset} />}
  </main>;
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
