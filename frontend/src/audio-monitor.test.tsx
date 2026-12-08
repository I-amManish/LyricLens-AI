
import {
  cleanup,
  render,
  screen,
  within,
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

describe("Live audio monitor", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    analysis.frame = {
      rms: 0,
      energy: 0,
      bass: 0,
      midrange: 0,
      treble: 0,
    };

    analysis.isAnalyzing = false;
    analysis.error = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("keeps the audio monitor hidden while idle", () => {
    render(<App />);

    expect(
      screen.queryByRole("region", {
        name: "Live audio analysis",
      })
    ).not.toBeInTheDocument();
  });

  it("displays live audio metrics inside the camera workspace", () => {
    analysis.isAnalyzing = true;

    analysis.frame = {
      rms: 0.5,
      energy: 0.25,
      bass: 0.6,
      midrange: 0.3,
      treble: 0.1,
    };

    render(<App />);

    const camera = screen.getByRole(
      "region",
      { name: "Camera preview" }
    );

    const monitor = within(camera).getByRole(
      "region",
      { name: "Live audio analysis" }
    );

    expect(
      within(monitor).getByText("RMS")
    ).toBeInTheDocument();

    expect(
      within(monitor).getByText("Bass")
    ).toBeInTheDocument();

    expect(
      within(monitor).getByText("Midrange")
    ).toBeInTheDocument();

    expect(
      within(monitor).getByText("Treble")
    ).toBeInTheDocument();

    expect(monitor).toHaveTextContent("0.5000");
    expect(monitor).toHaveTextContent("0.6000");
    expect(monitor).toHaveTextContent("0.3000");
    expect(monitor).toHaveTextContent("0.1000");
  });

  it("updates the displayed values as audio changes", () => {
    analysis.isAnalyzing = true;

    const { rerender } = render(<App />);

    analysis.frame = {
      rms: 0.7,
      energy: 0.49,
      bass: 0.8,
      midrange: 0.4,
      treble: 0.2,
    };

    rerender(<App />);

    const monitor = screen.getByRole(
      "region",
      { name: "Live audio analysis" }
    );

    expect(monitor).toHaveTextContent("0.7000");
    expect(monitor).toHaveTextContent("0.8000");
    expect(monitor).toHaveTextContent("0.4000");
    expect(monitor).toHaveTextContent("0.2000");

    analysis.isAnalyzing = false;

    rerender(<App />);

    expect(
      screen.queryByRole("region", {
        name: "Live audio analysis",
      })
    ).not.toBeInTheDocument();
  });

  it("displays audio analysis errors", () => {
    analysis.error =
      "Unable to start audio analysis.";

    render(<App />);

    const monitor = screen.getByRole(
      "region",
      { name: "Live audio analysis" }
    );

    expect(monitor).toHaveTextContent(
      "Unable to start audio analysis."
    );
  });
});
