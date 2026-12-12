import { createBaseline } from '../../domain/demo/baseline';
import type { AssessmentInput } from '../../domain/mrp/types';

export const expectedScenario = (id: 'scenario-plan-increase' | 'scenario-packaging-shortage' | 'scenario-delayed-delivery'): AssessmentInput => {
  const root = createBaseline();
  const scenario = root.scenarios[id];
  const quantities = { 'scenario-plan-increase': '1500', 'scenario-packaging-shortage': '800', 'scenario-delayed-delivery': '600' };
  return {
    selectedIsoWeek: scenario.isoWeek,
    planningDate: scenario.planningDate,
    plans: scenario.plans.map((plan) => ({ ...plan, quantity: quantities[id] })),
    materials: scenario.materials.map((material) => ({ ...material, bomUnit: material.unit })),
  };
};

export const sequentialFixture = (): AssessmentInput => ({
  selectedIsoWeek: '2026-W46', planningDate: '2026-11-03',
  plans: [
    { id: 'b', product: 'Yogurt', productionDate: '2026-11-10', quantity: '200', status: 'outstanding' },
    { id: 'a', product: 'Yogurt', productionDate: '2026-11-10', quantity: '400', status: 'outstanding' },
    { id: 'c', product: 'Yogurt', productionDate: '2026-11-12', quantity: '300', status: 'outstanding' },
    { id: 'outside', product: 'Yogurt', productionDate: '2026-11-16', quantity: '999', status: 'outstanding' },
    { id: 'completed', product: 'Yogurt', productionDate: '2026-11-10', quantity: '999', status: 'completed' },
  ],
  materials: [{ id: 'puree', name: 'Puree', unit: 'kg', bomUnit: 'kg', bomQuantity: '0.15', inventory: '75', supplier: 'Berry AS', leadTimeDays: 3 }],
});
