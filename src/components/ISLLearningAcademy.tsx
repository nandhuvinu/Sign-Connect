import React, { useState } from 'react';
import {
  ISL_DICTIONARY,
  ISLSignDefinition,
  RecognizedGestureResult,
  SUPPORTED_LANGUAGES,
} from '../utils/islGestureClassifier';
import { HandTrackerCanvas } from './HandTrackerCanvas';
import { BookOpen, CheckCircle2, Volume2, Award, Hand, Sparkles, Search } from 'lucide-react';

interface ISLLearningAcademyProps {
  preferredLanguage: string;
  onLanguageChange: (lang: string) => void;
  speechRate: number;
}

const ISL_ALPHABET_REFERENCE = [
  { letter: 'A', fingers: 'Closed fist, thumb resting alongside index finger', mode: 'Single-Hand Live CV' },
  { letter: 'B', fingers: 'Four fingers extended straight up together, thumb folded across palm', mode: 'Single-Hand Live CV' },
  { letter: 'C', fingers: 'Thumb and fingers curved into a C arc', mode: '2-Hand / Curved ISL' },
  { letter: 'D', fingers: 'Index pointing up, thumb & middle forming a circle', mode: '2-Hand ISL' },
  { letter: 'I', fingers: 'Pinky extended upright, other fingers folded', mode: 'Single-Hand Live CV' },
  { letter: 'L', fingers: 'Thumb and index extended at 90° L-angle', mode: 'Single-Hand Live CV' },
  { letter: 'O', fingers: 'Fingertips curved to meet thumb forming an O ring', mode: 'Single-Hand Live CV' },
  { letter: 'V', fingers: 'Index and middle fingers separated in a V shape', mode: 'Single-Hand Live CV' },
  { letter: 'W', fingers: 'Index, middle, and ring fingers extended upright', mode: 'Single-Hand Live CV' },
  { letter: 'Y', fingers: 'Thumb and pinky extended outward, middle fingers folded', mode: 'Single-Hand Live CV' },
];

