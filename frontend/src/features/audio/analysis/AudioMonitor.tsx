
import {
  Activity,
  AudioLines,
} from "lucide-react";

import {
  useAudioMetrics,
} from "./audioAnalysisContext";

interface AudioMeterProps {
  label: string;
  value: number;
  color: string;
}

function AudioMeter({
  label,
  value,
  color,
}: AudioMeterProps) {
  const safeValue =
    Number.isFinite(value)
      ? Math.max(0, value)
      : 0;

  const percentage =
    Math.min(100, safeValue * 100);

  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-[10px] text-white/70">
        {label}
      </span>

      <div
        aria-hidden="true"
        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10"
      >
        <div
          className={`h-full rounded-full ${color}`}
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>

      <span className="w-12 shrink-0 text-right font-mono text-[10px] tabular-nums text-white/80">
        {safeValue.toFixed(4)}
      </span>
    </div>
  );
}

export default function AudioMonitor() {
  const {
    frame,
    isAnalyzing,
    error,

    beatCount,
    beatStrength,
  } = useAudioMetrics();

  if (!isAnalyzing && !error) {
    return null;
  }

  return (
    <section
      aria-label="Live audio analysis"
      className="
        pointer-events-none
        absolute
        left-0
        top-0
        z-20
        w-52
        max-w-full
        rounded-2xl
        border
        border-white/15
        bg-black/60
        p-3
        text-left
        text-white
        shadow-lg
        backdrop-blur-xl
      "
    >
      <div className="mb-3 flex items-center gap-2">
        <Activity
          size={14}
          className="shrink-0 text-white/80"
        />

        <span className="flex-1 text-xs font-medium">
          Audio analysis
        </span>

        {isAnalyzing && !error && (
          <div className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.6)]" />

            <span className="text-[10px] text-emerald-400">
              Live
            </span>
          </div>
        )}
      </div>

      {error ? (
        <p className="text-xs leading-relaxed text-red-300">
          {error}
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <AudioMeter
              label="RMS"
              value={frame.rms}
              color="bg-slate-200"
            />

            <AudioMeter
              label="Bass"
              value={frame.bass}
              color="bg-blue-300"
            />

            <AudioMeter
              label="Midrange"
              value={frame.midrange}
              color="bg-violet-300"
            />

            <AudioMeter
              label="Treble"
              value={frame.treble}
              color="bg-teal-300"
            />
          </div>

          {/* Beat detection metrics */}
          <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
            <div className="flex items-center gap-2">
              <AudioLines
                size={14}
                className="text-emerald-400"
              />

              <span className="flex-1 text-[10px] text-white/70">
                Detected beats
              </span>

              <output
                aria-label="Detected beats"
                aria-live="off"
                className="font-mono text-lg font-semibold tabular-nums text-emerald-400"
              >
                {beatCount}
              </output>
            </div>

            <AudioMeter
              label="Strength"
              value={beatStrength}
              color="bg-emerald-400"
            />
          </div>
        </>
      )}
    </section>
  );
}
