
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  analyzeAudioFrame,
} from "./audioAnalysis";

const SAMPLE_RATE = 16000;
const FFT_SIZE = 256;

function createSpectrum() {
  return new Float32Array(
    FFT_SIZE / 2
  ).fill(-Infinity);
}

describe("Audio analysis engine", () => {
  it("returns zero energy for silence", () => {
    const result = analyzeAudioFrame(
      new Float32Array(FFT_SIZE),
      createSpectrum(),
      SAMPLE_RATE,
      FFT_SIZE
    );

    expect(result.rms).toBe(0);
    expect(result.energy).toBe(0);
    expect(result.bass).toBe(0);
    expect(result.midrange).toBe(0);
    expect(result.treble).toBe(0);
  });

  it("calculates RMS amplitude correctly", () => {
    const waveform = new Float32Array([
      0.5,
      -0.5,
      0.5,
      -0.5,
    ]);

    const result = analyzeAudioFrame(
      waveform,
      createSpectrum(),
      SAMPLE_RATE,
      FFT_SIZE
    );

    expect(result.rms).toBeCloseTo(0.5);
  });

  it("calculates mean-square audio energy", () => {
    const waveform = new Float32Array([
      0.5,
      -0.5,
      0.5,
      -0.5,
    ]);

    const result = analyzeAudioFrame(
      waveform,
      createSpectrum(),
      SAMPLE_RATE,
      FFT_SIZE
    );

    expect(result.energy).toBeCloseTo(0.25);
  });

  it("detects bass frequencies independently", () => {
    const spectrum = createSpectrum();

    // FFT bins: 62.5, 125, 187.5 Hz
    spectrum.fill(-20, 1, 4);

    const result = analyzeAudioFrame(
      new Float32Array(FFT_SIZE),
      spectrum,
      SAMPLE_RATE,
      FFT_SIZE
    );

    expect(result.bass).toBeCloseTo(0.1);
    expect(result.midrange).toBe(0);
    expect(result.treble).toBe(0);
  });

  it("detects midrange frequencies independently", () => {
    const spectrum = createSpectrum();

    // FFT bins: 250 Hz to below 4000 Hz
    spectrum.fill(-20, 4, 64);

    const result = analyzeAudioFrame(
      new Float32Array(FFT_SIZE),
      spectrum,
      SAMPLE_RATE,
      FFT_SIZE
    );

    expect(result.bass).toBe(0);
    expect(result.midrange).toBeCloseTo(0.1);
    expect(result.treble).toBe(0);
  });

  it("detects treble frequencies independently", () => {
    const spectrum = createSpectrum();

    // FFT bins: 4000 Hz and above
    spectrum.fill(-20, 64);

    const result = analyzeAudioFrame(
      new Float32Array(FFT_SIZE),
      spectrum,
      SAMPLE_RATE,
      FFT_SIZE
    );

    expect(result.bass).toBe(0);
    expect(result.midrange).toBe(0);
    expect(result.treble).toBeCloseTo(0.1);
  });

  it("handles empty audio data safely", () => {
    const result = analyzeAudioFrame(
      new Float32Array(0),
      new Float32Array(0),
      SAMPLE_RATE,
      FFT_SIZE
    );

    expect(result).toEqual({
      rms: 0,
      energy: 0,
      bass: 0,
      midrange: 0,
      treble: 0,
    });
  });
});
