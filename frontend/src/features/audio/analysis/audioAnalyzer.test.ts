
import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { AudioAnalyzer } from "./audioAnalyzer";

function createAudioContext() {
  const destination = {};

  const localSource = {
    connect: vi.fn(),
    disconnect: vi.fn(),
  };

  const streamSource = {
    connect: vi.fn(),
    disconnect: vi.fn(),
  };

  const analyser = {
    fftSize: 2048,
    frequencyBinCount: 1024,
    smoothingTimeConstant: 0,

    connect: vi.fn(),
    disconnect: vi.fn(),

    getFloatTimeDomainData: vi.fn(
      (data: Float32Array) => {
        data.fill(0.5);
      }
    ),

    getFloatFrequencyData: vi.fn(
      (data: Float32Array) => {
        data.fill(-20);
      }
    ),
  };

  const context = {
    sampleRate: 48000,
    state: "running",
    destination,

    createAnalyser: vi.fn(
      () => analyser
    ),

    createMediaElementSource: vi.fn(
      () => localSource
    ),

    createMediaStreamSource: vi.fn(
      () => streamSource
    ),

    resume: vi.fn().mockResolvedValue(undefined),

    close: vi.fn().mockResolvedValue(undefined),
  };

  return {
    context,
    analyser,
    destination,
    localSource,
    streamSource,
  };
}

describe("Web Audio analyzer", () => {
  it("creates an analyser with FFT size 2048", () => {
    const { context, analyser } =
      createAudioContext();

    new AudioAnalyzer(
      context as unknown as AudioContext
    );

    expect(
      context.createAnalyser
    ).toHaveBeenCalledTimes(1);

    expect(analyser.fftSize).toBe(2048);
    expect(
      analyser.smoothingTimeConstant
    ).toBe(0.8);
  });

  it("preserves local playback while analyzing music", () => {
    const {
      context,
      analyser,
      destination,
      localSource,
    } = createAudioContext();

    const engine = new AudioAnalyzer(
      context as unknown as AudioContext
    );

    const audio =
      document.createElement("audio");

    engine.connectLocal(audio);

    expect(
      context.createMediaElementSource
    ).toHaveBeenCalledWith(audio);

    expect(
      localSource.connect
    ).toHaveBeenCalledWith(destination);

    expect(
      localSource.connect
    ).toHaveBeenCalledWith(analyser);
  });

  it("reuses the existing local media source", () => {
    const { context, localSource } =
      createAudioContext();

    const engine = new AudioAnalyzer(
      context as unknown as AudioContext
    );

    const audio =
      document.createElement("audio");

    engine.connectLocal(audio);
    engine.connectLocal(audio);

    expect(
      context.createMediaElementSource
    ).toHaveBeenCalledTimes(1);

    expect(
      localSource.connect
    ).toHaveBeenCalledTimes(2);
  });

  it("analyzes PC audio without replaying it", () => {
    const {
      context,
      analyser,
      destination,
      streamSource,
    } = createAudioContext();

    const engine = new AudioAnalyzer(
      context as unknown as AudioContext
    );

    const stream = {} as MediaStream;

    engine.connectStream(stream);

    expect(
      context.createMediaStreamSource
    ).toHaveBeenCalledWith(stream);

    expect(
      streamSource.connect
    ).toHaveBeenCalledWith(analyser);

    expect(
      streamSource.connect
    ).not.toHaveBeenCalledWith(
      destination
    );

    expect(
      analyser.connect
    ).not.toHaveBeenCalledWith(
      destination
    );
  });

  it("switches sources without interrupting the local speaker connection", () => {
    const {
      context,
      analyser,
      destination,
      localSource,
      streamSource,
    } = createAudioContext();

    const engine = new AudioAnalyzer(
      context as unknown as AudioContext
    );

    const audio =
      document.createElement("audio");

    engine.connectLocal(audio);

    engine.connectStream(
      {} as MediaStream
    );

    expect(
      localSource.disconnect
    ).toHaveBeenCalledWith(analyser);

    expect(
      localSource.disconnect
    ).not.toHaveBeenCalledWith(
      destination
    );

    engine.connectLocal(audio);

    expect(
      streamSource.disconnect
    ).toHaveBeenCalledWith(analyser);

    expect(
      context.createMediaElementSource
    ).toHaveBeenCalledTimes(1);
  });

  it("returns calculated metrics from live audio samples", () => {
    const { context, analyser } =
      createAudioContext();

    const engine = new AudioAnalyzer(
      context as unknown as AudioContext
    );

    engine.connectLocal(
      document.createElement("audio")
    );

    const result = engine.readFrame();

    expect(result.rms).toBeCloseTo(0.5);
    expect(result.energy).toBeCloseTo(0.25);

    expect(result.bass).toBeCloseTo(0.1);
    expect(result.midrange).toBeCloseTo(0.1);
    expect(result.treble).toBeCloseTo(0.1);

    expect(
      analyser.getFloatTimeDomainData
    ).toHaveBeenCalledTimes(1);

    expect(
      analyser.getFloatFrequencyData
    ).toHaveBeenCalledTimes(1);
  });

  it("returns silence when analysis is disconnected", () => {
    const { context } =
      createAudioContext();

    const engine = new AudioAnalyzer(
      context as unknown as AudioContext
    );

    engine.connectLocal(
      document.createElement("audio")
    );

    engine.disconnectAnalysis();

    expect(engine.readFrame()).toEqual({
      rms: 0,
      energy: 0,
      bass: 0,
      midrange: 0,
      treble: 0,
    });
  });

  it("releases audio resources on disposal", async () => {
    const {
      context,
      analyser,
      localSource,
    } = createAudioContext();

    const engine = new AudioAnalyzer(
      context as unknown as AudioContext
    );

    engine.connectLocal(
      document.createElement("audio")
    );

    await engine.dispose();

    expect(
      localSource.disconnect
    ).toHaveBeenCalled();

    expect(
      analyser.disconnect
    ).toHaveBeenCalled();

    expect(
      context.close
    ).toHaveBeenCalledTimes(1);
  });
});
