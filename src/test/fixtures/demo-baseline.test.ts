import { describe, expect, it } from "vitest";
import { createBaseline } from "../../domain/demo/baseline";

describe("demo baseline", () => {
  it("contains the documented scenarios, dates, weeks, plans and delivery records", () => {
    const root = createBaseline();
    expect(Object.keys(root.scenarios)).toEqual([
      "scenario-plan-increase",
      "scenario-packaging-shortage",
      "scenario-delayed-delivery",
    ]);
    expect(root.activeScenarioId).toBe("scenario-plan-increase");
    expect(root.scenarios["scenario-plan-increase"].planningDate).toBe(
      "2026-11-03",
    );
    expect(root.scenarios["scenario-packaging-shortage"].planningDate).toBe(
      "2026-11-04",
    );
    expect(root.scenarios["scenario-delayed-delivery"].planningDate).toBe(
      "2026-11-03",
    );
    expect(
      Object.values(root.scenarios).map((scenario) => scenario.isoWeek),
    ).toEqual(["2026-W46", "2026-W46", "2026-W46"]);
    expect(
      Object.values(root.scenarios).map(
        (scenario) => scenario.plans[0]?.quantity,
      ),
    ).toEqual(["1500", "800", "600"]);
    expect(root.deliveryRecords.map((record) => record.id)).toEqual([
      "delivery-dairypack-lid-1",
      "delivery-packform-lid-1",
      "delivery-packform-lid-2",
    ]);
  });
  it("returns deeply independent fixture roots", () => {
    const first = createBaseline();
    const second = createBaseline();
    first.scenarios["scenario-plan-increase"].plans[0]!.quantity = "1500";
    first.deliveryRecords[0]!.actualReceiptDate = "2099-01-01";
    expect(second.scenarios["scenario-plan-increase"].plans[0]!.quantity).toBe(
      "1500",
    );
    expect(second.deliveryRecords[0]!.actualReceiptDate).toBe("2026-10-07");
  });
});
