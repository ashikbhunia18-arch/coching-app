import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ALL_MAP_LOCATIONS,
  MapLocation,
  SYMBOL_GUIDE_LEGEND,
  SymbolKind,
} from '../../data/mapPointingData';
import { getLanguageByCode } from '../../data/curriculum';
import { getAppStrings } from '../../lib/i18n';
import {
  pauseActiveSpeech,
  resumeActiveSpeech,
  speakStepsQueued,
  stopAllSpeech,
} from '../../lib/speech';
import { ExamOutlineMap, MapMarkerItem } from './ExamOutlineMap';

interface LessonScene {
  id: number;
  chipBn: string;
  chipEn: string;
  chipHi: string;
  titleBn: string;
  titleEn: string;
  titleHi: string;
  narrationBn: string;
  narrationEn: string;
  narrationHi: string;
  tipBn: string;
  tipEn: string;
  tipHi: string;
  symbolKind: SymbolKind | 'intro' | 'label';
  symbolBadgeBn: string;
  symbolBadgeEn: string;
  highlightIds: string[];
  showGuideLines: boolean;
  showLabels: boolean;
}

const LESSON_SCENES: LessonScene[] = [
  {
    id: 1,
    chipBn: '১. পরিচিতি',
    chipEn: '1. Basics',
    chipHi: '1. परिचय',
    titleBn: 'প্রথমে সাদা রেখা-মানচিত্রের দিক ও রেখা চেনো',
    titleEn: 'First read the direction & reference lines on the blank map',
    titleHi: 'पहले खाली मानचित्र की दिशा और रेखाएँ पहचानें',
    narrationBn:
      'মানচিত্র চিহ্নিতকরণে স্বাগতম। প্রথমেই ডানদিকে উপরের উত্তর দিক চিহ্ন এন, মাঝখানের কর্কটক্রান্তি রেখা, আর উপকূলের বাঁক ভালো করে দেখে নাও। এতে যেকোনো জায়গার সঠিক অবস্থান খুঁজে পাওয়া খুব সহজ হয়।',
    narrationEn:
      'Welcome to Map Pointing! First check the North arrow at the top right, the Tropic of Cancer dashed line across the middle, and the shape of the coastline. These landmarks help you locate every place accurately.',
    narrationHi:
      'मानचित्र अंकन में आपका स्वागत है। सबसे पहले ऊपर दाईं ओर उत्तर दिशा का चिह्न एन, बीच में कर्क रेखा और तटरेखा के आकार को ध्यान से देखें। इससे हर स्थान आसानी से मिल जाता है।',
    tipBn: 'পরীক্ষার হলে পেন্সিল ও স্কেল সাথে রাখো এবং উত্তর দিক সবসময় মাথায় রাখো।',
    tipEn: 'Keep a sharp pencil and ruler ready and orient yourself with North first.',
    tipHi: 'परीक्षा में पेंसिल और स्केल तैयार रखें और उत्तर दिशा का ध्यान रखें।',
    symbolKind: 'intro',
    symbolBadgeBn: 'দিক (N↑) ও কর্কটক্রান্তি রেখা (23½°N)',
    symbolBadgeEn: 'North (N↑) & Tropic of Cancer (23½°N)',
    highlightIds: [],
    showGuideLines: true,
    showLabels: false,
  },
  {
    id: 2,
    chipBn: '২. পর্বত ▲',
    chipEn: '2. Mountains ▲',
    chipHi: '2. पर्वत ▲',
    titleBn: 'পর্বতমালা ও শৃঙ্গ দেখাতে ত্রিভুজ (▲▲▲) ব্যবহার করো',
    titleEn: 'Use triangle chains (▲▲▲) for mountains & a single ▲ for peaks',
    titleHi: 'पर्वतमाला के लिए त्रिभुज की कतार (▲▲▲) और चोटी के लिए एक ▲ लगाएं',
    narrationBn:
      'পর্বতমালা যেমন হিমালয়, আরাবল্লি বা বিন্ধ্য দেখাতে ছোট ছোট ত্রিভুজের সারি ব্যবহার করো। আর একটি মাত্র পর্বতশৃঙ্গ যেমন গডউইন অস্টিন বা সান্দাকফু দেখাতে একটি বড় ভরাট ত্রিভুজ আঁকো।',
    narrationEn:
      'To show a mountain range such as the Himalayas, Aravalli, or Vindhya, draw a neat chain of small triangles. For a single peak like K2 or Sandakphu, mark one bold filled triangle.',
    narrationHi:
      'हिमालय, अरावली या विंध्य जैसी पर्वतमाला दिखाने के लिए छोटे त्रिभुजों की कतार बनाएं। किसी एक चोटी जैसे के-टू के लिए एक बड़ा भरा हुआ त्रिभुज बनाएं।',
    tipBn: 'পর্বতমালার জন্য ▲▲▲ আর একক শৃঙ্গের জন্য ▲ — কখনো নদী বা বিন্দু দিয়ে দেখাবে না।',
    tipEn: 'Use ▲▲▲ for ranges and a bold ▲ for single peaks.',
    tipHi: 'पर्वतमाला के लिए ▲▲▲ और चोटी के लिए ▲ का प्रयोग करें।',
    symbolKind: 'mountain',
    symbolBadgeBn: 'পর্বতমালা = ▲▲▲   |   একক শৃঙ্গ = ▲',
    symbolBadgeEn: 'Mountain Range = ▲▲▲   |   Single Peak = ▲',
    highlightIds: ['in-himalaya', 'in-aravalli', 'in-k2'],
    showGuideLines: true,
    showLabels: true,
  },
  {
    id: 3,
    chipBn: '৩. নদী ~~~',
    chipEn: '3. Rivers ~~~',
    chipHi: '3. नदी ~~~',
    titleBn: 'নদ-নদীর জন্য ঢেউখেলানো রেখা (~~~) ও তিরচিহ্ন দাও',
    titleEn: 'Draw wavy lines (~~~) with a flow arrow for rivers',
    titleHi: 'नदियों के लिए लहरदार रेखा (~~~) और प्रवाह का तीर बनाएं',
    narrationBn:
      'গঙ্গা, যমুনা, দামোদর বা গোদাবরীর মতো নদী দেখাতে উৎস থেকে মোহনা পর্যন্ত ঢেউখেলানো রেখা আঁকো এবং শেষে প্রবাহের দিকে একটি ছোট তিরচিহ্ন দাও। হ্রদের জন্য ছোট ডিম্বাকৃতি ঢেউ চিহ্ন ব্যবহার করো।',
    narrationEn:
      'For rivers like the Ganga, Yamuna, Damodar, or Godavari, draw a smooth wavy line from the source to the mouth and add a small arrow showing the flow direction. Use a small rippled oval for lakes.',
    narrationHi:
      'गंगा, यमुना, दामोदर या गोदावरी जैसी नदियों के लिए उद्गम से मुहाने तक लहरदार रेखा खींचें और प्रवाह की दिशा में छोटा तीर लगाएं। झील के लिए छोटा अंडाकार चिह्न बनाएं।',
    tipBn: 'নদী আঁকার সময় নীল পেন্সিল ব্যবহার করলে মানচিত্র আরও পরিষ্কার দেখায়।',
    tipEn: 'Adding a clear directional arrow shows which way the river flows.',
    tipHi: 'नदी के अंत में तीर का चिह्न उसकी दिशा स्पष्ट करता है।',
    symbolKind: 'river',
    symbolBadgeBn: 'নদী = ~~~→   |   হ্রদ = 〰',
    symbolBadgeEn: 'River = ~~~→   |   Lake = 〰',
    highlightIds: ['in-ganga', 'in-narmada', 'in-chilika'],
    showGuideLines: true,
    showLabels: true,
  },
  {
    id: 4,
    chipBn: '৪. অঞ্চল ▒',
    chipEn: '4. Regions ▒',
    chipHi: '4. क्षेत्र ▒',
    titleBn: 'মালভূমি, মৃত্তিকা, অরণ্য ও মরুভূমির জন্য শেডিং দাও',
    titleEn: 'Use shading patterns for plateaus, soil, forests & deserts',
    titleHi: 'पठार, मिट्टी, वन और मरुस्थल के लिए शेडिंग का प्रयोग करें',
    narrationBn:
      'বড় এলাকা বোঝাতে ড্যাশযুক্ত সীমারেখা টেনে ভেতরে শেডিং দাও। মালভূমির জন্য তির্যক রেখা, মৃত্তিকা অঞ্চলের জন্য ছোট ডট, ম্যানগ্রোভ বা অরণ্যের জন্য ছোট গাছের চিহ্ন, আর মরুভূমির জন্য হালকা বালির ডট ব্যবহার করো।',
    narrationEn:
      'For broad areas, draw a dashed boundary filled with neat shading: diagonal hatching for plateaus, stipple dots for soil regions, small tree marks for forests like the Sundarbans, and sand dots for deserts like Thar.',
    narrationHi:
      'बड़े क्षेत्रों के लिए बिंदीदार सीमा के अंदर शेडिंग करें: पठार के लिए तिरछी रेखाएं, मिट्टी के लिए बिंदु, सुंदरबन जैसे वनों के लिए छोटे पेड़ और थार मरुस्थल के लिए रेत के बिंदु।',
    tipBn: 'অঞ্চল কখনোই শুধু একটি বিন্দু দিয়ে দেখাবে না—সবসময় সীমারেখা ও শেডিং দেবে।',
    tipEn: 'Never mark a large region with just a single dot—always shade the area.',
    tipHi: 'बड़े क्षेत्र को केवल एक बिंदु से न दिखाएं—हमेशा हल्की शेडिंग करें।',
    symbolKind: 'plateau',
    symbolBadgeBn: 'মালভূমি = ////   |   মৃত্তিকা = ···   |   অরণ্য = 🌲',
    symbolBadgeEn: 'Plateau = ////   |   Soil = ···   |   Forest = 🌲',
    highlightIds: ['in-deccan-plateau', 'in-thar', 'in-sundarbans-geo'],
    showGuideLines: true,
    showLabels: true,
  },
  {
    id: 5,
    chipBn: '৫. শহর/বন্দর',
    chipEn: '5. City/Port',
    chipHi: '5. शहर/बंदरगाह',
    titleBn: 'শহর (•), বন্দর (নোঙর) ও ঐতিহাসিক স্থান (◆) চিহ্নিত করো',
    titleEn: 'Mark cities with •, ports with an anchor & history sites with ◆',
    titleHi: 'शहर (•), बंदरगाह (लंगर) और ऐतिहासिक स्थान (◆) स्पष्ट दिखाएं',
    narrationBn:
      'দিল্লি বা দুর্গাপুরের মতো শহর দেখাতে একটি পরিষ্কার গোল বিন্দু বসাও। কলকাতা বা হলদিয়ার মতো বন্দরের জন্য উপকূলে নোঙর চিহ্ন ব্যবহার করো। আর পলাশী বা ঝাঁসির মতো ঐতিহাসিক স্থানের জন্য ছোট হীরক চিহ্ন ব্যবহার করো।',
    narrationEn:
      'Mark cities and industrial centers such as Delhi or Mumbai with a neat black dot. Mark seaports like Kolkata or Kandla with an anchor icon on the coast. Mark historical sites such as Plassey or Jhansi with a diamond marker.',
    narrationHi:
      'दिल्ली या मुंबई जैसे शहरों के लिए एक साफ बिंदु लगाएं। बंदरगाहों के लिए तट पर लंगर चिह्न और प्लासी या झांसी जैसे ऐतिहासिक स्थानों के लिए हीरे जैसा चिह्न लगाएं।',
    tipBn: 'বিন্দু বা নোঙর চিহ্ন সবসময় উপকূলের বা নদীর একদম সঠিক তীরে বসাবে।',
    tipEn: 'Place ports right on the coastline or river estuary—never inland.',
    tipHi: 'बंदरगाह का चिह्न हमेशा सही तटरेखा पर लगाएं।',
    symbolKind: 'port',
    symbolBadgeBn: 'শহর = •   |   বন্দর = ⚓   |   ঐতিহাসিক স্থান = ◆',
    symbolBadgeEn: 'City = •   |   Port = ⚓   |   Historical = ◆',
    highlightIds: ['in-kolkata-port', 'ih-delhi', 'ih-plassey'],
    showGuideLines: true,
    showLabels: true,
  },
  {
    id: 6,
    chipBn: '৬. নামাঙ্কন',
    chipEn: '6. Labeling',
    chipHi: '6. नामांकन',
    titleBn: 'তিরচিহ্ন টেনে পরিষ্কার নাম লেখো — এবার প্র্যাকটিসের পালা!',
    titleEn: 'Label neatly with leader lines — ready to practice!',
    titleHi: 'तीर की रेखा खींचकर साफ नाम लिखें — अब अभ्यास करें!',
    narrationBn:
      'শেষ ধাপে প্রতিটি চিহ্নের পাশ থেকে একটি সরু তিরচিহ্ন টেনে ফাঁকা জায়গায় প্রশ্নের নম্বর ও সঠিক নাম পরিষ্কার অক্ষরে লিখে দাও। ব্যস, তুমি এখন পুরোপুরি প্রস্তুত! নিচের বাটনে ক্লিক করে এখনই মানচিত্রে প্র্যাকটিস শুরু করো।',
    narrationEn:
      'Finally, draw a thin leader line from each symbol to an empty space and write the question number and exact name clearly. Great job! Now tap the button below to practice directly on the blank map.',
    narrationHi:
      'अंत में हर चिह्न से एक पतली रेखा खींचकर खाली जगह पर प्रश्न संख्या और नाम साफ लिख दें। बहुत बढ़िया! अब नीचे दिए बटन से मानचित्र पर अभ्यास शुरू करें।',
    tipBn: 'সব চিহ্ন শেখা শেষ! এবার প্র্যাকটিস মোডে গিয়ে নিজেই হাতের দক্ষতা যাচাই করো।',
    tipEn: 'You now know every exam symbol—jump straight into interactive practice!',
    tipHi: 'अब आप सभी प्रमुख प्रतीक सीख चुके हैं—नीचे अभ्यास शुरू करें।',
    symbolKind: 'label',
    symbolBadgeBn: 'নম্বর + সঠিক প্রতীক + স্পষ্ট নাম = ১০/১০',
    symbolBadgeEn: 'Number + Right Symbol + Clear Label = 10/10',
    highlightIds: ['in-himalaya', 'in-ganga', 'in-deccan-plateau', 'in-kolkata-port', 'ih-delhi'],
    showGuideLines: true,
    showLabels: true,
  },
];

