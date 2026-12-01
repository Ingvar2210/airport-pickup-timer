import { describe, expect, it } from "vitest";
import { leaveAt, leavePhase, minutesUntil } from "./leaveTime";

const PICKUP = new Date("2026-12-04T18:00:00Z");
const minutes = (n: number) => n * 60_000;

describe("leaveAt", () => {
  it("subtracts the drive and 5 minutes to park", () => {
    // 47 min drive + 5 min parking = leave 52 min before pickup.
    expect(leaveAt(PICKUP, 47).toISOString()).toBe("2026-12-04T17:08:00.000Z");
  });

  it("moves with a delay: a later pickup means a later leave time", () => {
    const delayed = new Date(PICKUP.getTime() + minutes(45));
    expect(leaveAt(delayed, 47).getTime() - leaveAt(PICKUP, 47).getTime()).toBe(minutes(45));
  });
});

describe("leavePhase", () => {
  const leave = leaveAt(PICKUP, 47);

  it("goes wait → soon → now → late", () => {
    expect(leavePhase(leave.getTime() - minutes(30), leave)).toBe("wait");
    expect(leavePhase(leave.getTime() - minutes(10), leave)).toBe("soon");
    expect(leavePhase(leave.getTime() - minutes(1), leave)).toBe("soon");
    expect(leavePhase(leave.getTime(), leave)).toBe("now");
    expect(leavePhase(leave.getTime() + minutes(4), leave)).toBe("now");
    expect(leavePhase(leave.getTime() + minutes(6), leave)).toBe("late");
  });
});

describe("minutesUntil", () => {
  it("rounds down so we never tell the driver they have more time than they do", () => {
    const leave = leaveAt(PICKUP, 47);
    expect(minutesUntil(leave.getTime() - minutes(23) - 30_000, leave)).toBe(23);
    expect(minutesUntil(leave.getTime() + minutes(3), leave)).toBe(-3);
  });
});
