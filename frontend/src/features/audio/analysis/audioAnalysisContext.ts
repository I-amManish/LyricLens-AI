
import {
  createContext,
  useContext,
} from "react";

import type {
  AudioAnalysisFrame,
} from "./audioAnalysis";

export interface AudioAnalysisActions {
  prepare: () => Promise<boolean>;

  startLocal: (
    audio: HTMLAudioElement
  ) => Promise<void>;

  startStream: (
    stream: MediaStream
  ) => Promise<void>;

  stop: () => void;
}

export interface AudioMetrics {
  frame: AudioAnalysisFrame;

  isAnalyzing: boolean;
  error: string;

  beatCount: number;
  beatStrength: number;
}

// Stable engine controls.
export const AudioAnalysisActionsContext =
  createContext<AudioAnalysisActions | null>(
    null
  );

// Frequently updated audio metrics.
export const AudioMetricsContext =
  createContext<AudioMetrics | null>(
    null
  );

export function useAudioAnalysisActions() {
  const context = useContext(
    AudioAnalysisActionsContext
  );

  if (!context) {
    throw new Error(
      "useAudioAnalysisActions must be used inside AudioAnalysisProvider."
    );
  }

  return context;
}

export function useAudioMetrics() {
  const context = useContext(
    AudioMetricsContext
  );

  if (!context) {
    throw new Error(
      "useAudioMetrics must be used inside AudioAnalysisProvider."
    );
  }

  return context;
}
