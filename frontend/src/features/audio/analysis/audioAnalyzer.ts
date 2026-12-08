
import {
  analyzeAudioFrame,
} from "./audioAnalysis";

import type {
  AudioAnalysisFrame,
} from "./audioAnalysis";

const FFT_SIZE = 2048;
const SMOOTHING = 0.8;

export class AudioAnalyzer {
  private readonly context: AudioContext;

  private readonly analyser: AnalyserNode;

  private readonly waveform: Float32Array<ArrayBuffer>;

  private readonly spectrum: Float32Array<ArrayBuffer>;

  private localAudio: HTMLAudioElement | null = null;

  private localSource: MediaElementAudioSourceNode | null = null;

  private stream: MediaStream | null = null;

  private streamSource: MediaStreamAudioSourceNode | null = null;

  private activeSource: AudioNode | null = null;

  private disposed = false;

  constructor(context: AudioContext) {
    this.context = context;

    this.analyser =
      context.createAnalyser();

    this.analyser.fftSize =
      FFT_SIZE;

    this.analyser.smoothingTimeConstant =
      SMOOTHING;

    this.waveform = new Float32Array(
      this.analyser.fftSize
    );

    this.spectrum = new Float32Array(
      this.analyser.frequencyBinCount
    );
  }

  private assertActive(): void {
    if (this.disposed) {
      throw new Error(
        "Audio analyzer has been disposed."
      );
    }
  }

  private connectSource(
    source: AudioNode
  ): void {
    if (this.activeSource === source) {
      return;
    }

    this.disconnectAnalysis();

    source.connect(this.analyser);

    this.activeSource = source;
  }

  // Connect local music while preserving
  // normal speaker playback.
  connectLocal(
    audio: HTMLAudioElement
  ): void {
    this.assertActive();

    if (
      this.localAudio &&
      this.localAudio !== audio
    ) {
      throw new Error(
        "The analyzer already owns a local audio element."
      );
    }

    if (!this.localSource) {
      this.localSource =
        this.context.createMediaElementSource(
          audio
        );

      this.localAudio = audio;

      this.localSource.connect(
        this.context.destination
      );
    }

    this.connectSource(
      this.localSource
    );

    // Release references to inactive PC audio.
    this.streamSource = null;
    this.stream = null;
  }

  // Analyze external PC audio without sending
  // it to the speakers a second time.
  connectStream(
    stream: MediaStream
  ): void {
    this.assertActive();

    if (
      this.streamSource &&
      this.stream === stream
    ) {
      this.connectSource(
        this.streamSource
      );

      return;
    }

    const source =
      this.context.createMediaStreamSource(
        stream
      );

    this.connectSource(source);

    this.streamSource = source;
    this.stream = stream;
  }

  // Resume the context after a browser-supported
  // user interaction.
  async resume(): Promise<void> {
    this.assertActive();

    if (
      this.context.state !== "running"
    ) {
      await this.context.resume();
    }
  }

  // Read one frame of time-domain and
  // frequency-domain audio data.
  readFrame(): AudioAnalysisFrame {
    if (
      this.disposed ||
      !this.activeSource ||
      this.context.state !== "running"
    ) {
      return {
        rms: 0,
        energy: 0,
        bass: 0,
        midrange: 0,
        treble: 0,
      };
    }

    this.analyser.getFloatTimeDomainData(
      this.waveform
    );

    this.analyser.getFloatFrequencyData(
      this.spectrum
    );

    return analyzeAudioFrame(
      this.waveform,
      this.spectrum,
      this.context.sampleRate,
      this.analyser.fftSize
    );
  }

  // Disconnect only the analysis connection.
  // Local speaker playback remains connected.
  disconnectAnalysis(): void {
    if (this.activeSource) {
      this.activeSource.disconnect(
        this.analyser
      );

      this.activeSource = null;
    }

    this.waveform.fill(0);
    this.spectrum.fill(-Infinity);
  }

  // Release resources when the audio engine
  // is permanently destroyed.
  async dispose(): Promise<void> {
    if (this.disposed) {
      return;
    }

    this.disposed = true;

    this.disconnectAnalysis();

    this.localSource?.disconnect();

    this.analyser.disconnect();

    this.localSource = null;
    this.localAudio = null;

    this.streamSource = null;
    this.stream = null;

    if (
      this.context.state !== "closed"
    ) {
      await this.context.close();
    }
  }
}
