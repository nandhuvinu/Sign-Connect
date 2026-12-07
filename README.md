# SignConnect

SignConnect is a browser-based assistive communication prototype for Indian Sign Language (ISL) learning and live conversations between Deaf and hearing participants. It combines webcam hand tracking, speech features, multilingual translation, and WebRTC video rooms.

## Features

- **ISL Learning Academy** — browse and filter lessons, review handshape guidance, hear translations, and practise with webcam-based feedback.
- **Live communication studio** — join a room for peer-to-peer video, live captions, sign recognition, translated messages, and text-to-speech.
- **Multilingual support** — English, Hindi, Kannada, Tamil, Telugu, Malayalam, Marathi, and Bengali.
- **Accessibility preferences** — high-contrast captions, light/dark theme, speech rate, voice pitch, and automatic speech options.
- **ISLRTC course video** — an embedded general ISL course. It is not a video demonstration for each selected sign; playback may depend on the browser's video codec support.

## Requirements

- [Bun](https://bun.sh/) for installing dependencies and running the server.
- A modern browser. Allow camera and microphone access for live practice and calls. Camera access generally requires `localhost` or HTTPS.
- A Gemini API key for AI-powered translation and sentence interpretation. The rest of the interface can be explored without it.

## Run locally

```powershell
bun install
Copy-Item .env.example .env
```

Add your Gemini API key to `.env`:

```env
GEMINI_API_KEY=your_api_key
```

Start the application:

```powershell
bun server.ts
```

Open [http://localhost:3000](http://localhost:3000). Do not commit `.env` or share your API key.

## Development commands

```powershell
bun run lint
bun run build
```

The server uses port `3000` by default; set `PORT` to use a different port.

## Project structure

- `src/App.tsx` — app navigation, overview, dashboard, and settings.
- `src/components/ISLLearningAcademy.tsx` — sign library, lessons, and practice UI.
- `src/components/VideoCallStudio.tsx` — live room, media controls, captions, and messaging.
- `src/components/HandTrackerCanvas.tsx` — webcam capture and MediaPipe hand tracking.
- `src/utils/islGestureClassifier.ts` — local sign definitions and gesture classification.
- `server.ts` — HTTP API and WebSocket room signaling.

## Important limitations

This is a prototype, not a certified interpreter or a replacement for a qualified ISL interpreter. The local gesture classifier covers a limited set of signs and handshapes; it does not recognize all conversational or dynamic ISL. Browser speech recognition, camera access, and embedded video availability vary by browser and device.
