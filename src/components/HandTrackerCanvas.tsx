import React, { useEffect, useRef, useState, useCallback } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  classifyISLHandLandmarks,
  ISL_DICTIONARY,
  ISLSignDefinition,
  RecognizedGestureResult,
} from '../utils/islGestureClassifier';
import { Camera, CameraOff, Sparkles, Eye, Hand, CheckCircle2, AlertTriangle, Mic, MicOff } from 'lucide-react';

interface HandTrackerCanvasProps {
  cameraEnabled: boolean;
  onToggleCamera: () => void;
  targetLanguage: string;
  onGestureRecognized: (result: RecognizedGestureResult) => void;
  onTriggerVisionVerify?: (base64Frame: string) => void;
  isVisionVerifying?: boolean;
  compact?: boolean;
  /** Optional external MediaStream shared with WebRTC RTCPeerConnection */
  externalStream?: MediaStream | null;
  /** Toggle whether MediaPipe ISL hand tracking is actively analyzing frames */
  islRecognitionEnabled?: boolean;
  /** Participant display label for split-screen video conference view */
  participantName?: string;
  micEnabled?: boolean;
  showQuickTriggerBar?: boolean;
}

// MediaPipe 21-point hand skeleton connections
const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16],// Ring
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20], // Pinky & Palm
];

