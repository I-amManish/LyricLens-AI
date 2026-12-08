
import {
  act,
  cleanup,
  renderHook,
} from "@testing-library/react";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  AudioAnalyzer,
} from "./audioAnalyzer";

import useAudioAnalysis from "./useAudioAnalysis";

vi.mock("./audioAnalyzer", () => ({
  AudioAnalyzer: vi.fn(),
}));

const ZERO_FRAME = {
  rms: 0,
  energy: 0,
  bass: 0,
  midrange: 0,
  treble: 0,
};

const ACTIVE_FRAME = {
  rms: 0.5,
  energy: 0.25,
  bass: 0.6,
  midrange: 0.3,
  treble: 0.1,
};

const engine = {
  connectLocal: vi.fn(),
  connectStream: vi.fn(),
  disconnectAnalysis: vi.fn(),

  readFrame: vi.fn(),

  resume: vi.fn(),
  dispose: vi.fn(),
};

const analyzerMock =
  vi.mocked(AudioAnalyzer);

const callbacks = new Map<
  number,
  FrameRequestCallback
>();

let nextFrameId = 0;

function runAnimationFrame(
  timestamp = 100
) {
  const pending = [
    ...callbacks.values(),
  ];

  callbacks.clear();

  for (const callback of pending) {
    callback(timestamp);
  }
}

describe("Real-time audio analysis hook", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    callbacks.clear();
    nextFrameId = 0;

    engine.resume.mockResolvedValue(
      undefined
    );

    engine.dispose.mockResolvedValue(
      undefined
    );

    engine.readFrame.mockReturnValue(
      ACTIVE_FRAME
    );

    analyzerMock.mockImplementation(
      function () {
        return engine as unknown as AudioAnalyzer;
      }
    );

    vi.stubGlobal(
      "AudioContext",
      class {}
    );

    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn(
        (callback: FrameRequestCallback) => {
          const id = ++nextFrameId;

          callbacks.set(id, callback);

          return id;
        }
      )
    );

    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id: number) => {
        callbacks.delete(id);
      })
    );
  });

  afterEach(() => {
    cleanup();

    callbacks.clear();

    vi.unstubAllGlobals();
  });

  it("starts idle without creating an audio context", () => {
    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    expect(
      result.current.frame
    ).toEqual(ZERO_FRAME);

    expect(
      result.current.isAnalyzing
    ).toBe(false);

    expect(
      analyzerMock
    ).not.toHaveBeenCalled();

    expect(callbacks.size).toBe(0);
  });

  it("prepares the audio engine without starting sampling", async () => {
    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    await act(async () => {
      await result.current.prepare();
    });

    expect(
      analyzerMock
    ).toHaveBeenCalledTimes(1);

    expect(
      engine.resume
    ).toHaveBeenCalledTimes(1);

    expect(
      result.current.isAnalyzing
    ).toBe(false);

    expect(callbacks.size).toBe(0);
  });

  it("starts analyzing local music", async () => {
    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    const audio =
      document.createElement("audio");

    await act(async () => {
      await result.current.startLocal(
        audio
      );
    });

    expect(
      engine.connectLocal
    ).toHaveBeenCalledWith(audio);

    expect(
      result.current.isAnalyzing
    ).toBe(true);

    expect(callbacks.size).toBe(1);
  });

  it("publishes live audio metrics", async () => {
    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    await act(async () => {
      await result.current.startLocal(
        document.createElement("audio")
      );
    });

    act(() => {
      runAnimationFrame();
    });

    expect(
      result.current.frame
    ).toEqual(ACTIVE_FRAME);

    expect(
      engine.readFrame
    ).toHaveBeenCalled();

    expect(callbacks.size).toBe(1);
  });

  it("switches to PC audio without creating another engine", async () => {
    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    const audio =
      document.createElement("audio");

    const stream = {} as MediaStream;

    await act(async () => {
      await result.current.startLocal(
        audio
      );
    });

    await act(async () => {
      await result.current.startStream(
        stream
      );
    });

    expect(
      engine.connectStream
    ).toHaveBeenCalledWith(stream);

    expect(
      analyzerMock
    ).toHaveBeenCalledTimes(1);

    expect(
      result.current.isAnalyzing
    ).toBe(true);

    expect(callbacks.size).toBe(1);
  });

  it("stops sampling and resets audio metrics", async () => {
    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    await act(async () => {
      await result.current.startLocal(
        document.createElement("audio")
      );
    });

    act(() => {
      runAnimationFrame();
    });

    act(() => {
      result.current.stop();
    });

    expect(
      engine.disconnectAnalysis
    ).toHaveBeenCalled();

    expect(
      result.current.frame
    ).toEqual(ZERO_FRAME);

    expect(
      result.current.isAnalyzing
    ).toBe(false);

    expect(callbacks.size).toBe(0);
  });

  it("handles audio context resume failures safely", async () => {
    engine.resume.mockRejectedValue(
      new Error("Audio context blocked")
    );

    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    await act(async () => {
      await result.current.startLocal(
        document.createElement("audio")
      );
    });

    expect(
      result.current.error
    ).not.toBe("");

    expect(
      result.current.isAnalyzing
    ).toBe(false);

    expect(
      engine.connectLocal
    ).not.toHaveBeenCalled();

    expect(callbacks.size).toBe(0);
  });

  it("does not restart analysis after a pending start is cancelled", async () => {
    let resolveResume!: () => void;

    engine.resume.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveResume = resolve;
      })
    );

    const { result } = renderHook(
      () => useAudioAnalysis()
    );

    let pending!: Promise<void>;

    act(() => {
      pending = result.current.startLocal(
        document.createElement("audio")
      );
    });

    act(() => {
      result.current.stop();
    });

    await act(async () => {
      resolveResume();
      await pending;
    });

    expect(
      engine.connectLocal
    ).not.toHaveBeenCalled();

    expect(
      result.current.isAnalyzing
    ).toBe(false);

    expect(callbacks.size).toBe(0);
  });

  it("disposes the engine when unmounted", async () => {
    const { result, unmount } =
      renderHook(
        () => useAudioAnalysis()
      );

    await act(async () => {
      await result.current.startLocal(
        document.createElement("audio")
      );
    });

    unmount();

    expect(
      engine.dispose
    ).toHaveBeenCalledTimes(1);

    expect(callbacks.size).toBe(0);
  });
});
