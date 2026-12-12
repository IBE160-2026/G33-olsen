import type { DemoRoot, Material, Scenario, ScenarioId } from '../types/demo';

const product = 'Blueberry Yogurt, 150 g cup';
const materials = (values: readonly [string, string, string, 'kg' | 'cup' | 'seal' | 'lid', string, string, number][]): Material[] => values.map(([id, name, bomQuantity, unit, inventory, supplier, leadTimeDays]) => ({ id, name, bomQuantity, unit, inventory, supplier, leadTimeDays }));
const scenario = (id: ScenarioId, name: string, planningDate: string, quantity: string, productionDate: string, inventory: readonly [string, string, string, 'kg' | 'cup' | 'seal' | 'lid', string, string, number][]): Scenario => ({
  id, name, planningDate, isoWeek: '2026-W46', revision: 0,
  plans: [{ id: `${id}-plan-1`, product, productionDate, quantity, status: 'outstanding' }],
  materials: materials(inventory)
});

export const createBaseline = (): DemoRoot => ({
  version: 1, activeScenarioId: 'scenario-plan-increase',
  scenarios: {
    'scenario-plan-increase': scenario('scenario-plan-increase', 'Production-plan increase', '2026-11-03', '1500', '2026-11-10', [
      ['blueberry-puree', 'Blueberry puree', '0.15', 'kg', '180', 'Nordic Berry Ingredients AS', 3], ['yogurt-cup', 'Yogurt cup', '1', 'cup', '1600', 'PackForm AS', 4], ['yogurt-foil-seal', 'Yogurt foil seal (oblat)', '1', 'seal', '1550', 'PackForm AS', 4], ['yogurt-lid', 'Yogurt lid', '1', 'lid', '1700', 'DairyPack AS', 3]
    ]),
    'scenario-packaging-shortage': scenario('scenario-packaging-shortage', 'Packaging shortage', '2026-11-04', '800', '2026-11-12', [
      ['blueberry-puree', 'Blueberry puree', '0.15', 'kg', '140', 'Nordic Berry Ingredients AS', 3], ['yogurt-cup', 'Yogurt cup', '1', 'cup', '650', 'PackForm AS', 4], ['yogurt-foil-seal', 'Yogurt foil seal (oblat)', '1', 'seal', '850', 'PackForm AS', 4], ['yogurt-lid', 'Yogurt lid', '1', 'lid', '900', 'DairyPack AS', 3]
    ]),
    'scenario-delayed-delivery': scenario('scenario-delayed-delivery', 'Delayed supplier delivery', '2026-11-03', '600', '2026-11-10', [
      ['blueberry-puree', 'Blueberry puree', '0.15', 'kg', '110', 'Nordic Berry Ingredients AS', 3], ['yogurt-cup', 'Yogurt cup', '1', 'cup', '700', 'PackForm AS', 4], ['yogurt-foil-seal', 'Yogurt foil seal (oblat)', '1', 'seal', '650', 'PackForm AS', 4], ['yogurt-lid', 'Yogurt lid', '1', 'lid', '500', 'DairyPack AS', 3]
    ])
  },
  deliveryRecords: [
    { id: 'delivery-dairypack-lid-1', supplier: 'DairyPack AS', material: 'Yogurt lid', orderSentDate: '2026-10-01', confirmedDeliveryDate: '2026-10-04', actualReceiptDate: '2026-10-07' },
    { id: 'delivery-packform-lid-1', supplier: 'PackForm AS', material: 'Yogurt lid', orderSentDate: '2026-09-01', confirmedDeliveryDate: '2026-09-05', actualReceiptDate: '2026-09-05' },
    { id: 'delivery-packform-lid-2', supplier: 'PackForm AS', material: 'Yogurt lid', orderSentDate: '2026-09-15', confirmedDeliveryDate: '2026-09-19', actualReceiptDate: '2026-09-20' }
  ]
});
