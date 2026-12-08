
# LyricLens AI

> Don't just listen to music. Become the music.

An open-source, local-first creative music studio combining artificial intelligence, computer vision, touchless interaction, real-time audio analysis, music visualization, karaoke, audio remixing, and personalized artwork.

![License](https://img.shields.io/badge/License-Apache_2.0-blue)
![Tests](https://img.shields.io/badge/Tests-184_passed-brightgreen)
![Build](https://img.shields.io/badge/Build-Passing-brightgreen)
![React](https://img.shields.io/badge/React-20232A?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)

## Table of Contents

- [Project Status](#project-status)
- [Preview](#preview)
- [Implemented Features](#implemented-features)
- [System Architecture](#system-architecture)
- [Technical Workflows](#technical-workflows)
- [Getting Started](#getting-started)
- [How to Use](#how-to-use)
- [Local AI Assets](#local-ai-assets)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Testing and Verification](#testing-and-verification)
- [Current Limitations](#current-limitations)
- [Development Roadmap](#development-roadmap)
- [Project Principles](#project-principles)
- [License](#license)

## Project Status

Under active development.

The current implementation includes:

- Spatial studio interface
- Webcam integration
- Local music playback
- Authorized PC audio capture
- AI hand tracking
- Touchless gesture interaction
- Real-time audio analysis
- Adaptive beat detection
- Live audio monitoring

**Next milestone:** Music-reactive visualization.

## Preview

<!-- Add your application screenshots here. -->

<!--
### Live Studio

![Live Studio](docs/images/studio-preview.png)

### Gesture Controls

![Gesture Controls](docs/images/gesture-preview.png)

### Audio Analysis

![Audio Analysis](docs/images/audio-analysis-preview.png)

### Beat Detection

![Beat Detection](docs/images/beat-detection-preview.png)
-->

## Implemented Features

### Live Studio

- Maximized webcam workspace
- Soft Silver spatial interface
- Transparent music playback overlay
- Integrated audio-source controls
- Camera fullscreen mode
- Responsive studio layout

### Music Playback

- Local audio file playback
- Play and pause
- Playback progress and seeking
- Volume adjustment
- Automatic playback when replacing an existing track
- Authorized browser-based PC audio capture

### AI Gesture Control

- Real-time MediaPipe hand landmark detection
- Single green fingertip cursor
- Direct fingertip-based button targeting
- Thumb and index finger pinch interaction
- Pinch locking
- Hand-loss detection
- Mirrored and cropped webcam coordinate mapping
- Local model inference

### Real-Time Audio Analysis

- Web Audio API-based audio engine
- Fast Fourier Transform (FFT)
- Waveform analysis
- Root Mean Square (RMS) amplitude
- Signal energy calculation
- Bass frequency analysis
- Midrange frequency analysis
- Treble frequency analysis
- Local music and PC audio analysis
- Automatic audio-source switching
- Separate audio metrics and playback control contexts
- Audio resource management

### Adaptive Beat Detection

- Real-time bass-onset detection
- Adaptive detection thresholds
- Dynamic baseline smoothing
- Silence rejection
- Duplicate beat prevention
- Sustained bass rejection
- Normalized beat strength
- Live beat counter
- Automatic detection history reset

### Live Audio Monitor

- Real-time RMS meter
- Bass meter
- Midrange meter
- Treble meter
- Detected beat counter
- Beat strength meter
- Automatic visibility management
- Audio analysis error reporting
- Non-interactive camera overlay

## System Architecture

### 1. Overall Application Architecture

LyricLens AI combines independent camera, gesture, music, and audio analysis modules through a shared studio interface.

```mermaid
flowchart TD
    U[User] --> S[LyricLens AI Studio]

    S --> C[Webcam Engine]
    S --> M[Music Engine]

    C --> V[Live Camera Workspace]
    C --> H[MediaPipe Hand Tracking]

    H --> G[Gesture Controller]
    G --> S

    M --> L[Local Music]
    M --> P[Authorized PC Audio]

    L --> A[Audio Analysis Engine]
    P --> A

    A --> B[Adaptive Beat Detector]
    A --> D[Live Audio Monitor]

    B --> D

    A -. Future .-> X[Music Reactive Visualizer]
    B -. Future .-> X
```

The application uses a modular architecture to keep individual features independently testable and maintainable.

## Technical Workflows

### 2. Webcam Lifecycle

The webcam engine manages camera permission, video streaming, display, and resource cleanup.

```mermaid
flowchart TD
    A[Enable Camera] --> B[Request Browser Permission]

    B --> C{Permission Granted?}

    C -->|No| D[Display Camera Error]
    C -->|Yes| E[Create MediaStream]

    E --> F[Attach Stream to Video Element]
    F --> G[Display Mirrored Camera]

    G --> H{Disable Camera or Unmount?}

    H -->|No| G
    H -->|Yes| I[Stop MediaStream Tracks]

    I --> J[Release Camera Resources]
```

Camera access requires explicit browser permission. Camera resources are released when the camera is disabled or its owning component is unmounted.

### 3. AI Gesture Recognition

MediaPipe Hand Landmarker processes webcam frames locally and extracts hand landmarks.

The index fingertip controls the interaction cursor, while a thumb-index pinch activates supported interface controls.

```mermaid
flowchart TD
    A[Webcam Frames] --> B[MediaPipe Hand Landmarker]

    B --> C{Hand Detected?}

    C -->|No| D[Clear Fingertip Marker]
    C -->|Yes| E[Extract Hand Landmarks]

    E --> F[Extract Index Fingertip]
    F --> G[Map Mirrored Video Coordinates]

    G --> H[Display Green Fingertip Cursor]

    H --> I{New Pinch Detected?}

    I -->|No| A
    I -->|Yes| J[Lock Interaction Position]

    J --> K{Supported Button Targeted?}

    K -->|Yes| L[Activate Button]
    K -->|No| M[No Action]

    L --> N[Wait for Pinch Release]
    M --> N

    N --> A
    D --> A
```

The gesture system reuses the existing webcam stream instead of requesting an additional camera stream.

Pinch locking reduces unintended movement during interaction.

Browser-protected operations still require genuine user interaction.

### 4. Local Music Playback

Local audio files are loaded into an HTML audio element using browser-generated object URLs.

```mermaid
flowchart TD
    A[Select Local Music] --> B{Valid Audio File?}

    B -->|No| C[Display Error]
    B -->|Yes| D[Create Object URL]

    D --> E[Disconnect PC Audio if Active]
    E --> F[Load HTML Audio Element]

    F --> G{Replacing Existing Track?}

    G -->|No| H[Wait for Play]
    G -->|Yes| I[Automatic Playback]

    H --> I

    I --> J[Music Playback]
    J --> K[Audio Analysis Engine]
    J --> L[Playback Controls]

    L --> M[Play and Pause]
    L --> N[Seek]
    L --> O[Volume Adjustment]

    M --> P{Playback Paused?}
    P -->|Yes| Q[Stop Audio Analysis]
    P -->|No| K
```

The first selected track waits for the user to press Play. Replacing an existing track automatically starts playback.

Previous object URLs are released to avoid unnecessary memory usage.

### 5. Authorized PC Audio Capture

The PC audio feature captures authorized audio through the browser Screen Capture API.

```mermaid
flowchart TD
    A[Connect PC Audio] --> B[Browser Sharing Dialog]

    B --> C{Sharing Authorized?}

    C -->|No| D[Display Capture Error]
    C -->|Yes| E[Receive MediaStream]

    E --> F{Live Audio Track Available?}

    F -->|No| G[Release Capture Tracks]
    G --> D

    F -->|Yes| H[Disable Unused Video Tracks]

    H --> I[Pause Local Music]
    I --> J[Connect MediaStream Audio Source]

    J --> K[Web Audio Analysis]
    K --> L[Live Audio Monitor]

    L --> M{Disconnected or Sharing Ended?}

    M -->|No| K
    M -->|Yes| N[Stop Capture Tracks]

    N --> O[Disconnect Audio Analysis]
    O --> P[Reset Audio Metrics]
```

Captured PC audio is analyzed without routing it through an additional speaker output.

LyricLens AI does not bypass browser permissions or directly control external music applications.

### 6. Real-Time Audio Analysis

The audio engine uses the Web Audio API to extract time-domain and frequency-domain information from an active audio source.

```mermaid
flowchart TD
    A[Local Music] --> C[Web Audio API]
    B[Authorized PC Audio] --> C

    C --> D[AnalyserNode]

    D --> E[Time Domain Samples]
    D --> F[Frequency Domain Samples]

    E --> G[Calculate RMS]
    E --> H[Calculate Energy]

    F --> I[Calculate Bass]
    F --> J[Calculate Midrange]
    F --> K[Calculate Treble]

    I --> L[Adaptive Beat Detector]

    L --> M[Beat Count]
    L --> N[Beat Strength]

    G --> O[Audio Metrics Context]
    H --> O
    I --> O
    J --> O
    K --> O
    M --> O
    N --> O

    O --> P[Live Audio Monitor]
    O -. Future .-> Q[Reactive Visual Effects]
```

#### Audio Metrics

| Metric | Description |
|--------|-------------|
| RMS | Effective waveform amplitude |
| Energy | Mean squared waveform amplitude |
| Bass | Approximately 20–250 Hz |
| Midrange | 250–4000 Hz |
| Treble | 4000 Hz upward |
| Beat count | Detected bass onsets in the current session |
| Beat strength | Normalized intensity of the latest detected beat |

Energy is calculated internally and is available for future creative effects.

#### Mathematical Foundation

For a waveform containing N samples:

Signal energy:

$$
E = \frac{1}{N}\sum_{i=1}^{N}x_i^2
$$

Root Mean Square:

$$
RMS = \sqrt{\frac{1}{N}\sum_{i=1}^{N}x_i^2}
$$

Frequency resolution:

$$
\Delta f = \frac{f_s}{N_{FFT}}
$$

Conversion from decibels to linear amplitude:

$$
A = 10^{dB/20}
$$

Where:

- x represents an audio waveform sample.
- N represents the number of waveform samples.
- f_s represents the audio sampling frequency.
- N_FFT represents the FFT size.
- A represents linear amplitude.

The audio analyzer averages linear spectral amplitudes within each frequency band.

#### Audio Engine Configuration

| Parameter | Value |
|-----------|-------|
| FFT size | 2048 |
| Analyser smoothing | 0.8 |
| Bass lower boundary | 20 Hz |
| Midrange lower boundary | 250 Hz |
| Treble lower boundary | 4000 Hz |

Audio metrics and playback actions are provided through separate React contexts to reduce unnecessary component updates.

### 7. Adaptive Beat Detection Algorithm

The current beat detector uses adaptive bass-onset detection.

A beat is detected when bass amplitude exceeds an adaptive threshold, the amplitude increase is sufficient, and the minimum beat interval has elapsed.

```mermaid
flowchart TD
    A[Read Bass Amplitude and Timestamp] --> B{Valid Input?}

    B -->|No| C[Reject Sample]
    B -->|Yes| D{Baseline Initialized?}

    D -->|No| E[Initialize Baseline and Previous Bass]
    D -->|Yes| F[Calculate Adaptive Threshold]

    F --> G{Bass Exceeds Threshold?}

    G -->|No| H[No Beat]
    G -->|Yes| I{Sufficient Bass Increase?}

    I -->|No| H
    I -->|Yes| J{Minimum Beat Interval Elapsed?}

    J -->|No| H
    J -->|Yes| K[Detect Beat]

    K --> L[Calculate Normalized Strength]
    L --> M[Increment Session Beat Count]

    H --> N[Update Baseline and Previous Bass]
    M --> N

    N --> O[Continue Audio Sampling]

    C --> O
    E --> O

    O --> A
```

#### Adaptive Threshold

$$
T = \max(A_{min}, kB)
$$

Where:

- T is the detection threshold.
- A_min is the minimum threshold.
- k is the threshold multiplier.
- B is the adaptive baseline.

#### Bass Onset

$$
O_t = A_t - A_{t-1}
$$

#### Baseline Smoothing

$$
B_t = B_{t-1} + \alpha(A_t-B_{t-1})
$$

#### Beat Strength

$$
S = \min\left(1,\max\left(0,\frac{A_t-T}{\max(T,A_{min})}\right)\right)
$$

#### Beat Detection Parameters

| Parameter | Initial Value |
|-----------|---------------|
| Minimum beat interval | 250 ms |
| Minimum bass threshold | 0.005 |
| Minimum onset increase | 0.005 |
| Threshold multiplier | 1.5 |
| Baseline smoothing | 0.05 |
| Beat strength range | 0–1 |

These are initial algorithm tuning values.

The detector creates independent detection history for every audio analysis session.

Pausing, restarting, or switching audio sources resets the session metrics.

The current algorithm estimates bass onsets rather than complete musical rhythm or tempo.

### 8. Development and Verification Workflow

LyricLens AI follows incremental, test-driven development.

```mermaid
flowchart TD
    A[Feature Requirements] --> B[Feature Branch]

    B --> C[Write Automated Tests]

    C --> D{Expected RED Failure?}

    D -->|No| E[Review Test Requirements]
    E --> C

    D -->|Yes| F[Implement Feature]

    F --> G{GREEN Tests Pass?}

    G -->|No| H[Systematic Debugging]
    H --> F

    G -->|Yes| I[Refactor if Required]

    I --> J[Full Regression Tests]

    J --> K{All Tests Pass?}

    K -->|No| H
    K -->|Yes| L[ESLint Verification]

    L --> M[Production Build]
    M --> N[Manual Browser Verification]

    N --> O[Git Commit]
    O --> P[Push Feature Branch]

    P --> Q[Review and Merge]
```

The workflow prioritizes correctness, minimal implementation, regression protection, and evidence-based verification.

## Getting Started

### Prerequisites

- Node.js 22.12+ or a compatible newer release
- npm
- Modern web browser
- Webcam for gesture controls
- Internet connection for initial dependency and model installation

Microsoft Edge or Google Chrome is recommended for PC audio sharing.

### Installation

Clone the repository:

```bash
git clone https://github.com/I-amManish/LyricLens-AI.git
cd LyricLens-AI/frontend
```

Install dependencies:

```bash
npm ci
```

Provision local AI assets:

```bash
npm run setup:ai
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed by Vite.

## How to Use

### Local Music

1. Click Add Music.
2. Select an audio file.
3. Press Play.
4. Adjust volume or playback position.
5. Observe live audio metrics.

### Gesture Controls

1. Enable the webcam.
2. Enable Gestures in the application header.
3. Raise your hand in front of the camera.
4. Move your index fingertip over a supported button.
5. Pinch your thumb and index finger together.
6. Release the pinch before performing another action.

The green dot represents the actual interaction position.

### PC Audio

1. Click PC Audio.
2. Select an audio-supported sharing source.
3. Enable audio sharing.
4. Play music in the original application.
5. Observe the real-time audio monitor.
6. Disconnect PC audio when finished.

### Live Beat Detection

1. Play local music or connect authorized PC audio.
2. Observe the live audio monitor.
3. Check the detected beat counter.
4. Observe the strength of the most recently detected beat.
5. Switch audio sources or restart playback to begin a new detection session.

## Local AI Assets

The MediaPipe runtime and Hand Landmarker model are provisioned using:

```bash
npm run setup:ai
```

The setup script:

- Copies the runtime from the installed MediaPipe dependency.
- Downloads a versioned Hand Landmarker model.
- Verifies the model using SHA-256.
- Reuses an existing valid model.

Generated AI assets are excluded from Git.

Hand tracking runs locally after the required assets are installed.

Official documentation:

https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker

## Technology Stack

| Technology | Purpose |
|------------|---------|
| React | Frontend |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| MediaPipe | Computer vision |
| Lucide React | Interface icons |
| HTML Media APIs | Audio and webcam |
| Screen Capture API | Authorized PC audio capture |
| Web Audio API | Real-time audio processing |
| FFT | Frequency-domain analysis |
| Vitest | Automated testing |
| React Testing Library | Integration testing |
| ESLint | Code quality |
| GitHub Actions | Continuous integration |
| Mermaid | Architecture documentation |

## Project Structure

Selected directories and implementation files:

```text
LyricLens-AI/
├── .github/
│   └── workflows/
├── frontend/
│   ├── public/
│   │   ├── mediapipe/
│   │   └── models/
│   ├── scripts/
│   │   └── setup-ai.mjs
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   │   ├── audio/
│   │   │   │   ├── analysis/
│   │   │   │   │   ├── audioAnalysis.ts
│   │   │   │   │   ├── audioAnalyzer.ts
│   │   │   │   │   ├── beatDetector.ts
│   │   │   │   │   ├── useAudioAnalysis.ts
│   │   │   │   │   ├── audioAnalysisContext.ts
│   │   │   │   │   ├── AudioAnalysisProvider.tsx
│   │   │   │   │   ├── AudioMonitor.tsx
│   │   │   │   │   ├── audioAnalysis.test.ts
│   │   │   │   │   ├── audioAnalyzer.test.ts
│   │   │   │   │   ├── beatDetector.test.ts
│   │   │   │   │   └── useAudioAnalysis.test.ts
│   │   │   │   ├── MusicProvider.tsx
│   │   │   │   ├── MusicPlayer.tsx
│   │   │   │   ├── PlaybackOverlay.tsx
│   │   │   │   ├── useMusicPlayer.ts
│   │   │   │   └── usePcAudio.ts
│   │   │   ├── camera/
│   │   │   └── gestures/
│   │   ├── pages/
│   │   ├── utils/
│   │   ├── audio-analysis-integration.test.tsx
│   │   ├── audio-monitor.test.tsx
│   │   ├── beat-analysis-integration.test.tsx
│   │   └── App.tsx
│   └── package.json
├── LICENSE
└── README.md
```

## Testing and Verification

From the frontend directory:

```bash
npm run test
npm run lint
npm run build
```

Run all verification commands together:

```bash
npm run test && npm run lint && npm run build
```

For continuous testing:

```bash
npm run test:watch
```

### Latest Local Verification

| Check | Result |
|-------|--------|
| Test files | 24/24 passed |
| Automated tests | 184/184 passed |
| Audio analysis unit tests | 24/24 passed |
| Audio analysis integration tests | 7/7 passed |
| Audio monitor tests | 4/4 passed |
| Beat detector unit tests | 10/10 passed |
| Beat integration tests | 3/3 passed |
| ESLint | Passed |
| TypeScript compilation | Passed |
| Production build | Passed |

Last verified: December 8, 2026.

### Audio Analysis Test Coverage

| Module | Passing Tests |
|--------|---------------|
| Audio metrics calculation | 7 |
| Audio analyzer engine | 8 |
| Audio analysis hook | 9 |
| Audio source integration | 7 |
| Audio monitor | 4 |
| Beat detector | 10 |
| Beat integration | 3 |
| Total audio analysis tests | 48 |

These results represent the latest local automated verification, not a live CI status.

## Current Limitations

- Previous and next track controls are not implemented.
- Volume and timeline sliders require mouse, keyboard, or touch interaction.
- Browser-protected operations require genuine user interaction.
- Gesture tracking pauses in camera fullscreen mode.
- Filling the camera workspace may crop the webcam image.
- PC audio capture availability depends on browser and operating system support.
- Beat detection currently estimates bass onsets rather than complete musical rhythm.
- Beat detection sensitivity may vary across music genres.
- Beat detection has not been benchmarked against annotated musical datasets.
- Real-time analysis depends on browser scheduling and system resources.
- Music-reactive animations are not yet implemented.
- Advanced creative AI features remain under development.

## Development Roadmap

### Phase 1 — Application Foundation

- [x] Project initialization
- [x] React and TypeScript setup
- [x] Spatial studio interface
- [x] Responsive layout
- [x] Webcam integration
- [x] Camera fullscreen mode
- [x] Maximized camera workspace
- [x] Transparent playback overlay

### Phase 2 — Music and Interaction

- [x] Local music playback
- [x] Playback controls
- [x] Automatic track switching
- [x] Authorized PC audio capture
- [x] Local MediaPipe model provisioning
- [x] AI hand tracking
- [x] Direct fingertip cursor
- [x] Gesture-based playback controls
- [x] Pinch locking
- [ ] Music library
- [ ] Playlists

### Phase 3 — Audio Intelligence

- [x] Web Audio API engine
- [x] Real-time waveform analysis
- [x] RMS and energy calculation
- [x] Frequency-band analysis
- [x] Audio metrics context
- [x] Live audio monitor
- [x] Adaptive beat detection
- [x] Beat strength estimation
- [ ] BPM and tempo estimation
- [ ] Music mood detection

### Phase 4 — Music-Reactive Visualization

- [ ] Music visualizer
- [ ] Beat-reactive animations
- [ ] Reactive lighting
- [ ] Audio-reactive particles
- [ ] Music-driven color palettes
- [ ] Dynamic visual styles
- [ ] Automatic style selection

### Phase 5 — Computer Vision and Spatial Lyrics

- [ ] Body tracking
- [ ] Human segmentation
- [ ] Background effects
- [ ] Spatial lyrics
- [ ] Music-synchronized lyrics
- [ ] Body-outline lyrics
- [ ] Interactive lyric effects

### Phase 6 — AI Creative Studio

- [ ] AI album artwork generation
- [ ] Webcam-based artwork transformation
- [ ] Automatic artwork style selection
- [ ] Cover image capture
- [ ] Image export
- [ ] Video recording and export

### Phase 7 — Karaoke and Audio Remixing

- [ ] Karaoke mode
- [ ] Microphone recording
- [ ] Vocal separation
- [ ] Instrumental playback
- [ ] Audio remixing
- [ ] Audio effects
- [ ] Audio export

### Phase 8 — Advanced Development

- [ ] Advanced voice processing
- [ ] Performance optimization
- [ ] Accessibility improvements
- [ ] Expanded browser compatibility

## Project Principles

- Free and open-source core
- Local-first processing
- Privacy-focused architecture
- Explicit browser permissions
- No mandatory paid API dependencies
- Modular architecture
- Independently testable features
- Test-driven development
- Progressive feature implementation

## License

Licensed under the Apache License, Version 2.0.

Third-party libraries and AI models retain their respective licenses and usage terms.

---

**LyricLens AI — Where music, motion, and creativity meet.**