export const ISLLearningAcademy: React.FC<ISLLearningAcademyProps> = ({
  preferredLanguage,
  onLanguageChange,
  speechRate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeSign, setActiveSign] = useState<ISLSignDefinition>(ISL_DICTIONARY[0]);
  const [practiceCameraOn, setPracticeCameraOn] = useState<boolean>(false);
  const [masteredIds, setMasteredIds] = useState<string[]>(['hello_namaste']);
  const [lastAttemptMatch, setLastAttemptMatch] = useState<{ matched: boolean; observedGloss: string; confidence: number } | null>(null);

  const categories = ['All', 'Greeting', 'Conversation', 'Emergency & Needs', 'Alphabet'];

  const filteredSigns = ISL_DICTIONARY.filter((sign) => {
    const matchesCategory = selectedCategory === 'All' || sign.category === selectedCategory;
    const matchesSearch =
      sign.gloss.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sign.englishText.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const speakPhrase = (text: string, langName: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.name === langName) || SUPPORTED_LANGUAGES[0];
    utterance.lang = langObj.ttsLang;
    utterance.rate = speechRate;
    window.speechSynthesis.speak(utterance);
  };

  const handlePracticeGestureRecognized = (result: RecognizedGestureResult) => {
    const isMatch = result.sign.id === activeSign.id;
    setLastAttemptMatch({
      matched: isMatch,
      observedGloss: result.sign.gloss,
      confidence: result.confidence,
    });
    if (isMatch && !masteredIds.includes(activeSign.id)) {
      setMasteredIds((prev) => [...prev, activeSign.id]);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6 py-8">
      {/* Header & Progress Overview */}
      <div className="mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Interactive Indian Sign Language Curriculum</span>
            <span aria-hidden="true">·</span>
            <span>Real-Time Webcam Practice Sandbox</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            ISL Learning Academy & Gesture Sandbox
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Master foundational Indian Sign Language gestures and alphabet postures with live MediaPipe 21-point hand verification and instant multilingual audio pronunciation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex items-center gap-3">
            <Award className="h-5 w-5 text-amber-500 shrink-0" />
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Signs Mastered</div>
              <div className="font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                {masteredIds.length} / {ISL_DICTIONARY.length} Verified
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
            <label htmlFor="academy-lang" className="block text-[11px] text-slate-500 dark:text-slate-400">
              Study Language
            </label>
            <select
              id="academy-lang"
              value={preferredLanguage}
              onChange={(e) => onLanguageChange(e.target.value)}
              className="mt-0.5 bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name} className="bg-slate-900 text-white">
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Two-Zone Interactive Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 5 Columns: Filterable ISL Gesture Catalog */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Search & Segmented Category Filter */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ISL signs or English meaning..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Gesture Cards List */}
          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredSigns.map((sign) => {
              const isSelected = activeSign.id === sign.id;
              const isMastered = masteredIds.includes(sign.id);
              return (
                <div
                  key={sign.id}
                  onClick={() => {
                    setActiveSign(sign);
                    setLastAttemptMatch(null);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setActiveSign(sign);
                      setLastAttemptMatch(null);
                    }
                  }}
                  className={`rounded-xl border p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                    <span>{sign.category}</span>
                    {isMastered && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Mastered</span>
                      </span>
                    )}
                  </div>
                  <div className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {sign.gloss}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {sign.englishText}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {preferredLanguage}: {sign.translations[preferredLanguage]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 7 Columns: Interactive Gesture Detail & Webcam Practice Stage */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <div className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                  Selected ISL Lesson · {activeSign.category}
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {activeSign.gloss}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  “{activeSign.englishText}”
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  speakPhrase(
                    activeSign.translations[preferredLanguage] || activeSign.englishText,
                    preferredLanguage
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer self-start shrink-0"
              >
                <Volume2 className="h-4 w-4" />
                <span>Pronounce in {preferredLanguage}</span>
              </button>
            </div>

            {/* Anatomical Finger Articulation Guide + Reference Image */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-7 space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    Hand Posture & Finger Articulation:
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeSign.handShapeInstruction}
                  </p>
                </div>

                {/* 5-Finger Extension Diagram */}
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                    Target 5-Finger Extension Pattern:
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map((fingerName, idx) => {
                      const isExtended = activeSign.fingerPattern[idx] === 1;
                      return (
                        <div
                          key={fingerName}
                          className={`rounded-lg border p-2 text-center ${
                            isExtended
                              ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-400'
                          }`}
                        >
                          <div className="text-[11px] font-semibold">{fingerName}</div>
                          <div className="mt-0.5 text-[10px] font-mono">
                            {isExtended ? 'EXTENDED' : 'FOLDED'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Multilingual Translation & Phonetic Transliteration Box */}
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {preferredLanguage} Script & Phonetic Guide:
                  </div>
                  <div className="mt-0.5 text-base font-bold text-indigo-600 dark:text-indigo-400">
                    {activeSign.translations[preferredLanguage]}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 italic">
                    Pronunciation: {activeSign.transliterations[preferredLanguage]}
                  </div>
                </div>
              </div>

              <div className="md:col-span-5">
                <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 aspect-[4/3]">
                  <img
                    src="/src/assets/images/isl_learning_hands_guide_1796469698901.jpg"
                    alt="Indian Sign Language Hand Articulation Guide"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 text-xs text-white">
                    <div className="font-semibold">21-Landmark Geometry Target</div>
                    <div className="text-[11px] text-slate-300">{activeSign.notes}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Practice Feedback Banner */}
            {lastAttemptMatch && (
              <div
                className={`mt-4 rounded-xl border p-3.5 flex items-center justify-between text-xs ${
                  lastAttemptMatch.matched
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                    : 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {lastAttemptMatch.matched ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-amber-400 shrink-0" />
                  )}
                  <span>
                    {lastAttemptMatch.matched
                      ? `Excellent! You signed ${lastAttemptMatch.observedGloss} accurately with ${lastAttemptMatch.confidence}% confidence. Marked as Mastered!`
                      : `Detected ${lastAttemptMatch.observedGloss} (${lastAttemptMatch.confidence}%). Adjust your fingers to match the ${activeSign.gloss} pattern above.`}
                  </span>
                </div>
              </div>
            )}

            {/* Embedded Live Webcam Practice Stage */}
            <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Hand className="h-4 w-4 text-indigo-500" />
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Interactive Webcam Practice Mirror
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPracticeCameraOn((prev) => !prev)}
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  {practiceCameraOn ? 'Pause Practice Camera' : 'Start Webcam Practice'}
                </button>
              </div>

              <HandTrackerCanvas
                cameraEnabled={practiceCameraOn}
                onToggleCamera={() => setPracticeCameraOn((prev) => !prev)}
                targetLanguage={preferredLanguage}
                onGestureRecognized={handlePracticeGestureRecognized}
                compact
              />
            </div>
          </div>

          {/* ISL Alphabet Reference Matrix */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1">
              ISL Alphabet & Classifier Architecture Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              SignConnect combines client-side 30 FPS MediaPipe 21-keypoint geometric recognition for single-hand postures with server-side Gemini Vision verification for two-handed ISL alphabet signs.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3 font-semibold">ISL Sign</th>
                    <th className="py-2 px-3 font-semibold">Hand & Finger Articulation</th>
                    <th className="py-2 pl-3 font-semibold text-right">Recognition Pipeline</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {ISL_ALPHABET_REFERENCE.map((item) => (
                    <tr key={item.letter} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 pr-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        Letter {item.letter}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{item.fingers}</td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {item.mode}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
