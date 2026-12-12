import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface RoomParticipant {
  id: string;
  name: string;
  role: 'deaf_signer' | 'hearing_speaker';
  language: string;
  cameraOn: boolean;
  micOn: boolean;
  islActive: boolean;
  ws: WebSocket;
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

interface RoomState {
  roomId: string;
  participants: Map<string, RoomParticipant>;
  messages: RoomMessage[];
}

const rooms = new Map<string, RoomState>();

function getOrCreateRoom(roomId: string): RoomState {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      roomId,
      participants: new Map(),
      messages: [],
    });
  }
  return rooms.get(roomId)!;
}

function serializeParticipants(room: RoomState) {
  return Array.from(room.participants.values()).map((p) => ({
    id: p.id,
    name: p.name,
    role: p.role,
    language: p.language,
    cameraOn: p.cameraOn,
    micOn: p.micOn,
    islActive: p.islActive,
  }));
}

function broadcastToRoom(roomId: string, payload: unknown, excludeId?: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  const serialized = JSON.stringify(payload);
  for (const [id, participant] of room.participants.entries()) {
    if (excludeId && id === excludeId) continue;
    if (participant.ws.readyState === WebSocket.OPEN) {
      participant.ws.send(serialized);
    }
  }
}

function sendToParticipant(roomId: string, targetId: string, payload: unknown) {
  const room = rooms.get(roomId);
  if (!room) return;
  const target = room.participants.get(targetId);
  if (target && target.ws.readyState === WebSocket.OPEN) {
    target.ws.send(JSON.stringify(payload));
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Health & architecture info endpoint
  app.get('/api/status', (_req, res) => {
    res.json({
      status: 'active',
      cvEngine: 'MediaPipe Hands 21-Landmark 3D Keypoint Engine + ISL Geometric Classifier',
      aiEngine: 'Gemini Multilingual Translation & ISL Sentence Assistant',
      supportedLanguages: ['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Malayalam', 'Marathi', 'Bengali'],
    });
  });

  // 1. AI Communication Assistant: Convert raw ISL gesture sequences into natural sentences + Multilingual translation
  app.post('/api/isl/interpret', async (req, res) => {
    try {
      const { gestures, targetLanguage = 'Hindi', context = 'general conversation' } = req.body;
      if (!Array.isArray(gestures) || gestures.length === 0) {
        res.status(400).json({ error: 'Please provide at least one recognized ISL gesture token.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `You are an expert Indian Sign Language (ISL) communication assistant.
Convert the following sequence of recognized ISL sign glosses/gestures into a natural, grammatically complete English sentence, provide 2 alternative phrasing suggestions in case gesture recognition had slight uncertainty, and translate the primary sentence into ${targetLanguage}.

Recognized ISL Gesture Sequence: ${JSON.stringify(gestures)}
Conversation Context: ${context}
Target Indian Language: ${targetLanguage}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              naturalSentence: {
                type: Type.STRING,
                description: 'Natural, grammatically complete English sentence constructed from the ISL glosses.',
              },
              translatedSentence: {
                type: Type.STRING,
                description: 'Accurate translation of the natural sentence in the requested target language script.',
              },
              transliteration: {
                type: Type.STRING,
                description: 'Phonetic romanized transliteration of the translated sentence for easy pronunciation.',
              },
              suggestedCorrections: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Two alternative interpretations or suggested corrections if a gesture was uncertain.',
              },
              grammarNotes: {
                type: Type.STRING,
                description: 'Brief note explaining how ISL Subject-Object-Verb structure mapped to the sentence.',
              },
            },
            required: ['naturalSentence', 'translatedSentence', 'transliteration', 'suggestedCorrections', 'grammarNotes'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Failed to interpret ISL gestures';
      console.error('Error in /api/isl/interpret:', errMsg);
      res.status(500).json({ error: errMsg });
    }
  });

  // 2. Multilingual Translation API (English / Indian Languages bidirectional translation)
  app.post('/api/translate', async (req, res) => {
    try {
      const { text, sourceLanguage = 'Auto-detect', targetLanguage = 'Hindi' } = req.body;
      if (!text || typeof text !== 'string') {
        res.status(400).json({ error: 'Text is required for translation.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following message from ${sourceLanguage} to ${targetLanguage}. Also provide a phonetic transliteration and break down how a deaf signer would express this in Indian Sign Language (ISL) gloss order.

Message: "${text}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: {
                type: Type.STRING,
                description: 'Translated text in the native script of the target language.',
              },
              transliteration: {
                type: Type.STRING,
                description: 'Romanized phonetic pronunciation guide.',
              },
              islGlossBreakdown: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Sequence of uppercase ISL sign gloss tokens representing how to sign this phrase.',
              },
            },
            required: ['translatedText', 'transliteration', 'islGlossBreakdown'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Translation failed';
      console.error('Error in /api/translate:', errMsg);
      res.status(500).json({ error: errMsg });
    }
  });

  // 3. Gemini Vision Camera Frame Verification (Optional Deep Vision Assist for complex two-handed ISL signs)
  app.post('/api/isl/vision-verify', async (req, res) => {
    try {
      const { imageBase64, targetLanguage = 'Hindi' } = req.body;
      if (!imageBase64) {
        res.status(400).json({ error: 'Webcam frame base64 data is required.' });
        return;
      }

      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: cleanBase64,
              },
            },
            {
              text: `Analyze the hand gesture in this webcam frame according to Indian Sign Language (ISL) and common communicative hand signs. Identify the closest ISL sign or letter, describe the hand posture, estimate confidence (0-100), and translate the meaning into ${targetLanguage}.`,
            },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recognizedSign: {
                type: Type.STRING,
                description: 'Name of the recognized ISL gesture or letter (e.g., NAMASTE, HELLO, THANK YOU, HELP, YES, NO, GOOD, A, B, C, V, FIVE).',
              },
              englishMeaning: {
                type: Type.STRING,
                description: 'Readable English phrase or word.',
              },
              translatedText: {
                type: Type.STRING,
                description: 'Translated phrase in the requested Indian language.',
              },
              handPostureNotes: {
                type: Type.STRING,
                description: 'Brief anatomical description of the observed fingers and palm orientation.',
              },
              confidence: {
                type: Type.INTEGER,
                description: 'Confidence score from 65 to 99.',
              },
            },
            required: ['recognizedSign', 'englishMeaning', 'translatedText', 'handPostureNotes', 'confidence'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Vision verification failed';
      console.error('Error in /api/isl/vision-verify:', errMsg);
      res.status(500).json({ error: errMsg });
    }
  });

  const httpServer = createServer(app);

  // Real-Time WebSocket Server for Live Video Call Captions, ISL Broadcasts & WebRTC Signaling
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentRoomId: string | null = null;
    let currentParticipantId: string | null = null;

    ws.on('message', (raw) => {
      try {
        const event = JSON.parse(raw.toString());

        if (event.type === 'room:join') {
          const {
            roomId,
            participantId,
            name,
            role,
            language,
            cameraOn = true,
            micOn = true,
            islActive = true,
          } = event.payload;

          // If switching rooms, clean up previous membership
          if (currentRoomId && currentParticipantId && currentRoomId !== roomId) {
            const oldRoom = rooms.get(currentRoomId);
            if (oldRoom?.participants.get(currentParticipantId)?.ws === ws) {
              oldRoom.participants.delete(currentParticipantId);
              broadcastToRoom(currentRoomId, {
                type: 'room:peer-left',
                payload: {
                  participantId: currentParticipantId,
                  participants: serializeParticipants(oldRoom),
                },
              });
            }
          }

          currentRoomId = roomId;
          currentParticipantId = participantId;

          const room = getOrCreateRoom(roomId);
          room.participants.set(participantId, {
            id: participantId,
            name,
            role,
            language,
            cameraOn,
            micOn,
            islActive,
            ws,
          });

          const participantList = serializeParticipants(room);

          // Send initial room state to the joining client
          ws.send(
            JSON.stringify({
              type: 'room:init',
              payload: {
                roomId,
                participants: participantList,
                messages: room.messages,
              },
            })
          );

          // Notify existing peers in the room that a new peer joined (triggers WebRTC offer from existing peer)
          broadcastToRoom(
            roomId,
            {
              type: 'room:peer-joined',
              payload: {
                joinedPeer: {
                  id: participantId,
                  name,
                  role,
                  language,
                  cameraOn,
                  micOn,
                  islActive,
                },
                participants: participantList,
              },
            },
            participantId
          );
        } else if (event.type === 'participant:update') {
          if (!currentRoomId || !currentParticipantId) return;
          const room = rooms.get(currentRoomId);
          if (!room) return;
          const participant = room.participants.get(currentParticipantId);
          if (!participant) return;

          if (typeof event.payload.language === 'string') participant.language = event.payload.language;
          if (typeof event.payload.cameraOn === 'boolean') participant.cameraOn = event.payload.cameraOn;
          if (typeof event.payload.micOn === 'boolean') participant.micOn = event.payload.micOn;
          if (typeof event.payload.islActive === 'boolean') participant.islActive = event.payload.islActive;
          if (typeof event.payload.name === 'string') participant.name = event.payload.name;

          broadcastToRoom(currentRoomId, {
            type: 'room:participants',
            payload: { participants: serializeParticipants(room) },
          });
        } else if (event.type === 'message:create') {
          if (!currentRoomId || !currentParticipantId) return;
          const room = getOrCreateRoom(currentRoomId);
          const msg: RoomMessage = {
            ...event.payload,
            roomId: currentRoomId,
            senderId: currentParticipantId,
          };

          // Idempotency guard: prevent duplicate messages and prevent echoing back to original sender
          if (!room.messages.some((existing) => existing.id === msg.id)) {
            room.messages.push(msg);
            if (room.messages.length > 150) {
              room.messages.shift();
            }
            // Broadcast strictly to other participants in the room (exclude sender to avoid echo/loops)
            broadcastToRoom(
              currentRoomId,
              {
                type: 'message:created',
                payload: msg,
              },
              currentParticipantId
            );
          }
        } else if (event.type === 'gesture:live') {
          // Real-time live gesture stream to other participants in the call
          if (!currentRoomId || !currentParticipantId) return;
          broadcastToRoom(
            currentRoomId,
            {
              type: 'gesture:live',
              payload: {
                ...event.payload,
                senderId: currentParticipantId,
              },
            },
            currentParticipantId
          );
        } else if (event.type === 'caption:interim') {
          // Real-time live interim speech caption stream to peers
          if (!currentRoomId || !currentParticipantId) return;
          broadcastToRoom(
            currentRoomId,
            {
              type: 'caption:interim',
              payload: {
                ...event.payload,
                senderId: currentParticipantId,
              },
            },
            currentParticipantId
          );
        } else if (event.type === 'webrtc:signal') {
          // Pass WebRTC offer/answer/ice-candidate to targeted peer or room peers
          if (!currentRoomId || !currentParticipantId) return;
          const { targetId, ...signalData } = event.payload;
          const outgoingPayload = {
            type: 'webrtc:signal',
            payload: {
              ...signalData,
              senderId: currentParticipantId,
            },
          };

          if (targetId) {
            sendToParticipant(currentRoomId, targetId, outgoingPayload);
          } else {
            broadcastToRoom(currentRoomId, outgoingPayload, currentParticipantId);
          }
        }
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    });

    ws.on('close', () => {
      if (currentRoomId && currentParticipantId) {
        const room = rooms.get(currentRoomId);
        if (room?.participants.get(currentParticipantId)?.ws === ws) {
          room.participants.delete(currentParticipantId);
          const participantList = serializeParticipants(room);
          broadcastToRoom(currentRoomId, {
            type: 'room:peer-left',
            payload: {
              participantId: currentParticipantId,
              participants: participantList,
            },
          });
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const listenPort = Number(process.env.PORT) || PORT;
  httpServer.listen(listenPort, '0.0.0.0', () => {
    console.log(`SignConnect Full-Stack Server & WebSocket Hub listening on http://0.0.0.0:${listenPort}`);
  });
}

startServer();
