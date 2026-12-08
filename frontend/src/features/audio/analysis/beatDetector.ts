
export interface BeatResult {
  isBeat: boolean;
  strength: number;
}

const MIN_BEAT_INTERVAL = 250;
const MIN_BASS = 0.005;
const MIN_ONSET = 0.005;

const THRESHOLD_MULTIPLIER = 1.5;
const BASELINE_SMOOTHING = 0.05;

const NO_BEAT: BeatResult = {
  isBeat: false,
  strength: 0,
};

export class BeatDetector {
  private baseline: number | null = null;

  private previousBass = 0;

  private lastBeatTime = -Infinity;

  private lastSampleTime = -Infinity;

  update(
    bass: number,
    timestamp: number
  ): BeatResult {
    // Reject invalid audio and timing data.
    if (
      !Number.isFinite(bass) ||
      bass < 0 ||
      !Number.isFinite(timestamp) ||
      timestamp < this.lastSampleTime
    ) {
      return NO_BEAT;
    }

    this.lastSampleTime = timestamp;

    // Initialize the baseline without
    // triggering a false startup beat.
    if (this.baseline === null) {
      this.baseline = bass;
      this.previousBass = bass;

      return NO_BEAT;
    }

    const threshold = Math.max(
      MIN_BASS,
      this.baseline * THRESHOLD_MULTIPLIER
    );

    const onset =
      bass - this.previousBass;

    const timeSinceLastBeat =
      timestamp - this.lastBeatTime;

    const isBeat =
      bass > threshold &&
      onset > MIN_ONSET &&
      timeSinceLastBeat >= MIN_BEAT_INTERVAL;

    // Adapt the baseline to changing music.
    this.baseline +=
      (bass - this.baseline) *
      BASELINE_SMOOTHING;

    this.previousBass = bass;

    if (!isBeat) {
      return NO_BEAT;
    }

    this.lastBeatTime = timestamp;

    // Normalize beat intensity.
    const strength = Math.min(
      1,
      Math.max(
        0,
        (bass - threshold) /
          Math.max(threshold, MIN_BASS)
      )
    );

    return {
      isBeat: true,
      strength,
    };
  }

  reset(): void {
    this.baseline = null;
    this.previousBass = 0;

    this.lastBeatTime = -Infinity;
    this.lastSampleTime = -Infinity;
  }
}
