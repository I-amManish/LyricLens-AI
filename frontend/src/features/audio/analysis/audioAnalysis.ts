
export interface AudioAnalysisFrame {
  rms: number;
  energy: number;
  bass: number;
  midrange: number;
  treble: number;
}

const BASS_MIN = 20;
const MIDRANGE_MIN = 250;
const TREBLE_MIN = 4000;

// Calculate mean-square signal amplitude.
function calculateEnergy(
  waveform: Float32Array
): number {
  if (waveform.length === 0) {
    return 0;
  }

  let sum = 0;

  for (const sample of waveform) {
    sum += sample * sample;
  }

  return sum / waveform.length;
}

// Convert decibels to linear amplitude.
function decibelsToAmplitude(
  decibels: number
): number {
  if (!Number.isFinite(decibels)) {
    return 0;
  }

  return Math.pow(10, decibels / 20);
}

// Extract average amplitudes for frequency bands.
function analyzeFrequencyBands(
  spectrum: Float32Array,
  sampleRate: number,
  fftSize: number
) {
  const frequencyResolution =
    sampleRate / fftSize;

  let bassSum = 0;
  let midrangeSum = 0;
  let trebleSum = 0;

  let bassCount = 0;
  let midrangeCount = 0;
  let trebleCount = 0;

  for (
    let index = 0;
    index < spectrum.length;
    index++
  ) {
    const frequency =
      index * frequencyResolution;

    const amplitude =
      decibelsToAmplitude(spectrum[index]);

    if (frequency < BASS_MIN) {
      continue;
    }

    if (frequency < MIDRANGE_MIN) {
      bassSum += amplitude;
      bassCount++;
    } else if (frequency < TREBLE_MIN) {
      midrangeSum += amplitude;
      midrangeCount++;
    } else {
      trebleSum += amplitude;
      trebleCount++;
    }
  }

  return {
    bass:
      bassCount > 0
        ? bassSum / bassCount
        : 0,

    midrange:
      midrangeCount > 0
        ? midrangeSum / midrangeCount
        : 0,

    treble:
      trebleCount > 0
        ? trebleSum / trebleCount
        : 0,
  };
}

export function analyzeAudioFrame(
  waveform: Float32Array,
  spectrum: Float32Array,
  sampleRate: number,
  fftSize: number
): AudioAnalysisFrame {
  const energy =
    calculateEnergy(waveform);

  const rms = Math.sqrt(energy);

  const bands = analyzeFrequencyBands(
    spectrum,
    sampleRate,
    fftSize
  );

  return {
    rms,
    energy,
    ...bands,
  };
}
