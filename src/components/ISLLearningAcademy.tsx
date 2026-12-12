import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ISL_DICTIONARY,
  ISLSignDefinition,
  RecognizedGestureResult,
  SUPPORTED_LANGUAGES,
} from '../utils/islGestureClassifier';
import { HandTrackerCanvas } from './HandTrackerCanvas';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Hand,
  Languages,
  Play,
  Search,
  Sparkles,
  Video,
  Volume2,
  X,
} from 'lucide-react';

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

const ISLRTC_VIDEO_ID = 'tSkd_R5ODUE';

export const ISLLearningAcademy: React.FC<ISLLearningAcademyProps> = ({
  preferredLanguage,
  onLanguageChange,
  speechRate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeSign, setActiveSign] = useState<ISLSignDefinition>(ISL_DICTIONARY[0]);
  const [practiceCameraOn, setPracticeCameraOn] = useState<boolean>(false);
  const [featuredVideoPlaying, setFeaturedVideoPlaying] = useState<boolean>(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [lastAttemptMatch, setLastAttemptMatch] = useState<{ matched: boolean; observedGloss: string; confidence: number } | null>(null);
  const activeSignIdRef = useRef(activeSign.id);

  useEffect(() => {
    activeSignIdRef.current = activeSign.id;
  }, [activeSign.id]);

  const categories = ['All', 'Greeting', 'Conversation', 'Emergency & Needs', 'Alphabet'];

  const filteredSigns = ISL_DICTIONARY.filter((sign) => {
    const matchesCategory = selectedCategory === 'All' || sign.category === selectedCategory;
    const matchesSearch =
      sign.gloss.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sign.englishText.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });
  const completionPercent = Math.round((masteredIds.length / ISL_DICTIONARY.length) * 100);

  const speakPhrase = (text: string, langName: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.name === langName) || SUPPORTED_LANGUAGES[0];
    utterance.lang = langObj.ttsLang;
    utterance.rate = speechRate;
    window.speechSynthesis.speak(utterance);
  };

  const handlePracticeGestureRecognized = useCallback((result: RecognizedGestureResult) => {
    const activeSignId = activeSignIdRef.current;
    const isMatch = result.sign.id === activeSignId;
    setLastAttemptMatch({
      matched: isMatch,
      observedGloss: result.sign.gloss,
      confidence: result.confidence,
    });
    if (isMatch) {
      setMasteredIds((prev) => prev.includes(activeSignId) ? prev : [...prev, activeSignId]);
    }
  }, []);

  return (
    <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-6 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-indigo-950/40 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-indigo-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-700 dark:border-indigo-400/20 dark:bg-slate-900/80 dark:text-indigo-300">
              <GraduationCap className="h-4 w-4" />
              SignConnect Learning Studio
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              Learn Indian Sign Language
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              Explore everyday signs, watch an official ISLRTC lesson, then practise each handshape at your own pace.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 dark:bg-slate-800">
                <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                {ISL_DICTIONARY.length} lessons
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 dark:bg-slate-800">
                <Languages className="h-3.5 w-3.5 text-indigo-500" />
                {SUPPORTED_LANGUAGES.length} study languages
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 dark:bg-slate-800">
                <Hand className="h-3.5 w-3.5 text-indigo-500" />
                Webcam practice
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:min-w-[420px]">
            <div className="rounded-2xl border border-white bg-white/85 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>Learning progress</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-300">{completionPercent}%</span>
              </div>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-label="Signs mastered"
                aria-valuemin={0}
                aria-valuemax={ISL_DICTIONARY.length}
                aria-valuenow={masteredIds.length}
              >
                <div
                  className="h-full rounded-full bg-indigo-600 transition-[width]"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                {masteredIds.length} of {ISL_DICTIONARY.length} signs mastered
              </p>
            </div>

            <label className="rounded-2xl border border-white bg-white/85 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Study language</span>
              <select
                id="academy-lang"
                value={preferredLanguage}
                onChange={(e) => onLanguageChange(e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {SUPPORTED_LANGUAGES.map((language) => (
                  <option key={language.code} value={language.name}>
                    {language.name} ({language.nativeName})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </section>

      <section className="grid items-start gap-6 lg:grid-cols-[minmax(280px,0.78fr)_minmax(0,1.55fr)]">
        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-5 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Sign library</h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Find a lesson and select it to begin.
                </p>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {filteredSigns.length}
              </span>
            </div>

            <div className="relative mt-4">
              <label htmlFor="isl-sign-search" className="sr-only">Search signs</label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="isl-sign-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search signs or meanings"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear sign search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Filter signs by category">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    selectedCategory === category
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[680px] space-y-2 overflow-y-auto p-3" aria-label="ISL lessons">
            {filteredSigns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
                <Search className="mx-auto h-5 w-5 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-200">No signs found</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Try another word or category.</p>
              </div>
            ) : (
              filteredSigns.map((sign) => {
                const isSelected = activeSign.id === sign.id;
                const isMastered = masteredIds.includes(sign.id);
                return (
                  <button
                    key={sign.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setActiveSign(sign);
                      setLastAttemptMatch(null);
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/40'
                        : 'border-transparent bg-slate-50 hover:border-slate-200 hover:bg-white dark:bg-slate-950 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                          {sign.category}
                        </span>
                        <span className="mt-1 block font-display text-sm font-bold text-slate-900 dark:text-white">
                          {sign.gloss}
                        </span>
                        <span className="mt-1 block text-xs text-slate-600 dark:text-slate-300">
                          {sign.englishText}
                        </span>
                        <span className="mt-2 block text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          {preferredLanguage}: {sign.translations[preferredLanguage] || sign.englishText}
                        </span>
                      </span>
                      {isMastered && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          Mastered
                        </span>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div className="space-y-6">
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <header className="flex flex-col gap-4 border-b border-slate-100 p-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-600 dark:text-indigo-300">
                  <Hand className="h-4 w-4" />
                  {activeSign.category} lesson
                </div>
                <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                  {activeSign.gloss}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">“{activeSign.englishText}”</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  speakPhrase(
                    activeSign.translations[preferredLanguage] || activeSign.englishText,
                    preferredLanguage
                  )
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                <Volume2 className="h-4 w-4" />
                Hear {preferredLanguage}
              </button>
            </header>

            <div className="grid gap-5 p-5 sm:p-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-slate-700">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                      <Video className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-xs font-bold text-white">Featured ISLRTC lesson</h3>
                      <p className="mt-0.5 text-[10px] text-slate-400">Basic Indian Sign Language course</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-[10px] font-semibold text-emerald-300">
                    Official source
                  </span>
                </div>
                <div className="aspect-video bg-slate-950">
                  {featuredVideoPlaying ? (
                    <div className="relative h-full w-full">
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${ISLRTC_VIDEO_ID}?autoplay=1&rel=0&cc_load_policy=1&playsinline=1`}
                        title="Basic Indian Sign Language Course in Self-Learning Mode by ISLRTC"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                      <a
                        href={`https://www.youtube.com/watch?v=${ISLRTC_VIDEO_ID}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute right-3 top-3 z-10 rounded-lg bg-slate-950/85 px-3 py-2 text-xs font-semibold text-white shadow-lg transition hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      >
                        Open on YouTube
                      </a>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFeaturedVideoPlaying(true)}
                      aria-label="Play the ISLRTC Basic Indian Sign Language course video"
                      className="group relative flex h-full w-full items-center justify-center overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400"
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${ISLRTC_VIDEO_ID}/hqdefault.jpg`}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 bg-slate-950/35 transition group-hover:bg-slate-950/50" />
                      <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl transition group-hover:scale-105">
                        <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
                      </span>
                      <span className="sr-only">Play video</span>
                    </button>
                  )}
                </div>
                <p className="px-4 py-3 text-[11px] leading-relaxed text-slate-400">
                  This is a general ISL course video, not a demonstration of the selected sign. If playback is blank in this browser,{' '}
                  <a
                    href={`https://www.youtube.com/watch?v=${ISLRTC_VIDEO_ID}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-indigo-300 underline decoration-indigo-400/50 underline-offset-2 hover:text-indigo-200"
                  >
                    open the official lesson on YouTube
                  </a>
                  .
                </p>
              </section>

              <div className="space-y-4">
                <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Handshape guide</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {activeSign.handShapeInstruction}
                  </p>
                  <div className="mt-4 grid grid-cols-5 gap-1.5">
                    {['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map((fingerName, index) => {
                      const isExtended = activeSign.fingerPattern[index] === 1;
                      return (
                        <div
                          key={fingerName}
                          className={`rounded-lg border px-1 py-2 text-center ${
                            isExtended
                              ? 'border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-200'
                              : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                          }`}
                        >
                          <span className="block text-[9px] font-semibold sm:text-[10px]">{fingerName}</span>
                          <span className="mt-1 block text-[8px] font-bold uppercase tracking-wide">
                            {isExtended ? 'Open' : 'Fold'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-500/20 dark:bg-indigo-950/30">
                  <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                    {preferredLanguage} translation
                  </div>
                  <p className="mt-1 text-lg font-bold text-slate-950 dark:text-white">
                    {activeSign.translations[preferredLanguage] || activeSign.englishText}
                  </p>
                  <p className="mt-1 text-xs italic text-slate-600 dark:text-slate-400">
                    Pronunciation: {activeSign.transliterations[preferredLanguage] || activeSign.englishText}
                  </p>
                </section>

                <div className="relative aspect-[16/7] overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-slate-700">
                  <img
                    src="/src/assets/images/isl_learning_hands_guide_1796469698901.jpg"
                    alt="Illustration of hand articulation for ISL practice"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 to-transparent px-3 pb-3 pt-8 text-xs text-white">
                    <span className="font-semibold">Practice note</span>
                    <span className="mt-0.5 block text-[11px] text-slate-200">{activeSign.notes}</span>
                  </div>
                </div>
              </div>
            </div>

            {lastAttemptMatch && (
              <div
                role="status"
                className={`mx-5 mb-5 flex items-start gap-2 rounded-xl border p-3.5 text-sm sm:mx-6 ${
                  lastAttemptMatch.matched
                    ? 'border-emerald-500/40 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-amber-500/40 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                }`}
              >
                {lastAttemptMatch.matched ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>
                  {lastAttemptMatch.matched
                    ? `Great practice: ${lastAttemptMatch.observedGloss} matched at ${lastAttemptMatch.confidence}% confidence.`
                    : `The camera detected ${lastAttemptMatch.observedGloss}. Try adjusting your hand to match ${activeSign.gloss}.`}
                </span>
              </div>
            )}

            <section className="border-t border-slate-100 p-5 dark:border-slate-800 sm:p-6">
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Practice this handshape
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Turn on your camera and hold the sign steady for instant feedback.
                  </p>
                </div>
                <button
                  type="button"
                  aria-pressed={practiceCameraOn}
                  onClick={() => setPracticeCameraOn((previous) => !previous)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Hand className="h-4 w-4 text-indigo-500" />
                  {practiceCameraOn ? 'Pause camera practice' : 'Start camera practice'}
                </button>
              </div>
              <HandTrackerCanvas
                cameraEnabled={practiceCameraOn}
                onToggleCamera={() => setPracticeCameraOn((previous) => !previous)}
                targetLanguage={preferredLanguage}
                onGestureRecognized={handlePracticeGestureRecognized}
                compact
              />
            </section>
          </article>

          <details className="group rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:p-6">
              <span>
                <span className="block font-display text-base font-bold text-slate-900 dark:text-white">
                  ISL fingerspelling reference
                </span>
                <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                  Review common alphabet handshapes and how SignConnect practises them.
                </span>
              </span>
              <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {ISL_ALPHABET_REFERENCE.length} letters
              </span>
            </summary>
            <div className="overflow-x-auto border-t border-slate-100 px-5 pb-5 dark:border-slate-800 sm:px-6">
              <table className="mt-3 w-full min-w-[560px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Letter</th>
                    <th className="px-3 py-2 font-semibold">Handshape</th>
                    <th className="py-2 pl-3 text-right font-semibold">Practice mode</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ISL_ALPHABET_REFERENCE.map((item) => (
                    <tr key={item.letter}>
                      <td className="py-2.5 pr-3 font-mono font-bold text-indigo-600 dark:text-indigo-300">
                        {item.letter}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 dark:text-slate-300">{item.fingers}</td>
                      <td className="py-2.5 pl-3 text-right text-slate-500 dark:text-slate-400">{item.mode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      </section>
    </main>
  );
};
