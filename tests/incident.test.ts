import { it, expect } from "vitest";
import { incidentControls } from "../src/lib/incident";
it("ties review considerations to terms actually present in the source", () => {
  const controls = incidentControls(
    "Stolen credentials were used for lateral movement.",
  );
  expect(controls.map((c) => c.en)).toEqual([
    "Identity & authentication",
    "Lateral movement controls",
  ]);
  expect(incidentControls("A funding round for a startup")).toEqual([]);
});
