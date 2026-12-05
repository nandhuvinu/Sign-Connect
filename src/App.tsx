/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { VideoCallStudio } from './components/VideoCallStudio';
import { ISLLearningAcademy } from './components/ISLLearningAcademy';
import { SUPPORTED_LANGUAGES, ISL_DICTIONARY } from './utils/islGestureClassifier';
import {
  Video,
  BookOpen,
  Settings as SettingsIcon,
  Mic,
  Volume2,
  Languages,
  Hand,
  ArrowRight,
  UserCheck,
  Sparkles,
  CheckCircle2,
  Cpu,
  Globe,
  Sun,
  Moon,
} from 'lucide-react';

type ActivePage = 'landing' | 'dashboard' | 'videocall' | 'learning' | 'settings' | 'auth';

interface UserProfile {
  name: string;
  email: string;
  role: 'deaf_signer' | 'hearing_speaker';
  organization: string;
}

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('room')) {
        return 'videocall';
      }
    }
    return 'landing';
  });
  const [darkMode, setDarkMode] = useState<boolean>(true);

  // User Authentication / Profile State
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: 'Aarav Nair',
    email: 'aarav.nair@signconnect.in',
    role: 'deaf_signer',
    organization: 'Inclusive Tech India',
  });
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authNameInput, setAuthNameInput] = useState<string>('Aarav Nair');
  const [authEmailInput, setAuthEmailInput] = useState<string>('aarav.nair@signconnect.in');
  const [authRoleInput, setAuthRoleInput] = useState<'deaf_signer' | 'hearing_speaker'>('deaf_signer');

  // Global Accessibility & Multilingual Preferences
  const [preferredLanguage, setPreferredLanguage] = useState<string>('Hindi');
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [voicePitch, setVoicePitch] = useState<number>(1.0);
  const [autoSpeakTranslations, setAutoSpeakTranslations] = useState<boolean>(true);
  const [highContrastCaptions, setHighContrastCaptions] = useState<boolean>(false);

  // Quick Dashboard Multilingual Translator sandbox
  const [quickTranslateInput, setQuickTranslateInput] = useState<string>(
    'Hello, welcome to SignConnect! Let us communicate in Indian Sign Language.'
  );
  const [quickTranslatedOutput, setQuickTranslatedOutput] = useState<{
    translatedText: string;
    transliteration: string;
    islGlossBreakdown: string[];
  } | null>({
    translatedText: 'नमस्ते, साइनकनेक्ट में आपका स्वागत है! आइए भारतीय सांकेतिक भाषा में संवाद करें।',
    transliteration: 'Namaste, SignConnect mein aapka swagat hai! Aaiye Bharatiya Sanketik Bhasha mein samvaad karein.',
    islGlossBreakdown: ['HELLO / NAMASTE', 'WELCOME', 'SIGNCONNECT', 'COMMUNICATE', 'INDIAN SIGN LANGUAGE'],
  });
  const [isQuickTranslating, setIsQuickTranslating] = useState<boolean>(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const handleQuickTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTranslateInput.trim()) return;
    setIsQuickTranslating(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: quickTranslateInput,
          sourceLanguage: 'English',
          targetLanguage: preferredLanguage,
        }),
      });
      const data = await res.json();
      if (res.ok && data.translatedText) {
        setQuickTranslatedOutput(data);
      }
    } catch (err) {
      console.error('Quick translation failed:', err);
    } finally {
      setIsQuickTranslating(false);
    }
  };

  const handleTestVoiceOutput = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.name === preferredLanguage) || SUPPORTED_LANGUAGES[0];
    utterance.lang = langObj.ttsLang;
    utterance.rate = speechRate;
    utterance.pitch = voicePitch;
    window.speechSynthesis.speak(utterance);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUserProfile({
      name: authNameInput.trim() || 'Aarav Nair',
      email: authEmailInput.trim() || 'aarav@signconnect.in',
      role: authRoleInput,
      organization: 'Inclusive Communication Network',
    });
    setActivePage('dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Bar Contract: 3 Zones separated by gap-8 (Brand wordmark | 5 single-line nav links | 1 primary CTA) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setActivePage('landing')}
          className="font-display text-xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          SignConnect
        </button>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setActivePage('landing')}
            className={`hover:text-indigo-600 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'landing' ? 'text-indigo-600 dark:text-white font-semibold underline underline-offset-8' : ''
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            className={`hover:text-indigo-600 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'dashboard' ? 'text-indigo-600 dark:text-white font-semibold underline underline-offset-8' : ''
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setActivePage('videocall')}
            className={`hover:text-indigo-600 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'videocall' ? 'text-indigo-600 dark:text-white font-semibold underline underline-offset-8' : ''
            }`}
          >
            Live Video Call
          </button>
          <button
            type="button"
            onClick={() => setActivePage('learning')}
            className={`hover:text-indigo-600 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'learning' ? 'text-indigo-600 dark:text-white font-semibold underline underline-offset-8' : ''
            }`}
          >
            ISL Learning
          </button>
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className={`hover:text-indigo-600 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === 'settings' ? 'text-indigo-600 dark:text-white font-semibold underline underline-offset-8' : ''
            }`}
          >
            Settings
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActivePage('videocall')}
            className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Launch Interpreter Call
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar */}
      <div className="flex md:hidden items-center justify-around border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 py-2 text-xs font-medium">
        <button
          type="button"
          onClick={() => setActivePage('dashboard')}
          className={`px-2.5 py-1 rounded ${activePage === 'dashboard' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}
        >
          Dashboard
        </button>
        <button
          type="button"
          onClick={() => setActivePage('videocall')}
          className={`px-2.5 py-1 rounded ${activePage === 'videocall' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}
        >
          Live Call
        </button>
        <button
          type="button"
          onClick={() => setActivePage('learning')}
          className={`px-2.5 py-1 rounded ${activePage === 'learning' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}
        >
          ISL Academy
        </button>
        <button
          type="button"
          onClick={() => setActivePage('settings')}
          className={`px-2.5 py-1 rounded ${activePage === 'settings' ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-slate-600 dark:text-slate-400'}`}
        >
          Settings
        </button>
      </div>

      {/* Main Content Router */}
      <main className="flex-1">
        {/* 1. LANDING PAGE */}
        {activePage === 'landing' && (
          <div>
            {/* Hero Section with Modern Blue & Purple Gradient Theme */}
            <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800 bg-gradient-to-b from-indigo-950/30 via-slate-950 to-slate-950 py-14 sm:py-20">
              <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                  {/* Left 7 Columns: Value Proposition & Primary Actions */}
                  <div className="lg:col-span-7 flex flex-col justify-center">
                    <div className="flex items-center gap-2 text-xs font-medium text-indigo-400 mb-3">
                      <span>Indian Sign Language (ISL) Recognition</span>
                      <span aria-hidden="true">·</span>
                      <span>8 Indian Languages</span>
                      <span aria-hidden="true">·</span>
                      <span>Real-Time Video Bridge</span>
                    </div>

                    <h1
                      className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]"
                      style={{ textWrap: 'balance' }}
                    >
                      Breaking Communication Barriers Between Deaf & Hearing Communities.
                    </h1>

                    <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                      SignConnect transforms real-time video conversations with live MediaPipe 21-point Indian Sign Language tracking, instant Speech-to-Text captions, natural Text-to-Speech synthesis, and AI translation across Hindi, Kannada, Tamil, Telugu, and English.
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setActivePage('videocall')}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 px-6 py-3.5 text-sm font-semibold text-white shadow-md transition-all cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Video className="h-4 w-4" />
                        <span>Get Started — Launch Live Studio</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActivePage('learning')}
                        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-5 py-3.5 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <BookOpen className="h-4 w-4 text-indigo-500" />
                        <span>Practice ISL Alphabet & Signs</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActivePage('auth')}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline px-2 py-2 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Sign In / Profile ({userProfile.name})
                      </button>
                    </div>

                    {/* Quantitative Capabilities Proof Bar */}
                    <div className="mt-10 pt-8 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-3 gap-6">
                      <div>
                        <div className="font-mono tabular-nums text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                          21 Landmarks
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          3D MediaPipe Hands Tracking @ 30 FPS
                        </div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-2xl font-bold text-purple-600 dark:text-purple-400">
                          8 Languages
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Hindi, Kannada, Tamil, Telugu, English & more
                        </div>
                      </div>
                      <div>
                        <div className="font-mono tabular-nums text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                          Bidirectional
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          ISL Sign-to-Speech & Speech-to-Text Captions
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right 5 Columns: Hero Visual Showcase */}
                  <div className="lg:col-span-5 flex flex-col">
                    <div className="relative h-full min-h-[340px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-xl">
                      <img
                        src="/src/assets/images/hero_signconnect_video_call_1796469698866.jpg"
                        alt="Two Indian professionals communicating via SignConnect Indian Sign Language video call"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-5 text-white">
                        <div className="text-xs text-indigo-300 font-medium">
                          Live ISL Recognition & Multilingual Captioning
                        </div>
                        <div className="mt-1 font-display text-lg font-bold">
                          “Namaste! Everything is ready for today’s project review.”
                        </div>
                        <div className="mt-1 text-xs text-amber-300 font-medium">
                          हिन्दी: “नमस्ते! आज की प्रोजेक्ट समीक्षा के लिए सब कुछ तैयार है।” · 97% Confidence
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 6 Core Platform Pillars Section */}
            <section className="mx-auto max-w-[1280px] px-4 sm:px-6 py-16">
              <div className="max-w-2xl mb-10">
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  01. Core Platform Capabilities
                </div>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  End-to-End Assistive AI & Multimodal Bridge
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Every component is interactive and functional in your browser right now—combining client-side computer vision with server-side Gemini multilingual intelligence.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <Hand className="h-6 w-6 text-indigo-500 mb-3" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    1. Real-Time ISL Recognition
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Accesses your webcam using MediaPipe Hands to track 21 3D hand landmarks, classify Indian Sign Language gestures and alphabet postures, and display confidence scores in real time.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <Mic className="h-6 w-6 text-purple-500 mb-3" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    2. Live Speech-to-Text (STT)
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Captures the hearing participant’s voice through the microphone, transcribes spoken words instantaneously, and renders high-contrast readable subtitles for deaf users.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <Volume2 className="h-6 w-6 text-indigo-500 mb-3" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    3. Natural Text-to-Speech (TTS)
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Allows deaf signers to convert either their recognized ISL sign sequences or typed messages directly into spoken regional Indian voice output for hearing individuals.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <Languages className="h-6 w-6 text-purple-500 mb-3" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    4. Multilingual Indian Translation
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Translates recognized signs and speech seamlessly across English, Hindi (हिन्दी), Kannada (ಕನ್ನಡ), Tamil (தமிழ்), Telugu (తెలుగు), Malayalam, Marathi, and Bengali.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <Video className="h-6 w-6 text-indigo-500 mb-3" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    5. Live Video & WebSocket Rooms
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Full video calling studio with camera, microphone, mute, and room code sharing. Synchronizes live captions and gesture streams across connected participants over WebSockets.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <Sparkles className="h-6 w-6 text-purple-500 mb-3" />
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    6. AI Communication Assistant
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Transforms raw ISL sign gloss sequences (Subject-Object-Verb) into natural sentences, displays confidence metrics, and suggests alternative phrasings when gestures are uncertain.
                  </p>
                </div>
              </div>
            </section>

            {/* Transparent Architecture & Model Training Disclosure Section */}
            <section className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-14">
              <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
                <div className="mb-6">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    02. Technical Implementation & ISL Model Architecture Transparency
                  </div>
                  <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    Live MVP Capabilities vs. Custom ISL Dataset Extensions
                  </h2>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-3 px-4 font-semibold">Subsystem Module</th>
                        <th className="py-3 px-4 font-semibold">Active Live Implementation in SignConnect</th>
                        <th className="py-3 px-4 font-semibold">Production Custom ISL Model / Backend Extension</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      <tr>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          Hand Landmark Tracking & Static Signs
                        </td>
                        <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-medium">
                          Live in Browser: MediaPipe Hands 21-keypoint 3D WASM tracker + 10 pre-calibrated ISL signs & alphabet postures at 30 FPS.
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          Expandable to 500+ dynamic two-handed ISL signs by plugging an LSTM/Transformer keypoint sequence model trained on the INCLUDE ISL dataset.
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          Complex 2-Handed ISL Verification
                        </td>
                        <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-medium">
                          Live on Server: On-demand Gemini Vision frame analysis (`/api/isl/vision-verify`) for complex two-handed postures.
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          Dedicated TensorFlow.js / PyTorch ONNX runtime endpoint for continuous 60 FPS temporal gesture segmentation.
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          ISL Gloss-to-Sentence & Indian Translation
                        </td>
                        <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-medium">
                          Live on Server: Express + Gemini API (`/api/isl/interpret` & `/api/translate`) supporting Hindi, Kannada, Tamil, Telugu, English & more.
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          Requires `GEMINI_API_KEY` configured in AI Studio Secrets (automatically injected on the server).
                        </td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                          Speech-to-Text, TTS & Real-Time Call Sync
                        </td>
                        <td className="py-3 px-4 text-emerald-600 dark:text-emerald-400 font-medium">
                          Live in Browser & Server: Web Speech Recognition API, SpeechSynthesis regional TTS, and `/ws` WebSocket room state synchronization.
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                          Optional TURN/STUN server configuration for cross-NAT peer-to-peer WebRTC video streaming across separate networks.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 2. LOGIN / REGISTER AUTHENTICATION & ROLE PROFILE PAGE */}
        {activePage === 'auth' && (
          <div className="mx-auto max-w-md px-4 py-14">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-lg">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-6">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {authMode === 'login' ? 'Welcome Back to SignConnect' : 'Create Your SignConnect Profile'}
              </h1>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Configure your communication role and preferred Indian language for live interpretation rooms.
              </p>

              <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={authNameInput}
                    onChange={(e) => setAuthNameInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={authEmailInput}
                    onChange={(e) => setAuthEmailInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Primary Communication Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAuthRoleInput('deaf_signer')}
                      className={`rounded-lg border p-3 text-left text-xs transition-colors cursor-pointer ${
                        authRoleInput === 'deaf_signer'
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div>Deaf / Hard-of-Hearing</div>
                      <div className="text-[11px] opacity-75 mt-0.5">ISL Signing + Text-to-Speech</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthRoleInput('hearing_speaker')}
                      className={`rounded-lg border p-3 text-left text-xs transition-colors cursor-pointer ${
                        authRoleInput === 'hearing_speaker'
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <div>Hearing / Interpreter</div>
                      <div className="text-[11px] opacity-75 mt-0.5">Voice STT + ISL Captions</div>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 py-3 text-xs font-semibold text-white shadow-sm transition-all cursor-pointer"
                >
                  {authMode === 'login' ? 'Sign In & Open Dashboard' : 'Register & Open Dashboard'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 3. DASHBOARD PAGE */}
        {activePage === 'dashboard' && (
          <div className="mx-auto max-w-[1360px] px-4 sm:px-6 py-8">
            {/* Welcome Header */}
            <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Signed in as {userProfile.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Mode: {userProfile.role === 'deaf_signer' ? 'ISL Signer & TTS User' : 'Voice STT & Hearing Partner'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Preferred Language: {preferredLanguage}</span>
                </div>
                <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  SignConnect Communication Command Center
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActivePage('videocall')}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Video className="h-4 w-4" />
                  <span>Start Live Video Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('learning')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="h-4 w-4 text-indigo-500" />
                  <span>Open ISL Academy</span>
                </button>
              </div>
            </div>

            {/* Dashboard Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left 7 Columns: Quick Launch Action Cards + Instant Multilingual & ISL Gloss Translator */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        Real-Time Video & ISL Studio
                      </div>
                      <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                        Start or Join an ISL Video Room
                      </h2>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Launch webcam hand tracking, live Speech-to-Text captions, and instant Indian language voice output.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePage('videocall')}
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <Video className="h-4 w-4" />
                      <span>Enter Room ISL-BRIDGE-108</span>
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-semibold text-purple-600 dark:text-purple-400">
                        Interactive Curriculum
                      </div>
                      <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                        Practice ISL Signs with Webcam
                      </h2>
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Learn 10+ essential ISL greetings, emergency signs, and alphabet postures with live MediaPipe feedback.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePage('learning')}
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white transition-colors cursor-pointer"
                    >
                      <BookOpen className="h-4 w-4 text-purple-500" />
                      <span>Launch ISL Practice Mirror</span>
                    </button>
                  </div>
                </div>

                {/* Instant Multilingual & ISL Gloss Breakdown Sandbox */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        Instant Multilingual & ISL Gloss Translator
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Type any sentence to translate into {preferredLanguage}, hear natural TTS speech, and view its Indian Sign Language gloss structure.
                      </p>
                    </div>
                    <select
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.name}>
                          {l.name} ({l.nativeName})
                        </option>
                      ))}
                    </select>
                  </div>

                  <form onSubmit={handleQuickTranslate} className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={quickTranslateInput}
                        onChange={(e) => setQuickTranslateInput(e.target.value)}
                        placeholder="Enter English sentence to translate and convert to ISL gloss order..."
                        className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isQuickTranslating}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>{isQuickTranslating ? 'Translating...' : `Translate to ${preferredLanguage}`}</span>
                      </button>
                    </div>
                  </form>

                  {quickTranslatedOutput && (
                    <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {preferredLanguage} Translation:
                          </div>
                          <div className="text-base font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                            {quickTranslatedOutput.translatedText}
                          </div>
                          <div className="text-xs text-slate-500 italic mt-0.5">
                            {quickTranslatedOutput.transliteration}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleTestVoiceOutput(quickTranslatedOutput.translatedText)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/30 px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 transition-colors cursor-pointer shrink-0"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Speak TTS</span>
                        </button>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1.5">
                          Recommended ISL Sign Gloss Sequence (Subject-Object-Verb Order):
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {quickTranslatedOutput.islGlossBreakdown.map((gloss, idx) => (
                            <span
                              key={`${gloss}-${idx}`}
                              className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-0.5"
                            >
                              {idx + 1}. {gloss}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right 5 Columns: Pre-Calibrated ISL Dictionary Overview & System Readiness */}
              <div className="lg:col-span-5 flex flex-col gap-6">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Pre-Calibrated Live ISL Gestures ({ISL_DICTIONARY.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActivePage('learning')}
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Practice All →
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {ISL_DICTIONARY.slice(0, 6).map((sign) => (
                      <div key={sign.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{sign.gloss}</div>
                          <div className="text-slate-500 dark:text-slate-400">{sign.englishText}</div>
                        </div>
                        <div className="text-right font-medium text-indigo-600 dark:text-indigo-400">
                          {sign.translations[preferredLanguage]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <Cpu className="h-4 w-4 text-indigo-500" />
                    <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      Active AI & Accessibility Configuration
                    </h2>
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center justify-between">
                      <span>Computer Vision Engine</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        MediaPipe Hands WASM (21-Point)
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Multilingual Translation</span>
                      <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                        Server-Side Gemini API
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Active Target Language</span>
                      <span className="font-semibold">{preferredLanguage}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Auto-Speak TTS Output</span>
                      <span className="font-semibold">{autoSpeakTranslations ? 'Enabled' : 'Manual'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePage('settings')}
                    className="mt-4 w-full rounded-lg border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Customize Voice & Accessibility Settings
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 4. LIVE VIDEO CALL & INTERPRETER STUDIO PAGE */}
        {activePage === 'videocall' && (
          <VideoCallStudio
            userName={userProfile.name}
            userRole={userProfile.role}
            preferredLanguage={preferredLanguage}
            onLanguageChange={setPreferredLanguage}
            speechRate={speechRate}
            voicePitch={voicePitch}
            autoSpeakTranslations={autoSpeakTranslations}
            highContrastCaptions={highContrastCaptions}
            onEndCall={() => setActivePage('dashboard')}
          />
        )}

        {/* 5. SIGN LANGUAGE LEARNING ACADEMY PAGE */}
        {activePage === 'learning' && (
          <ISLLearningAcademy
            preferredLanguage={preferredLanguage}
            onLanguageChange={setPreferredLanguage}
            speechRate={speechRate}
          />
        )}

        {/* 6. SETTINGS PAGE (Language selection, accessibility, and voice preferences) */}
        {activePage === 'settings' && (
          <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
            <div className="mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                <SettingsIcon className="h-3.5 w-3.5" />
                <span>Personalization & Assistive Controls</span>
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                Language, Voice & Accessibility Settings
              </h1>
            </div>

            <div className="space-y-6">
              {/* Language Preferences */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
                  1. Preferred Regional Translation Language
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Select the primary language used for real-time ISL gesture translations, live video captions, and Text-to-Speech voice synthesis.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {SUPPORTED_LANGUAGES.map((lang) => {
                    const isSelected = preferredLanguage === lang.name;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setPreferredLanguage(lang.name)}
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                            : 'border-slate-200 dark:border-slate-800 hover:border-indigo-400/50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{lang.name}</span>
                          {isSelected && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-500" />}
                        </div>
                        <div className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                          {lang.nativeName}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Voice & Text-to-Speech Calibration */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
                    2. Text-to-Speech (TTS) Voice Preferences
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Customize speech speed and pitch when speaking deaf users’ signed or typed messages aloud to hearing participants.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span>Speech Rate (Speed)</span>
                      <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                        {speechRate.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.6"
                      max="1.5"
                      step="0.1"
                      value={speechRate}
                      onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                      <span>Voice Pitch</span>
                      <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                        {voicePitch.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.7"
                      max="1.4"
                      step="0.1"
                      value={voicePitch}
                      onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoSpeakTranslations}
                      onChange={(e) => setAutoSpeakTranslations(e.target.checked)}
                      className="h-4 w-4 rounded accent-indigo-600"
                    />
                    <span>Automatically speak incoming translated ISL sentences aloud</span>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      handleTestVoiceOutput(
                        ISL_DICTIONARY[0].translations[preferredLanguage] || ISL_DICTIONARY[0].englishText
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Test {preferredLanguage} Voice Output</span>
                  </button>
                </div>
              </div>

              {/* Accessibility & Theme Controls */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  3. Visual Accessibility & Display Theme
                </h2>

                <div className="flex items-center justify-between py-2 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      High-Contrast Yellow-on-Black Live Subtitles
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Maximizes caption legibility during live video calls for low-vision users.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHighContrastCaptions((prev) => !prev)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      highContrastCaptions
                        ? 'bg-amber-400 text-black'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {highContrastCaptions ? 'High-Contrast Active' : 'Standard Captions'}
                  </button>
                </div>

                <div className="flex items-center justify-between py-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      Interface Color Theme
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Switch between Deep Indigo Dark Slate and High-Clarity Light mode.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDarkMode((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-indigo-600" />}
                    <span>{darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-6 py-5 text-xs text-slate-500 dark:text-slate-400">
        <div className="mx-auto max-w-[1280px] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            SignConnect — AI Indian Sign Language & Multilingual Video Communication Platform
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/signconnect-project.zip"
              download="signconnect-project.zip"
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Download Project (.zip)
            </a>
            <button
              type="button"
              onClick={() => setActivePage('videocall')}
              className="hover:text-indigo-500 cursor-pointer"
            >
              Live Studio
            </button>
            <button
              type="button"
              onClick={() => setActivePage('learning')}
              className="hover:text-indigo-500 cursor-pointer"
            >
              ISL Academy
            </button>
            <button
              type="button"
              onClick={() => setActivePage('settings')}
              className="hover:text-indigo-500 cursor-pointer"
            >
              Accessibility
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
