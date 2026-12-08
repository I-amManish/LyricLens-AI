
import { useEffect } from "react";

import type {
  ChangeEvent,
  ReactNode,
} from "react";

import useMusicPlayer from "./useMusicPlayer";
import usePcAudio from "./usePcAudio";

import AudioAnalysisProvider from "./analysis/AudioAnalysisProvider";

import {
  useAudioAnalysisActions,
} from "./analysis/audioAnalysisContext";

import { MusicContext } from "./musicContext";

import type {
  MusicContextValue,
} from "./musicContext";

interface MusicProviderProps {
  children: ReactNode;
}

function MusicProviderContent({
  children,
}: MusicProviderProps) {
  // Existing local music engine.
  const {
    audioRef,
    musicInputRef,

    trackName,
    musicUrl,
    isPlaying: localIsPlaying,

    currentTime,
    duration,
    volume,
    musicError,

    openMusicSelector,
    pausePlayback,
    togglePlayback,

    handleMusicSelection,
    handleLoadedMetadata,
    handleTimeUpdate,
    handleSeek,
    handleVolumeChange,

    handlePlay,
    handlePause,
    handleMusicError,
  } = useMusicPlayer();

  // Existing PC audio engine.
  const pc = usePcAudio();

  // Audio analysis controls.
  const {
    prepare,
    startLocal,
    startStream,
    stop,
  } = useAudioAnalysisActions();

  const pcStream = pc.stream;

  const localPlaybackDisabled =
    !musicUrl ||
    pc.pcConnected ||
    pc.pcLoading;

  const isPlaying =
    localIsPlaying &&
    !pc.pcConnected;

  const displayedTrackName =
    pc.pcConnected
      ? "PC Audio"
      : trackName || "No track selected";

  const displayedSource =
    pc.pcConnected
      ? "External audio connected"
      : musicUrl
        ? "Local music"
        : "Connect an audio source";

  // Synchronize the selected audio source
  // with the analysis engine.
  useEffect(() => {
    if (pcStream) {
      void startStream(pcStream);

      return;
    }

    const audio = audioRef.current;

    if (isPlaying && musicUrl && audio) {
      void startLocal(audio);

      return;
    }

    stop();
  }, [
    pcStream,
    isPlaying,
    musicUrl,
    audioRef,
    startLocal,
    startStream,
    stop,
  ]);

  // Prepare audio analysis while handling
  // a genuine user interaction.
  function selectMusicFile() {
    void prepare();

    openMusicSelector();
  }

  function selectMusic(
    event: ChangeEvent<HTMLInputElement>
  ) {
    handleMusicSelection(
      event,
      () => {
        pc.disconnectPcAudio();

        void prepare();
      }
    );
  }

  async function toggleLocalPlayback() {
    if (localPlaybackDisabled) {
      return;
    }

    if (!localIsPlaying) {
      void prepare();
    }

    await togglePlayback();
  }

  function togglePcAudio() {
    if (pc.pcConnected) {
      pc.disconnectPcAudio();

      return;
    }

    if (pc.pcLoading) {
      return;
    }

    // Do not await preparation here.
    // Screen/audio sharing requires direct
    // browser user activation.
    void prepare();

    void pc.connectPcAudio(
      pausePlayback
    );
  }

  // Expose existing playback state and controls.
  // Live audio metrics use a separate context.
  const contextValue: MusicContextValue = {
    local: {
      currentTime,
      duration,
      volume,
      musicError,

      openMusicSelector: selectMusicFile,

      togglePlayback: toggleLocalPlayback,

      handleSeek,
      handleVolumeChange,
    },

    pc,

    isPlaying,
    localPlaybackDisabled,

    displayedTrackName,
    displayedSource,

    togglePcAudio,
  };

  return (
    <MusicContext.Provider
      value={contextValue}
    >
      {/* Single hidden music input */}
      <input
        ref={musicInputRef}
        type="file"
        accept="audio/*"
        aria-label="Select music file"
        className="hidden"
        onChange={selectMusic}
      />

      {/* Single local audio element */}
      <audio
        ref={audioRef}
        aria-label="Music audio"
        preload="metadata"
        onPlay={() => {
          if (pc.pcConnected) {
            pausePlayback();
          } else {
            handlePlay();
          }
        }}
        onPause={handlePause}
        onEnded={handlePause}
        onLoadedMetadata={
          handleLoadedMetadata
        }
        onDurationChange={
          handleLoadedMetadata
        }
        onTimeUpdate={
          handleTimeUpdate
        }
        onError={handleMusicError}
      />

      {children}
    </MusicContext.Provider>
  );
}

export default function MusicProvider({
  children,
}: MusicProviderProps) {
  return (
    <AudioAnalysisProvider>
      <MusicProviderContent>
        {children}
      </MusicProviderContent>
    </AudioAnalysisProvider>
  );
}
