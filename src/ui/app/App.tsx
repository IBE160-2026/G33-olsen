import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { createLocalStorage } from '../../adapters/browser-storage/local-storage';
import { captureEditContext, initialize, resetDemoData, selectScenario, postGoodsReceipt, postCompletion, updateOutstandingPlan, validateProductionEdit, weeklyPlans,
  type AppState, type EditContext, type EditRejection, type PlanEditCommand, type ReceiptCommand, type CompletionCommand } from '../../application/scenario-state';
import { calculateWeeklyAssessment, explainWeeklyMaterial } from '../../application/weekly-assessment';
import { previewCompletion } from '../../domain/mrp/completion-preview';
import { previewReceipt, type ReceiptInput, type ReceiptField } from '../../domain/mrp/receipt-preview';
import type { DeliveryRecord, Scenario } from '../../domain/types/demo';
import { assessSupplierRisk } from '../../domain/supplier-history/risk';
import { deliveryDelay, summarizeDeliveryHistory } from '../../domain/supplier-history/summary';
import type { MaterialAssessment } from '../../domain/mrp/types';
import { scenarioIds, type ProductionPlan } from '../../domain/types/demo';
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
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [completion, setCompletion] = useState<{ planId: string; context: string }>();
  const completionButton = useRef<HTMLButtonElement | null>(null);
  const historyControls = useRef(new Map<string, HTMLElement>());
  const focusHistory = useRef<string | undefined>(undefined);
  useEffect(() => { if (focusHistory.current) { historyControls.current.get(focusHistory.current)?.focus(); focusHistory.current = undefined; } }, [state]);
  const closeCompletion = () => { setCompletion(undefined); restoreFocus(completionButton.current); };
  const receiptButton = useRef<HTMLButtonElement>(null);
  const closeReceipt = () => { setReceiptOpen(false); restoreFocus(receiptButton.current); };
  const [selectedMaterial, setSelectedMaterial] = useState<string>();
  const [narrow, setNarrow] = useState(() => window.innerWidth < 1280);
  const materialButton = useRef<HTMLButtonElement | null>(null);
  const returnDetailFocus = useRef(false);
  const restoreFocus = (target: HTMLElement | null) => {
    queueMicrotask(() => (target?.isConnected ? target : document.getElementById('scenario'))?.focus());
  };
  useEffect(() => {
    const resize = () => {
      returnDetailFocus.current = window.innerWidth >= 1280 && Boolean(document.activeElement?.closest('[role=dialog] .material-detail'));
      setNarrow(window.innerWidth < 1280);
    };
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  const closeMaterial = () => { setSelectedMaterial(undefined); restoreFocus(materialButton.current); };
  const [editor, setEditor] = useState<{ context: EditContext; plan: ProductionPlan; commandId: string }>();
  useEffect(() => {
    if (narrow && (editor || confirming)) setSelectedMaterial(undefined);
    if (!narrow && returnDetailFocus.current) {
      returnDetailFocus.current = false;
      document.querySelector<HTMLButtonElement>('.detail-pane .material-detail button')?.focus();
    }
  }, [narrow, editor, confirming]);
  const editButton = useRef<HTMLButtonElement | null>(null);
  const closeEditor = () => {
    setEditor(undefined);
    restoreFocus(editButton.current);
  };
  const resetButton = useRef<HTMLButtonElement>(null);
  const closeDialog = () => {
    setConfirming(false);
    restoreFocus(resetButton.current);
  };
  const reset = () => {
    setState(resetDemoData(state, storage));
    setSelectedMaterial(undefined);
    closeDialog();
  };

  if (state.kind === 'recovery') {
    return <main className="recovery"><div inert={confirming}><h1>ProsjektMelk</h1><p role="alert">{state.message}</p><button ref={resetButton} onClick={() => setConfirming(true)}>Reset demo data</button></div>{confirming && <ResetDialog onCancel={closeDialog} onConfirm={reset} />}</main>;
  }

  const scenario = state.root.scenarios[state.root.activeScenarioId];
  const receipts = (state.root.goodsReceipts ?? []).filter((item) => item.scenarioId === scenario.id);
  const assessment = calculateWeeklyAssessment(scenario);
  const selected = assessment.materials.find((material) => material.materialId === selectedMaterial);
  const selectMaterial = (material: MaterialAssessment, button: HTMLButtonElement) => { materialButton.current = button; setSelectedMaterial(material.materialId); };
  function saveEdit(command: PlanEditCommand): EditRejection | undefined {
    if (state.kind !== 'ready') return { kind: 'stale-context' };
    const result = updateOutstandingPlan(state.root, storage, command);
    if ('receipt' in result) {
      const notice = result.kind === 'committed'
        ? `Production plan saved. Weekly material assessment updated to revision ${result.receipt.committedRevision}.`
        : 'This edit was already saved.';
      setState({ kind: 'ready', root: result.root, notice });
      closeEditor();
      return;
    }
    return result;
  }
  return <main>
    <div inert={confirming || receiptOpen || Boolean(completion) || Boolean(editor) || Boolean(selected && narrow && !confirming && !editor)}>
      <header className="context"><p><strong>Demo Scenario:</strong> {scenario.name} ({scenario.id})</p><p><strong>ISO week:</strong> {scenario.isoWeek}</p><p><strong>Planning Date:</strong> {scenario.planningDate}</p><p>Current-state demo</p></header>
      <section className="shell">
        <nav aria-label="Primary"><strong>Plan &amp; Alerts</strong><p><a href="#stock-movements">Stock Movements</a></p></nav>
        <section>
          <h1>Operational Workbench</h1>
          <label htmlFor="scenario">Demo Scenario</label>
          <select id="scenario" value={scenario.id} onChange={(event) => { setCompletion(undefined); setSelectedMaterial(undefined); setState(selectScenario(state, storage, event.target.value)); }}>
            {scenarioIds.map((id) => <option key={id} value={id}>{state.root.scenarios[id].name}</option>)}
          </select>
          <ActionList materials={assessment.materials} selectedId={selectedMaterial} onSelect={selectMaterial} />
          <h2>Weekly Production Plan</h2>
          <table className="production-plan" aria-label="Weekly Production Plan">
            <thead><tr><th>Product</th><th>Production date</th><th>Planned cups</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{weeklyPlans(scenario).map((plan) => <tr key={plan.id}>
              <td data-label="Product">{plan.product}</td><td data-label="Production date">{plan.productionDate}</td>
              <td data-label="Planned cups">{plan.quantity}</td><td data-label="Status">{plan.status === 'completed' ? 'Completed' : 'Outstanding'}</td>
              <td>{plan.status === 'completed' && <details><summary ref={(element) => { if (element) historyControls.current.set(plan.id, element); else historyControls.current.delete(plan.id); }}>Consumption history</summary>{(state.root.completions ?? []).filter((record) => record.scenarioId === scenario.id && record.planId === plan.id).map((record) => <div key={record.commandId}><p>{record.quantity} cups · {record.productionDate}</p><ul>{record.reviewed.materials.map((material) => <li key={material.id}>{material.name}: {material.consumption} {material.unit}</li>)}</ul></div>)}</details>}{plan.status === 'outstanding' && <button type="button" aria-haspopup="dialog"
                aria-label={`Edit plan for ${plan.product} on ${plan.productionDate}`}
                onClick={(event) => {
                  editButton.current = event.currentTarget;
                  setEditor({ context: captureEditContext(state.root, plan.id), plan, commandId: crypto.randomUUID() });
                }}>Edit plan</button>}{plan.status === 'outstanding' && <button type="button" aria-haspopup="dialog" aria-label={`Preview completion for ${plan.product} on ${plan.productionDate}, row ${plan.id}`} onClick={(event) => {
                  completionButton.current = event.currentTarget;
                  setSelectedMaterial(undefined);
                  setCompletion({ planId: plan.id, context: JSON.stringify([state.root.epoch, scenario]) });
                }}>Preview completion</button>}</td>
            </tr>)}</tbody>
          </table>
          <WeeklyAssessment materials={assessment.materials} scenarioName={scenario.name} selectedId={selectedMaterial} onSelect={selectMaterial} />
          <section id="stock-movements"><h2>Stock Movements</h2>{receipts.length === 0 ? <p>No receipt records for this scenario yet.</p> : <ul>{receipts.map((receipt) => <li key={receipt.input.receiptId}>{receipt.input.receiptId} — {scenario.materials.find((material) => material.id === receipt.input.materialId)?.name ?? receipt.input.materialId}: {receipt.accepted} {receipt.input.unit} accepted on {receipt.input.receiptDate}</li>)}</ul>}<button ref={receiptButton} type="button" aria-haspopup="dialog" onClick={() => { setSelectedMaterial(undefined); setReceiptOpen(true); }}>Record goods receipt</button></section><section className="settings"><h2>Demo settings</h2><button ref={resetButton} onClick={() => setConfirming(true)}>Reset demo data</button></section>
        </section>
        {!narrow && <aside className="detail-pane" aria-label="Material detail">{selected ? <MaterialDetail material={selected} records={state.root.deliveryRecords} explanation={explainWeeklyMaterial(scenario, selected, state.root.deliveryRecords)} onClose={closeMaterial} /> : <p>Select a material to inspect its calculation basis.</p>}</aside>}
      </section>
    </div>
    <p role="status" aria-live="polite">{state.notice}{selected ? ` Material detail updated for ${selected.material}.` : ""}</p>
    {selected && narrow && !confirming && !editor && <Dialog titleId="detail-title" onCancel={closeMaterial}><MaterialDetail material={selected} records={state.root.deliveryRecords} explanation={explainWeeklyMaterial(scenario, selected, state.root.deliveryRecords)} onClose={closeMaterial} /></Dialog>}
    {confirming && <ResetDialog onCancel={closeDialog} onConfirm={reset} />}
    {completion && <CompletionDialog scenario={scenario} epoch={state.root.epoch ?? 'initial'} planId={completion.planId} stale={completion.context !== JSON.stringify([state.root.epoch, scenario])} onCancel={closeCompletion} onPost={(command) => {
      const outcome = postCompletion(state.root, storage, command);
      if ('completion' in outcome) { focusHistory.current = outcome.completion.planId; setCompletion(undefined); setState({ kind: 'ready', root: outcome.root, notice: 'Production completed. Physical stock and weekly assessment updated.' }); return undefined; }
      return outcome.message;
    }} />}
    {editor && <PlanEditor {...editor} onCancel={closeEditor} onSave={saveEdit} />}
    {receiptOpen && <ReceiptDialog scenario={scenario} epoch={state.root.epoch ?? 'initial'} onCancel={closeReceipt} onPost={(command) => {
      const outcome = postGoodsReceipt(state.root, storage, command);
      if ('receipt' in outcome) { setState({ kind: 'ready', root: outcome.root, notice: `Receipt ${outcome.receipt.input.receiptId} posted. Weekly material assessment updated.` }); closeReceipt(); return undefined; }
      return outcome.message;
    }} />}
  </main>;
}

const rejectionMessages = {
  'invalid-command': 'The edit could not be identified. Close the editor and open it again.',
  'stale-context': 'The planning context changed. Reopen the row to edit its current plan.',
  'id-conflict': 'This edit ID was already used for a different change. Reopen the row to start a new edit.',
  'stale-revision': 'The production plan changed. Reopen the row to edit its current values.',
  'invalid-row': 'This production row could not be identified in the selected week.',
  'completed-row': 'Completed production is read-only.',
};

function PlanEditor({ plan, context, commandId, onSave, onCancel }: {
  plan: ProductionPlan; context: EditContext; commandId: string;
  onSave: (command: PlanEditCommand) => EditRejection | undefined; onCancel: () => void;
}): React.JSX.Element {
  const [quantity, setQuantity] = useState(plan.quantity);
  const [productionDate, setProductionDate] = useState(plan.productionDate);
  const [rejection, setRejection] = useState<EditRejection>();
  const validation = rejection?.kind === 'invalid-fields' && validateProductionEdit(quantity, productionDate, context.isoWeek, plan.product);
  const errors = validation && 'errors' in validation ? validation.errors : [];
  const quantityError = errors.find((error) => error.field === 'quantity');
  const dateError = errors.find((error) => error.field === 'productionDate');
  const message = rejection?.kind === 'save-failed' ? rejection.message
    : rejection && rejection.kind !== 'invalid-fields' ? rejectionMessages[rejection.kind] : undefined;
  return <Dialog titleId="edit-title" onCancel={onCancel}>
    <h2 id="edit-title">Edit production plan</h2>
    <p>{plan.product} · {context.isoWeek}</p>
    <form noValidate onSubmit={(event) => {
      event.preventDefault();
      setRejection(onSave({ ...context, commandId, quantity, productionDate }));
    }}>
      {(message || errors.length > 1) && <div className="edit-feedback" role="alert">
        {message ?? <>
          <p>Correct these fields to save the plan.</p>
          <ul>{errors.map((error) => <li key={error.field}><a href={`#edit-${error.field}`} onClick={(event) => {
            event.preventDefault();
            document.getElementById(`edit-${error.field}`)?.focus();
          }}>{error.field === 'quantity' ? 'Planned cups' : 'Production date'} — {error.message}</a></li>)}</ul>
        </>}
      </div>}
      <label htmlFor="edit-quantity">Planned cups</label>
      <input id="edit-quantity" inputMode="numeric" data-initial-focus value={quantity} onChange={(event) => setQuantity(event.target.value)}
        aria-invalid={Boolean(quantityError)} aria-describedby={quantityError && 'quantity-error'} />
      {quantityError && <p className="field-error" role={errors.length === 1 ? 'alert' : undefined} id="quantity-error">{quantityError.message}</p>}
      <label htmlFor="edit-productionDate">Production date</label>
      <input id="edit-productionDate" type="date" value={productionDate} onChange={(event) => setProductionDate(event.target.value)}
        aria-invalid={Boolean(dateError)} aria-describedby={dateError && 'date-error'} />
      {dateError && <p className="field-error" role={errors.length === 1 ? 'alert' : undefined} id="date-error">{dateError.message}</p>}
      <div className="dialog-actions"><button type="submit">Save</button><button type="button" onClick={onCancel}>Cancel</button></div>
    </form>
  </Dialog>;
}

function WeeklyAssessment({ materials, scenarioName, selectedId, onSelect }: { materials: MaterialAssessment[]; scenarioName: string; selectedId?: string; onSelect: (material: MaterialAssessment, button: HTMLButtonElement) => void }): React.JSX.Element {
  return <section className="assessment" aria-labelledby="assessment-title"><h2 id="assessment-title">Weekly material assessment</h2><p className="sr-only" aria-live="polite">Weekly material assessment updated for {scenarioName}.</p>{materials.map((material) => <article className="material-assessment" key={material.materialId}><h3><button type="button" aria-pressed={selectedId === material.materialId} aria-label={`Inspect ${material.material}, production ${material.rows.map((row) => row.productionDate).join(", ")}`} onClick={(event) => onSelect(material, event.currentTarget)}>{material.material}</button></h3><dl className="assessment-summary"><div><dt>Recommended Order Quantity</dt><dd>{material.recommendedOrderQuantity ? `${material.recommendedOrderQuantity} ${material.unit}` : material.urgency === 'calculation-blocked' ? 'Calculation blocked' : 'No purchase recommendation'}</dd></div><div><dt>State</dt><dd>{stateLabel(material)}</dd></div><div><dt>Latest Safe Order Date</dt><dd>{material.latestSafeOrderDate ?? (material.urgency === 'deadline-unavailable' ? 'Deadline unavailable' : 'Not applicable')}</dd></div></dl><table className="assessment-trace"><caption>Calculation trace for {material.material}</caption><thead><tr><th>Production Date</th><th>Gross Need</th><th>Allocated Quantity</th><th>Available Quantity</th><th>Net Need</th></tr></thead><tbody>{material.rows.map((row) => <Fragment key={row.planId}><tr><td data-label="Production Date">{row.productionDate}</td><td data-label="Gross Need">{row.grossNeed === undefined ? 'Calculation blocked' : `${row.grossNeed} ${material.unit}`}</td><td data-label="Allocated Quantity">{row.allocatedQuantity === undefined ? 'Calculation blocked' : `${row.allocatedQuantity} ${material.unit}`}</td><td data-label="Available Quantity">{row.availableQuantity === undefined ? 'Calculation blocked' : `${row.availableQuantity} ${material.unit}`}</td><td data-label="Net Need">{row.netNeed === undefined ? 'Calculation blocked' : `${row.netNeed} ${material.unit}`}</td></tr>{row.diagnostics.length > 0 && <tr className="row-diagnostics" key={`${row.planId}-diagnostics`}><td colSpan={5}><ul>{row.diagnostics.map((message) => <li key={message}>{message}</li>)}</ul></td></tr>}</Fragment>)}</tbody></table>{material.diagnostics.length > 0 && <ul className="diagnostics">{[...new Set(material.diagnostics)].map((message) => <li key={message}>{message}</li>)}</ul>}</article>)}</section>;
}

function stateLabel(material: MaterialAssessment): string {
  if (material.urgency === 'no-shortage') return 'No purchase recommendation';
  if (material.urgency === 'order-soon') return 'Order soon';
  if (material.urgency === 'order-today') return 'Order today';
  if (material.urgency === 'overdue') return `Overdue by ${material.overdueDays} calendar days`;
  if (material.urgency === 'deadline-unavailable') return 'Deadline unavailable';
  if (material.urgency === 'calculation-blocked') return 'Calculation blocked';
  return 'Order scheduled';
}

const actionOrder: Record<string, number> = { overdue: 0, 'order-today': 1, 'order-soon': 2, 'deadline-unavailable': 3, 'calculation-blocked': 4 };
function ActionList({ materials, selectedId, onSelect }: { materials: MaterialAssessment[]; selectedId?: string; onSelect: (material: MaterialAssessment, button: HTMLButtonElement) => void }): React.JSX.Element {
  const actions = materials.filter((material) => material.urgency in actionOrder).sort((a, b) => actionOrder[a.urgency] - actionOrder[b.urgency]);
  const groups = ['overdue', 'order-today', 'order-soon', 'deadline-unavailable', 'calculation-blocked'];
  const groupTitles: Record<string, string> = { overdue: 'Overdue', 'order-today': 'Order today', 'order-soon': 'Order soon', 'deadline-unavailable': 'Deadline unavailable', 'calculation-blocked': 'Calculation blocked' };
  return <section aria-labelledby="actions-title"><h2 id="actions-title">Action list</h2>{actions.length === 0 ? <p>No materials need attention.</p> : groups.map((group) => {
    const items = actions.filter((material) => material.urgency === group);
    return items.length === 0 ? null : <section key={group}><h3>{groupTitles[group]}</h3><ul className="action-list">{items.map((material) => <li key={material.materialId}><button type="button" aria-pressed={selectedId === material.materialId} onClick={(event) => onSelect(material, event.currentTarget)}><span aria-hidden="true">⚠ </span><strong>{stateLabel(material)} — {material.material}</strong><br />{material.recommendedOrderQuantity ? `${material.recommendedOrderQuantity} ${material.unit}` : material.diagnostics[0] ?? 'Calculation blocked'} · Production: {material.rows.filter((row) => row.netNeed !== '0').map((row) => `${row.product} ${row.productionDate}`).join(', ')}</button></li>)}</ul></section>;
  })}</section>;
}

function MaterialDetail({ material, records, explanation, onClose }: { material: MaterialAssessment; records: DeliveryRecord[]; explanation: ReturnType<typeof explainWeeklyMaterial>; onClose: () => void }): React.JSX.Element {
  const quantity = (value?: string) => value === undefined ? 'Unavailable' : `${value} ${material.unit}`;
  const { risk, diagnostic: riskDiagnostic } = assessSupplierRisk(material, records);
  const history = material.supplier ? summarizeDeliveryHistory(records, material.supplier, material.material, material.leadTimeDays) : undefined;
  return <div className="material-detail"><h2 id="detail-title">Material detail: {material.material}</h2><button data-initial-focus onClick={onClose}>Close detail</button>
    <p><span aria-hidden="true">● </span>{stateLabel(material)}</p>
    <section className="standard-explanation" aria-label="Standard explanation" aria-live="polite" aria-atomic="true"><h3>Standard explanation</h3>{explanation.sentences.map((sentence, index) => <p key={index}>{sentence}</p>)}{explanation.options.length > 0 && <><h4>Buyer options</h4><ol>{explanation.options.map((option) => <li key={option}>{option}</li>)}</ol></>}</section>
    <h3>Weekly material aggregate</h3><dl>
      <div><dt>On-hand Inventory</dt><dd>{quantity(material.onHandInventory)}</dd></div>
      <div><dt>Supplier</dt><dd>{material.supplier ?? 'Unavailable'}</dd></div>
      <div><dt>Fixed Lead Time</dt><dd>{material.leadTimeDays === undefined ? 'Unavailable' : `${material.leadTimeDays} calendar days`}</dd></div>
      <div><dt>Recommended Order Quantity</dt><dd>{material.recommendedOrderQuantity ? quantity(material.recommendedOrderQuantity) : material.urgency === 'calculation-blocked' ? 'Calculation blocked' : 'No purchase recommendation'}</dd></div>
      <div><dt>Latest Safe Order Date</dt><dd>{material.latestSafeOrderDate ?? (material.urgency === 'no-shortage' ? 'Not applicable' : 'Unavailable')}</dd></div>
    </dl>
    {(risk || riskDiagnostic) && <section aria-label="Historical supplier risk"><h3>Historical supplier risk</h3>{risk && <p>Historical evidence: greatest recorded delay {risk.greatestDelay} calendar days. Latest safe order date {material.latestSafeOrderDate} plus this delay is {risk.comparisonDate}; production is {risk.basis.productionDate}. {risk.code === 'repeat-delay-could-reach-or-miss' ? 'A repeat delay could reach or miss the production date.' : 'This is historical supplier risk and does not change the calculated quantity or deadline.'}</p>}{riskDiagnostic && <p>{riskDiagnostic}</p>}</section>}
    <section className="supplier-history" aria-labelledby="history-title"><h3 id="history-title">Supplier delivery history</h3>
      <p>Historical evidence for {material.supplier ?? 'unavailable supplier'} and {material.material}; separate from current stock and deadlines.</p>
      {!history || history.validCount === 0 ? <p>No valid delivery history</p> : <dl>
        <div><dt>Valid deliveries</dt><dd>{history.validCount}</dd></div>
        <div><dt>Average actual lead time</dt><dd>{history.averageLeadTime} calendar days</dd></div>
        <div><dt>Late deliveries</dt><dd>{history.lateCount ?? 'Unavailable'}</dd></div>
        <div><dt>Greatest delay</dt><dd>{history.greatestDelay === undefined ? 'Unavailable' : `${history.greatestDelay} calendar days`}</dd></div>
      </dl>}
      {history?.diagnostic && <p>{history.diagnostic}</p>}
      {history && history.classified.length > 0 && <><h4>Delivery records</h4><ul>{history.classified.map(({ record, status }) => <li key={record.id}><strong>{record.id}</strong> — {status}<br />Order Sent Date: {record.orderSentDate || 'Unknown'}; Confirmed Delivery Date: {record.confirmedDeliveryDate || 'Not supplied'}; Actual Receipt Date: {record.actualReceiptDate || 'Unknown'}</li>)}</ul></>}
    </section>
    {material.material === 'Yogurt lid' && <SupplierComparison material={material} records={records} />}
    <h3>Sequential production rows</h3>{material.rows.map((row) => <section className="detail-row" key={row.planId}><h4>{row.product} · {row.productionDate}</h4><dl>
      <div><dt>Product</dt><dd>{row.product}</dd></div><div><dt>Production date</dt><dd>{row.productionDate}</dd></div>
      <div><dt>Planned quantity</dt><dd>{row.productionQuantity ? `${row.productionQuantity} cups` : 'Unavailable'}</dd></div>
      <div><dt>BOM quantity per cup</dt><dd>{quantity(material.bomQuantity)}</dd></div>
      <div><dt>Gross Need</dt><dd>{quantity(row.grossNeed)}</dd></div><div><dt>Available Quantity before allocation</dt><dd>{quantity(row.availableQuantity)}</dd></div><div><dt>Allocated Quantity</dt><dd>{quantity(row.allocatedQuantity)}</dd></div><div><dt>Net Need</dt><dd>{quantity(row.netNeed)}</dd></div>
    </dl></section>)}
    {material.diagnostics.length > 0 && <ul className="diagnostics">{[...new Set(material.diagnostics)].map((message) => <li key={message}>{message}</li>)}</ul>}
  </div>;
}

function SupplierComparison({ material, records }: { material: MaterialAssessment; records: DeliveryRecord[] }): React.JSX.Element {
  const suppliers = [{ name: 'DairyPack AS', baselineLeadTime: 3 }, { name: 'PackForm AS', baselineLeadTime: 4 }];
  return <details className="supplier-comparison"><summary>Compare Yogurt lid suppliers</summary>
    <p>Descriptive evidence only. This comparison does not select a supplier or change material calculations.</p>
    <div className="supplier-comparison-grid">{suppliers.map(({ name, baselineLeadTime }) => {
      const configured = material.supplier?.trim() === name;
      const leadTime = configured ? material.leadTimeDays : baselineLeadTime;
      const validLeadTime = typeof leadTime === 'number' && Number.isSafeInteger(leadTime) && leadTime >= 0;
      const history = summarizeDeliveryHistory(records, name, 'Yogurt lid', leadTime);
      const excluded = history.classified.length - history.validCount;
      return <section key={name} aria-label={`${name} comparison`}><h4>{name}</h4>
        <p>{configured ? 'Configured scenario supplier' : 'Alternative supplier'}</p>
        <p>Fixed Lead Time: {validLeadTime ? `${leadTime} calendar days${configured ? '' : ' (baseline)'}` : 'Unavailable'}</p>
        {history.validCount === 0 ? <p>No valid delivery history</p> : <dl>
          <div><dt>Valid deliveries</dt><dd>{history.validCount}</dd></div>
          <div><dt>Average actual lead time</dt><dd>{history.averageLeadTime} calendar days</dd></div>
          <div><dt>Late deliveries</dt><dd>{history.lateCount ?? 'Unavailable'}</dd></div>
          <div><dt>Greatest delay</dt><dd>{history.greatestDelay === undefined ? 'Unavailable' : `${history.greatestDelay} calendar days`}</dd></div>
        </dl>}
        {excluded > 0 && <p>{excluded} incomplete or invalid delivery {excluded === 1 ? 'record is' : 'records are'} excluded from statistics.</p>}
        {history.diagnostic && <p>{history.diagnostic}</p>}
        {history.classified.length > 0 && <ul>{history.classified.map((item) => {
          const { record, status } = item;
          const delay = status === 'Valid delivery record' ? deliveryDelay(record, item.actualLeadTime, leadTime) : undefined;
          return <li key={record.id}>{record.id}: {status}; order {record.orderSentDate || 'Unknown'}, confirmed {record.confirmedDeliveryDate || 'Not supplied'}, received {record.actualReceiptDate || 'Unknown'}{status === 'Valid delivery record' && `; actual lead time ${item.actualLeadTime} calendar days; ${delay === undefined ? 'lateness unavailable' : delay === 0 ? 'on time or early' : `${delay} calendar ${delay === 1 ? 'day' : 'days'} late`}`}</li>;
        })}</ul>}
      </section>;
    })}</div>
  </details>;
}


function CompletionDialog({ scenario, epoch, planId, stale, onCancel, onPost }: { scenario: Scenario; epoch: string; planId: string; stale: boolean; onCancel: () => void; onPost: (command: CompletionCommand) => string | undefined }): React.JSX.Element {
  const [acknowledged, setAcknowledged] = useState(false);
  const [postError, setPostError] = useState<string>();
  const commandId = useRef(crypto.randomUUID());
  const busy = useRef(false);
  const plan = scenario.plans.find((item) => item.id === planId);
  const result = previewCompletion({ selectedIsoWeek: scenario.isoWeek, planningDate: scenario.planningDate, plans: scenario.plans, materials: scenario.materials.map((material) => ({ ...material, bomUnit: material.unit })) }, planId);
  return <Dialog titleId="completion-title" onCancel={onCancel}>
    <h2 id="completion-title">Production completion preview</h2>
    <p>Demo Scenario: {scenario.name} · {scenario.isoWeek} · Revision {scenario.revision}</p>
    <p>Row {planId}: {plan?.product} · {plan?.productionDate} · {plan?.quantity} cups</p>
    <p>Review this preview before confirming. No stock is deducted until confirmation.</p>
    {stale ? <p role="alert">The context changed. Close and reopen the preview.</p> : <>
      {(result.errors.length > 0 || result.blocked) && <div role="alert"><p>Completion is blocked.</p><ul>{result.errors.map((error) => <li key={error}>{error}</li>)}{result.materials.flatMap((material) => [...material.errors.map((error) => <li key={error}>{error}</li>), ...(material.shortage ? [<li key={`${material.id}-shortage`}>{material.name}: physical shortage {material.shortage} {material.unit}.</li>] : [])])}</ul></div>}
      <h3>Physical stock and consumption</h3><ul>{result.materials.map((material) => <li key={material.id}><strong>{material.name}</strong>: Consumption {material.consumption === undefined ? 'unavailable' : `${material.consumption} ${material.unit}`}; physical stock {material.stock === undefined ? 'unavailable' : `${material.stock} ${material.unit}`}; projected stock {material.projected === undefined ? 'unavailable' : `${material.projected} ${material.unit}`}{material.shortage && `; physical shortage ${material.shortage} ${material.unit}`}.</li>)}</ul>
      {!result.blocked && <section><h3>Allocation impact</h3>{!result.impactAvailable ? <p role="alert">Allocation impact is unavailable because relevant allocation facts are invalid or unknown.</p> : result.impacts.length ? <><p>Earlier allocations lose coverage:</p><ul>{result.impacts.map((impact) => <li key={`${impact.material}-${impact.rowId}`}>{impact.material}: {impact.product}, {impact.date} (row {impact.rowId}); previous allocation {impact.before} {impact.unit}, resulting allocation {impact.after} {impact.unit}, additional shortage {impact.additionalShortage} {impact.unit}.</li>)}</ul><button type="button" onClick={() => setAcknowledged(true)}>Acknowledge allocation impact and proceed with preview</button>{acknowledged && <p role="status">Allocation impact acknowledged. No completion was posted. Confirm separately to complete production.</p>}</> : <p>No other allocation loses coverage.</p>}</section>}
    </>}
    {postError && <p role="alert">{postError}</p>}
    {!stale && !result.blocked && result.impactAvailable && (result.impacts.length === 0 || acknowledged) && plan && <button type="button" onClick={() => {
      if (busy.current) return;
      busy.current = true;
      const failure = onPost({ epoch, scenarioId: scenario.id, isoWeek: scenario.isoWeek, expectedScenarioRevision: scenario.revision, planId, commandId: commandId.current, product: plan.product, quantity: plan.quantity, productionDate: plan.productionDate, reviewed: result, conflictProceed: acknowledged });
      setPostError(failure);
      if (failure) busy.current = false;
    }}>Confirm production completion</button>}
    <button type="button" data-initial-focus onClick={onCancel}>Close preview</button>
  </Dialog>;
}

function ResetDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }): React.JSX.Element {
  return <Dialog titleId="reset-title" onCancel={onCancel}><h2 id="reset-title">Reset demo data?</h2><p>This restores all fictional plans, scenario state, and Delivery Records to the baseline.</p><button onClick={onCancel}>Cancel</button><button data-initial-focus onClick={onConfirm}>Confirm reset demo data</button></Dialog>;
}

