import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HandTrackerCanvas } from './HandTrackerCanvas';
import {
  ISL_DICTIONARY,
  RecognizedGestureResult,
  SUPPORTED_LANGUAGES,
} from '../utils/islGestureClassifier';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Volume2,
  Send,
  Sparkles,
  Languages,
  Trash2,
  Copy,
  Check,
  MessageSquare,
  Users,
  Wand2,
  AlertCircle,
  Hand,
  Subtitles,
  Plus,
  LogIn,
  RefreshCw,
} from 'lucide-react';

interface RoomParticipant {
  id: string;
  name: string;
  role: 'deaf_signer' | 'hearing_speaker';
  language: string;
  cameraOn?: boolean;
  micOn?: boolean;
  islActive?: boolean;
}

interface RoomMessage {
  id: string;
  roomId?: string;
  senderId: string;
  senderName: string;
  role: 'deaf_signer' | 'hearing_speaker';
  sourceType: 'isl_gesture' | 'speech_stt' | 'typed_tts' | 'chat';
  sourceLanguage?: string;
  originalText: string;
  translatedText: string;
  targetLanguage: string;
  translationsByLang?: Record<string, string>;
  confidence?: number;
  timestamp: string;
}

interface AIInterpretationResult {
  naturalSentence: string;
  translatedSentence: string;
  transliteration: string;
  suggestedCorrections: string[];
  grammarNotes: string;
}

interface VideoCallStudioProps {
  userName: string;
  userRole: 'deaf_signer' | 'hearing_speaker';
  preferredLanguage: string;
  onLanguageChange: (lang: string) => void;
  speechRate: number;
  voicePitch: number;
  autoSpeakTranslations: boolean;
  highContrastCaptions: boolean;
  onEndCall: () => void;
}

// WebRTC ICE Servers: Public Google STUN + public OpenRelay TURN fallback for relay connectivity
const RTC_ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ],
};

