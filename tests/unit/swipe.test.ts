import { describe, expect, test } from "vitest";
import { AXIS_LOCK_PX, GLIDE_MS, STEP_DISTANCE_PX, STEP_VELOCITY, centredScroll, glideScroll, lockAxis, nearestIndex, releaseVelocity, stepTarget } from "@/lib/swipe";

describe("lockAxis", () => {
  test("waits until the finger has clearly moved", () => {
    expect(lockAxis(AXIS_LOCK_PX - 1, 2)).toBeNull();
    expect(lockAxis(0, 0)).toBeNull();
  });

  test("gives the gesture to the axis it moved along most, once and for all", () => {
    expect(lockAxis(-20, 9)).toBe("x");
    expect(lockAxis(6, -14)).toBe("y");
  });

  test("treats a perfectly diagonal start as vertical, so the page keeps scrolling", () => {
    expect(lockAxis(10, 10)).toBe("y");
  });
});

describe("nearestIndex", () => {
  test("finds the card whose centre is closest to the point", () => {
    expect(nearestIndex([100, 400, 700], 380)).toBe(1);
    expect(nearestIndex([100, 400, 700], 0)).toBe(0);
  });

  test("returns -1 for an empty strip", () => {
    expect(nearestIndex([], 10)).toBe(-1);
  });
});

describe("stepTarget", () => {
  test("moves exactly one card on for a long swipe, however far it went", () => {
    expect(stepTarget(1, -STEP_DISTANCE_PX * 6, 0, 4)).toBe(2);
    expect(stepTarget(1, STEP_DISTANCE_PX * 6, 0, 4)).toBe(0);
  });

  test("moves on for a short but fast flick", () => {
    expect(stepTarget(0, -10, -STEP_VELOCITY, 4)).toBe(1);
  });

  test("stays on the card for a small, slow drag", () => {
    expect(stepTarget(2, -STEP_DISTANCE_PX + 1, -STEP_VELOCITY / 2, 4)).toBe(2);
  });

  test("never steps past either end", () => {
    expect(stepTarget(0, STEP_DISTANCE_PX * 2, 0, 4)).toBe(0);
    expect(stepTarget(3, -STEP_DISTANCE_PX * 2, 0, 4)).toBe(3);
    expect(stepTarget(0, -100, 0, 0)).toBe(0);
  });
});

describe("centredScroll", () => {
  test("puts the card's centre in the middle of the box", () => {
    expect(centredScroll(500, 300, 1000)).toBe(350);
  });

  test("stays within what the box can scroll", () => {
    expect(centredScroll(50, 300, 1000)).toBe(0);
    expect(centredScroll(1250, 300, 1000)).toBe(1000);
    expect(centredScroll(100, 300, -5)).toBe(0);
  });
});

describe("glideScroll and releaseVelocity", () => {
  test("glides on in the direction of the flick and stops at the ends", () => {
    expect(glideScroll(200, -1, 1000)).toBe(200 + GLIDE_MS);
    expect(glideScroll(100, 2, 1000)).toBe(0);
    expect(glideScroll(900, -2, 1000)).toBe(1000);
  });

  test("measures the finger speed across the samples", () => {
    expect(releaseVelocity([{ t: 0, x: 100 }, { t: 50, x: 60 }, { t: 100, x: 20 }])).toBe(-0.8);
    expect(releaseVelocity([{ t: 10, x: 5 }])).toBe(0);
    expect(releaseVelocity([{ t: 10, x: 5 }, { t: 10, x: 50 }])).toBe(0);
  });
});
