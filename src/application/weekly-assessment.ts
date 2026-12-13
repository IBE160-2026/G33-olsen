import { assessWeek } from '../domain/mrp/assess-week';
import { explainMaterial } from '../domain/mrp/standard-explanation';
import type { WeeklyAssessment } from '../domain/mrp/types';
import type { Scenario } from '../domain/types/demo';

export const calculateWeeklyAssessment = (scenario: Scenario): WeeklyAssessment => assessWeek({
  selectedIsoWeek: scenario.isoWeek,
  planningDate: scenario.planningDate,
  plans: scenario.plans,
  materials: scenario.materials.map((material) => ({ ...material, bomUnit: material.unit })),
});

export const explainWeeklyMaterial = (scenario: Scenario, material: WeeklyAssessment['materials'][number]) => explainMaterial(scenario.isoWeek, material);
