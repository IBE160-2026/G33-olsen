import { assessWeek } from '../domain/mrp/assess-week';
import type { WeeklyAssessment } from '../domain/mrp/types';
import type { Scenario } from '../domain/types/demo';

export const calculateWeeklyAssessment = (scenario: Scenario): WeeklyAssessment => assessWeek({
  selectedIsoWeek: scenario.isoWeek,
  planningDate: scenario.planningDate,
  plans: scenario.plans,
  materials: scenario.materials.map((material) => ({ ...material, bomUnit: material.unit })),
});
