
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { AudioAnalyzer } from "./features/audio/analysis/audioAnalyzer";

import AudioAnalysisProvider from "./features/audio/analysis/AudioAnalysisProvider";

import AudioMonitor from "./features/audio/analysis/AudioMonitor";

import {
  useAudioAnalysisActions,
} from "./features/audio/analysis/audioAnalysisContext";

vi.mock(
  "./features/audio/analysis/audioAnalyzer",
  () => ({
    AudioAnalyzer: vi.fn(),
  })
);

const engine = {
  connectLocal: vi.fn(),
  connectStream: vi.fn(),
  disconnectAnalysis: vi.fn(),
  readFrame: vi.fn(),
  resume: vi.fn(),
  dispose: vi.fn(),
};

const callbacks = new Map<
  number,
  FrameRequestCallback
>();

let nextFrameId = 0;

const audio =
  document.createElement("audio");

const stream = {} as MediaStream;

function TestControls() {
  const {
    startLocal,
    startStream,
    stop,
  } = useAudioAnalysisActions();

  return (
    <>
      <button
        onClick={() => {
          void startLocal(audio);
        }}
      >
        Start local
      </button>

      <button
        onClick={() => {
          void startStream(stream);
        }}
      >
        Start PC audio
      </button>

      <button onClick={stop}>
        Stop
      </button>

      <AudioMonitor />
    </>
  );
}

function renderMonitor() {
  render(
    <AudioAnalysisProvider>
      <TestControls />
    </AudioAnalysisProvider>
  );
}

async function clickControl(
  name: string
) {
  await act(async () => {
    fireEvent.click(
      screen.getByRole("button", {
        name,
      })
    );
  });
}

function sample(
  bass: number,
  timestamp: number
) {
  engine.readFrame.mockReturnValue({
    rms: 0.2,
    energy: 0.04,
    bass,
    midrange: 0.01,
    treble: 0.01,
  });

  act(() => {
    const pending = [
      ...callbacks.values(),
    ];

    callbacks.clear();

    for (const callback of pending) {
      callback(timestamp);
    }
  });
}

function expectBeatCount(
  count: number
) {
  expect(
    screen.getByLabelText(
      "Detected beats"
    )
  ).toHaveTextContent(
    new RegExp(`^${count}$`)
  );
}

describe("Live beat detection integration", () => {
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

    vi.mocked(
      AudioAnalyzer
    ).mockImplementation(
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

  it("displays detected beats from live audio", async () => {
    renderMonitor();

    await clickControl("Start local");

    sample(0.01, 100);

    expectBeatCount(0);

    sample(0.2, 120);

    expectBeatCount(1);

    sample(0.2, 140);

    expectBeatCount(1);

    sample(0.01, 600);
    sample(0.25, 620);

    expectBeatCount(2);
  });

  it("resets beat history when switching audio sources", async () => {
    renderMonitor();

    await clickControl("Start local");

    sample(0.01, 100);
    sample(0.2, 120);

    expectBeatCount(1);

    await clickControl(
      "Start PC audio"
    );

    expectBeatCount(0);

    sample(0.01, 500);
    sample(0.2, 520);

    expectBeatCount(1);
  });

  it("clears beat history after stopping and restarting", async () => {
    renderMonitor();

    await clickControl("Start local");

    sample(0.01, 100);
    sample(0.2, 120);

    expectBeatCount(1);

    await clickControl("Stop");

    expect(
      screen.queryByRole("region", {
        name: "Live audio analysis",
      })
    ).not.toBeInTheDocument();

    await clickControl("Start local");

    expectBeatCount(0);
  });
});
