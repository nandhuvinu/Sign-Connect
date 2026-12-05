export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface ISLSignDefinition {
  id: string;
  gloss: string;
  category: 'Alphabet' | 'Greeting' | 'Emergency & Needs' | 'Conversation';
  englishText: string;
  translations: Record<string, string>;
  transliterations: Record<string, string>;
  handShapeInstruction: string;
  fingerPattern: [number, number, number, number, number]; // [Thumb, Index, Middle, Ring, Pinky] 1 = extended, 0 = folded
  notes: string;
}

export interface RecognizedGestureResult {
  sign: ISLSignDefinition;
  confidence: number;
  handedness: 'Left' | 'Right' | 'Both';
  fingerStates: [boolean, boolean, boolean, boolean, boolean];
  alternatives: { gloss: string; confidence: number }[];
}

export const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', name: 'English', nativeName: 'English', ttsLang: 'en-IN' },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', ttsLang: 'hi-IN' },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', ttsLang: 'kn-IN' },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', ttsLang: 'ta-IN' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', ttsLang: 'te-IN' },
  { code: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം', ttsLang: 'ml-IN' },
  { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', ttsLang: 'mr-IN' },
  { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', ttsLang: 'bn-IN' },
] as const;

export const ISL_DICTIONARY: ISLSignDefinition[] = [
  {
    id: 'hello_namaste',
    gloss: 'HELLO / NAMASTE',
    category: 'Greeting',
    englishText: 'Hello, Namaste!',
    translations: {
      English: 'Hello, Namaste!',
      Hindi: 'नमस्ते, आप कैसे हैं?',
      Kannada: 'ನಮಸ್ಕಾರ, ಹೇಗಿದ್ದೀರಾ?',
      Tamil: 'வணக்கம், எப்படி இருக்கிறீர்கள்?',
      Telugu: 'నమస్కారం, ఎలా ఉన్నారు?',
      Malayalam: 'നമസ്കാരം, സുഖമാണോ?',
      Marathi: 'नमस्कार, तुम्ही कसे आहात?',
      Bengali: 'নমস্কার, আপনি কেমন আছেন?',
    },
    transliterations: {
      English: 'Hello, Namaste!',
      Hindi: 'Namaste, aap kaise hain?',
      Kannada: 'Namaskara, hegiddira?',
      Tamil: 'Vanakkam, eppadi irukkirirgal?',
      Telugu: 'Namaskaram, ela unnaru?',
      Malayalam: 'Namaskaram, sukhamaano?',
      Marathi: 'Namaskar, tumhi kase aahat?',
      Bengali: 'Nomoshkar, apni kemon achen?',
    },
    handShapeInstruction: 'Open palm facing camera with all five fingers extended upright (or palms pressed together).',
    fingerPattern: [1, 1, 1, 1, 1],
    notes: 'Detected in real time via MediaPipe 21-point open-palm geometry or dual-hand proximity.',
  },
  {
    id: 'yes_good',
    gloss: 'GOOD / YES',
    category: 'Conversation',
    englishText: 'Yes, everything is good.',
    translations: {
      English: 'Yes, everything is good.',
      Hindi: 'हाँ, सब ठीक है।',
      Kannada: 'ಹೌದು, ಎಲ್ಲವೂ ಚೆನ್ನಾಗಿದೆ.',
      Tamil: 'ஆம், எல்லாம் நன்றாக உள்ளது.',
      Telugu: 'అవును, అంతా బాగుంది.',
      Malayalam: 'അതെ, എല്ലാം നല്ലതാണ്.',
      Marathi: 'होय, सर्व काही ठीक आहे.',
      Bengali: 'হ্যাঁ, সব ঠিক আছে।',
    },
    transliterations: {
      English: 'Yes, everything is good.',
      Hindi: 'Haan, sab theek hai.',
      Kannada: 'Haudu, ellavu chennagide.',
      Tamil: 'Aam, ellam nandraga ullathu.',
      Telugu: 'Avunu, antha bagundi.',
      Malayalam: 'Athe, ellam nallathaanu.',
      Marathi: 'Hoy, sarva kahi theek aahe.',
      Bengali: 'Hyan, shob thik ache.',
    },
    handShapeInstruction: 'Extend thumb upward clearly while folding index, middle, ring, and pinky fingers into your palm.',
    fingerPattern: [1, 0, 0, 0, 0],
    notes: 'Classic ISL affirmative and approval gesture.',
  },
  {
    id: 'i_love_you_support',
    gloss: 'THANK YOU / APPRECIATE',
    category: 'Greeting',
    englishText: 'Thank you very much for helping me.',
    translations: {
      English: 'Thank you very much for helping me.',
      Hindi: 'मेरी मदद करने के लिए बहुत-बहुत धन्यवाद।',
      Kannada: 'ನನಗೆ ಸಹಾಯ ಮಾಡಿದ್ದಕ್ಕಾಗಿ ತುಂಬಾ ಧನ್ಯವಾದಗಳು.',
      Tamil: 'எனக்கு உதவியதற்கு மிக்க நன்றி.',
      Telugu: 'నాకు సహాయం చేసినందుకు చాలా ధన్యవాదాలు.',
      Malayalam: 'എന്നെ സഹായിച്ചതിന് വളരെ നന്ദി.',
      Marathi: 'मला मदत केल्याबद्दल खूप खूप धन्यवाद.',
      Bengali: 'আমাকে সাহায্য করার জন্য অনেক ধন্যবাদ।',
    },
    transliterations: {
      English: 'Thank you very much for helping me.',
      Hindi: 'Meri madad karne ke liye bahut-bahut dhanyavaad.',
      Kannada: 'Nanage sahaya madiddakkagi tumba dhanyavadagalu.',
      Tamil: 'Enakku uthaviyatharku mikka nandri.',
      Telugu: 'Naaku sahayam chesinanduku chala dhanyavadalu.',
      Malayalam: 'Enne sahayichathinu valare nandi.',
      Marathi: 'Mala madat kelyabaddal khoop khoop dhanyavaad.',
      Bengali: 'Amake shahajyo korar jonyo onek dhonyobad.',
    },
    handShapeInstruction: 'Extend thumb, index finger, and pinky finger upright while keeping middle and ring fingers folded.',
    fingerPattern: [1, 1, 0, 0, 1],
    notes: 'Universal gratitude & appreciation sign recognized with high precision.',
  },
  {
    id: 'help_urgent',
    gloss: 'NEED HELP',
    category: 'Emergency & Needs',
    englishText: 'Please help me, I need assistance.',
    translations: {
      English: 'Please help me, I need assistance.',
      Hindi: 'कृपया मेरी मदद करें, मुझे सहायता चाहिए।',
      Kannada: 'ದಯವಿಟ್ಟು ನನಗೆ ಸಹಾಯ ಮಾಡಿ, ನನಗೆ ನೆರವು ಬೇಕು.',
      Tamil: 'தயவுசெய்து எனக்கு உதவுங்கள், எனக்கு உதவி தேவை.',
      Telugu: 'దయచేసి నాకు సహాయం చేయండి, నాకు సహాయం కావాలి.',
      Malayalam: 'ദയവായി എന്നെ സഹായിക്കൂ, എനിക്ക് സഹായം വേണം.',
      Marathi: 'कृपया मला मदत करा, मला सहाय्याची गरज आहे.',
      Bengali: 'দয়া করে আমাকে সাহায্য করুন, আমার সাহায্য প্রয়োজন।',
    },
    transliterations: {
      English: 'Please help me, I need assistance.',
      Hindi: 'Kripya meri madad karein, mujhe sahayata chahiye.',
      Kannada: 'Dayavittu nanage sahaya madi, nanage neravu beku.',
      Tamil: 'Thayavuseithu enakku uthavungal, enakku uthavi thevai.',
      Telugu: 'Dayachesi naaku sahayam cheyandi.',
      Malayalam: 'Dayavayi enne sahayikku.',
      Marathi: 'Krupaya mala madat kara.',
      Bengali: 'Doya kore amake shahajyo korun.',
    },
    handShapeInstruction: 'Extend index, middle, and ring fingers upright while folding thumb and pinky finger (W/3 posture).',
    fingerPattern: [0, 1, 1, 1, 0],
    notes: 'Used as a quick-trigger assistance sign in medical and public service calls.',
  },
  {
    id: 'question_understand',
    gloss: 'PLEASE REPEAT / QUESTION',
    category: 'Conversation',
    englishText: 'Could you please repeat or explain that?',
    translations: {
      English: 'Could you please repeat or explain that?',
      Hindi: 'क्या आप कृपया उसे दोहरा सकते हैं?',
      Kannada: 'ದಯವಿಟ್ಟು ಅದನ್ನು ಮತ್ತೆ ಹೇಳುತ್ತೀರಾ?',
      Tamil: 'தயவுசெய்து அதை மீண்டும் சொல்ல முடியுமா?',
      Telugu: 'దయచేసి దాన్ని మళ్ళీ చెప్పగలరా?',
      Malayalam: 'ദയവായി അത് ഒന്ന് ആവർത്തിക്കാമോ?',
      Marathi: 'कृपया तुम्ही ते पुन्हा सांगू शकाल का?',
      Bengali: 'আপনি কি দয়া করে ওটা আবার বলবেন?',
    },
    transliterations: {
      English: 'Could you please repeat or explain that?',
      Hindi: 'Kya aap kripya use dohra sakte hain?',
      Kannada: 'Dayavittu adannu matte heluttira?',
      Tamil: 'Thayavuseithu athai meendum solla mudiyuma?',
      Telugu: 'Dayachesi danni malli cheppagalara?',
      Malayalam: 'Dayavayi athu onnu aavarthikkamo?',
      Marathi: 'Krupaya tumhi te punha sangu shakal ka?',
      Bengali: 'Apni ki doya kore ota abar bolben?',
    },
    handShapeInstruction: 'Extend only the index finger straight up (pointing upward) while folding all other fingers.',
    fingerPattern: [0, 1, 0, 0, 0],
    notes: 'Pointing index posture used to ask a question or request clarification.',
  },
  {
    id: 'peace_letter_v',
    gloss: 'ISL LETTER V / TWO',
    category: 'Alphabet',
    englishText: 'V (Peace / Victory / Two)',
    translations: {
      English: 'V (Peace / Victory / Two)',
      Hindi: 'अक्षर V / दो (शांति)',
      Kannada: 'ಅಕ್ಷರ V / ಎರಡು',
      Tamil: 'எழுத்து V / இரண்டு',
      Telugu: 'అక్షరం V / రెండు',
      Malayalam: 'അക്ഷരം V / രണ്ട്',
      Marathi: 'अक्षर V / दोन',
      Bengali: 'অক্ষর V / দুই',
    },
    transliterations: {
      English: 'Letter V / Two',
      Hindi: 'Akshar V / Do (Shanti)',
      Kannada: 'Akshara V / Eradu',
      Tamil: 'Ezhuthu V / Irandu',
      Telugu: 'Aksharam V / Rendu',
      Malayalam: 'Aksharam V / Randu',
      Marathi: 'Akshar V / Don',
      Bengali: 'Okkhor V / Dui',
    },
    handShapeInstruction: 'Extend index and middle fingers in a V shape while folding thumb, ring, and pinky fingers.',
    fingerPattern: [0, 1, 1, 0, 0],
    notes: 'ISL Alphabet V and number 2 sign.',
  },
  {
    id: 'letter_a_fist',
    gloss: 'ISL LETTER A / WAIT',
    category: 'Alphabet',
    englishText: 'A (Please wait a moment)',
    translations: {
      English: 'A (Please wait a moment)',
      Hindi: 'अक्षर A (कृपया थोड़ा रुकें)',
      Kannada: 'ಅಕ್ಷರ A (ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಇರಿ)',
      Tamil: 'எழுத்து A (சற்று காத்திருக்கவும்)',
      Telugu: 'అక్షరం A (దయచేసి వేచి ఉండండి)',
      Malayalam: 'അക്ഷരം A (ദയവായി കാത്തിരിക്കുക)',
      Marathi: 'अक्षर A (कृपया थोडा वेळ थांबा)',
      Bengali: 'অক্ষর A (দয়া করে একটু অপেক্ষা করুন)',
    },
    transliterations: {
      English: 'Letter A (Please wait a moment)',
      Hindi: 'Akshar A (Kripya thoda rukein)',
      Kannada: 'Akshara A (Dayavittu swalpa iri)',
      Tamil: 'Ezhuthu A (Satru kaathirukkavum)',
      Telugu: 'Aksharam A (Dayachesi vechi undandi)',
      Malayalam: 'Aksharam A (Dayavayi kaathirikkuka)',
      Marathi: 'Akshar A (Krupaya thoda vel thamba)',
      Bengali: 'Okkhor A (Doya kore ektu opekkha korun)',
    },
    handShapeInstruction: 'Close all fingers into a steady closed fist facing the camera with thumb tucked alongside.',
    fingerPattern: [0, 0, 0, 0, 0],
    notes: 'Closed fist posture used for ISL Alphabet A or "Hold / Wait".',
  },
  {
    id: 'letter_b_flat',
    gloss: 'ISL LETTER B / FOUR',
    category: 'Alphabet',
    englishText: 'B (Flat Four-Finger Palm)',
    translations: {
      English: 'B (Flat Four-Finger Palm)',
      Hindi: 'अक्षर B / चार',
      Kannada: 'ಅಕ್ಷರ B / ನಾಲ್ಕು',
      Tamil: 'எழுத்து B / நான்கு',
      Telugu: 'అక్షరం B / నాలుగు',
      Malayalam: 'അക്ഷരം B / നാല്',
      Marathi: 'अक्षर B / चार',
      Bengali: 'অক্ষর B / চার',
    },
    transliterations: {
      English: 'Letter B / Four',
      Hindi: 'Akshar B / Chaar',
      Kannada: 'Akshara B / Nalku',
      Tamil: 'Ezhuthu B / Naangu',
      Telugu: 'Aksharam B / Naalugu',
      Malayalam: 'Aksharam B / Naalu',
      Marathi: 'Akshar B / Chaar',
      Bengali: 'Okkhor B / Chaar',
    },
    handShapeInstruction: 'Hold index, middle, ring, and pinky fingers straight up together while folding thumb across the palm.',
    fingerPattern: [0, 1, 1, 1, 1],
    notes: 'Four fingers extended with thumb tucked across palm.',
  },
  {
    id: 'letter_l_call',
    gloss: 'ISL LETTER L / READY',
    category: 'Alphabet',
    englishText: 'L (I am ready to begin)',
    translations: {
      English: 'L (I am ready to begin)',
      Hindi: 'अक्षर L (मैं शुरू करने के लिए तैयार हूँ)',
      Kannada: 'ಅಕ್ಷರ L (ನಾನು ಪ್ರಾರಂಭಿಸಲು ಸಿದ್ಧನಿದ್ದೇನೆ)',
      Tamil: 'எழுத்து L (நான் தொடங்க தயாராக இருக்கிறேன்)',
      Telugu: 'అక్షరం L (నేను ప్రారంభించడానికి సిద్ధంగా ఉన్నాను)',
      Malayalam: 'അക്ഷരം L (ഞാൻ തുടങ്ങാൻ തയ്യാറാണ്)',
      Marathi: 'अक्षर L (मी सुरू करण्यास तयार आहे)',
      Bengali: 'অক্ষর L (আমি শুরু করতে প্রস্তুত)',
    },
    transliterations: {
      English: 'Letter L (I am ready to begin)',
      Hindi: 'Akshar L (Main shuru karne ke liye taiyaar hoon)',
      Kannada: 'Akshara L (Naanu prarambhisalu siddhaniddene)',
      Tamil: 'Ezhuthu L (Naan thodanga thayaraga irukkiren)',
      Telugu: 'Aksharam L (Nenu prarambhinchadaniki siddhanga unnanu)',
      Malayalam: 'Aksharam L (Njan thudangaan thayyaraanu)',
      Marathi: 'Akshar L (Mi suru karnyas tayaar aahe)',
      Bengali: 'Okkhor L (Ami shuru korte prostut)',
    },
    handShapeInstruction: 'Extend thumb and index finger at a 90-degree L-angle while folding middle, ring, and pinky fingers.',
    fingerPattern: [1, 1, 0, 0, 0],
    notes: 'L-shape formed by thumb and index finger.',
  },
  {
    id: 'letter_y_connect',
    gloss: 'CALL / CONNECT (Y)',
    category: 'Conversation',
    englishText: 'Let us connect on video call.',
    translations: {
      English: 'Let us connect on video call.',
      Hindi: 'आइए वीडियो कॉल पर जुड़ें।',
      Kannada: 'ಬನ್ನಿ ವಿಡಿಯೋ ಕಾಲ್ ಮೂಲಕ ಸಂಪರ್ಕಿಸೋಣ.',
      Tamil: 'வீடியோ காலில் இணைவோம்.',
      Telugu: 'వీడియో కాల్‌లో కనెక్ట్ అవుదాం.',
      Malayalam: 'നമുക്ക് വീഡിയോ കോളിൽ കണക്റ്റ് ചെയ്യാം.',
      Marathi: 'चला व्हिडिओ कॉलवर जोडले जाऊया.',
      Bengali: 'চলুন ভিডিও কলে যুক্ত হই।',
    },
    transliterations: {
      English: 'Let us connect on video call.',
      Hindi: 'Aaiye video call par judein.',
      Kannada: 'Banni video call moolaka samparkisona.',
      Tamil: 'Video call-il inaivom.',
      Telugu: 'Video call lo connect avudam.',
      Malayalam: 'Namukku video call-il connect cheyyam.',
      Marathi: 'Chala video call var jodle jauya.',
      Bengali: 'Cholun video call-e jukto hoi.',
    },
    handShapeInstruction: 'Extend thumb and pinky finger outward while keeping index, middle, and ring fingers folded.',
    fingerPattern: [1, 0, 0, 0, 1],
    notes: 'Y handshape / telephone gesture used for "Call / Connect".',
  },
];

// Euclidean distance helper between two 3D landmarks
function distance3D(a: HandLandmark, b: HandLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Evaluates 21 MediaPipe hand landmarks to determine which of the 5 fingers are extended
 * and classifies the hand posture against the ISL dictionary with a calibrated confidence score.
 */
export function classifyISLHandLandmarks(
  landmarks: HandLandmark[],
  handedness: 'Left' | 'Right' = 'Right'
): RecognizedGestureResult | null {
  if (!landmarks || landmarks.length < 21) return null;

  const wrist = landmarks[0];

  // Thumb extension check: compare thumb tip (4) distance from index MCP (5) & pinky MCP (17) vs thumb IP (3)
  const thumbTipToPinkyBase = distance3D(landmarks[4], landmarks[17]);
  const thumbIpToPinkyBase = distance3D(landmarks[3], landmarks[17]);
  const palmWidth = distance3D(landmarks[5], landmarks[17]) || 0.1;
  const isThumbExtended =
    thumbTipToPinkyBase > thumbIpToPinkyBase * 1.12 &&
    distance3D(landmarks[4], landmarks[5]) > palmWidth * 0.55;

  // Finger extension check for Index (8 vs 6), Middle (12 vs 10), Ring (16 vs 14), Pinky (20 vs 18)
  // A finger is extended if its tip is significantly farther from the wrist than its PIP joint
  const isIndexExtended = distance3D(landmarks[8], wrist) > distance3D(landmarks[6], wrist) * 1.14;
  const isMiddleExtended = distance3D(landmarks[12], wrist) > distance3D(landmarks[10], wrist) * 1.14;
  const isRingExtended = distance3D(landmarks[16], wrist) > distance3D(landmarks[14], wrist) * 1.12;
  const isPinkyExtended = distance3D(landmarks[20], wrist) > distance3D(landmarks[18], wrist) * 1.12;

  const fingerStates: [boolean, boolean, boolean, boolean, boolean] = [
    isThumbExtended,
    isIndexExtended,
    isMiddleExtended,
    isRingExtended,
    isPinkyExtended,
  ];

  const numericPattern: [number, number, number, number, number] = [
    isThumbExtended ? 1 : 0,
    isIndexExtended ? 1 : 0,
    isMiddleExtended ? 1 : 0,
    isRingExtended ? 1 : 0,
    isPinkyExtended ? 1 : 0,
  ];

  // Score all dictionary signs against observed finger pattern + geometric stability
  const scored = ISL_DICTIONARY.map((sign) => {
    let matches = 0;
    for (let i = 0; i < 5; i++) {
      if (sign.fingerPattern[i] === numericPattern[i]) {
        matches += 1;
      }
    }
    const baseScore = (matches / 5) * 100;
    // Add slight geometric clarity bonus based on palm facing stability
    const clarityBonus = matches === 5 ? Math.min(8, Math.round(palmWidth * 35)) : 0;
    const confidence = Math.min(99, Math.max(45, Math.round(baseScore * 0.91 + clarityBonus)));
    return { sign, matches, confidence };
  }).sort((a, b) => b.confidence - a.confidence);

  const best = scored[0];
  if (!best || best.matches < 4) {
    return null;
  }

  const alternatives = scored.slice(1, 3).map((item) => ({
    gloss: item.sign.gloss,
    confidence: item.confidence,
  }));

  return {
    sign: best.sign,
    confidence: best.confidence,
    handedness,
    fingerStates,
    alternatives,
  };
}
