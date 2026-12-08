
import {
  describe,
  expect,
  it,
} from "vitest";

import { BeatDetector } from "./beatDetector";

function warmUp(
  detector: BeatDetector,
  bass = 0.01
) {
  for (let time = 0; time <= 1000; time += 20) {
    detector.update(bass, time);
  }
}

describe("Real-time beat detector", () => {
  it("does not detect beats during silence", () => {
    const detector = new BeatDetector();

    for (let time = 0; time <= 1000; time += 20) {
      const result = detector.update(0, time);

      expect(result.isBeat).toBe(false);
      expect(result.strength).toBe(0);
    }
  });

  it("does not detect beats during constant bass", () => {
    const detector = new BeatDetector();

    for (let time = 0; time <= 1000; time += 20) {
      const result = detector.update(
        0.05,
        time
      );

      expect(result.isBeat).toBe(false);
    }
  });

  it("detects a sudden increase in bass amplitude", () => {
    const detector = new BeatDetector();

    warmUp(detector);

    const result = detector.update(
      0.2,
      1020
    );

    expect(result.isBeat).toBe(true);
    expect(result.strength).toBeGreaterThan(0);
  });

  it("does not repeatedly trigger on sustained bass", () => {
    const detector = new BeatDetector();

    warmUp(detector);

    expect(
      detector.update(0.2, 1020).isBeat
    ).toBe(true);

    for (
      let time = 1040;
      time <= 1600;
      time += 20
    ) {
      expect(
        detector.update(0.2, time).isBeat
      ).toBe(false);
    }
  });

  it("prevents duplicate beats within the minimum interval", () => {
    const detector = new BeatDetector();

    warmUp(detector);

    expect(
      detector.update(0.2, 1020).isBeat
    ).toBe(true);

    detector.update(0.01, 1040);

    expect(
      detector.update(0.25, 1100).isBeat
    ).toBe(false);
  });

  it("detects subsequent beats after recovery", () => {
    const detector = new BeatDetector();

    warmUp(detector);

    expect(
      detector.update(0.2, 1020).isBeat
    ).toBe(true);

    for (
      let time = 1040;
      time <= 1500;
      time += 20
    ) {
      detector.update(0.01, time);
    }

    expect(
      detector.update(0.25, 1520).isBeat
    ).toBe(true);
  });

  it("adapts to louder background music", () => {
    const detector = new BeatDetector();

    warmUp(detector, 0.1);

    expect(
      detector.update(0.11, 1020).isBeat
    ).toBe(false);

    expect(
      detector.update(0.4, 1040).isBeat
    ).toBe(true);
  });

  it("keeps beat strength within zero and one", () => {
    const detector = new BeatDetector();

    warmUp(detector);

    const result = detector.update(
      1,
      1020
    );

    expect(result.isBeat).toBe(true);

    expect(result.strength)
      .toBeGreaterThanOrEqual(0);

    expect(result.strength)
      .toBeLessThanOrEqual(1);
  });

  it("handles invalid audio values safely", () => {
    const detector = new BeatDetector();

    warmUp(detector);

    for (const value of [
      NaN,
      Infinity,
      -Infinity,
      -1,
    ]) {
      const result = detector.update(
        value,
        1020
      );

      expect(result.isBeat).toBe(false);
      expect(result.strength).toBe(0);
    }
  });

  it("resets detection history when switching songs", () => {
    const detector = new BeatDetector();

    warmUp(detector);

    expect(
      detector.update(0.2, 1020).isBeat
    ).toBe(true);

    detector.reset();

    const result = detector.update(
      0.2,
      0
    );

    expect(result.isBeat).toBe(false);
    expect(result.strength).toBe(0);
  });
});
