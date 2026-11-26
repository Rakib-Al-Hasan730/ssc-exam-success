import { describe, expect, it } from "vitest";
import { STAGE_META, UDVASH_ROUTINE, UDVASH_PROGRAM } from "./udvash-routine";

describe("UDVASH SSC/Dakhil Model Test 2027 routine", () => {
  it("contains the exact number of tests listed for each stage", () => {
    expect(UDVASH_ROUTINE).toHaveLength(52);
    expect(UDVASH_ROUTINE.filter((event) => event.stage === 1)).toHaveLength(30);
    expect(UDVASH_ROUTINE.filter((event) => event.stage === 2)).toHaveLength(10);
    expect(UDVASH_ROUTINE.filter((event) => event.stage === 3)).toHaveLength(12);
    expect(STAGE_META.map((stage) => stage.count)).toEqual([30, 10, 12]);
  });

  it("keeps girls' and boys' batch dates distinct where the source routine does", () => {
    const chapterTests = UDVASH_ROUTINE.filter((event) => event.stage === 1);
    const finalTests = UDVASH_ROUTINE.filter((event) => event.stage === 3);
    expect(chapterTests.every((event) => event.girlsDate !== event.boysDate)).toBe(true);
    expect(finalTests.every((event) => event.girlsDate !== event.boysDate)).toBe(true);
    expect(UDVASH_ROUTINE.filter((event) => event.stage === 2).every((event) => event.girlsDate === event.boysDate)).toBe(true);
  });

  it("sets the MCQ Booster tests to 50 marks and 45 minutes", () => {
    const booster = UDVASH_ROUTINE.filter((event) => event.stage === 2);
    expect(booster.every((event) => event.marks === 50 && event.durationMinutes === 45)).toBe(true);
  });

  it("uses the source routine's program identity", () => {
    expect(UDVASH_PROGRAM.slug).toBe("ssc-model-test-2027-science");
    expect(UDVASH_PROGRAM.source).toBe("BVSSCMT27RoutineScience.pdf");
  });

  it("does not schedule a test on the 21 February holiday", () => {
    expect(UDVASH_ROUTINE.some((event) => event.girlsDate === "2027-02-21" || event.boysDate === "2027-02-21")).toBe(false);
  });
});