// Helper safe lookup without failing if an optional ID isn't present
function resolveDemoLocation(id: string): MapLocation | undefined {
  const exact = ALL_MAP_LOCATIONS.find((l) => l.id === id);
  if (exact) return exact;
  if (id === 'in-kolkata-port') {
    return ALL_MAP_LOCATIONS.find(
      (l) => l.mapType === 'india' && l.nameEn.toLowerCase().includes('kolkata'),
    );
  }
  if (id === 'in-sundarbans-geo') {
    return ALL_MAP_LOCATIONS.find(
      (l) => l.mapType === 'india' && l.nameEn.toLowerCase().includes('sundarbans'),
    );
  }
  return undefined;
}

const MiniSymbolPreview: React.FC<{ kind: SymbolKind }> = ({ kind }) => {
  return (
    <svg viewBox="0 0 64 42" className="w-16 h-10 bg-slate-50 border border-slate-200 rounded-lg shrink-0" aria-hidden="true">
      {kind === 'mountain' && (
        <g stroke="#111827" strokeWidth="1.5" fill="#FFFFFF" strokeLinejoin="round">
          <polygon points="16,13 8,29 24,29" />
          <polygon points="32,10 23,29 41,29" />
          <polygon points="48,14 40,29 56,29" />
        </g>
      )}
      {kind === 'peak' && (
        <g>
          <polygon points="32,8 19,32 45,32" fill="#111827" stroke="#111827" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="32" cy="24" r="2.2" fill="#FFFFFF" />
        </g>
      )}
      {kind === 'river' && (
        <g>
          <path d="M8,26 Q18,12 28,22 T48,18" fill="none" stroke="#1D4ED8" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="56,16 46,12 48,21" fill="#1D4ED8" />
        </g>
      )}
      {kind === 'plateau' && (
        <g>
          <defs>
            <pattern id="mini_pl_hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="#334155" strokeWidth="1.2" />
            </pattern>
          </defs>
          <ellipse cx="32" cy="21" rx="22" ry="12" fill="url(#mini_pl_hatch)" stroke="#111827" strokeWidth="1.4" strokeDasharray="3 2" />
        </g>
      )}
      {kind === 'soil' && (
        <g>
          <defs>
            <pattern id="mini_soil_dots" width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.1" fill="#334155" />
              <circle cx="5" cy="5" r="0.9" fill="#334155" />
            </pattern>
          </defs>
          <ellipse cx="32" cy="21" rx="22" ry="12" fill="url(#mini_soil_dots)" stroke="#111827" strokeWidth="1.4" strokeDasharray="3 2" />
        </g>
      )}
      {kind === 'forest' && (
        <g>
          <ellipse cx="32" cy="21" rx="22" ry="13" fill="#F0FDF4" stroke="#15803D" strokeWidth="1.3" strokeDasharray="3 2" />
          <polygon points="22,13 17,24 27,24" fill="none" stroke="#15803D" strokeWidth="1.3" />
          <line x1="22" y1="24" x2="22" y2="28" stroke="#15803D" strokeWidth="1.3" />
          <polygon points="32,11 27,23 37,23" fill="none" stroke="#15803D" strokeWidth="1.3" />
          <line x1="32" y1="23" x2="32" y2="28" stroke="#15803D" strokeWidth="1.3" />
          <polygon points="42,13 37,24 47,24" fill="none" stroke="#15803D" strokeWidth="1.3" />
          <line x1="42" y1="24" x2="42" y2="28" stroke="#15803D" strokeWidth="1.3" />
        </g>
      )}
      {kind === 'port' && (
        <g stroke="#111827" strokeWidth="1.6" fill="none" strokeLinecap="round">
          <circle cx="32" cy="12" r="3" />
          <line x1="32" y1="15" x2="32" y2="30" />
          <line x1="25" y1="19" x2="39" y2="19" />
          <path d="M22,25 Q32,35 42,25" />
        </g>
      )}
      {kind === 'city' && (
        <g>
          <circle cx="32" cy="21" r="9" fill="#FFFFFF" stroke="#111827" strokeWidth="1.6" />
          <circle cx="32" cy="21" r="4.2" fill="#111827" />
        </g>
      )}
      {kind === 'historical' && (
        <g>
          <polygon points="32,8 45,21 32,34 19,21" fill="#FFFFFF" stroke="#111827" strokeWidth="1.8" />
          <circle cx="32" cy="21" r="4" fill="#111827" />
        </g>
      )}
    </svg>
  );
};