export const HandTrackerCanvas: React.FC<HandTrackerCanvasProps> = ({
  cameraEnabled,
  onToggleCamera,
  targetLanguage,
  onGestureRecognized,
  onTriggerVisionVerify,
  isVisionVerifying = false,
  compact = false,
  externalStream,
  islRecognitionEnabled = true,
  participantName,
  micEnabled,
  showQuickTriggerBar = true,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastEmittedGlossRef = useRef<string>('');
  const lastEmittedTimeRef = useRef<number>(0);
  const holdCounterRef = useRef<{ gloss: string; count: number }>({ gloss: '', count: 0 });

  const [cvStatus, setCvStatus] = useState<'loading' | 'ready' | 'camera_denied' | 'idle'>('loading');
  const [liveResult, setLiveResult] = useState<RecognizedGestureResult | null>(null);
  const [holdProgress, setHoldProgress] = useState<number>(0);
  const [handDetected, setHandDetected] = useState<boolean>(false);

  // Initialize MediaPipe HandLandmarker
  useEffect(() => {
    let isMounted = true;

    async function initMediaPipe() {
      try {
        setCvStatus('loading');
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        const handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
        if (isMounted) {
          landmarkerRef.current = handLandmarker;
          setCvStatus('ready');
        }
      } catch (err) {
        console.warn('MediaPipe GPU delegate fallback to CPU:', err);
        try {
          const vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
          );
          const handLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            },
            runningMode: 'VIDEO',
            numHands: 2,
          });
          if (isMounted) {
            landmarkerRef.current = handLandmarker;
            setCvStatus('ready');
          }
        } catch (fallbackErr) {
          console.error('MediaPipe load error:', fallbackErr);
          if (isMounted) setCvStatus('idle');
        }
      }
    }

    initMediaPipe();

    return () => {
      isMounted = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
      }
    };
  }, []);

  // Manage webcam stream (either external WebRTC stream or self-acquired stream) and real-time detection loop
  useEffect(() => {
    let internalStream: MediaStream | null = null;
    let active = true;

    async function startWebcam() {
      if (!cameraEnabled) {
        if (videoRef.current && !externalStream && videoRef.current.srcObject) {
          const oldStream = videoRef.current.srcObject as MediaStream;
          oldStream.getTracks().forEach((t) => t.stop());
          videoRef.current.srcObject = null;
        }
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        }
        setHandDetected(false);
        setLiveResult(null);
        return;
      }

      // If an external WebRTC MediaStream is provided by VideoCallStudio, bind directly to it
      if (externalStream !== undefined) {
        if (!externalStream) {
          setCvStatus('camera_denied');
          return;
        }
        if (videoRef.current) {
          if (videoRef.current.srcObject !== externalStream) {
            videoRef.current.srcObject = externalStream;
          }
          try {
            await videoRef.current.play();
          } catch {
            // Auto-play handled
          }
          setCvStatus((prev) => (prev === 'camera_denied' ? 'ready' : prev));
          requestAnimationFrame(processVideoFrame);
        }
        return;
      }

      try {
        internalStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: false,
        });
        if (!active) {
          internalStream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = internalStream;
          await videoRef.current.play();
          requestAnimationFrame(processVideoFrame);
        }
      } catch (err) {
        console.warn('Webcam access unavailable or denied:', err);
        if (active) setCvStatus('camera_denied');
      }
    }

    let lastVideoTime = -1;

    function processVideoFrame() {
      if (!active || !cameraEnabled) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;

      if (video && canvas && video.readyState >= 2) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth || 640;
            canvas.height = video.videoHeight || 480;
          }

          ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (!islRecognitionEnabled) {
            setHandDetected(false);
            setHoldProgress(0);
          } else if (landmarker && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            const detections = landmarker.detectForVideo(video, performance.now());

            if (detections.landmarks && detections.landmarks.length > 0) {
              setHandDetected(true);

              // Draw 21-point hand mesh for all detected hands
              detections.landmarks.forEach((landmarks, handIdx) => {
                ctx.strokeStyle = handIdx === 0 ? '#6366F1' : '#A855F7';
                ctx.lineWidth = 3;
                for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
                  const p1 = landmarks[startIdx];
                  const p2 = landmarks[endIdx];
                  if (p1 && p2) {
                    ctx.beginPath();
                    ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
                    ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height);
                    ctx.stroke();
                  }
                }

                landmarks.forEach((lm, idx) => {
                  const isFingertip = [4, 8, 12, 16, 20].includes(idx);
                  ctx.fillStyle = isFingertip ? '#38BDF8' : '#FFFFFF';
                  ctx.beginPath();
                  ctx.arc(lm.x * canvas.width, lm.y * canvas.height, isFingertip ? 6 : 4, 0, Math.PI * 2);
                  ctx.fill();
                  ctx.strokeStyle = '#0F172A';
                  ctx.lineWidth = 1.5;
                  ctx.stroke();
                });
              });

              const primaryLandmarks = detections.landmarks[0];
              const rawHandedness = detections.handednesses?.[0]?.[0]?.categoryName;
              const handedness: 'Left' | 'Right' = rawHandedness === 'Left' ? 'Left' : 'Right';

              const classified = classifyISLHandLandmarks(primaryLandmarks, handedness);
              if (classified) {
                setLiveResult(classified);

                // Hold-for-stability counter (14 frames ~ 0.45s hold triggers emission into sentence buffer)
                if (holdCounterRef.current.gloss === classified.sign.gloss) {
                  holdCounterRef.current.count += 1;
                } else {
                  holdCounterRef.current = { gloss: classified.sign.gloss, count: 1 };
                }

                const progress = Math.min(100, Math.round((holdCounterRef.current.count / 14) * 100));
                setHoldProgress(progress);

                const now = Date.now();
                if (
                  holdCounterRef.current.count === 14 &&
                  (lastEmittedGlossRef.current !== classified.sign.gloss || now - lastEmittedTimeRef.current > 2800)
                ) {
                  lastEmittedGlossRef.current = classified.sign.gloss;
                  lastEmittedTimeRef.current = now;
                  onGestureRecognized(classified);
                }
              } else {
                setHoldProgress(0);
              }
            } else {
              setHandDetected(false);
              setHoldProgress(0);
            }
          }
        }
      }

      animFrameRef.current = requestAnimationFrame(processVideoFrame);
    }

    startWebcam();

    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (internalStream) {
        internalStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraEnabled, externalStream, islRecognitionEnabled, onGestureRecognized]);

  // Capture current video frame for Gemini Vision verification
  const handleCaptureFrameForGemini = useCallback(() => {
    if (!onTriggerVisionVerify || !videoRef.current) return;
    const video = videoRef.current;
    if (video.readyState < 2) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth || 640;
    tempCanvas.height = video.videoHeight || 480;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
    const dataUrl = tempCanvas.toDataURL('image/jpeg', 0.85);
    onTriggerVisionVerify(dataUrl);
  }, [onTriggerVisionVerify]);

  // Interactive gesture trigger (for testing without a physical camera or quick signing)
  const triggerInteractiveSign = (sign: ISLSignDefinition) => {
    const simulatedResult: RecognizedGestureResult = {
      sign,
      confidence: 96,
      handedness: 'Right',
      fingerStates: sign.fingerPattern.map((v) => v === 1) as [boolean, boolean, boolean, boolean, boolean],
      alternatives: [
        { gloss: 'HELLO / NAMASTE', confidence: 72 },
        { gloss: 'GOOD / YES', confidence: 64 },
      ].filter((a) => a.gloss !== sign.gloss),
    };
    setLiveResult(simulatedResult);
    setHoldProgress(100);
    onGestureRecognized(simulatedResult);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Main Video & MediaPipe Landmark Viewport */}
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 ${
          compact ? 'aspect-video max-h-[340px]' : 'aspect-video min-h-[270px] sm:min-h-[320px]'
        }`}
      >
        {/* Mirrored Webcam Video */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full object-cover -scale-x-100 ${cameraEnabled && cvStatus !== 'camera_denied' ? 'block' : 'hidden'}`}
        />

        {/* Mirrored MediaPipe 21-Point Landmark Overlay Canvas */}
        <canvas
          ref={canvasRef}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover -scale-x-100 ${
            cameraEnabled && cvStatus !== 'camera_denied' ? 'block' : 'hidden'
          }`}
        />

        {/* Fallback when Camera is Off or Blocked */}
        {(!cameraEnabled || cvStatus === 'camera_denied') && (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-950 p-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              {cvStatus === 'camera_denied' ? <AlertTriangle className="h-6 w-6" /> : <CameraOff className="h-6 w-6" />}
            </div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-white">
              {cvStatus === 'camera_denied'
                ? 'Local Camera Unavailable — Interactive ISL Sign Pad Ready'
                : 'Your Camera is Off'}
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-300 leading-relaxed">
              {cvStatus === 'camera_denied'
                ? 'Grant camera permission to stream live video & MediaPipe hand tracking to your partner, or use the Quick ISL Gesture Bar below.'
                : 'Turn on your camera to transmit live WebRTC video and run 21-point MediaPipe ISL recognition.'}
            </p>
            <button
              type="button"
              onClick={onToggleCamera}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{cameraEnabled ? 'Retry Camera Access' : 'Turn On Camera'}</span>
            </button>
          </div>
        )}

        {/* Top-Left Participant & Live Computer Vision Status Overlay */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-200">
          {participantName && (
            <>
              <span className="font-semibold text-white">{participantName} (You)</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
            </>
          )}
          <Hand className={`h-3.5 w-3.5 shrink-0 ${islRecognitionEnabled ? 'text-indigo-400' : 'text-slate-500'}`} />
          <span className="font-medium">
            {!islRecognitionEnabled
              ? 'ISL Tracking Paused'
              : cvStatus === 'loading'
              ? 'Loading MediaPipe WASM...'
              : handDetected
              ? '21-Point ISL Active'
              : cameraEnabled && cvStatus === 'ready'
              ? 'ISL Ready (Show Hand)'
              : 'Interactive Signer'}
          </span>
          {liveResult && islRecognitionEnabled && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                {liveResult.confidence}%
              </span>
            </>
          )}
        </div>

        {/* Top-Right Controls: Mic / Cam Badges + Deep Vision Snapshot Button */}
        <div className="absolute top-3 right-3 flex items-center gap-2">
          {micEnabled !== undefined && (
            <div
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium backdrop-blur-md border ${
                micEnabled
                  ? 'bg-slate-950/85 border-slate-800 text-emerald-400'
                  : 'bg-red-950/85 border-red-500/40 text-red-300'
              }`}
              title={micEnabled ? 'Microphone Active' : 'Microphone Muted'}
            >
              {micEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
            </div>
          )}

          {cameraEnabled && cvStatus === 'ready' && onTriggerVisionVerify && (
            <button
              type="button"
              onClick={handleCaptureFrameForGemini}
              disabled={isVisionVerifying}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/85 hover:bg-indigo-950/90 backdrop-blur-md px-2.5 py-1.5 text-xs font-medium text-indigo-200 border border-indigo-500/40 transition-colors cursor-pointer disabled:opacity-50"
              title="Verify complex 2-hand ISL sign using server-side Gemini Vision"
            >
              <Eye className="h-3.5 w-3.5 text-indigo-400" />
              <span>{isVisionVerifying ? 'Analyzing...' : 'Gemini Vision'}</span>
            </button>
          )}
        </div>

        {/* Bottom Scrim & Live Recognized Sign HUD */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3.5">
          {liveResult && islRecognitionEnabled ? (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-[11px] text-indigo-300 font-medium">
                  <span>Your Recognized ISL Gesture</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Hold: {holdProgress}%</span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-2.5">
                  <span className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
                    {liveResult.sign.gloss}
                  </span>
                  <span className="text-xs text-slate-300 truncate max-w-[240px]">
                    “{liveResult.sign.englishText}”
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-medium text-amber-300">
                  {targetLanguage}: {liveResult.sign.translations[targetLanguage] || liveResult.sign.englishText}
                </div>
              </div>

              {/* Finger Telemetry */}
              <div className="flex items-center gap-1 font-mono tabular-nums text-xs">
                {['T', 'I', 'M', 'R', 'P'].map((label, idx) => (
                  <span
                    key={label}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      liveResult.fingerStates[idx]
                        ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-400/40'
                        : 'bg-slate-800/80 text-slate-500'
                    }`}
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>
                {islRecognitionEnabled
                  ? 'Hold any ISL sign in front of your webcam for 0.5s to transmit to your partner.'
                  : 'ISL gesture tracking is currently paused.'}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">MediaPipe 21-Pt</span>
            </div>
          )}
        </div>
      </div>

      {/* Quick ISL Gesture Trigger Bar */}
      {showQuickTriggerBar && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              <span>Quick ISL Gesture Bar (Sign via Webcam or Tap to Send Gesture)</span>
            </div>
            <span className="text-[11px] text-slate-500">10 Pre-Calibrated Signs</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ISL_DICTIONARY.map((sign) => {
              const isSelected = liveResult?.sign.id === sign.id;
              return (
                <button
                  key={sign.id}
                  type="button"
                  onClick={() => triggerInteractiveSign(sign)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700'
                  }`}
                  title={sign.handShapeInstruction}
                >
                  {isSelected && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                  <span>{sign.gloss}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
