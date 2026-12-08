
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { AudioAnalyzer } from "./audioAnalyzer";
import { BeatDetector } from "./beatDetector";

import type {
  AudioAnalysisFrame,
} from "./audioAnalysis";

const ZERO_FRAME: AudioAnalysisFrame = {
  rms: 0,
  energy: 0,
  bass: 0,
  midrange: 0,
  treble: 0,
};

export default function useAudioAnalysis() {
  const engineRef =
    useRef<AudioAnalyzer | null>(null);

  const frameIdRef =
    useRef<number | null>(null);

  const requestRef = useRef(0);
  const mountedRef = useRef(false);

  const [frame, setFrame] =
    useState<AudioAnalysisFrame>(ZERO_FRAME);

  const [isAnalyzing, setIsAnalyzing] =
    useState(false);

  const [error, setError] = useState("");

  const [beatCount, setBeatCount] =
    useState(0);

  const [beatStrength, setBeatStrength] =
    useState(0);

  // Cancel the current animation loop.
  const cancelSampling = useCallback(() => {
    if (frameIdRef.current !== null) {
      cancelAnimationFrame(
        frameIdRef.current
      );

      frameIdRef.current = null;
    }
  }, []);

  // Create the audio engine only when needed.
  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      if (typeof AudioContext === "undefined") {
        throw new Error(
          "Web Audio API is unavailable in this browser."
        );
      }

      const context = new AudioContext();

      try {
        engineRef.current =
          new AudioAnalyzer(context);
      } catch (error) {
        void context.close().catch(() => {});

        throw error;
      }
    }

    return engineRef.current;
  }, []);

  // Prepare during a genuine browser
  // user interaction.
  const prepare = useCallback(async () => {
    if (!mountedRef.current) {
      return false;
    }

    const requestId = requestRef.current;

    setError("");

    try {
      const engine = getEngine();

      await engine.resume();

      return (
        mountedRef.current &&
        requestRef.current === requestId
      );
    } catch {
      if (
        mountedRef.current &&
        requestRef.current === requestId
      ) {
        setError(
          "Unable to initialize audio analysis."
        );
      }

      return false;
    }
  }, [getEngine]);

  // Stop analysis without destroying
  // the reusable audio engine.
  const stop = useCallback(() => {
    requestRef.current += 1;

    cancelSampling();

    engineRef.current?.disconnectAnalysis();

    if (mountedRef.current) {
      setFrame(ZERO_FRAME);
      setIsAnalyzing(false);
      setError("");

      setBeatCount(0);
      setBeatStrength(0);
    }
  }, [cancelSampling]);

  // Connect an audio source and start
  // continuously reading analysis frames.
  const start = useCallback(
    async (
      connect: (engine: AudioAnalyzer) => void
    ): Promise<void> => {
      if (!mountedRef.current) {
        return;
      }

      const requestId = ++requestRef.current;

      cancelSampling();

      setFrame(ZERO_FRAME);
      setIsAnalyzing(false);
      setError("");

      setBeatCount(0);
      setBeatStrength(0);

      try {
        const engine = getEngine();

        engine.disconnectAnalysis();

        await engine.resume();

        // Ignore outdated requests.
        if (
          !mountedRef.current ||
          requestRef.current !== requestId
        ) {
          return;
        }

        connect(engine);

        // Independent beat detection history
        // for each audio analysis session.
        const detector = new BeatDetector();

        setIsAnalyzing(true);

        function sampleFrame(
          timestamp: number
        ) {
          if (
            !mountedRef.current ||
            requestRef.current !== requestId
          ) {
            return;
          }

          frameIdRef.current = null;

          try {
            const nextFrame =
              engine.readFrame();

            const beat = detector.update(
              nextFrame.bass,
              timestamp
            );

            setFrame(nextFrame);

            if (beat.isBeat) {
              setBeatCount(
                (previous) => previous + 1
              );

              setBeatStrength(
                beat.strength
              );
            }

            frameIdRef.current =
              requestAnimationFrame(
                sampleFrame
              );
          } catch {
            stop();

            setError(
              "Unable to read live audio data."
            );
          }
        }

        frameIdRef.current =
          requestAnimationFrame(sampleFrame);
      } catch {
        if (
          mountedRef.current &&
          requestRef.current === requestId
        ) {
          stop();

          setError(
            "Unable to start audio analysis. Please try again."
          );
        }
      }
    },
    [getEngine, cancelSampling, stop]
  );

  // Analyze local music.
  const startLocal = useCallback(
    (audio: HTMLAudioElement) => {
      return start((engine) => {
        engine.connectLocal(audio);
      });
    },
    [start]
  );

  // Analyze authorized PC audio.
  const startStream = useCallback(
    (stream: MediaStream) => {
      return start((engine) => {
        engine.connectStream(stream);
      });
    },
    [start]
  );

  // Release resources on unmount.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      requestRef.current += 1;

      cancelSampling();

      const engine = engineRef.current;

      engineRef.current = null;

      if (engine) {
        void engine.dispose().catch(() => {});
      }
    };
  }, [cancelSampling]);

  return {
    frame,
    isAnalyzing,
    error,

    beatCount,
    beatStrength,

    prepare,
    startLocal,
    startStream,
    stop,
  };
}