interface SymbolGuideProps {
  language?: string;
  onGoToPractice?: () => void;
}

export const SymbolGuide: React.FC<SymbolGuideProps> = ({
  language = 'bn',
  onGoToPractice,
}) => {
  const effectiveLang = language === 'hi' ? 'hi' : language === 'en' ? 'en' : 'bn';
  const langInfo = getLanguageByCode(effectiveLang);
  const t = getAppStrings(effectiveLang);

  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const runTokenRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopLesson = useCallback(() => {
    runTokenRef.current += 1;
    clearTimer();
    stopAllSpeech();
    setIsPlaying(false);
    setIsPaused(false);
    setIsBuffering(false);
  }, [clearTimer]);

  useEffect(() => {
    return () => {
      stopLesson();
    };
  }, [stopLesson]);

  // Reset voice cleanly if user switches language
  useEffect(() => {
    stopLesson();
    setHasStarted(false);
    setVoiceNotice(null);
  }, [effectiveLang, stopLesson]);

  const getSceneText = useCallback(
    (scene: LessonScene) => ({
      chip: effectiveLang === 'hi' ? scene.chipHi : effectiveLang === 'en' ? scene.chipEn : scene.chipBn,
      title: effectiveLang === 'hi' ? scene.titleHi : effectiveLang === 'en' ? scene.titleEn : scene.titleBn,
      narration:
        effectiveLang === 'hi'
          ? scene.narrationHi
          : effectiveLang === 'en'
            ? scene.narrationEn
            : scene.narrationBn,
      tip: effectiveLang === 'hi' ? scene.tipHi : effectiveLang === 'en' ? scene.tipEn : scene.tipBn,
      badge: effectiveLang === 'en' ? scene.symbolBadgeEn : scene.symbolBadgeBn,
    }),
    [effectiveLang],
  );

  const playFromScene = useCallback(
    (startIndex: number, forceMute = muted) => {
      clearTimer();
      stopAllSpeech();
      runTokenRef.current += 1;
      const token = runTokenRef.current;

      setHasStarted(true);
      setIsPlaying(true);
      setIsPaused(false);
      setVoiceNotice(null);
      setSceneIdx(startIndex);

      const scheduleNextSilent = (idx: number) => {
        if (runTokenRef.current !== token) return;
        const nextIdx = idx + 1;
        timerRef.current = window.setTimeout(() => {
          if (runTokenRef.current !== token) return;
          if (nextIdx >= LESSON_SCENES.length) {
            setIsPlaying(false);
            setIsPaused(false);
            return;
          }
          setSceneIdx(nextIdx);
          scheduleNextSilent(nextIdx);
        }, 5500);
      };

      if (forceMute) {
        setIsBuffering(false);
        scheduleNextSilent(startIndex);
        return;
      }

      // Build narration scripts from startIndex onward so voice plays seamlessly across scenes!
      const scriptSteps = LESSON_SCENES.map((s) =>
        effectiveLang === 'hi' ? s.narrationHi : effectiveLang === 'en' ? s.narrationEn : s.narrationBn,
      );

      const started = speakStepsQueued(
        scriptSteps,
        startIndex,
        langInfo.speechLang,
        'Geography Map Pointing',
        {
          onStepStart: (stepIndex) => {
            if (runTokenRef.current !== token) return;
            setSceneIdx(stepIndex);
          },
          onBufferingChange: (buffering) => {
            if (runTokenRef.current !== token) return;
            setIsBuffering(buffering);
          },
          onNotice: (msg) => {
            if (runTokenRef.current !== token) return;
            setVoiceNotice(msg);
          },
          onComplete: () => {
            if (runTokenRef.current !== token) return;
            setIsPlaying(false);
            setIsPaused(false);
            setIsBuffering(false);
          },
          onError: () => {
            if (runTokenRef.current !== token) return;
            setIsBuffering(false);
            setVoiceNotice(
              effectiveLang === 'bn'
                ? 'এই ডিভাইসে ভয়েস চালু হয়নি — টাইমার মোডে চলছে।'
                : effectiveLang === 'hi'
                  ? 'इस डिवाइस पर आवाज़ उपलब्ध नहीं — टाइमर मोड में चल रहा है।'
                  : 'Voice unavailable on this device — advancing automatically.',
            );
            scheduleNextSilent(startIndex);
          },
        },
      );

      if (!started) {
        scheduleNextSilent(startIndex);
      }
    },
    [clearTimer, effectiveLang, langInfo.speechLang, muted],
  );

  const handlePlayPause = () => {
    if (isPlaying) {
      clearTimer();
      const paused = pauseActiveSpeech();
      if (!paused) stopAllSpeech();
      setIsPlaying(false);
      setIsPaused(true);
      setIsBuffering(false);
      return;
    }
    if (isPaused && !muted && resumeActiveSpeech()) {
      setIsPlaying(true);
      setIsPaused(false);
      return;
    }
    playFromScene(sceneIdx);
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (isPlaying) {
      playFromScene(sceneIdx, nextMuted);
    } else if (nextMuted) {
      stopAllSpeech();
    }
  };

  const scene = LESSON_SCENES[sceneIdx] ?? LESSON_SCENES[0];
  const copy = getSceneText(scene);

  const demoMarkers: MapMarkerItem[] = scene.highlightIds
    .map((id, idx) => {
      const loc = resolveDemoLocation(id);
      if (!loc) return null;
      return {
        id: `demo_${scene.id}_${loc.id}`,
        location: loc,
        status: scene.id === 6 ? 'correct' : 'answer',
        number: scene.id === 6 ? idx + 1 : undefined,
        showLabel: scene.showLabels,
      } as MapMarkerItem;
    })
    .filter((x): x is MapMarkerItem => Boolean(x));

  const progressPct = Math.round(((sceneIdx + 1) / LESSON_SCENES.length) * 100);

  return (
    <div className="space-y-6">
      {/* Interactive Voiced Video Player */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#1D4ED8] uppercase tracking-wide">
              {effectiveLang === 'en'
                ? 'Voiced Animated Lesson · Step-by-Step'
                : effectiveLang === 'hi'
                  ? 'वॉइस एनिमेटेड पाठ · चरण-दर-चरण'
                  : 'ভয়েসসহ অ্যানিমেটেড ভিডিও · ধাপে ধাপে'}
            </p>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-slate-900">
              {effectiveLang === 'en'
                ? 'Which symbol is used for which feature?'
                : effectiveLang === 'hi'
                  ? 'किस चीज़ के लिए कौन सा चिह्न उपयोग करें?'
                  : 'কোন জিনিসের জন্য কোন চিহ্ন ব্যবহার করতে হয়?'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute voice' : 'Mute voice'}
              className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                muted
                  ? 'bg-slate-100 border-slate-300 text-slate-600'
                  : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
              }`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span className="hidden sm:inline">
                {muted
                  ? effectiveLang === 'en' ? 'Muted' : 'মিউট'
                  : effectiveLang === 'en' ? 'Voice On' : effectiveLang === 'hi' ? 'आवाज़ चालू' : 'ভয়েস চালু'}
              </span>
            </button>

            <button
              type="button"
              onClick={handlePlayPause}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              {isBuffering ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>
                {isPlaying
                  ? effectiveLang === 'en' ? 'Pause' : effectiveLang === 'hi' ? 'रोकें' : 'থামাও'
                  : isPaused
                    ? effectiveLang === 'en' ? 'Resume' : effectiveLang === 'hi' ? 'फिर चलाएं' : 'আবার চালাও'
                    : effectiveLang === 'en' ? 'Play Video' : effectiveLang === 'hi' ? 'वीडियो चलाएं' : 'ভিডিও চালাও'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => playFromScene(0, muted)}
              aria-label="Restart lesson"
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scene Chip Selector */}
        <div className="flex flex-wrap gap-2">
          {LESSON_SCENES.map((s, idx) => {
            const label = effectiveLang === 'hi' ? s.chipHi : effectiveLang === 'en' ? s.chipEn : s.chipBn;
            const active = idx === sceneIdx;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => playFromScene(idx, muted)}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#1D4ED8] transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Video Frame */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 relative">
            <ExamOutlineMap
              mapType="india"
              markers={demoMarkers}
              showGuideLines={scene.showGuideLines}
              showBaseLabels={true}
              ariaLabel="Animated voiced lesson map showing exam pointing symbols"
            />

            {/* Friendly Play overlay before first tap so user click unlocks browser voice */}
            {!hasStarted && (
              <button
                type="button"
                onClick={() => playFromScene(0, false)}
                className="absolute inset-0 bg-slate-900/35 hover:bg-slate-900/45 transition-colors rounded-xl flex flex-col items-center justify-center gap-3 text-white cursor-pointer p-4 text-center"
              >
                <span className="w-16 h-16 rounded-full bg-[#1D4ED8] shadow-xl flex items-center justify-center ring-4 ring-white/40">
                  <Play className="w-8 h-8 fill-white ml-1" />
                </span>
                <span className="text-base sm:text-lg font-bold drop-shadow">
                  {effectiveLang === 'en'
                    ? 'Tap to Play Video Lesson with Voice'
                    : effectiveLang === 'hi'
                      ? 'वॉइस के साथ वीडियो पाठ शुरू करें'
                      : 'ভয়েসসহ ভিডিও ক্লাস শুরু করতে ট্যাপ করো'}
                </span>
              </button>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              {/* Symbol Callout Badge */}
              <div className="bg-slate-900 text-white rounded-xl px-4 py-3 flex items-center gap-3">
                <span className="text-xs font-bold tracking-wide text-blue-300 uppercase shrink-0">
                  {scene.id}/{LESSON_SCENES.length}
                </span>
                <span className="text-sm font-semibold">{copy.badge}</span>
              </div>

              <h3 className="font-display text-xl font-bold text-slate-900 leading-snug">
                {copy.title}
              </h3>

              {/* Spoken subtitle transcript */}
              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl p-4">
                <p className="text-xs font-semibold text-[#1D4ED8] flex items-center gap-1.5 mb-1.5">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>
                    {isBuffering
                      ? effectiveLang === 'en' ? 'Preparing voice...' : 'ভয়েস তৈরি হচ্ছে...'
                      : effectiveLang === 'en'
                        ? 'Voice narration'
                        : effectiveLang === 'hi'
                          ? 'वॉइस व्याख्या'
                          : 'ভয়েস ব্যাখ্যা'}
                  </span>
                </p>
                <p className="text-sm text-slate-800 leading-relaxed">{copy.narration}</p>
              </div>

              {voiceNotice && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {voiceNotice}
                </p>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <p className="text-xs font-semibold text-slate-500">
                  {effectiveLang === 'en' ? 'Exam Tip' : effectiveLang === 'hi' ? 'परीक्षा टिप' : 'পরীক্ষার টিপস'}
                </p>
                <p className="mt-1 text-xs sm:text-sm text-slate-700 leading-relaxed">{copy.tip}</p>
              </div>
            </div>

            {/* Scene Navigation & Go to Practice CTA */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    playFromScene((sceneIdx - 1 + LESSON_SCENES.length) % LESSON_SCENES.length, muted)
                  }
                  className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>{effectiveLang === 'en' ? 'Prev' : effectiveLang === 'hi' ? 'पिछला' : 'আগেরটি'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => playFromScene((sceneIdx + 1) % LESSON_SCENES.length, muted)}
                  className="min-h-[40px] inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  <span>{effectiveLang === 'en' ? 'Next' : effectiveLang === 'hi' ? 'अगला' : 'পরেরটি'}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {onGoToPractice && (
                <button
                  type="button"
                  onClick={() => {
                    stopLesson();
                    onGoToPractice();
                  }}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <span>{t.map.startPracticeNow}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Full Standard Symbol Legend Chart */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
        <div className="mb-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {effectiveLang === 'en'
              ? 'Standard Cartographic Symbol Guide'
              : effectiveLang === 'hi'
                ? 'मानक मानचित्र प्रतीक निर्देशिका'
                : 'প্রমিত মানচিত্র প্রতীক নির্দেশিকা (Standard Map Symbols)'}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {effectiveLang === 'en'
              ? 'Use these exact symbols in board exams to earn full marks.'
              : effectiveLang === 'hi'
                ? 'बोर्ड परीक्षा में पूरे अंक पाने के लिए इन सही प्रतीकों का उपयोग करें।'
                : 'মাধ্যমিক ও উচ্চমাধ্যমিক পরীক্ষায় নিচের প্রতীকগুলো ব্যবহার করলে উত্তর পরিষ্কার ও নম্বর-বান্ধব হয়।'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SYMBOL_GUIDE_LEGEND.map((item) => (
            <div
              key={item.kind}
              className="border border-slate-200 rounded-xl p-4 flex items-start gap-4 hover:border-slate-300 transition-colors"
            >
              <MiniSymbolPreview kind={item.kind} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <h3 className="font-semibold text-base text-slate-900">
                    {effectiveLang === 'en' ? item.labelEn : item.labelBn}
                  </h3>
                  {effectiveLang !== 'en' && (
                    <span className="text-xs font-medium text-slate-500">{item.labelEn}</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-700 leading-relaxed">{item.tipBn}</p>
                <p className="mt-1.5 text-xs text-slate-500">
                  <span className="font-semibold text-slate-600">
                    {effectiveLang === 'en' ? 'Examples:' : 'উদাহরণ:'}
                  </span>{' '}
                  {item.exampleBn}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
