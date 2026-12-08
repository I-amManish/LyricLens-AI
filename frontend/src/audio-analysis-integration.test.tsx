
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import App from "./App";

const analysis = vi.hoisted(() => ({
  frame: {
    rms: 0,
    energy: 0,
    bass: 0,
    midrange: 0,
    treble: 0,
  },

  isAnalyzing: false,
  error: "",

  prepare: vi.fn(),
  startLocal: vi.fn(),
  startStream: vi.fn(),
  stop: vi.fn(),
}));

vi.mock(
  "./features/audio/analysis/useAudioAnalysis",
  () => ({
    default: () => analysis,
  })
);

function selectMusic() {
  fireEvent.change(
    screen.getByLabelText(
      "Select music file"
    ),
    {
      target: {
        files: [
          new File(
            ["test audio"],
            "Test Song.mp3",
            {
              type: "audio/mpeg",
            }
          ),
        ],
      },
    }
  );
}

function getAudio(): HTMLAudioElement {
  return screen.getByLabelText(
    "Music audio"
  ) as HTMLAudioElement;
}

describe("Audio analysis integration", () => {
  let originalMediaDevices:
    | PropertyDescriptor
    | undefined;

  const getDisplayMedia = vi.fn();

  const track = Object.assign(
    new EventTarget(),
    {
      readyState: "live",
      stop: vi.fn(),
    }
  );

  const stream = {
    getTracks: () => [track],
    getAudioTracks: () => [track],
    getVideoTracks: () => [],
  };

  beforeEach(() => {
    vi.resetAllMocks();

    analysis.prepare.mockResolvedValue(
      true
    );

    analysis.startLocal.mockResolvedValue(
      undefined
    );

    analysis.startStream.mockResolvedValue(
      undefined
    );

    originalMediaDevices =
      Object.getOwnPropertyDescriptor(
        navigator,
        "mediaDevices"
      );

    getDisplayMedia.mockResolvedValue(
      stream
    );

    Object.defineProperty(
      navigator,
      "mediaDevices",
      {
        configurable: true,
        value: {
          getDisplayMedia,
        },
      }
    );

    vi.spyOn(
      HTMLMediaElement.prototype,
      "play"
    ).mockResolvedValue(undefined);

    vi.spyOn(
      HTMLMediaElement.prototype,
      "pause"
    ).mockImplementation(() => {});

    vi.stubGlobal(
      "URL",
      class extends URL {
        static createObjectURL =
          vi.fn().mockReturnValue(
            "blob:analysis-music"
          );

        static revokeObjectURL =
          vi.fn();
      }
    );
  });

  afterEach(() => {
    cleanup();

    vi.restoreAllMocks();
    vi.unstubAllGlobals();

    if (originalMediaDevices) {
      Object.defineProperty(
        navigator,
        "mediaDevices",
        originalMediaDevices
      );
    } else {
      Reflect.deleteProperty(
        navigator,
        "mediaDevices"
      );
    }
  });

  it("does not start analysis on application startup", () => {
    render(<App />);

    expect(
      analysis.prepare
    ).not.toHaveBeenCalled();

    expect(
      analysis.startLocal
    ).not.toHaveBeenCalled();

    expect(
      analysis.startStream
    ).not.toHaveBeenCalled();
  });

  it("prepares the audio context when music is selected", () => {
    render(<App />);

    selectMusic();

    expect(
      analysis.prepare
    ).toHaveBeenCalledTimes(1);

    expect(
      analysis.startLocal
    ).not.toHaveBeenCalled();
  });

  it("starts local analysis when music begins playing", async () => {
    render(<App />);

    selectMusic();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Play",
      })
    );

    fireEvent.play(getAudio());

    await waitFor(() => {
      expect(
        analysis.startLocal
      ).toHaveBeenCalledWith(
        getAudio()
      );
    });
  });

  it("stops audio analysis when local playback pauses", async () => {
    render(<App />);

    selectMusic();

    fireEvent.play(getAudio());

    await waitFor(() => {
      expect(
        analysis.startLocal
      ).toHaveBeenCalled();
    });

    analysis.stop.mockClear();

    fireEvent.pause(getAudio());

    await waitFor(() => {
      expect(
        analysis.stop
      ).toHaveBeenCalled();
    });
  });

 
it("does not block PC audio capture while preparing analysis", async () => {
  analysis.prepare.mockReturnValue(
    new Promise<boolean>(() => {})
  );

  render(<App />);

  fireEvent.click(
    screen.getByRole("button", {
      name: "Connect PC Audio",
    })
  );

  expect(
    analysis.prepare
  ).toHaveBeenCalled();

  expect(
    getDisplayMedia
  ).toHaveBeenCalledTimes(1);

  await screen.findByRole("button", {
    name: "Disconnect PC Audio",
  });
});


  it("analyzes the authorized PC audio stream", async () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Connect PC Audio",
      })
    );

    await waitFor(() => {
      expect(
        analysis.startStream
      ).toHaveBeenCalledWith(stream);
    });

    expect(
      analysis.startLocal
    ).not.toHaveBeenCalled();
  });

  it("stops analysis when PC audio is disconnected", async () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Connect PC Audio",
      })
    );

    await waitFor(() => {
      expect(
        analysis.startStream
      ).toHaveBeenCalledWith(stream);
    });

    analysis.stop.mockClear();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Disconnect PC Audio",
      })
    );

    await waitFor(() => {
      expect(
        analysis.stop
      ).toHaveBeenCalled();
    });
  });
});