export const VideoCallStudio: React.FC<VideoCallStudioProps> = ({
  userName,
  userRole,
  preferredLanguage,
  onLanguageChange,
  speechRate,
  voicePitch,
  autoSpeakTranslations,
  highContrastCaptions,
  onEndCall,
}) => {
  // Room management state
  const [roomId, setRoomId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') || 'ISL-BRIDGE-108';
  });
  const [roomInput, setRoomInput] = useState<string>(roomId);
  const [participantId] = useState<string>(() => 'peer-' + Math.random().toString(36).substring(2, 10));
  const [editableName, setEditableName] = useState<string>(userName);
  const [copiedRoom, setCopiedRoom] = useState<boolean>(false);

  // Media & Accessibility Toggles
  const [cameraEnabled, setCameraEnabled] = useState<boolean>(true);
  const [micEnabled, setMicEnabled] = useState<boolean>(true);
  const [islRecognitionEnabled, setIslRecognitionEnabled] = useState<boolean>(true);
  const [captionsEnabled, setCaptionsEnabled] = useState<boolean>(true);
  const [sidePanelOpen, setSidePanelOpen] = useState<boolean>(true);
  const [activeSideTab, setActiveSideTab] = useState<'transcript' | 'chat' | 'isl_builder'>('transcript');
  const [autoSendRecognizedSigns, setAutoSendRecognizedSigns] = useState<boolean>(true);

  // WebRTC & MediaStream State
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [wsConnectionState, setWsConnectionState] = useState<'connecting' | 'connected' | 'reconnecting'>('connecting');
  const [rtcConnectionState, setRtcConnectionState] = useState<'waiting' | 'connecting' | 'connected' | 'disconnected'>('waiting');

  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const remotePeerIdRef = useRef<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const preferredLanguageRef = useRef<string>(preferredLanguage);
  preferredLanguageRef.current = preferredLanguage;

  // Recognized ISL Gesture Buffer for Sentence Construction
  const [gestureBuffer, setGestureBuffer] = useState<{ gloss: string; confidence: number; englishText: string }[]>([]);
  const [aiRefinement, setAiRefinement] = useState<AIInterpretationResult | null>(null);
  const [isRefiningSentence, setIsRefiningSentence] = useState<boolean>(false);
  const [isVisionVerifying, setIsVisionVerifying] = useState<boolean>(false);
  const [visionFeedback, setVisionFeedback] = useState<string | null>(null);

  // Speech-to-Text (STT) live state
  const [sttActive, setSttActive] = useState<boolean>(false);
  const [localInterimSpeech, setLocalInterimSpeech] = useState<string>('');
  const [remoteInterimSpeech, setRemoteInterimSpeech] = useState<{ senderName: string; text: string } | null>(null);
  const recognitionRef = useRef<any>(null);

  // Text-to-Speech (TTS) & Live Chat state
  const [chatInput, setChatInput] = useState<string>('');
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Real-time Room Participants & Synchronized Messages
  const [participants, setParticipants] = useState<RoomParticipant[]>([]);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [remoteLiveGesture, setRemoteLiveGesture] = useState<{
    senderId: string;
    senderName: string;
    gloss: string;
    englishText: string;
    translatedText: string;
    confidence: number;
  } | null>(null);

  const processedMessageIdsRef = useRef<Set<string>>(new Set());
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Text-to-Speech synthesizer helper
  const speakText = useCallback(
    (textToSpeak: string, langName: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !textToSpeak.trim()) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        const langObj = SUPPORTED_LANGUAGES.find((l) => l.name === langName) || SUPPORTED_LANGUAGES[0];
        utterance.lang = langObj.ttsLang;
        utterance.rate = speechRate;
        utterance.pitch = voicePitch;

        const voices = window.speechSynthesis.getVoices();
        const matchingVoice =
          voices.find((v) => v.lang.toLowerCase().includes(langObj.ttsLang.toLowerCase())) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(langObj.ttsLang.split('-')[0]));
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('TTS synthesis error:', err);
      }
    },
    [speechRate, voicePitch]
  );

  // Scroll transcript / chat on new message
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeSideTab]);

  // Bind remoteStream to remote <video> element whenever remoteStream updates
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      if (remoteVideoRef.current.srcObject !== remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
        remoteVideoRef.current.play().catch(() => {
          // Browser autoplay policy fallback
        });
      }
    }
  }, [remoteStream]);

  // 1. Initialize Local Webcam & Microphone MediaStream once on mount
  useEffect(() => {
    let mounted = true;

    async function acquireLocalMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        setLocalStream(stream);
      } catch (err) {
        console.warn('Full audio+video getUserMedia failed, trying video-only or audio-only fallback:', err);
        try {
          const videoOnlyStream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: false,
          });
          if (!mounted) {
            videoOnlyStream.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = videoOnlyStream;
          setLocalStream(videoOnlyStream);
        } catch {
          try {
            const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
              video: false,
              audio: true,
            });
            if (!mounted) {
              audioOnlyStream.getTracks().forEach((t) => t.stop());
              return;
            }
            localStreamRef.current = audioOnlyStream;
            setLocalStream(audioOnlyStream);
            setCameraEnabled(false);
          } catch (finalErr) {
            console.warn('No physical camera or microphone available:', finalErr);
            setCameraEnabled(false);
            setMicEnabled(false);
          }
        }
      }
    }

    acquireLocalMedia();

    return () => {
      mounted = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
    };
  }, []);

  // Receiver-side automatic translation into receiver's independently chosen language
  // Never triggers a re-broadcast, preventing infinite translation loops.
  const translateIncomingMessageForLocalReceiver = useCallback(
    async (incoming: RoomMessage) => {
      const myLang = preferredLanguageRef.current;

      // 1. Check if pre-computed dictionary translations already have the receiver's language
      if (incoming.translationsByLang && incoming.translationsByLang[myLang]) {
        const fastTranslated = incoming.translationsByLang[myLang];
        setMessages((prev) =>
          prev.map((m) =>
            m.id === incoming.id
              ? { ...m, translatedText: fastTranslated, targetLanguage: myLang }
              : m
          )
        );
        if (autoSpeakTranslations && incoming.sourceType === 'isl_gesture') {
          speakText(fastTranslated, myLang);
        }
        return;
      }

      // 2. If message is already in receiver's preferred language, use as-is
      if (incoming.targetLanguage === myLang && incoming.translatedText) {
        if (autoSpeakTranslations && incoming.sourceType === 'isl_gesture') {
          speakText(incoming.translatedText, myLang);
        }
        return;
      }

      if (incoming.sourceLanguage === myLang) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === incoming.id
              ? { ...m, translatedText: incoming.originalText, targetLanguage: myLang }
              : m
          )
        );
        if (autoSpeakTranslations && incoming.sourceType === 'isl_gesture') {
          speakText(incoming.originalText, myLang);
        }
        return;
      }

      // 3. Otherwise call server-side /api/translate to translate into receiver's preferred language
      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: incoming.originalText,
            sourceLanguage: incoming.sourceLanguage || 'Auto-detect',
            targetLanguage: myLang,
          }),
        });
        const data = await res.json();
        if (res.ok && data.translatedText) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === incoming.id
                ? { ...m, translatedText: data.translatedText, targetLanguage: myLang }
                : m
            )
          );
          if (autoSpeakTranslations && incoming.sourceType === 'isl_gesture') {
            speakText(data.translatedText, myLang);
          }
        }
      } catch (err) {
        console.warn('Receiver translation fallback:', err);
      }
    },
    [autoSpeakTranslations, speakText]
  );

  // Re-translate existing messages whenever local user switches their preferred language
  useEffect(() => {
    messages.forEach((msg) => {
      if (msg.targetLanguage !== preferredLanguage) {
        if (msg.translationsByLang && msg.translationsByLang[preferredLanguage]) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msg.id
                ? {
                    ...m,
                    translatedText: msg.translationsByLang![preferredLanguage],
                    targetLanguage: preferredLanguage,
                  }
                : m
            )
          );
        } else {
          translateIncomingMessageForLocalReceiver(msg);
        }
      }
    });
  }, [preferredLanguage, translateIncomingMessageForLocalReceiver]);

  // Handle incoming RoomMessage from either WebSocket or WebRTC DataChannel (idempotent)
  const handleIncomingRemoteMessage = useCallback(
    (incomingMsg: RoomMessage) => {
      if (!incomingMsg || !incomingMsg.id) return;
      // Ignore echo from self
      if (incomingMsg.senderId === participantId) return;
      // Deduplicate across WebSocket & RTCDataChannel
      if (processedMessageIdsRef.current.has(incomingMsg.id)) return;
      processedMessageIdsRef.current.add(incomingMsg.id);

      const myLang = preferredLanguageRef.current;
      const initialTranslated =
        incomingMsg.translationsByLang?.[myLang] ||
        (incomingMsg.targetLanguage === myLang ? incomingMsg.translatedText : incomingMsg.originalText);

      const msgWithInitial: RoomMessage = {
        ...incomingMsg,
        translatedText: initialTranslated,
        targetLanguage: myLang,
      };

      setMessages((prev) => {
        if (prev.some((m) => m.id === incomingMsg.id)) return prev;
        return [...prev, msgWithInitial];
      });

      translateIncomingMessageForLocalReceiver(incomingMsg);
    },
    [participantId, translateIncomingMessageForLocalReceiver]
  );

  // 2. WebRTC RTCPeerConnection Creation & Lifecycle
  const closePeerConnection = useCallback(() => {
    if (dataChannelRef.current) {
      dataChannelRef.current.close();
      dataChannelRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onconnectionstatechange = null;
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    pendingIceCandidatesRef.current = [];
    setRemoteStream(null);
    setRtcConnectionState('waiting');
  }, []);

  const createOrGetPeerConnection = useCallback(
    (targetPeerId: string) => {
      if (peerConnectionRef.current && remotePeerIdRef.current === targetPeerId) {
        return peerConnectionRef.current;
      }

      closePeerConnection();
      remotePeerIdRef.current = targetPeerId;
      setRtcConnectionState('connecting');

      const pc = new RTCPeerConnection(RTC_ICE_CONFIG);
      peerConnectionRef.current = pc;

      // Attach local audio & video tracks to the RTCPeerConnection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      // Receive remote audio & video tracks
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
        } else {
          setRemoteStream((prev) => {
            const stream = prev || new MediaStream();
            stream.addTrack(event.track);
            return stream;
          });
        }
      };

      // Send local ICE candidates via WebSocket signaling
      pc.onicecandidate = (event) => {
        if (event.candidate && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'webrtc:signal',
              payload: {
                targetId: targetPeerId,
                signalType: 'ice-candidate',
                candidate: event.candidate,
              },
            })
          );
        }
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        if (state === 'connected') {
          setRtcConnectionState('connected');
        } else if (state === 'connecting' || state === 'new') {
          setRtcConnectionState('connecting');
        } else if (state === 'disconnected' || state === 'failed' || state === 'closed') {
          setRtcConnectionState('disconnected');
        }
      };

      // Handle incoming RTCDataChannel for ultra-low-latency P2P caption/gesture sync
      pc.ondatachannel = (event) => {
        const channel = event.channel;
        dataChannelRef.current = channel;
        channel.onmessage = (e) => {
          try {
            const packet = JSON.parse(e.data);
            if (packet.type === 'p2p:message') {
              handleIncomingRemoteMessage(packet.payload);
            } else if (packet.type === 'p2p:gesture') {
              setRemoteLiveGesture(packet.payload);
            } else if (packet.type === 'p2p:interim') {
              setRemoteInterimSpeech(packet.payload);
            }
          } catch (err) {
            console.warn('DataChannel parse error:', err);
          }
        };
      };

      return pc;
    },
    [closePeerConnection, handleIncomingRemoteMessage]
  );

  // Attach newly acquired localStream tracks if RTCPeerConnection was created before getUserMedia resolved
  useEffect(() => {
    const pc = peerConnectionRef.current;
    if (!pc || !localStream) return;

    const existingSenders = pc.getSenders();
    localStream.getTracks().forEach((track) => {
      const alreadyAdded = existingSenders.some((s) => s.track && s.track.id === track.id);
      if (!alreadyAdded) {
        pc.addTrack(track, localStream);
      }
    });
  }, [localStream]);

  // 3. Connect to WebSocket Room (/ws) with Auto-Reconnection & WebRTC Offer/Answer/ICE Signaling
  useEffect(() => {
    let isUnmounted = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function connectWebSocket() {
      if (isUnmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (isUnmounted) return;
        setWsConnectionState('connected');
        ws.send(
          JSON.stringify({
            type: 'room:join',
            payload: {
              roomId,
              participantId,
              name: editableName,
              role: userRole,
              language: preferredLanguageRef.current,
              cameraOn: cameraEnabled,
              micOn: micEnabled,
              islActive: islRecognitionEnabled,
            },
          })
        );
      };

      ws.onmessage = async (event) => {
        if (isUnmounted) return;
        try {
          const data = JSON.parse(event.data);

          if (data.type === 'room:init') {
            const roomParticipants: RoomParticipant[] = data.payload.participants || [];
            setParticipants(roomParticipants);

            const initialMsgs: RoomMessage[] = data.payload.messages || [];
            initialMsgs.forEach((m) => processedMessageIdsRef.current.add(m.id));
            setMessages(initialMsgs);
            initialMsgs.forEach((m) => {
              if (m.targetLanguage !== preferredLanguageRef.current) {
                translateIncomingMessageForLocalReceiver(m);
              }
            });
          } else if (data.type === 'room:peer-joined') {
            const { joinedPeer, participants: updatedParticipants } = data.payload;
            setParticipants(updatedParticipants || []);

            // Existing participant initiates WebRTC Offer to the newly joined peer
            if (joinedPeer && joinedPeer.id !== participantId) {
              const pc = createOrGetPeerConnection(joinedPeer.id);

              // Create P2P DataChannel on the offerer side
              const dc = pc.createDataChannel('signconnect-p2p');
              dataChannelRef.current = dc;
              dc.onmessage = (e) => {
                try {
                  const packet = JSON.parse(e.data);
                  if (packet.type === 'p2p:message') {
                    handleIncomingRemoteMessage(packet.payload);
                  } else if (packet.type === 'p2p:gesture') {
                    setRemoteLiveGesture(packet.payload);
                  } else if (packet.type === 'p2p:interim') {
                    setRemoteInterimSpeech(packet.payload);
                  }
                } catch {
                  // ignore malformed packet
                }
              };

              const offer = await pc.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: true,
              });
              await pc.setLocalDescription(offer);

              if (ws.readyState === WebSocket.OPEN) {
                ws.send(
                  JSON.stringify({
                    type: 'webrtc:signal',
                    payload: {
                      targetId: joinedPeer.id,
                      signalType: 'offer',
                      sdp: pc.localDescription,
                    },
                  })
                );
              }
            }
          } else if (data.type === 'room:participants') {
            setParticipants(data.payload.participants || []);
          } else if (data.type === 'room:peer-left') {
            const { participantId: leftPeerId, participants: updatedList } = data.payload;
            setParticipants(updatedList || []);
            if (remotePeerIdRef.current === leftPeerId) {
              closePeerConnection();
              setRemoteLiveGesture(null);
              setRemoteInterimSpeech(null);
            }
          } else if (data.type === 'webrtc:signal') {
            const { senderId, signalType, sdp, candidate } = data.payload;
            if (!senderId || senderId === participantId) return;

            if (signalType === 'offer') {
              const pc = createOrGetPeerConnection(senderId);
              await pc.setRemoteDescription(new RTCSessionDescription(sdp));

              // Flush queued ICE candidates that arrived before remote description
              while (pendingIceCandidatesRef.current.length > 0) {
                const queued = pendingIceCandidatesRef.current.shift();
                if (queued) {
                  await pc.addIceCandidate(new RTCIceCandidate(queued));
                }
              }

              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);

              if (ws.readyState === WebSocket.OPEN) {
                ws.send(
                  JSON.stringify({
                    type: 'webrtc:signal',
                    payload: {
                      targetId: senderId,
                      signalType: 'answer',
                      sdp: pc.localDescription,
                    },
                  })
                );
              }
            } else if (signalType === 'answer') {
              const pc = peerConnectionRef.current;
              if (pc && pc.signalingState !== 'stable') {
                await pc.setRemoteDescription(new RTCSessionDescription(sdp));
                while (pendingIceCandidatesRef.current.length > 0) {
                  const queued = pendingIceCandidatesRef.current.shift();
                  if (queued) {
                    await pc.addIceCandidate(new RTCIceCandidate(queued));
                  }
                }
              }
            } else if (signalType === 'ice-candidate' && candidate) {
              const pc = peerConnectionRef.current;
              if (pc && pc.remoteDescription && pc.remoteDescription.type) {
                await pc.addIceCandidate(new RTCIceCandidate(candidate));
              } else {
                pendingIceCandidatesRef.current.push(candidate);
              }
            }
          } else if (data.type === 'message:created') {
            handleIncomingRemoteMessage(data.payload);
          } else if (data.type === 'gesture:live') {
            const gPayload = data.payload;
            const matchingSign = ISL_DICTIONARY.find((s) => s.gloss === gPayload.gloss);
            const myLang = preferredLanguageRef.current;
            const localizedText =
              matchingSign?.translations[myLang] || gPayload.translatedText || gPayload.englishText;
            setRemoteLiveGesture({
              ...gPayload,
              translatedText: localizedText,
            });
          } else if (data.type === 'caption:interim') {
            setRemoteInterimSpeech(data.payload);
          }
        } catch (err) {
          console.error('WebSocket message handling error:', err);
        }
      };

      ws.onclose = () => {
        if (isUnmounted) return;
        setWsConnectionState('reconnecting');
        reconnectTimer = setTimeout(connectWebSocket, 2000);
      };
    }

    connectWebSocket();

    return () => {
      isUnmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
      }
      closePeerConnection();
    };
  }, [
    roomId,
    participantId,
    userRole,
    createOrGetPeerConnection,
    closePeerConnection,
    handleIncomingRemoteMessage,
    translateIncomingMessageForLocalReceiver,
  ]);

  // Sync participant status changes (language, cameraOn, micOn, islActive, name) to peers in room
  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'participant:update',
          payload: {
            name: editableName,
            language: preferredLanguage,
            cameraOn: cameraEnabled,
            micOn: micEnabled,
            islActive: islRecognitionEnabled,
          },
        })
      );
    }
  }, [editableName, preferredLanguage, cameraEnabled, micEnabled, islRecognitionEnabled]);

  // Toggle Local Camera Track
  const handleToggleCamera = useCallback(() => {
    setCameraEnabled((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getVideoTracks().forEach((track) => {
          track.enabled = next;
        });
      }
      return next;
    });
  }, []);

  // Toggle Local Microphone Audio Track
  const handleToggleMicrophone = useCallback(() => {
    setMicEnabled((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((track) => {
          track.enabled = next;
        });
      }
      if (!next && recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
        setSttActive(false);
      }
      return next;
    });
  }, []);

  // Publish message to room over WebSocket AND P2P DataChannel (never echoed back to self)
  const publishRoomMessage = useCallback(
    (
      msg: Omit<
        RoomMessage,
        'id' | 'roomId' | 'senderId' | 'senderName' | 'role' | 'timestamp'
      >
    ) => {
      const msgId = 'msg-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8);
      processedMessageIdsRef.current.add(msgId);

      const fullMsg: RoomMessage = {
        ...msg,
        id: msgId,
        roomId,
        senderId: participantId,
        senderName: editableName,
        role: userRole,
        timestamp: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };

      setMessages((prev) => [...prev, fullMsg]);

      // Send over P2P RTCDataChannel if open
      if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
        try {
          dataChannelRef.current.send(
            JSON.stringify({
              type: 'p2p:message',
              payload: fullMsg,
            })
          );
        } catch {
          // fallback to WebSocket
        }
      }

      // Send over WebSocket room hub
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'message:create',
            payload: fullMsg,
          })
        );
      }
    },
    [roomId, participantId, editableName, userRole]
  );

  // Handle newly recognized ISL gesture from MediaPipe or Quick Sign Pad
  const handleGestureRecognized = useCallback(
    (result: RecognizedGestureResult) => {
      setGestureBuffer((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.gloss === result.sign.gloss) return prev;
        return [
          ...prev,
          {
            gloss: result.sign.gloss,
            confidence: result.confidence,
            englishText: result.sign.englishText,
          },
        ];
      });

      const livePayload = {
        senderId: participantId,
        senderName: editableName,
        gloss: result.sign.gloss,
        englishText: result.sign.englishText,
        translatedText:
          result.sign.translations[preferredLanguageRef.current] || result.sign.englishText,
        confidence: result.confidence,
      };

      // Broadcast live gesture HUD to remote participant
      if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
        try {
          dataChannelRef.current.send(
            JSON.stringify({
              type: 'p2p:gesture',
              payload: livePayload,
            })
          );
        } catch {
          // ignore
        }
      }
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'gesture:live',
            payload: livePayload,
          })
        );
      }

      // When Auto-Transmit ISL Signs is enabled, immediately send the recognized sign to the partner
      // with its full 8-language dictionary map so Participant B instantly sees and hears it in their own language!
      if (autoSendRecognizedSigns) {
        const myLang = preferredLanguageRef.current;
        const localDisplay = result.sign.translations[myLang] || result.sign.englishText;
        publishRoomMessage({
          sourceType: 'isl_gesture',
          sourceLanguage: 'English',
          originalText: `${result.sign.gloss}: ${result.sign.englishText}`,
          translatedText: localDisplay,
          targetLanguage: myLang,
          translationsByLang: result.sign.translations,
          confidence: result.confidence,
        });
      }
    },
    [participantId, editableName, autoSendRecognizedSigns, publishRoomMessage]
  );

  // AI Communication Assistant: Convert multi-gesture sequence into a natural sentence + translate
  const handleRefineGestureSentence = async (autoSendToCall = false) => {
    if (gestureBuffer.length === 0) return;
    setIsRefiningSentence(true);
    setApiError(null);

    try {
      const response = await fetch('/api/isl/interpret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gestures: gestureBuffer.map((g) => g.gloss),
          targetLanguage: preferredLanguage,
          context: 'Two-person real-time video conversation between deaf and hearing participants',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to refine ISL sentence');
      }

      setAiRefinement(data);

      if (autoSendToCall) {
        const avgConfidence = Math.round(
          gestureBuffer.reduce((acc, g) => acc + g.confidence, 0) / gestureBuffer.length
        );
        publishRoomMessage({
          sourceType: 'isl_gesture',
          sourceLanguage: 'English',
          originalText: data.naturalSentence,
          translatedText: data.translatedSentence,
          targetLanguage: preferredLanguage,
          confidence: avgConfidence,
        });
        setGestureBuffer([]);
      }
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Unable to reach AI interpretation service');
    } finally {
      setIsRefiningSentence(false);
    }
  };

  const handleBroadcastSignedSentence = (customSentence?: string) => {
    if (gestureBuffer.length === 0 && !customSentence) return;

    const avgConfidence =
      gestureBuffer.length > 0
        ? Math.round(gestureBuffer.reduce((acc, g) => acc + g.confidence, 0) / gestureBuffer.length)
        : 95;

    const originalText =
      customSentence ||
      aiRefinement?.naturalSentence ||
      gestureBuffer.map((g) => g.englishText).join(' ');

    const translatedText = aiRefinement?.translatedSentence || originalText;

    publishRoomMessage({
      sourceType: 'isl_gesture',
      sourceLanguage: 'English',
      originalText,
      translatedText,
      targetLanguage: preferredLanguage,
      confidence: avgConfidence,
    });

    setGestureBuffer([]);
    setAiRefinement(null);
  };

  // Deep Vision Frame Verification via Server-Side Gemini Vision
  const handleTriggerVisionVerify = async (base64Frame: string) => {
    setIsVisionVerifying(true);
    setVisionFeedback(null);
    setApiError(null);
    try {
      const response = await fetch('/api/isl/vision-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Frame,
          targetLanguage: preferredLanguage,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Vision verification failed');
      }

      setVisionFeedback(
        `Gemini Vision Verified: ${data.recognizedSign} (${data.confidence}%) — "${data.englishMeaning}" → ${data.translatedText}`
      );

      publishRoomMessage({
        sourceType: 'isl_gesture',
        sourceLanguage: 'English',
        originalText: `${data.recognizedSign}: ${data.englishMeaning}`,
        translatedText: data.translatedText,
        targetLanguage: preferredLanguage,
        confidence: data.confidence,
      });
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : 'Vision verification error');
    } finally {
      setIsVisionVerifying(false);
    }
  };

  // Two-Way Speech-to-Text (STT) Continuous Live Captioning
  const toggleLiveSpeechToText = useCallback(() => {
    if (sttActive) {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }
      setSttActive(false);
      setLocalInterimSpeech('');
      return;
    }

    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setApiError(
        'Browser Web Speech Recognition is not supported in this browser. Use the Live Chat or type-to-speak panel on the right.'
      );
      return;
    }

    if (!micEnabled) {
      handleToggleMicrophone();
    }

    try {
      const recognition = new SpeechRecognitionAPI();
      const langObj =
        SUPPORTED_LANGUAGES.find((l) => l.name === preferredLanguageRef.current) ||
        SUPPORTED_LANGUAGES[0];
      recognition.lang = langObj.code;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setSttActive(true);
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += piece;
          } else {
            interim += piece;
          }
        }

        setLocalInterimSpeech(interim);

        // Stream interim captions to remote peer
        if (interim && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'caption:interim',
              payload: { senderName: editableName, text: interim },
            })
          );
        }

        if (finalTranscript.trim()) {
          const spoken = finalTranscript.trim();
          setLocalInterimSpeech('');
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(
              JSON.stringify({
                type: 'caption:interim',
                payload: { senderName: editableName, text: '' },
              })
            );
          }
          // Publish spoken caption in speaker's language; remote peer automatically translates into their selected language
          publishRoomMessage({
            sourceType: 'speech_stt',
            sourceLanguage: preferredLanguageRef.current,
            originalText: spoken,
            translatedText: spoken,
            targetLanguage: preferredLanguageRef.current,
          });
        }
      };

      recognition.onerror = () => {
        setSttActive(false);
      };

      recognition.onend = () => {
        setSttActive(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn('Speech recognition failed to start:', err);
      setSttActive(false);
    }
  }, [sttActive, micEnabled, editableName, handleToggleMicrophone, publishRoomMessage]);

  // Send Two-Way Live Chat / Typed TTS Message
  const handleSendChatMessage = async (e: React.FormEvent, speakLocally = false) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const rawText = chatInput.trim();
    setChatInput('');
    setIsSendingMessage(true);
    setApiError(null);

    try {
      // Publish immediately in sender's language; receiver automatically translates into their selected language
      publishRoomMessage({
        sourceType: speakLocally ? 'typed_tts' : 'chat',
        sourceLanguage: preferredLanguage,
        originalText: rawText,
        translatedText: rawText,
        targetLanguage: preferredLanguage,
      });

      if (speakLocally) {
        speakText(rawText, preferredLanguage);
      }
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Join an existing room or create a new unique room code
  const handleJoinRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomInput.trim().toUpperCase();
    if (!cleaned || cleaned === roomId) return;
    closePeerConnection();
    setMessages([]);
    setRemoteLiveGesture(null);
    setRemoteInterimSpeech(null);
    setRoomId(cleaned);
  };

  const handleCreateNewRoom = () => {
    const newCode = 'ISL-' + Math.floor(1000 + Math.random() * 9000);
    setRoomInput(newCode);
    closePeerConnection();
    setMessages([]);
    setRemoteLiveGesture(null);
    setRemoteInterimSpeech(null);
    setRoomId(newCode);
  };

  const handleCopyRoomCode = () => {
    const shareUrl = `${window.location.origin}/?room=${encodeURIComponent(roomId)}`;
    navigator.clipboard.writeText(shareUrl);
    setCopiedRoom(true);
    setTimeout(() => setCopiedRoom(false), 2000);
  };

  // Clean up all media tracks and peer connection when ending call
  const handleEndCallAndCleanup = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    closePeerConnection();
    if (wsRef.current) {
      wsRef.current.close();
    }
    onEndCall();
  };

  const remoteParticipants = participants.filter((p) => p.id !== participantId);
  const primaryRemotePeer = remoteParticipants[0] || null;
  const latestMessage = messages[messages.length - 1] || null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-4 flex flex-col gap-4">
      {/* 1. TOP CONFERENCE BAR: Logo, Room ID (Create/Join), Connection Status, Participant Count, Independent Language */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
        {/* Left: SignConnect Conference Title & Room Code Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-indigo-600 dark:text-indigo-400">
              SignConnect Live Bridge
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="font-mono tabular-nums text-xs font-semibold text-slate-800 dark:text-slate-200">
              Room: {roomId}
            </span>
            <button
              type="button"
              onClick={handleCopyRoomCode}
              className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-700 cursor-pointer"
              title="Copy full Room Invite URL to open on a second window or device"
            >
              {copiedRoom ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedRoom ? 'Link Copied' : 'Copy Invite Link'}</span>
            </button>
          </div>

          {/* Join / Create Room Form */}
          <form onSubmit={handleJoinRoomSubmit} className="flex items-center gap-1.5">
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
              placeholder="Enter Room Code..."
              className="w-32 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-mono text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <LogIn className="h-3 w-3" />
              <span>Join</span>
            </button>
            <button
              type="button"
              onClick={handleCreateNewRoom}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
              title="Generate a fresh Room ID"
            >
              <Plus className="h-3 w-3" />
              <span>New Room</span>
            </button>
          </form>
        </div>

        {/* Right: Participant Name, Connection Status, Participant Count & Independent Language Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Editable Participant Name */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Your Name:</span>
            <input
              type="text"
              value={editableName}
              onChange={(e) => setEditableName(e.target.value)}
              className="w-28 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-semibold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* WebRTC & WebSocket Connection Status */}
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-medium">
            <span>
              WebSocket: {wsConnectionState === 'connected' ? 'Connected' : 'Reconnecting'}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                rtcConnectionState === 'connected'
                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'text-amber-600 dark:text-amber-400'
              }
            >
              WebRTC P2P:{' '}
              {rtcConnectionState === 'connected'
                ? 'Live Audio/Video Linked'
                : primaryRemotePeer
                ? 'Negotiating Peer Stream...'
                : 'Waiting for Peer'}
            </span>
          </div>

          {/* Active Participant Count */}
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
            <Users className="h-3.5 w-3.5 text-indigo-500" />
            <span className="font-mono tabular-nums">{Math.max(1, participants.length)}</span>
            <span>in Room</span>
          </div>

          {/* Independent Participant Language Selection */}
          <div className="flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1">
            <Languages className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <label htmlFor="my-lang-select" className="text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
              My Language:
            </label>
            <select
              id="my-lang-select"
              value={preferredLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-indigo-700 dark:text-indigo-300 focus:outline-none cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.name} className="bg-slate-900 text-white">
                  {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Error or Vision Verification Banner */}
      {apiError && (
        <div className="flex items-center justify-between rounded-xl border border-red-500/40 bg-red-950/30 px-4 py-2.5 text-xs text-red-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
            <span>{apiError}</span>
          </div>
          <button
            type="button"
            onClick={() => setApiError(null)}
            className="text-xs font-semibold underline hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {visionFeedback && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-500/40 bg-indigo-950/40 px-4 py-2.5 text-xs text-indigo-200">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400 shrink-0" />
            <span>{visionFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setVisionFeedback(null)}
            className="text-xs font-semibold underline hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {/* 2. MAIN CONFERENCE WORKSPACE: Split-Screen Two-Person Video Panels + Collapsible Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Center Area: Two Equally Visible Video Panels + Live Translated Captions */}
        <div className={`${sidePanelOpen ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col gap-4`}>
          {/* Responsive Split-Screen Layout with Two Equally Visible Video Panels */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* PANEL 1: Local Participant Live Webcam + Independent MediaPipe ISL Recognition */}
            <div className="flex flex-col">
              <HandTrackerCanvas
                cameraEnabled={cameraEnabled}
                onToggleCamera={handleToggleCamera}
                targetLanguage={preferredLanguage}
                onGestureRecognized={handleGestureRecognized}
                onTriggerVisionVerify={handleTriggerVisionVerify}
                isVisionVerifying={isVisionVerifying}
                externalStream={localStream}
                islRecognitionEnabled={islRecognitionEnabled}
                participantName={editableName}
                micEnabled={micEnabled}
                showQuickTriggerBar={false}
              />
            </div>

            {/* PANEL 2: Remote Participant Live WebRTC Video + Audio + Remote ISL Recognition Overlay */}
            <div className="flex flex-col">
              <div className="relative w-full aspect-video min-h-[270px] sm:min-h-[320px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900">
                {/* Real Remote WebRTC Video & Audio Element (NOT muted so both participants hear each other's real voice) */}
                <video
                  ref={remoteVideoRef}
                  playsInline
                  autoPlay
                  className={`h-full w-full object-cover ${
                    remoteStream && (primaryRemotePeer?.cameraOn ?? true) ? 'block' : 'hidden'
                  }`}
                />

                {/* State when Remote Participant is Connected but Turned Off Their Camera */}
                {primaryRemotePeer && remoteStream && primaryRemotePeer.cameraOn === false && (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950/50 to-slate-950 p-6 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
                      <VideoOff className="h-6 w-6" />
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {primaryRemotePeer.name}’s Camera is Off
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      WebRTC audio, live ISL sign interpretation, and translated captions remain active.
                    </p>
                  </div>
                )}

                {/* State when Waiting for Participant B to Join the Room */}
                {(!primaryRemotePeer || !remoteStream) && (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950/40 to-slate-950 p-6 text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                      <Users className="h-6 w-6" />
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-semibold text-white">
                      {primaryRemotePeer
                        ? `Connecting WebRTC Video with ${primaryRemotePeer.name}...`
                        : `Waiting for Second Participant in Room ${roomId}`}
                    </h3>
                    <p className="mt-1.5 max-w-sm text-xs text-slate-300 leading-relaxed">
                      {primaryRemotePeer
                        ? 'Exchanging WebRTC SDP & ICE candidates for real-time peer-to-peer video and audio.'
                        : `Open this app in a second browser window or device and join room code ${roomId} to start two-way WebRTC video, audio, ISL signing, and translation.`}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyRoomCode}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                      >
                        {copiedRoom ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copiedRoom ? 'Room Code Copied' : `Copy Room Code (${roomId})`}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Top-Left Remote Participant Identity & Language Badge */}
                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-200">
                  <span className="font-semibold text-white">
                    {primaryRemotePeer ? primaryRemotePeer.name : 'Remote Participant'}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-indigo-300 font-medium">
                    {primaryRemotePeer
                      ? `Prefers ${primaryRemotePeer.language}`
                      : 'Not Connected'}
                  </span>
                  {primaryRemotePeer && (
                    <>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span
                        className={
                          rtcConnectionState === 'connected'
                            ? 'text-emerald-400 font-semibold'
                            : 'text-amber-400'
                        }
                      >
                        {rtcConnectionState === 'connected' ? 'Live WebRTC' : 'Signaling'}
                      </span>
                    </>
                  )}
                </div>

                {/* Top-Right Remote Participant Camera & Mic Indicators */}
                {primaryRemotePeer && (
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <div
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs backdrop-blur-md border ${
                        primaryRemotePeer.cameraOn !== false
                          ? 'bg-slate-950/85 border-slate-800 text-emerald-400'
                          : 'bg-red-950/85 border-red-500/40 text-red-300'
                      }`}
                      title={
                        primaryRemotePeer.cameraOn !== false
                          ? 'Remote Camera On'
                          : 'Remote Camera Off'
                      }
                    >
                      {primaryRemotePeer.cameraOn !== false ? (
                        <Video className="h-3.5 w-3.5" />
                      ) : (
                        <VideoOff className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs backdrop-blur-md border ${
                        primaryRemotePeer.micOn !== false
                          ? 'bg-slate-950/85 border-slate-800 text-emerald-400'
                          : 'bg-red-950/85 border-red-500/40 text-red-300'
                      }`}
                      title={
                        primaryRemotePeer.micOn !== false
                          ? 'Remote Microphone On'
                          : 'Remote Microphone Muted'
                      }
                    >
                      {primaryRemotePeer.micOn !== false ? (
                        <Mic className="h-3.5 w-3.5" />
                      ) : (
                        <MicOff className="h-3.5 w-3.5" />
                      )}
                    </div>
                  </div>
                )}

                {/* Bottom Scrim: Remote Participant Live ISL Gesture & Interim Speech Overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3.5">
                  {remoteLiveGesture ? (
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-[11px] text-purple-300 font-medium">
                          <span>{remoteLiveGesture.senderName} Signed ISL Gesture</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-emerald-400">
                            {remoteLiveGesture.confidence}% Conf
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-baseline gap-2">
                          <span className="font-display text-lg sm:text-xl font-bold text-white">
                            {remoteLiveGesture.gloss}
                          </span>
                          <span className="text-xs text-slate-300 truncate max-w-[220px]">
                            “{remoteLiveGesture.englishText}”
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-amber-300">
                          {preferredLanguage}: {remoteLiveGesture.translatedText}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakText(remoteLiveGesture.translatedText, preferredLanguage)}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-2.5 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
                        title="Speak partner's translated sign aloud"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Speak</span>
                      </button>
                    </div>
                  ) : remoteInterimSpeech && remoteInterimSpeech.text ? (
                    <div className="text-xs text-emerald-300 font-medium">
                      {remoteInterimSpeech.senderName} speaking: “{remoteInterimSpeech.text}”
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span>
                        {primaryRemotePeer
                          ? `Receiving live video, audio, ISL signs & ${preferredLanguage} captions from ${primaryRemotePeer.name}`
                          : 'Remote ISL recognition & speech captions will appear here'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick ISL Gesture Trigger Bar (Allows either participant to sign via webcam OR tap any ISL sign to send immediately) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                <span>
                  Two-Way ISL Gesture Bar (Hold hand sign in front of webcam OR tap any sign to transmit to partner)
                </span>
              </div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSendRecognizedSigns}
                  onChange={(e) => setAutoSendRecognizedSigns(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                <span>Auto-transmit recognized signs to partner</span>
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ISL_DICTIONARY.map((sign) => (
                <button
                  key={sign.id}
                  type="button"
                  onClick={() =>
                    handleGestureRecognized({
                      sign,
                      confidence: 97,
                      handedness: 'Right',
                      fingerStates: sign.fingerPattern.map((v) => v === 1) as [
                        boolean,
                        boolean,
                        boolean,
                        boolean,
                        boolean
                      ],
                      alternatives: [],
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-600 hover:text-white text-slate-700 dark:text-slate-200 px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title={sign.handShapeInstruction}
                >
                  <span>{sign.gloss}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Translated Captions Overlay Banner */}
          {captionsEnabled && (
            <div
              className={`rounded-xl border p-4 transition-colors ${
                highContrastCaptions
                  ? 'bg-black border-amber-400 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-white'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs opacity-80 mb-1">
                <span>
                  Live Bidirectional Captions (Translated into your language: {preferredLanguage})
                </span>
                <div className="flex items-center gap-3">
                  {localInterimSpeech && (
                    <span className="font-mono text-emerald-400">
                      Your Mic: “{localInterimSpeech}”
                    </span>
                  )}
                  {remoteInterimSpeech?.text && (
                    <span className="font-mono text-purple-300">
                      {remoteInterimSpeech.senderName}: “{remoteInterimSpeech.text}”
                    </span>
                  )}
                </div>
              </div>

              {latestMessage ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-base sm:text-lg font-bold tracking-tight">
                      {latestMessage.translatedText}
                    </p>
                    <p className="text-xs opacity-80">
                      {latestMessage.senderName} (
                      {latestMessage.sourceType === 'isl_gesture'
                        ? 'ISL Sign'
                        : latestMessage.sourceType === 'speech_stt'
                        ? 'Voice STT'
                        : latestMessage.sourceType === 'typed_tts'
                        ? 'Typed TTS'
                        : 'Chat'}
                      ): “{latestMessage.originalText}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        latestMessage.translatedText || latestMessage.originalText,
                        preferredLanguage
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer self-start sm:self-center shrink-0"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Speak in {preferredLanguage}</span>
                  </button>
                </div>
              ) : (
                <p className="text-xs sm:text-sm opacity-75">
                  Sign in front of your webcam, speak with Voice STT enabled, or send a chat message to display live translated captions for both participants.
                </p>
              )}
            </div>
          )}
        </div>

        {/* 3. SIDE PANEL: Live Conversation Transcript, Two-Way Translated Chat, and AI ISL Sentence Builder */}
        {sidePanelOpen && (
          <div className="lg:col-span-4 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {/* Side Panel Segmented Tabs */}
            <div className="flex items-center gap-1 p-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setActiveSideTab('transcript')}
                className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeSideTab === 'transcript'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Live Transcript ({messages.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveSideTab('chat')}
                className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeSideTab === 'chat'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Two-Way Chat
              </button>
              <button
                type="button"
                onClick={() => setActiveSideTab('isl_builder')}
                className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeSideTab === 'isl_builder'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                AI ISL Builder ({gestureBuffer.length})
              </button>
            </div>

            {/* TAB 1: Live Conversation & Translation Transcript */}
            {activeSideTab === 'transcript' && (
              <div className="flex flex-col h-[500px]">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>All ISL Signs, Voice STT & Chat</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    Viewing in {preferredLanguage}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-xs text-slate-400">
                      <MessageSquare className="h-7 w-7 text-slate-500 mb-2 opacity-60" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">
                        No messages in room {roomId} yet
                      </p>
                      <p className="mt-1">
                        Perform an ISL gesture, speak into your microphone, or send a chat message below.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.senderId === participantId;
                      return (
                        <div
                          key={msg.id}
                          className={`rounded-xl border p-3 text-xs ${
                            isMe
                              ? 'border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/25'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {msg.senderName} {isMe ? '(You)' : ''}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-indigo-600 dark:text-indigo-400 font-medium">
                                {msg.sourceType === 'isl_gesture'
                                  ? 'ISL Sign'
                                  : msg.sourceType === 'speech_stt'
                                  ? 'Voice STT'
                                  : msg.sourceType === 'typed_tts'
                                  ? 'Typed TTS'
                                  : 'Chat'}
                              </span>
                              {msg.confidence && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums text-emerald-500">
                                    {msg.confidence}%
                                  </span>
                                </>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono tabular-nums">{msg.timestamp}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  speakText(
                                    msg.translatedText || msg.originalText,
                                    preferredLanguage
                                  )
                                }
                                className="text-indigo-500 hover:text-indigo-400 cursor-pointer"
                                title={`Play ${preferredLanguage} voice audio (Text-to-Speech)`}
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="font-semibold text-sm text-slate-900 dark:text-white">
                            {msg.translatedText}
                          </p>
                          {msg.originalText !== msg.translatedText && (
                            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                              Original: “{msg.originalText}”
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                  <div ref={transcriptEndRef} />
                </div>

                {/* Quick Input Footer inside Transcript Tab */}
                <form
                  onSubmit={(e) => handleSendChatMessage(e, true)}
                  className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Type message (Enter to send & translate)..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isSendingMessage}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                      title="Send message and speak aloud"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>TTS</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleSendChatMessage(e, false)}
                      disabled={!chatInput.trim() || isSendingMessage}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                      title="Send chat text"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 2: Dedicated Two-Way Live Chat Panel */}
            {activeSideTab === 'chat' && (
              <div className="flex flex-col h-[500px]">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Synchronized P2P Chat History</span>
                  <span>Auto-translates into {preferredLanguage}</span>
                </div>

                <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-xs text-slate-400">
                      <p>Send a message below. Both participants receive messages translated into their chosen language.</p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMe = msg.senderId === participantId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-0.5">
                            <span className="font-semibold">{msg.senderName}</span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">{msg.timestamp}</span>
                          </div>
                          <div
                            className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs ${
                              isMe
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <div className="font-semibold text-sm">{msg.translatedText}</div>
                            {msg.originalText !== msg.translatedText && (
                              <div className="mt-1 text-[11px] opacity-80">
                                Original: “{msg.originalText}”
                              </div>
                            )}
                            <div className="mt-1.5 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  speakText(
                                    msg.translatedText || msg.originalText,
                                    preferredLanguage
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] underline opacity-90 hover:opacity-100 cursor-pointer"
                              >
                                <Volume2 className="h-3 w-3" />
                                <span>Play Audio</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={(e) => handleSendChatMessage(e, false)}
                  className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Write a chat message (press Enter to send)..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim() || isSendingMessage}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Send</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 3: AI Communication Assistant (Multi-Sign Sentence Builder) */}
            {activeSideTab === 'isl_builder' && (
              <div className="p-4 flex flex-col gap-3 h-[500px] overflow-y-auto">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      AI ISL Sentence Builder
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Combines multiple recognized ISL signs into a natural sentence before transmitting.
                    </p>
                  </div>
                  {gestureBuffer.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setGestureBuffer([]);
                        setAiRefinement(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <div className="min-h-[70px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
                  {gestureBuffer.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Sign gestures in front of your webcam or click buttons in the Gesture Bar below the video to queue multiple signs.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {gestureBuffer.map((item, idx) => (
                        <div
                          key={`${item.gloss}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600/15 border border-indigo-500/30 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
                        >
                          <span>{item.gloss}</span>
                          <span className="font-mono tabular-nums text-[11px] opacity-75">
                            {item.confidence}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRefineGestureSentence(false)}
                    disabled={gestureBuffer.length === 0 || isRefiningSentence}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>
                      {isRefiningSentence ? 'AI Building Sentence...' : 'AI Build Natural Sentence'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleBroadcastSignedSentence()}
                    disabled={gestureBuffer.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Transmit to Partner</span>
                  </button>
                </div>

                {aiRefinement && (
                  <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/25 p-3 text-xs space-y-2">
                    <div>
                      <div className="text-[11px] font-medium text-indigo-400">
                        AI Constructed English Sentence:
                      </div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        “{aiRefinement.naturalSentence}”
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-medium text-amber-400">
                        {preferredLanguage} Translation:
                      </div>
                      <div className="text-sm font-bold text-amber-600 dark:text-amber-300">
                        {aiRefinement.translatedSentence}
                      </div>
                    </div>
                    {aiRefinement.suggestedCorrections?.length > 0 && (
                      <div>
                        <div className="text-[11px] text-slate-400 mb-1">
                          Alternative interpretations (click to transmit):
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {aiRefinement.suggestedCorrections.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => handleBroadcastSignedSentence(suggestion)}
                              className="rounded bg-slate-800 hover:bg-indigo-900/60 px-2.5 py-1.5 text-[11px] text-slate-200 border border-slate-700 text-left cursor-pointer"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. BOTTOM CONFERENCE CONTROL BAR: Mic, Camera, Voice STT, ISL Recognition, Captions, Chat, Language, End Call */}
      <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 shadow-sm">
        {/* Left Group: Audio & Video Hardware Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMicrophone}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              micEnabled
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                : 'bg-red-500/20 text-red-400 border border-red-500/40'
            }`}
          >
            {micEnabled ? <Mic className="h-4 w-4 text-emerald-500" /> : <MicOff className="h-4 w-4" />}
            <span>{micEnabled ? 'Mic On' : 'Mic Muted'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleCamera}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              cameraEnabled
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                : 'bg-red-500/20 text-red-400 border border-red-500/40'
            }`}
          >
            {cameraEnabled ? <Video className="h-4 w-4 text-indigo-500" /> : <VideoOff className="h-4 w-4" />}
            <span>{cameraEnabled ? 'Camera On' : 'Camera Off'}</span>
          </button>

          <button
            type="button"
            onClick={toggleLiveSpeechToText}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              sttActive
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
            title="Capture speech from your microphone and send live translated captions to your partner"
          >
            <Mic className="h-4 w-4" />
            <span>{sttActive ? 'Voice STT Captions: ON' : 'Start Voice STT'}</span>
          </button>
        </div>

        {/* Center Group: ISL Recognition Toggle, Live Captions Toggle, Side Panel Chat Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIslRecognitionEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              islRecognitionEnabled
                ? 'bg-indigo-600/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/40'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Hand className="h-4 w-4" />
            <span>{islRecognitionEnabled ? 'ISL Recognition: Active' : 'ISL Recognition: Off'}</span>
          </button>

          <button
            type="button"
            onClick={() => setCaptionsEnabled((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              captionsEnabled
                ? 'bg-indigo-600/20 text-indigo-600 dark:text-indigo-300 border border-indigo-500/40'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Subtitles className="h-4 w-4" />
            <span>{captionsEnabled ? 'Captions: On' : 'Captions: Hidden'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!sidePanelOpen) {
                setSidePanelOpen(true);
                setActiveSideTab('chat');
              } else {
                setSidePanelOpen((prev) => !prev);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              sidePanelOpen
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                : 'bg-indigo-600 text-white'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            <span>{sidePanelOpen ? 'Hide Side Panel' : 'Open Chat & Transcript'}</span>
          </button>
        </div>

        {/* Right Group: Quick Language Switch & End Call */}
        <div className="flex flex-wrap items-center gap-2">
          {primaryRemotePeer && rtcConnectionState !== 'connected' && (
            <button
              type="button"
              onClick={() => {
                if (primaryRemotePeer) {
                  createOrGetPeerConnection(primaryRemotePeer.id);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              title="Retry WebRTC P2P connection"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reconnect Video</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleEndCallAndCleanup}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PhoneOff className="h-4 w-4" />
            <span>End Call</span>
          </button>
        </div>
      </div>
    </div>
  );
};
