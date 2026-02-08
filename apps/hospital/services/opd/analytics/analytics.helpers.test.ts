/**
 * Analytics Helpers — Unit tests for pure computation utilities.
 *
 * Tests statistical functions (median, percentile, average),
 * revenue summation, break time parsing, overlapping day counting,
 * and roster minute calculations.
 *
 * @module AnalyticsHelpersTest
 */

import { describe, it, expect } from "vitest";

import {
  roundToOneDecimal,
  computeMedian,
  computePercentile,
  computeAverage,
  sumRevenue,
  computeBreakMinutes,
  countOverlappingDays,
  computeAssignmentRosterMinutes,
} from "./analytics.helpers";
import type { StaffShiftRecord } from "./analytics.helpers";

// =============================================================================
// HELPERS
// =============================================================================

/** Creates a StaffShiftRecord for testing */
function createAssignment(
  overrides: Partial<StaffShiftRecord> = {},
): StaffShiftRecord {
  return {
    staffMemberId: "staff_1",
    shift: {
      startTime: "08:00",
      endTime: "16:00",
      duration: 8,
      breakStartTime: null,
      breakEndTime: null,
    },
    effectiveFrom: new Date("2026-01-01"),
    effectiveTo: new Date("2026-01-31"),
    ...overrides,
  };
}

// =============================================================================
// roundToOneDecimal
// =============================================================================

describe("roundToOneDecimal", () => {
  it("should round 12.456 to 12.5", () => {
    expect(roundToOneDecimal(12.456)).toBe(12.5);
  });

  it("should keep 10.0 as 10", () => {
    expect(roundToOneDecimal(10.0)).toBe(10);
  });

  it("should round 0.04 to 0", () => {
    expect(roundToOneDecimal(0.04)).toBe(0);
  });
});

// =============================================================================
// computeMedian
// =============================================================================

describe("computeMedian", () => {
  it("should return null for empty array", () => {
    expect(computeMedian([])).toBeNull();
  });

  it("should return the single element for array of length 1", () => {
    expect(computeMedian([5])).toBe(5);
  });

  it("should return middle element for odd-length array", () => {
    expect(computeMedian([1, 2, 3, 4, 5])).toBe(3);
  });

  it("should return average of two middle elements for even-length array", () => {
    expect(computeMedian([1, 2, 3, 4])).toBe(2.5);
  });

  it("should handle array with identical values", () => {
    expect(computeMedian([7, 7, 7])).toBe(7);
  });
});

// =============================================================================
// computePercentile
// =============================================================================

describe("computePercentile", () => {
  it("should return null for empty array", () => {
    expect(computePercentile([], 0.95)).toBeNull();
  });

  it("should return the single element for array of length 1", () => {
    expect(computePercentile([42], 0.95)).toBe(42);
  });

  it("should return p95 from a 20-element sorted array", () => {
    const sorted = Array.from({ length: 20 }, (_, i) => i + 1);
    // p95 index = ceil(0.95 * 20) - 1 = 19 - 1 = 18 → value = 19
    expect(computePercentile(sorted, 0.95)).toBe(19);
  });

  it("should return last element for p100", () => {
    const sorted = [1, 2, 3, 4, 5];
    expect(computePercentile(sorted, 1.0)).toBe(5);
  });
});

// =============================================================================
// computeAverage
// =============================================================================

describe("computeAverage", () => {
  it("should return null for empty array", () => {
    expect(computeAverage([])).toBeNull();
  });

  it("should return the value for single-element array", () => {
    expect(computeAverage([10])).toBe(10);
  });

  it("should compute average of multiple values", () => {
    expect(computeAverage([10, 20, 30])).toBe(20);
  });

  it("should round to one decimal place", () => {
    expect(computeAverage([1, 2, 3])).toBe(2);
    expect(computeAverage([1, 2])).toBe(1.5);
  });
});

// =============================================================================
// sumRevenue
// =============================================================================

describe("sumRevenue", () => {
  it("should return 0 for empty array", () => {
    expect(sumRevenue([])).toBe(0);
  });

  it("should sum amounts and round to 2 decimal places", () => {
    const items = [{ amount: 100.5 }, { amount: 200.3 }, { amount: 50.2 }];
    expect(sumRevenue(items)).toBe(351);
  });

  it("should handle single item", () => {
    expect(sumRevenue([{ amount: 99.99 }])).toBe(99.99);
  });
});

// =============================================================================
// computeBreakMinutes
// =============================================================================

describe("computeBreakMinutes", () => {
  it("should return 0 when both are null", () => {
    expect(computeBreakMinutes(null, null)).toBe(0);
  });

  it("should return 0 when start is null", () => {
    expect(computeBreakMinutes(null, "13:00")).toBe(0);
  });

  it("should return 0 when end is null", () => {
    expect(computeBreakMinutes("12:00", null)).toBe(0);
  });

  it("should compute 30-minute break", () => {
    expect(computeBreakMinutes("12:00", "12:30")).toBe(30);
  });

  it("should compute 60-minute break", () => {
    expect(computeBreakMinutes("13:00", "14:00")).toBe(60);
  });
});

// =============================================================================
// countOverlappingDays
// =============================================================================

describe("countOverlappingDays", () => {
  const query = {
    fromDate: new Date("2026-01-10"),
    toDate: new Date("2026-01-20"),
  };

  it("should return full overlap when assignment covers entire query range", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-01-01"),
      effectiveTo: new Date("2026-01-31"),
    });
    expect(countOverlappingDays(assignment, query)).toBe(11);
  });

  it("should return partial overlap when assignment starts after query", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-01-15"),
      effectiveTo: new Date("2026-01-31"),
    });
    expect(countOverlappingDays(assignment, query)).toBe(6);
  });

  it("should return partial overlap when assignment ends before query", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-01-01"),
      effectiveTo: new Date("2026-01-15"),
    });
    expect(countOverlappingDays(assignment, query)).toBe(6);
  });

  it("should return 0 when no overlap", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-02-01"),
      effectiveTo: new Date("2026-02-28"),
    });
    expect(countOverlappingDays(assignment, query)).toBe(0);
  });

  it("should handle null effectiveTo (open-ended assignment)", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-01-15"),
      effectiveTo: null,
    });
    expect(countOverlappingDays(assignment, query)).toBe(6);
  });
});

// =============================================================================
// computeAssignmentRosterMinutes
// =============================================================================

describe("computeAssignmentRosterMinutes", () => {
  const query = {
    fromDate: new Date("2026-01-01"),
    toDate: new Date("2026-01-10"),
  };

  it("should compute roster minutes for full overlap without break", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-01-01"),
      effectiveTo: new Date("2026-01-10"),
    });
    // 10 days × 8 hours × 60 min = 4800
    expect(computeAssignmentRosterMinutes(assignment, query)).toBe(4800);
  });

  it("should subtract break time from each day", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-01-01"),
      effectiveTo: new Date("2026-01-10"),
      shift: {
        startTime: "08:00",
        endTime: "16:00",
        duration: 8,
        breakStartTime: "12:00",
        breakEndTime: "12:30",
      },
    });
    // 10 days × (480 - 30) min = 10 × 450 = 4500
    expect(computeAssignmentRosterMinutes(assignment, query)).toBe(4500);
  });

  it("should return 0 when no overlap with query range", () => {
    const assignment = createAssignment({
      effectiveFrom: new Date("2026-02-01"),
      effectiveTo: new Date("2026-02-28"),
    });
    expect(computeAssignmentRosterMinutes(assignment, query)).toBe(0);
  });
});