function Dialog({ titleId, onCancel, children }: { titleId: string; onCancel: () => void; children: ReactNode }): React.JSX.Element {
  const dialog = useRef<HTMLElement>(null);
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
  }, []);
  useEffect(() => {
    const trap = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onCancel(); return; }
      if (event.key !== 'Tab') return;
      const focusable = dialog.current?.querySelectorAll<HTMLElement>('a[href], input:not([disabled]), select:not([disabled]), button:not([disabled])') ?? [];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', trap);
    return () => window.removeEventListener('keydown', trap);
  }, [onCancel]);
  return <div className="backdrop"><section ref={dialog} className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>{children}</section></div>;
}


function ReceiptDialog({ scenario, epoch, onCancel, onPost }: { scenario: Scenario; epoch: string; onCancel: () => void; onPost: (command: ReceiptCommand) => string | undefined }): React.JSX.Element {
  const [context] = useState(() => ({ epoch, scenarioId: scenario.id, expectedRevision: scenario.revision }));
  const identity = useRef({ commandId: crypto.randomUUID(), deliveryId: crypto.randomUUID() });
  const busy = useRef(false);
  const [postError, setPostError] = useState<string>();
  const [input, setInput] = useState<ReceiptInput>({ receiptId: '', materialId: '', supplier: '', unit: '', total: '', rejected: '', receiptDate: '', orderDate: '', orderUnknown: false, confirmedDate: '' });
  const [result, setResult] = useState<ReturnType<typeof previewReceipt>>();
  const previewHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (result?.preview) previewHeading.current?.focus(); }, [result]);
  const update = (patch: Partial<ReceiptInput>) => {
    identity.current = { commandId: crypto.randomUUID(), deliveryId: crypto.randomUUID() };
    setPostError(undefined);
    const next = { ...input, ...patch };
    setInput(next);
    setResult((previous) => previous && previous.errors.length > 0 ? { errors: previewReceipt(scenario, next).errors } : undefined);
  };
  const errors = result?.errors ?? [];
  const error = (field: ReceiptField) => errors.find((item) => item.field === field);
  const attrs = (field: ReceiptField) => ({ 'aria-invalid': Boolean(error(field)), 'aria-describedby': error(field) ? `receipt-${field}-error` : undefined });
  const message = (field: ReceiptField) => error(field) && <p className="field-error" id={`receipt-${field}-error`}>{error(field)?.message}</p>;
  const material = scenario.materials.find((item) => item.id === input.materialId);
  return <Dialog titleId="receipt-title" onCancel={onCancel}><h2 id="receipt-title">Preview goods receipt</h2>
    <p>Demo Scenario: {scenario.name} · Planning Date: {scenario.planningDate}</p>
    <form noValidate onSubmit={(event) => { event.preventDefault(); setResult(previewReceipt(scenario, input)); }}>
      {errors.length > 0 && <div className="edit-feedback" role="alert"><p>Correct the following before previewing:</p><ul>{errors.map((item, index) => <li key={`${item.field}-${index}`}><a href={`#receipt-${item.field}`} onClick={(event) => { event.preventDefault(); document.getElementById(`receipt-${item.field}`)?.focus(); }}>{item.message}</a></li>)}</ul></div>}
      <label htmlFor="receipt-receiptId">Receipt ID</label><input id="receipt-receiptId" data-initial-focus value={input.receiptId} onChange={(e) => update({ receiptId: e.target.value })} {...attrs('receiptId')} />{message('receiptId')}
      <label htmlFor="receipt-materialId">Material</label><select id="receipt-materialId" value={input.materialId} onChange={(e) => { const selected = scenario.materials.find((item) => item.id === e.target.value); update({ materialId: e.target.value, supplier: selected?.supplier ?? '', unit: selected?.unit ?? '' }); }} {...attrs('materialId')}><option value="">Select Material</option>{scenario.materials.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>{message('materialId')}
      <label htmlFor="receipt-supplier">Supplier</label><select id="receipt-supplier" value={input.supplier} onChange={(e) => update({ supplier: e.target.value })} {...attrs('supplier')}><option value="">Select supplier</option>{material && <option value={material.supplier}>{material.supplier}</option>}</select>{message('supplier')}
      <label htmlFor="receipt-unit">Canonical unit</label><select id="receipt-unit" value={input.unit} onChange={(e) => update({ unit: e.target.value })} {...attrs('unit')}><option value="">Select unit</option>{['kg', 'cup', 'seal', 'lid'].map((unit) => <option key={unit}>{unit}</option>)}</select>{message('unit')}
      <label htmlFor="receipt-total">Total received</label><input id="receipt-total" inputMode="decimal" value={input.total} onChange={(e) => update({ total: e.target.value })} {...attrs('total')} />{message('total')}
      <label htmlFor="receipt-rejected">Rejected quantity</label><input id="receipt-rejected" inputMode="decimal" value={input.rejected} onChange={(e) => update({ rejected: e.target.value })} {...attrs('rejected')} />{message('rejected')}
      <label htmlFor="receipt-receiptDate">Actual Receipt Date</label><input id="receipt-receiptDate" placeholder="YYYY-MM-DD" value={input.receiptDate} onChange={(e) => update({ receiptDate: e.target.value })} {...attrs('receiptDate')} />{message('receiptDate')}
      <label htmlFor="receipt-orderDate">Order Sent Date</label><input id="receipt-orderDate" placeholder="YYYY-MM-DD" disabled={input.orderUnknown} value={input.orderDate} onChange={(e) => update({ orderDate: e.target.value })} {...attrs('orderDate')} />{message('orderDate')}
      <label><input type="checkbox" checked={input.orderUnknown} onChange={(e) => update({ orderUnknown: e.target.checked, orderDate: e.target.checked ? '' : input.orderDate })} /> Order Sent Date unknown</label>
      <label htmlFor="receipt-confirmedDate">Confirmed Delivery Date (optional)</label><input id="receipt-confirmedDate" placeholder="YYYY-MM-DD" value={input.confirmedDate} onChange={(e) => update({ confirmedDate: e.target.value })} {...attrs('confirmedDate')} />{message('confirmedDate')}
      <div className="dialog-actions"><button type="submit">Preview receipt</button><button type="button" onClick={onCancel}>Cancel</button></div>
    </form>
    {postError && <p role="alert">{postError}</p>}
    <div role="status" aria-live="polite">{result?.preview && <section><h3 ref={previewHeading} tabIndex={-1}>Receipt preview — not posted</h3><p>{result.preview.material} · {result.preview.supplier}</p><p>Total: {result.preview.total} {result.preview.unit}; rejected: {result.preview.rejected} {result.preview.unit}; accepted: {result.preview.accepted} {result.preview.unit}.</p><p>Existing physical stock: {result.preview.stock} {result.preview.unit}; projected physical stock: {result.preview.projected} {result.preview.unit}.</p><p>Actual Receipt Date: {result.preview.receiptDate}; Order Sent Date: {result.preview.orderDate ?? 'Unknown'}; Confirmed Delivery Date: {result.preview.confirmedDate ?? 'Not supplied'}.</p><p>{result.preview.deliveryStatus}</p><button type="button" onClick={() => {
      if (busy.current) return;
      busy.current = true;
      const failure = onPost({ ...context, ...identity.current, input });
      setPostError(failure);
      if (failure) busy.current = false;
    }}>Confirm and post receipt</button></section>}</div>
  </Dialog>;
}
