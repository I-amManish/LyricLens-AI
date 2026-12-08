
import { useMemo } from "react";

import type { ReactNode } from "react";

import useAudioAnalysis from "./useAudioAnalysis";

import {
  AudioAnalysisActionsContext,
  AudioMetricsContext,
} from "./audioAnalysisContext";

import type {
  AudioAnalysisActions,
  AudioMetrics,
} from "./audioAnalysisContext";

interface AudioAnalysisProviderProps {
  children: ReactNode;
}

export default function AudioAnalysisProvider({
  children,
}: AudioAnalysisProviderProps) {
  const {
    frame,
    isAnalyzing,
    error,

    beatCount = 0,
    beatStrength = 0,

    prepare,
    startLocal,
    startStream,
    stop,
  } = useAudioAnalysis();

  // Controls remain stable between audio frames.
  const actions = useMemo<AudioAnalysisActions>(
    () => ({
      prepare,
      startLocal,
      startStream,
      stop,
    }),
    [
      prepare,
      startLocal,
      startStream,
      stop,
    ]
  );

  // Only metric subscribers receive
  // continuous analysis updates.
  const metrics = useMemo<AudioMetrics>(
    () => ({
      frame,
      isAnalyzing,
      error,

      beatCount,
      beatStrength,
    }),
    [
      frame,
      isAnalyzing,
      error,
      beatCount,
      beatStrength,
    ]
  );

  return (
    <AudioAnalysisActionsContext.Provider
      value={actions}
    >
      <AudioMetricsContext.Provider
        value={metrics}
      >
        {children}
      </AudioMetricsContext.Provider>
    </AudioAnalysisActionsContext.Provider>
  );
}
