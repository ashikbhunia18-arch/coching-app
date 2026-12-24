import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Rewind,
  RotateCcw,
  ShieldCheck,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import { Explainer3DCanvas } from './three/Explainer3DCanvas';
import type { DiagramTheme } from './three/types';
import { apiUrl } from '../lib/api';
import { buildFallbackStoryboard, type VideoSceneBeat } from '../types/videoStoryboard';

const storyboardClientCache = new Map<string, VideoSceneBeat[]>();

interface SolutionVideoPlayerProps {
  question: string;
  subject: string;
  steps: string[];
  languageCode: string;
  languageNativeLabel: string;
  dir?: 'ltr' | 'rtl';
  activeLineIdx: number;
  stepProgressOverride?: number | null;
  visibleCount: number;
  isPlaying: boolean;
  isPaused: boolean;
  isBuffering: boolean;
  hasFinished: boolean;
  audioNotice: string | null;
  onPlay: () => void;
  onPause: () => void;
  onReplay: () => void;
  onJumpToLine: (lineIndex: number) => void;
  onCloseVideo: () => void;
}

interface VideoLabels {
  videoLesson: string;
  continuous: string;
  playVideo: string;
  pause: string;
  resume: string;
  replay: string;
  fullscreen: string;
  exitFullscreen: string;
  hideVideo: string;
  preparingVoice: string;
  lineOf: (cur: number, total: number) => string;
  completed: string;
  textbookDiagram: string;
  tapToStart: string;
  autoFlowNote: string;
  prev: string;
  next: string;
  boardLesson: string;
  skipHint: string;
  questionLabel: string;
  seekLabel: string;
  secondsShort: (sec: number) => string;
  badge3D: string;
  hint3D: string;
}

function getVideoLabels(langCode: string): VideoLabels {
  if (langCode === 'bn') {
    return {
      videoLesson: 'ভিডিও ব্যাখ্যা',
      continuous: 'ধারাবাহিক প্লেব্যাক',
      playVideo: 'ভিডিও চালাও',
      pause: 'থামাও',
      resume: 'আবার চালাও',
      replay: 'পুনরায়',
      fullscreen: 'ফুলস্ক্রিন',
      exitFullscreen: 'ছোট করো',
      hideVideo: 'ভিডিও বন্ধ',
      preparingVoice: 'ভয়েস তৈরি হচ্ছে...',
      lineOf: (cur, total) => `লাইন ${String(cur).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
      completed: 'সম্পূর্ণ হয়েছে',
      textbookDiagram: 'পাঠ্যবই-উপযোগী চিত্র',
      tapToStart: 'লাইন ০১ থেকে শেষ পর্যন্ত একটানা ভয়েসসহ ভিডিও চালাতে ট্যাপ করো',
      autoFlowNote: 'নিজে থেকেই প্রতিটি লাইন ও চিত্র একে একে পরিবর্তিত হবে',
      prev: 'আগের',
      next: 'পরের',
      boardLesson: 'বোর্ড সমাধান',
      skipHint: 'দুইবার ট্যাপ: ±৫ সে.',
      questionLabel: 'প্রশ্ন',
      seekLabel: 'ভিডিও টাইমলাইন',
      secondsShort: (sec) => `${sec} সে.`,
      badge3D: '3D',
      hint3D: '3D মডেল · ঘুরিয়ে দেখো · ডাবল ট্যাপ ±৫ সে.',
    };
  }
  if (langCode === 'hi') {
    return {
      videoLesson: 'वीडियो व्याख्या',
      continuous: 'लगातार प्लेबैक',
      playVideo: 'वीडियो चलाएं',
      pause: 'रोकें',
      resume: 'फिर चलाएं',
      replay: 'दोबारा',
      fullscreen: 'फुलस्क्रीन',
      exitFullscreen: 'बाहर निकलें',
      hideVideo: 'वीडियो बंद',
      preparingVoice: 'आवाज़ तैयार हो रही है...',
      lineOf: (cur, total) => `पंक्ति ${String(cur).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
      completed: 'पूर्ण हुआ',
      textbookDiagram: 'पाठ्यपुस्तक चित्र',
      tapToStart: 'पंक्ति 01 से अंत तक लगातार वॉइस वीडियो चलाने के लिए टैप करें',
      autoFlowNote: 'प्रत्येक पंक्ति और चित्र स्वतः बदलेंगे',
      prev: 'पिछला',
      next: 'अगला',
      boardLesson: 'बोर्ड समाधान',
      skipHint: 'डबल टैप: ±5 से.',
      questionLabel: 'प्रश्न',
      seekLabel: 'वीडियो टाइमलाइन',
      secondsShort: (sec) => `${sec} से.`,
      badge3D: '3D',
      hint3D: '3D मॉडल · घुमाएं · डबल टैप ±5 से.',
    };
  }
  return {
    videoLesson: 'Video Explanation',
    continuous: 'Continuous Playback',
    playVideo: 'Play Video',
    pause: 'Pause',
    resume: 'Resume',
    replay: 'Replay',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    hideVideo: 'Close Video',
    preparingVoice: 'Preparing voice...',
    lineOf: (cur, total) => `Line ${String(cur).padStart(2, '0')} / ${String(total).padStart(2, '0')}`,
    completed: 'Completed',
    textbookDiagram: 'Textbook Diagram',
    tapToStart: 'Tap Play for continuous Line 01 → final line voice & animated lesson',
    autoFlowNote: 'Diagrams and lines advance automatically with narration',
    prev: 'Prev',
    next: 'Next',
    boardLesson: 'Board Solution',
    skipHint: 'Double-tap: ±5s',
    questionLabel: 'Question',
    seekLabel: 'Video timeline',
    secondsShort: (sec) => `${sec}s`,
    badge3D: '3D',
    hint3D: '3D Model · Drag to rotate · Double-tap ±5s',
  };
}

function isSensitiveBiologyTopic(subject: string, question: string, steps: string[]): boolean {
  const s = (subject || '').toLowerCase();
  const isBio =
    s.includes('bio') ||
    s.includes('life') ||
    s.includes('science') ||
    s.includes('nutrit') ||
    s.includes('জীব') ||
    s.includes('বিজ্ঞান') ||
    s.includes('जीव');
  if (!isBio) return false;
  const corpus = `${question} ${steps.join(' ')}`.toLowerCase();
  const keywords = [
    'reproduction',
    'reproductive',
    'fertilization',
    'fertilisation',
    'gamete',
    'zygote',
    'embryo',
    'fetus',
    'foetus',
    'pregnancy',
    'menstrua',
    'puberty',
    'sperm',
    'ovum',
    'ovary',
    'testis',
    'uterus',
    'sexual',
    'meiosis',
    'mitosis',
    'cell division',
    'pollination',
    'প্রজনন',
    'জনন',
    'নিষেক',
    'গর্ভধারণ',
    'ভ্রূণ',
    'ঋতুচক্র',
    'বয়ঃসন্ধি',
    'শুক্রাণু',
    'ডিম্বাণু',
    'জননকোষ',
    'কোষ বিভাজন',
    'পরাগযোগ',
    'মাইটোসিস',
    'মিয়োসিস',
    'प्रजनन',
    'निषेचन',
    'गर्भावस्था',
    'भ्रूण',
    'युग्मक',
    'कोशिका विभाजन',
    'परागण',
  ];
  return keywords.some((kw) => corpus.includes(kw));
}

function pickDiagramTheme(subject: string, question: string, steps: string[]): {
  theme: DiagramTheme;
  isSafeSchematic: boolean;
} {
  const s = (subject || '').toLowerCase();
  const corpus = `${question} ${steps.join(' ')}`.toLowerCase();

  // Check anatomical Chordata / Notochord / Vertebral column first so it gets the 3D embryo cutaway
  const notochordKeywords = [
    'notochord',
    'chordata',
    'chordate',
    'chordates',
    'cephalochordata',
    'urochordata',
    'vertebrata',
    'vertebral column',
    'nerve cord',
    'dorsal hollow',
    'animal kingdom',
    'backbone',
    'spinal cord',
    'protochordata',
    'নটোকর্ড',
    'কর্ডাটা',
    'মেরুদণ্ডী',
    'স্নায়ুরজ্জু',
    'প্রাণীরাজ্য',
    'नोटोकॉर्ड',
    'कॉर्डेटा',
    'कशेरुकी',
    'तंत्रिका रज्जु',
  ];
  if (notochordKeywords.some((kw) => corpus.includes(kw))) {
    return { theme: 'bio_notochord', isSafeSchematic: false };
  }

  // Strict textbook safety override for reproduction / sensitive biology topics
  if (isSensitiveBiologyTopic(subject, question, steps)) {
    if (
      corpus.includes('flower') ||
      corpus.includes('plant') ||
      corpus.includes('pollen') ||
      corpus.includes('pollinat') ||
      corpus.includes('ফুল') ||
      corpus.includes('পরাগ') ||
      corpus.includes('উদ্ভিদ') ||
      corpus.includes('पुष्प') ||
      corpus.includes('परागण')
    ) {
      return { theme: 'bio_safe_botanical', isSafeSchematic: true };
    }
    if (
      corpus.includes('mitosis') ||
      corpus.includes('meiosis') ||
      corpus.includes('cell') ||
      corpus.includes('division') ||
      corpus.includes('gamete') ||
      corpus.includes('zygote') ||
      corpus.includes('কোষ') ||
      corpus.includes('বিভাজন') ||
      corpus.includes('कोशिका')
    ) {
      return { theme: 'bio_safe_cellular', isSafeSchematic: true };
    }
    return { theme: 'bio_flowchart', isSafeSchematic: true };
  }

  if (s.includes('econ') || s.includes('অর্থনীতি') || s.includes('अर्थशास्त्र') || s.includes('stat') || s.includes('পরিসংখ্যান') || s.includes('सांख्यिकी')) {
    return { theme: 'econ_graph', isSafeSchematic: false };
  }

  if (s.includes('computer') || s.includes('কম্পিউটার') || s.includes('कंप्यूटर')) {
    return { theme: 'cs_logic', isSafeSchematic: false };
  }

  if (
    s.includes('nutrition') ||
    s.includes('পুষ্টি') ||
    s.includes('पोषण') ||
    s.includes('environment') ||
    s.includes('evs') ||
    s.includes('পরিবেশ') ||
    s.includes('पर्यावरण') ||
    s.includes('biotech') ||
    s.includes('জৈবপ্রযুক্তি')
  ) {
    return { theme: 'bio_ecology', isSafeSchematic: false };
  }

  if (
    s.includes('political') ||
    s.includes('রাষ্ট্রবিজ্ঞান') ||
    s.includes('राजनीति') ||
    s.includes('philosophy') ||
    s.includes('দর্শন') ||
    s.includes('दर्शन') ||
    s.includes('education') ||
    s.includes('শিক্ষাবিজ্ঞান') ||
    s.includes('शिक्षा') ||
    s.includes('sociology') ||
    s.includes('সমাজবিদ্যা') ||
    s.includes('समाजशास्त्र') ||
    s.includes('psychology') ||
    s.includes('মনোবিজ্ঞান') ||
    s.includes('मनोविज्ञान') ||
    s.includes('home management') ||
    s.includes('গৃহ ব্যবস্থাপনা')
  ) {
    return { theme: 'concept_flowchart', isSafeSchematic: false };
  }

  if (s.includes('math') || s.includes('গণিত') || s.includes('गणित')) {
    const trigRegex =
      /\b(trig|trigonometry|trigonometric|sin|cos|tan|cot|sec|cosec|csc|sine|cosine|tangent|cotangent|secant|cosecant|arcsin|arccos|arctan|theta|radian|radians|hypotenuse|elevation|depression)\b/i;
    const trigIndic = [
      'ত্রিকোণমিতি',
      'त्रिकोणमिति',
      'উন্নতি কোণ',
      'অবনতি কোণ',
      'অতিভুজ',
      'সাইন',
      'কসাইন',
      'ট্যানজেন্ট',
      'θ',
      'लंब',
      'कर्ण',
    ];
    if (trigRegex.test(corpus) || trigIndic.some((kw) => corpus.includes(kw))) {
      return { theme: 'math_trig', isSafeSchematic: false };
    }

    const geometryRegex =
      /\b(triangle|triangles|circle|circles|angle|angles|pythagoras|pythagorean|geometry|geometric|theorem|quadrilateral|polygon|parallelogram|trapezium|trapezoid|rhombus|rectangle|square|chord|arc|sector|segment|mensuration|area|volume|surface area|cylinder|cone|sphere|hemisphere|cube|cuboid|prism|pyramid|perimeter|circumference|radius|diameter|congruent|similar|bisector|perpendicular|diagonal)\b/i;
    const geometryIndic = [
      'ত্রিভুজ',
      'বৃত্ত',
      'জ্যামিতি',
      'কোণ',
      'ক্ষেত্রফল',
      'আয়তন',
      'আয়তন',
      'উপপাদ্য',
      'চতুর্ভুজ',
      'গোলক',
      'শঙ্কু',
      'চোঙ',
      'বর্গক্ষেত্র',
      'আয়তক্ষেত্র',
      'ব্যাসার্ধ',
      'ব্যাস',
      'পরিসীমা',
      'পরিধি',
      'সমকোণী',
      'লম্ব',
      'পিথাগোরাস',
      'त्रिभुज',
      'वृत्त',
      'ज्यामिति',
      'कोण',
      'क्षेत्रफल',
      'आयतन',
      'प्रमेय',
      'बेलन',
      'शंकु',
      'गोला',
      'परिमाप',
      'परिधि',
      'त्रिज्या',
    ];
    if (geometryRegex.test(corpus) || geometryIndic.some((kw) => corpus.includes(kw))) {
      return { theme: 'math_geometry', isSafeSchematic: false };
    }

    const graphConceptRegex =
      /\b(graph|graphs|graphical|coordinate|coordinates|cartesian|slope|gradient|parabola|ellipse|hyperbola|conic|locus|calculus|derivative|derivatives|differentiation|differentiate|integral|integrals|integration|integrate|limit|limits|curve|curves|histogram|ogive|pie chart|bar graph|probability|venn|vector|vectors|matrix|matrices|determinant|asymptote|domain|range)\b/i;
    const graphConceptIndic = [
      'গ্রাফ',
      'লেখচিত্র',
      'স্থানাঙ্ক',
      'অন্তরকলন',
      'সমাকলন',
      'অবকলন',
      'সীমা',
      'ভেক্টর',
      'ম্যাট্রিক্স',
      'নির্ণায়ক',
      'সম্ভাবনা',
      'পরাবৃত্ত',
      'উপবৃত্ত',
      'অধিবৃত্ত',
      'নতি',
      'ग्राफ',
      'निर्देशांक',
      'अवकलन',
      'समाकलन',
      'सदिश',
      'आव्यूह',
      'सारणिक',
      'प्रायिकता',
      'परवलय',
    ];
    if (graphConceptRegex.test(corpus) || graphConceptIndic.some((kw) => corpus.includes(kw))) {
      return { theme: 'math_graph', isSafeSchematic: false };
    }

    // Normal equations, algebra, arithmetic, simplification, word problems → progressive board writing
    return { theme: 'math_whiteboard', isSafeSchematic: false };
  }

  if (s.includes('chem') || s.includes('রসায়ন') || s.includes('রসায়ন') || s.includes('रसायन')) {
    if (
      corpus.includes('atom') ||
      corpus.includes('electron') ||
      corpus.includes('bohr') ||
      corpus.includes('shell') ||
      corpus.includes('পরমাণু') ||
      corpus.includes('ইলেকট্রন') ||
      corpus.includes('परमाणु')
    ) {
      return { theme: 'chemistry_atom', isSafeSchematic: false };
    }
    return { theme: 'chemistry_reaction', isSafeSchematic: false };
  }

  if (s.includes('geo') || s.includes('ভূগোল') || s.includes('भूगोल')) {
    if (
      corpus.includes('monsoon') ||
      corpus.includes('rain') ||
      corpus.includes('wind') ||
      corpus.includes('climate') ||
      corpus.includes('মৌসুমী') ||
      corpus.includes('বৃষ্টি') ||
      corpus.includes('বায়ু') ||
      corpus.includes('मानसून')
    ) {
      return { theme: 'geo_monsoon', isSafeSchematic: false };
    }
    if (
      corpus.includes('layer') ||
      corpus.includes('atmosphere') ||
      corpus.includes('crust') ||
      corpus.includes('mantle') ||
      corpus.includes('বায়ুমণ্ডল') ||
      corpus.includes('স্তর') ||
      corpus.includes('पृथ्वी की परत')
    ) {
      return { theme: 'geo_layers', isSafeSchematic: false };
    }
    return { theme: 'geo_relief', isSafeSchematic: false };
  }

  if (s.includes('bio') || s.includes('life') || s.includes('জীববিজ্ঞান') || s.includes('জীবন') || s.includes('जीव')) {
    if (
      corpus.includes('photosynth') ||
      corpus.includes('chlorophyll') ||
      corpus.includes('সালোকসংশ্লেষ') ||
      corpus.includes('प्रकाश संश्लेषण')
    ) {
      return { theme: 'bio_photosynthesis', isSafeSchematic: false };
    }
    return { theme: 'bio_cell', isSafeSchematic: false };
  }

  // Physics / Physical Science
  if (
    corpus.includes('light') ||
    corpus.includes('lens') ||
    corpus.includes('mirror') ||
    corpus.includes('ray') ||
    corpus.includes('prism') ||
    corpus.includes('আলো') ||
    corpus.includes('লেন্স') ||
    corpus.includes('দর্পণ') ||
    corpus.includes('प्रकाश')
  ) {
    return { theme: 'physics_optics', isSafeSchematic: false };
  }
  if (
    corpus.includes('circuit') ||
    corpus.includes('ohm') ||
    corpus.includes('voltage') ||
    corpus.includes('current') ||
    corpus.includes('resistor') ||
    corpus.includes('তড়িৎ') ||
    corpus.includes('বর্তনী') ||
    corpus.includes('রোধ') ||
    corpus.includes('विद्युत')
  ) {
    return { theme: 'physics_circuit', isSafeSchematic: false };
  }
  if (
    corpus.includes('wave') ||
    corpus.includes('sound') ||
    corpus.includes('frequency') ||
    corpus.includes('তরঙ্গ') ||
    corpus.includes('শব্দ') ||
    corpus.includes('তরঙ্গদৈর্ঘ্য') ||
    corpus.includes('तरंग')
  ) {
    return { theme: 'physics_wave', isSafeSchematic: false };
  }
  return { theme: 'physics_mechanics', isSafeSchematic: false };
}

const StageBadge: React.FC<{ stepIdx: number; total: number }> = ({ stepIdx, total }) => (
  <span className="font-mono text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
    STAGE {String(stepIdx + 1).padStart(2, '0')} / {String(Math.max(1, total)).padStart(2, '0')}
  </span>
);

const AnimatedDiagramCanvas: React.FC<{
  theme: DiagramTheme;
  stepIdx: number;
  totalSteps: number;
  isPlaying: boolean;
}> = ({ theme, stepIdx, totalSteps, isPlaying }) => {
  const phase = stepIdx % 4;
  const activeStroke = '#38BDF8';
  const dimStroke = '#475569';
  const accentFill = '#0EA5E9';
  const greenStroke = '#34D399';
  const amberStroke = '#FBBF24';

  const pulseClass = isPlaying ? 'animate-pulse' : '';

  return (
    <svg
      key={`${theme}_${phase}`}
      viewBox="0 0 640 280"
      className="w-full h-full max-h-[290px] sm:max-h-[340px] select-none transition-opacity duration-500"
      aria-hidden="true"
    >
      <defs>
        <pattern id="vp_grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
        </pattern>
        <marker id="vp_arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#38BDF8" />
        </marker>
        <marker id="vp_arrow_green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#34D399" />
        </marker>
      </defs>

      <rect width="640" height="280" fill="url(#vp_grid)" />

      {/* Subtle corner stage tag */}
      <foreignObject x="16" y="10" width="180" height="26">
        <StageBadge stepIdx={stepIdx} total={totalSteps} />
      </foreignObject>

      {/* STRICT TEXTBOOK-SAFE: Cellular Division / Meiosis-Mitosis Schematic */}
      {theme === 'bio_safe_cellular' && (
        <g transform="translate(0, 12)">
          <g opacity={phase === 0 ? 1 : 0.45} className="transition-opacity duration-500">
            <circle cx="115" cy="135" r="52" fill="rgba(14,165,233,0.12)" stroke={phase === 0 ? activeStroke : dimStroke} strokeWidth={phase === 0 ? 3 : 2} />
            <circle cx="115" cy="135" r="22" fill="rgba(52,211,153,0.18)" stroke={greenStroke} strokeWidth="2" className={phase === 0 ? pulseClass : ''} />
            <text x="115" y="140" textAnchor="middle" fill="#E2E8F0" fontSize="14" fontWeight="bold">2n</text>
            <text x="115" y="210" textAnchor="middle" fill="#CBD5E1" fontSize="12">Parent Cell</text>
          </g>

          <line x1="175" y1="135" x2="225" y2="135" stroke={phase >= 1 ? activeStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow)" />

          <g opacity={phase === 1 ? 1 : 0.45} className="transition-opacity duration-500">
            <ellipse cx="305" cy="135" rx="68" ry="48" fill="rgba(251,191,36,0.1)" stroke={phase === 1 ? amberStroke : dimStroke} strokeWidth={phase === 1 ? 3 : 2} strokeDasharray="6 4" />
            <circle cx="282" cy="135" r="15" fill="rgba(56,189,248,0.22)" stroke={activeStroke} strokeWidth="2" />
            <circle cx="328" cy="135" r="15" fill="rgba(56,189,248,0.22)" stroke={activeStroke} strokeWidth="2" />
            <text x="305" y="210" textAnchor="middle" fill="#CBD5E1" fontSize="12">Nuclear Division</text>
          </g>

          <line x1="382" y1="135" x2="432" y2="105" stroke={phase >= 2 ? activeStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow)" />
          <line x1="382" y1="135" x2="432" y2="165" stroke={phase >= 2 ? activeStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow)" />

          <g opacity={phase >= 2 ? 1 : 0.45} className="transition-opacity duration-500">
            <circle cx="495" cy="88" r="34" fill="rgba(52,211,153,0.14)" stroke={phase === 2 || phase === 3 ? greenStroke : dimStroke} strokeWidth={phase >= 2 ? 3 : 2} className={phase === 3 ? pulseClass : ''} />
            <text x="495" y="93" textAnchor="middle" fill="#E2E8F0" fontSize="13" fontWeight="bold">n / 2n</text>

            <circle cx="495" cy="182" r="34" fill="rgba(52,211,153,0.14)" stroke={phase === 2 || phase === 3 ? greenStroke : dimStroke} strokeWidth={phase >= 2 ? 3 : 2} className={phase === 3 ? pulseClass : ''} />
            <text x="495" y="187" textAnchor="middle" fill="#E2E8F0" fontSize="13" fontWeight="bold">n / 2n</text>

            <text x="495" y="238" textAnchor="middle" fill="#CBD5E1" fontSize="12">Daughter Cells</text>
          </g>
        </g>
      )}

      {/* STRICT TEXTBOOK-SAFE: Botanical Flower Schematic */}
      {theme === 'bio_safe_botanical' && (
        <g transform="translate(0, 8)">
          {/* Stem & base */}
          <path d="M 320 245 L 320 185" stroke="#34D399" strokeWidth="6" strokeLinecap="round" />
          {/* Petals */}
          <ellipse cx="260" cy="135" rx="48" ry="22" transform="rotate(-25 260 135)" fill="rgba(56,189,248,0.14)" stroke={phase === 0 ? activeStroke : dimStroke} strokeWidth="2" />
          <ellipse cx="380" cy="135" rx="48" ry="22" transform="rotate(25 380 135)" fill="rgba(56,189,248,0.14)" stroke={phase === 0 ? activeStroke : dimStroke} strokeWidth="2" />
          {/* Ovary & Ovule */}
          <ellipse cx="320" cy="168" rx="30" ry="26" fill="rgba(52,211,153,0.2)" stroke={phase === 3 ? greenStroke : dimStroke} strokeWidth={phase === 3 ? 3 : 2} />
          <circle cx="320" cy="170" r="10" fill="rgba(251,191,36,0.35)" stroke={amberStroke} strokeWidth="2" className={phase === 3 ? pulseClass : ''} />
          {/* Style & Stigma */}
          <rect x="313" y="88" width="14" height="58" rx="6" fill="rgba(52,211,153,0.25)" stroke={greenStroke} strokeWidth="2" />
          <ellipse cx="320" cy="84" rx="20" ry="10" fill="rgba(52,211,153,0.35)" stroke={phase === 2 ? activeStroke : greenStroke} strokeWidth={phase === 2 ? 3 : 2} />
          {/* Stamens & Anthers */}
          <path d="M 285 162 Q 258 118 250 92" fill="none" stroke="#94A3B8" strokeWidth="3" />
          <ellipse cx="248" cy="86" rx="13" ry="8" fill="rgba(251,191,36,0.35)" stroke={phase === 1 ? amberStroke : '#94A3B8'} strokeWidth={phase === 1 ? 3 : 2} />
          <path d="M 355 162 Q 382 118 390 92" fill="none" stroke="#94A3B8" strokeWidth="3" />
          <ellipse cx="392" cy="86" rx="13" ry="8" fill="rgba(251,191,36,0.35)" stroke={phase === 1 ? amberStroke : '#94A3B8'} strokeWidth={phase === 1 ? 3 : 2} />
          {/* Pollen transfer arc */}
          <path d="M 258 76 Q 288 45 314 74" fill="none" stroke={phase >= 1 ? amberStroke : dimStroke} strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#vp_arrow)" className={phase === 1 || phase === 2 ? pulseClass : ''} />
          {/* Labels */}
          <text x="200" y="80" textAnchor="end" fill={phase === 1 ? '#FDE68A' : '#CBD5E1'} fontSize="12" fontWeight="600">Anther (Pollen)</text>
          <text x="415" y="65" textAnchor="start" fill={phase === 2 ? '#7DD3FC' : '#CBD5E1'} fontSize="12" fontWeight="600">Stigma</text>
          <text x="415" y="170" textAnchor="start" fill={phase === 3 ? '#6EE7B7' : '#CBD5E1'} fontSize="12" fontWeight="600">Ovary &amp; Ovule</text>
          <text x="320" y="262" textAnchor="middle" fill="#94A3B8" fontSize="11">Botanical Textbook Schematic</text>
        </g>
      )}

      {/* STRICT TEXTBOOK-SAFE: Biological Process Flowchart */}
      {theme === 'bio_flowchart' && (
        <g transform="translate(0, 12)">
          {[
            { x: 35, label: 'STEP 01', title: 'Origin / Cell', color: activeStroke },
            { x: 185, label: 'STEP 02', title: 'Process', color: amberStroke },
            { x: 335, label: 'STEP 03', title: 'Formation', color: greenStroke },
            { x: 485, label: 'STEP 04', title: 'Development', color: activeStroke },
          ].map((box, i) => {
            const active = i === phase;
            return (
              <g key={box.label} opacity={active ? 1 : 0.48} className="transition-opacity duration-500">
                <rect
                  x={box.x}
                  y={90}
                  width="120"
                  height="92"
                  rx="14"
                  fill={active ? 'rgba(14,165,233,0.18)' : 'rgba(30,41,59,0.7)'}
                  stroke={active ? box.color : dimStroke}
                  strokeWidth={active ? 3 : 1.5}
                />
                <text x={box.x + 60} y={122} textAnchor="middle" fill={box.color} fontSize="11" fontWeight="700">
                  {box.label}
                </text>
                <text x={box.x + 60} y={148} textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="600">
                  {box.title}
                </text>
                {i < 3 && (
                  <line
                    x1={box.x + 122}
                    y1={136}
                    x2={box.x + 148}
                    y2={136}
                    stroke={i <= phase ? activeStroke : dimStroke}
                    strokeWidth="2.5"
                    markerEnd="url(#vp_arrow)"
                  />
                )}
              </g>
            );
          })}
          <text x="320" y="232" textAnchor="middle" fill="#94A3B8" fontSize="12">
            School-Appropriate Schematic Process Flow
          </text>
        </g>
      )}

      {/* Biology: Cell Organelles */}
      {theme === 'bio_cell' && (
        <g transform="translate(0, 6)">
          <ellipse cx="320" cy="142" rx="185" ry="96" fill="rgba(52,211,153,0.08)" stroke={phase === 0 ? greenStroke : dimStroke} strokeWidth={phase === 0 ? 3.5 : 2} />
          <circle cx="305" cy="136" r="42" fill="rgba(56,189,248,0.18)" stroke={phase === 1 ? activeStroke : dimStroke} strokeWidth={phase === 1 ? 3 : 2} className={phase === 1 ? pulseClass : ''} />
          <circle cx="305" cy="136" r="14" fill="rgba(251,191,36,0.35)" stroke={amberStroke} strokeWidth="2" />
          {/* Mitochondria */}
          <ellipse cx="425" cy="115" rx="34" ry="17" transform="rotate(-18 425 115)" fill="rgba(251,191,36,0.16)" stroke={phase === 2 ? amberStroke : dimStroke} strokeWidth={phase === 2 ? 3 : 2} />
          {/* Vacuole */}
          <ellipse cx="205" cy="162" rx="36" ry="26" fill="rgba(56,189,248,0.12)" stroke={phase === 3 ? activeStroke : dimStroke} strokeWidth={phase === 3 ? 3 : 2} />
          <text x="305" y="140" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="bold">Nucleus</text>
          <text x="425" y="84" textAnchor="middle" fill={phase === 2 ? '#FDE68A' : '#CBD5E1'} fontSize="12">Mitochondria</text>
          <text x="205" y="210" textAnchor="middle" fill={phase === 3 ? '#7DD3FC' : '#CBD5E1'} fontSize="12">Vacuole / Cytoplasm</text>
          <text x="320" y="262" textAnchor="middle" fill="#94A3B8" fontSize="11">Cell Membrane &amp; Organelles</text>
        </g>
      )}

      {/* Biology: Photosynthesis */}
      {theme === 'bio_photosynthesis' && (
        <g transform="translate(0, 10)">
          <circle cx="105" cy="70" r="28" fill="rgba(251,191,36,0.28)" stroke={amberStroke} strokeWidth="2.5" className={phase === 0 ? pulseClass : ''} />
          <text x="105" y="75" textAnchor="middle" fill="#FEF08A" fontSize="12" fontWeight="700">Sunlight</text>
          <line x1="138" y1="88" x2="215" y2="122" stroke={phase >= 0 ? amberStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow)" />
          <rect x="220" y="92" width="180" height="96" rx="18" fill="rgba(52,211,153,0.16)" stroke={phase === 1 || phase === 2 ? greenStroke : dimStroke} strokeWidth={phase === 1 || phase === 2 ? 3 : 2} />
          <text x="310" y="132" textAnchor="middle" fill="#ECFDF5" fontSize="15" fontWeight="bold">Chloroplast</text>
          <text x="310" y="156" textAnchor="middle" fill="#A7F3D0" fontSize="12">6CO₂ + 6H₂O</text>
          <line x1="100" y1="185" x2="214" y2="155" stroke={phase >= 1 ? activeStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow)" />
          <text x="90" y="205" textAnchor="middle" fill="#CBD5E1" fontSize="12">CO₂ + H₂O</text>
          <line x1="406" y1="140" x2="472" y2="140" stroke={phase >= 2 ? greenStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow_green)" />
          <rect x="478" y="100" width="130" height="80" rx="14" fill="rgba(14,165,233,0.18)" stroke={phase === 3 ? activeStroke : dimStroke} strokeWidth={phase === 3 ? 3 : 2} />
          <text x="543" y="136" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="bold">C₆H₁₂O₆</text>
          <text x="543" y="158" textAnchor="middle" fill="#7DD3FC" fontSize="12">Glucose + O₂</text>
        </g>
      )}

      {/* Physics: Optics */}
      {theme === 'physics_optics' && (
        <g transform="translate(0, 8)">
          <line x1="70" y1="140" x2="570" y2="140" stroke="rgba(148,163,184,0.4)" strokeWidth="1.5" strokeDasharray="6 4" />
          <ellipse cx="320" cy="140" rx="14" ry="86" fill="rgba(56,189,248,0.18)" stroke={activeStroke} strokeWidth="2.5" />
          <line x1="85" y1="92" x2="318" y2="92" stroke={phase === 0 ? amberStroke : activeStroke} strokeWidth={phase === 0 ? 3.5 : 2} markerEnd="url(#vp_arrow)" />
          <line x1="322" y1="92" x2="530" y2="178" stroke={phase >= 1 ? greenStroke : dimStroke} strokeWidth={phase >= 1 ? 3 : 2} markerEnd="url(#vp_arrow_green)" />
          <line x1="85" y1="140" x2="530" y2="140" stroke={phase === 2 ? activeStroke : dimStroke} strokeWidth="2" />
          <circle cx="442" cy="140" r="6" fill={amberStroke} className={phase === 3 ? pulseClass : ''} />
          <text x="442" y="122" textAnchor="middle" fill="#FDE68A" fontSize="12" fontWeight="bold">F (Focus)</text>
          <text x="320" y="250" textAnchor="middle" fill="#CBD5E1" fontSize="12">Optical Axis · Refraction &amp; Ray Path</text>
        </g>
      )}

      {/* Physics: Circuit */}
      {theme === 'physics_circuit' && (
        <g transform="translate(0, 10)">
          <rect x="130" y="65" width="380" height="150" rx="14" fill="none" stroke={phase >= 0 ? activeStroke : dimStroke} strokeWidth="3" />
          <rect x="270" y="45" width="100" height="40" rx="8" fill="#0F172A" stroke={phase === 1 ? amberStroke : activeStroke} strokeWidth="2.5" />
          <text x="320" y="70" textAnchor="middle" fill="#FDE68A" fontSize="13" fontWeight="bold">R (Ohm)</text>
          <rect x="285" y="195" width="70" height="40" rx="8" fill="#0F172A" stroke={phase === 0 ? greenStroke : activeStroke} strokeWidth="2.5" />
          <text x="320" y="220" textAnchor="middle" fill="#6EE7B7" fontSize="13" fontWeight="bold">V (+ / −)</text>
          <circle cx="130" cy="140" r="10" fill={accentFill} className={isPlaying ? pulseClass : ''} />
          <circle cx="510" cy="140" r="10" fill={greenStroke} className={isPlaying ? pulseClass : ''} />
          <text x="320" y="146" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="bold">V = I × R</text>
        </g>
      )}

      {/* Physics: Wave */}
      {theme === 'physics_wave' && (
        <g transform="translate(0, 12)">
          <line x1="60" y1="138" x2="580" y2="138" stroke="rgba(148,163,184,0.45)" strokeWidth="1.5" />
          <path
            d="M 60 138 Q 115 48 170 138 T 280 138 T 390 138 T 500 138 T 580 138"
            fill="none"
            stroke={activeStroke}
            strokeWidth="4"
            strokeLinecap="round"
            className={isPlaying ? pulseClass : ''}
          />
          <line x1="115" y1="138" x2="115" y2="93" stroke={amberStroke} strokeWidth="2" strokeDasharray="4 3" />
          <text x="115" y="72" textAnchor="middle" fill="#FDE68A" fontSize="12" fontWeight="bold">Amplitude (A)</text>
          <line x1="115" y1="210" x2="335" y2="210" stroke={greenStroke} strokeWidth="2.5" markerStart="url(#vp_arrow_green)" markerEnd="url(#vp_arrow_green)" />
          <text x="225" y="232" textAnchor="middle" fill="#6EE7B7" fontSize="12" fontWeight="bold">Wavelength (λ)</text>
        </g>
      )}

      {/* Physics: Mechanics / Force */}
      {theme === 'physics_mechanics' && (
        <g transform="translate(0, 10)">
          <line x1="70" y1="205" x2="570" y2="205" stroke="#64748B" strokeWidth="3" />
          <rect
            x={210 + phase * 30}
            y="125"
            width="110"
            height="80"
            rx="12"
            fill="rgba(14,165,233,0.22)"
            stroke={activeStroke}
            strokeWidth="3"
            className="transition-all duration-700"
          />
          <text x={265 + phase * 30} y="170" textAnchor="middle" fill="#F8FAFC" fontSize="16" fontWeight="bold">m</text>
          <line x1={325 + phase * 30} y1="165" x2={445 + phase * 30} y2="165" stroke={amberStroke} strokeWidth="4" markerEnd="url(#vp_arrow)" />
          <text x={390 + phase * 30} y="148" textAnchor="middle" fill="#FDE68A" fontSize="14" fontWeight="bold">F = m·a</text>
          <line x1={205 + phase * 30} y1="190" x2={130 + phase * 30} y2="190" stroke={greenStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow_green)" />
          <text x="140" y="175" textAnchor="middle" fill="#6EE7B7" fontSize="12">Friction</text>
          <text x="320" y="242" textAnchor="middle" fill="#CBD5E1" fontSize="12">Force · Mass · Acceleration Diagram</text>
        </g>
      )}

      {/* Chemistry: Atom */}
      {theme === 'chemistry_atom' && (
        <g transform="translate(320, 142)">
          <circle r="24" fill="rgba(251,191,36,0.32)" stroke={amberStroke} strokeWidth="2.5" className={phase === 0 ? pulseClass : ''} />
          <text y="5" textAnchor="middle" fill="#FEF08A" fontSize="12" fontWeight="bold">p⁺ n⁰</text>
          <circle r="58" fill="none" stroke={phase === 1 ? activeStroke : dimStroke} strokeWidth={phase === 1 ? 2.5 : 1.5} strokeDasharray="5 4" />
          <circle r="94" fill="none" stroke={phase === 2 ? greenStroke : dimStroke} strokeWidth={phase === 2 ? 2.5 : 1.5} />
          <circle cx="58" cy="0" r="8" fill={activeStroke} className={isPlaying ? pulseClass : ''} />
          <circle cx="-58" cy="0" r="8" fill={activeStroke} />
          <circle cx="0" cy="-94" r="8" fill={greenStroke} className={isPlaying ? pulseClass : ''} />
          <circle cx="88" cy="34" r="8" fill={greenStroke} />
          <circle cx="-88" cy="34" r="8" fill={greenStroke} />
          <text x="145" y="-56" fill="#CBD5E1" fontSize="12">Electron Shells (K, L, M)</text>
        </g>
      )}

      {/* Chemistry: Reaction Flow */}
      {theme === 'chemistry_reaction' && (
        <g transform="translate(0, 14)">
          <rect x="48" y="96" width="160" height="84" rx="14" fill="rgba(56,189,248,0.16)" stroke={phase === 0 ? activeStroke : dimStroke} strokeWidth={phase === 0 ? 3 : 2} />
          <text x="128" y="132" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="bold">Reactants</text>
          <text x="128" y="156" textAnchor="middle" fill="#7DD3FC" fontSize="12">A + B</text>

          <line x1="214" y1="138" x2="262" y2="138" stroke={phase >= 1 ? amberStroke : dimStroke} strokeWidth="3" markerEnd="url(#vp_arrow)" />

          <circle cx="320" cy="138" r="46" fill="rgba(251,191,36,0.18)" stroke={phase === 1 || phase === 2 ? amberStroke : dimStroke} strokeWidth={phase === 1 || phase === 2 ? 3 : 2} className={phase === 1 ? pulseClass : ''} />
          <text x="320" y="135" textAnchor="middle" fill="#FEF08A" fontSize="12" fontWeight="bold">Energy /</text>
          <text x="320" y="153" textAnchor="middle" fill="#FEF08A" fontSize="12" fontWeight="bold">Bonds</text>

          <line x1="372" y1="138" x2="420" y2="138" stroke={phase >= 2 ? greenStroke : dimStroke} strokeWidth="3" markerEnd="url(#vp_arrow_green)" />

          <rect x="428" y="96" width="160" height="84" rx="14" fill="rgba(52,211,153,0.16)" stroke={phase === 3 ? greenStroke : dimStroke} strokeWidth={phase === 3 ? 3 : 2} />
          <text x="508" y="132" textAnchor="middle" fill="#F8FAFC" fontSize="14" fontWeight="bold">Products</text>
          <text x="508" y="156" textAnchor="middle" fill="#6EE7B7" fontSize="12">AB + Heat</text>
        </g>
      )}

      {/* Math: Trigonometry (Right Triangle & Ratios) */}
      {theme === 'math_trig' && (
        <g transform="translate(0, 8)">
          <polygon
            points="145,212 145,70 405,212"
            fill="rgba(56,189,248,0.12)"
            stroke={activeStroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Right angle marker at B (145, 212) */}
          <rect x="145" y="188" width="24" height="24" fill="none" stroke={amberStroke} strokeWidth="2.5" />
          {/* Angle theta arc at C (405, 212) */}
          <path
            d="M 358 212 A 47 47 0 0 1 364 190"
            fill="none"
            stroke={greenStroke}
            strokeWidth="3"
            className={isPlaying ? pulseClass : ''}
          />
          <text x="342" y="203" fill="#6EE7B7" fontSize="16" fontWeight="bold">θ</text>
          {/* Side highlights synced with phase */}
          <line
            x1="145"
            y1="70"
            x2="145"
            y2="212"
            stroke={phase === 0 || phase === 2 ? amberStroke : activeStroke}
            strokeWidth={phase === 0 || phase === 2 ? 5 : 3}
          />
          <line
            x1="145"
            y1="212"
            x2="405"
            y2="212"
            stroke={phase === 1 || phase === 2 ? greenStroke : activeStroke}
            strokeWidth={phase === 1 || phase === 2 ? 5 : 3}
          />
          <line
            x1="145"
            y1="70"
            x2="405"
            y2="212"
            stroke={phase === 0 || phase === 1 || phase === 3 ? '#F472B6' : activeStroke}
            strokeWidth={phase === 0 || phase === 1 || phase === 3 ? 5 : 3}
          />
          {/* Vertex labels */}
          <text x="132" y="64" textAnchor="end" fill="#F8FAFC" fontSize="13" fontWeight="bold">A</text>
          <text x="130" y="220" textAnchor="end" fill="#F8FAFC" fontSize="13" fontWeight="bold">B (90°)</text>
          <text x="416" y="220" fill="#F8FAFC" fontSize="13" fontWeight="bold">C</text>
          {/* Side names */}
          <text x="134" y="144" textAnchor="end" fill={phase === 0 || phase === 2 ? '#FDE68A' : '#CBD5E1'} fontSize="12" fontWeight="bold">P (Opp)</text>
          <text x="275" y="236" textAnchor="middle" fill={phase === 1 || phase === 2 ? '#6EE7B7' : '#CBD5E1'} fontSize="12" fontWeight="bold">B (Adj)</text>
          <text x="285" y="128" textAnchor="middle" fill={phase === 3 ? '#F9A8D4' : '#CBD5E1'} fontSize="12" fontWeight="bold">H (Hyp)</text>
          {/* Formula panel */}
          <rect x="444" y="54" width="166" height="148" rx="14" fill="rgba(15,23,42,0.85)" stroke="rgba(148,163,184,0.35)" strokeWidth="1.5" />
          <text x="527" y="84" textAnchor="middle" fill={phase === 0 ? '#FDE68A' : '#94A3B8'} fontSize="14" fontWeight="bold">sin θ = P / H</text>
          <text x="527" y="114" textAnchor="middle" fill={phase === 1 ? '#6EE7B7' : '#94A3B8'} fontSize="14" fontWeight="bold">cos θ = B / H</text>
          <text x="527" y="144" textAnchor="middle" fill={phase === 2 ? '#7DD3FC' : '#94A3B8'} fontSize="14" fontWeight="bold">tan θ = P / B</text>
          <line x1="464" y1="160" x2="590" y2="160" stroke="rgba(148,163,184,0.28)" strokeWidth="1" />
          <text x="527" y="183" textAnchor="middle" fill={phase === 3 ? '#F9A8D4' : '#E2E8F0'} fontSize="12" fontWeight="bold">sin²θ + cos²θ = 1</text>
        </g>
      )}

      {/* Math: Geometry */}
      {theme === 'math_geometry' && (
        <g transform="translate(0, 10)">
          <polygon points="180,210 180,75 430,210" fill="rgba(56,189,248,0.14)" stroke={activeStroke} strokeWidth="3" strokeLinejoin="round" />
          <rect x="180" y="186" width="24" height="24" fill="none" stroke={amberStroke} strokeWidth="2.5" />
          <text x="155" y="148" textAnchor="end" fill={phase === 0 ? '#7DD3FC' : '#CBD5E1'} fontSize="16" fontWeight="bold">a</text>
          <text x="305" y="236" textAnchor="middle" fill={phase === 1 ? '#6EE7B7' : '#CBD5E1'} fontSize="16" fontWeight="bold">b</text>
          <text x="320" y="128" textAnchor="middle" fill={phase >= 2 ? '#FDE68A' : '#CBD5E1'} fontSize="16" fontWeight="bold">c</text>
          <text x="495" y="125" textAnchor="middle" fill="#F8FAFC" fontSize="18" fontWeight="bold">a² + b² = c²</text>
        </g>
      )}

      {/* Math: Coordinate Graph */}
      {theme === 'math_graph' && (
        <g transform="translate(0, 10)">
          <line x1="120" y1="215" x2="520" y2="215" stroke="#94A3B8" strokeWidth="2" markerEnd="url(#vp_arrow)" />
          <line x1="170" y1="235" x2="170" y2="48" stroke="#94A3B8" strokeWidth="2" markerEnd="url(#vp_arrow)" />
          <path d="M 190 205 Q 320 185 450 65" fill="none" stroke={activeStroke} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="170" y1="190" x2="465" y2="85" stroke={amberStroke} strokeWidth="2" strokeDasharray="5 4" />
          <circle cx={220 + phase * 65} cy={195 - phase * 32} r="8" fill={greenStroke} className={isPlaying ? pulseClass : ''} />
          <text x="530" y="220" fill="#CBD5E1" fontSize="13">x</text>
          <text x="170" y="38" textAnchor="middle" fill="#CBD5E1" fontSize="13">y</text>
          <text x="435" y="185" fill="#7DD3FC" fontSize="13" fontWeight="600">f(x) = y</text>
        </g>
      )}

      {/* Geography: Monsoon Cycle */}
      {theme === 'geo_monsoon' && (
        <g transform="translate(0, 10)">
          <rect x="60" y="188" width="240" height="44" rx="8" fill="rgba(14,165,233,0.28)" stroke={activeStroke} strokeWidth="2" />
          <text x="180" y="215" textAnchor="middle" fill="#E0F2FE" fontSize="13" fontWeight="600">Ocean (High Pressure)</text>
          <polygon points="320,188 450,95 570,188" fill="rgba(52,211,153,0.2)" stroke={greenStroke} strokeWidth="2.5" />
          <text x="455" y="215" textAnchor="middle" fill="#D1FAE5" fontSize="13" fontWeight="600">Land / Mountain</text>
          <path d="M 150 175 Q 250 115 390 102" fill="none" stroke={phase >= 0 ? activeStroke : dimStroke} strokeWidth="3" markerEnd="url(#vp_arrow)" className={phase === 0 || phase === 1 ? pulseClass : ''} />
          <ellipse cx="415" cy="70" rx="52" ry="20" fill="rgba(226,232,240,0.28)" stroke="#E2E8F0" strokeWidth="1.5" />
          <line x1="400" y1="95" x2="392" y2="128" stroke={activeStroke} strokeWidth="2" strokeDasharray="4 3" />
          <line x1="422" y1="95" x2="414" y2="132" stroke={activeStroke} strokeWidth="2" strokeDasharray="4 3" />
          <line x1="444" y1="95" x2="436" y2="126" stroke={activeStroke} strokeWidth="2" strokeDasharray="4 3" />
        </g>
      )}

      {/* Geography: Earth Layers */}
      {theme === 'geo_layers' && (
        <g transform="translate(320, 145)">
          <circle r="102" fill="rgba(52,211,153,0.16)" stroke={phase === 0 ? greenStroke : dimStroke} strokeWidth={phase === 0 ? 3 : 2} />
          <circle r="76" fill="rgba(251,191,36,0.18)" stroke={phase === 1 ? amberStroke : dimStroke} strokeWidth={phase === 1 ? 3 : 2} />
          <circle r="48" fill="rgba(248,113,113,0.22)" stroke={phase === 2 ? '#F87171' : dimStroke} strokeWidth={phase === 2 ? 3 : 2} />
          <circle r="24" fill="rgba(254,240,138,0.4)" stroke={phase === 3 ? '#FEF08A' : dimStroke} strokeWidth={phase === 3 ? 3 : 2} className={phase === 3 ? pulseClass : ''} />
          <text x="128" y="-60" fill="#CBD5E1" fontSize="12">Crust / Atmosphere</text>
          <text x="128" y="-20" fill="#FDE68A" fontSize="12">Mantle / Stratosphere</text>
          <text x="128" y="20" fill="#FCA5A5" fontSize="12">Outer Core</text>
          <text x="128" y="56" fill="#FEF08A" fontSize="12">Inner Core</text>
        </g>
      )}

      {/* Geography: Relief / River Profile */}
      {theme === 'geo_relief' && (
        <g transform="translate(0, 12)">
          <polygon points="60,210 170,76 260,210" fill="rgba(148,163,184,0.2)" stroke={phase === 0 ? '#E2E8F0' : dimStroke} strokeWidth={phase === 0 ? 3 : 2} />
          <polygon points="150,100 170,76 190,100" fill="#F8FAFC" />
          <path d="M 190 120 Q 250 180 340 185 T 560 198" fill="none" stroke={activeStroke} strokeWidth="4" strokeLinecap="round" markerEnd="url(#vp_arrow)" />
          <text x="165" y="234" textAnchor="middle" fill="#CBD5E1" fontSize="12">Mountain Source (▲)</text>
          <text x="360" y="234" textAnchor="middle" fill="#7DD3FC" fontSize="12">River Course (~~~→)</text>
          <text x="530" y="234" textAnchor="middle" fill="#6EE7B7" fontSize="12">Delta / Sea</text>
        </g>
      )}

      {/* Arts / Humanities / Social Science: Concept Flowchart */}
      {theme === 'concept_flowchart' && (
        <g transform="translate(0, 14)">
          {[
            { x: 42, label: 'Concept', sub: 'Core Idea', color: activeStroke },
            { x: 192, label: 'Theory', sub: 'Key Principle', color: amberStroke },
            { x: 342, label: 'Analysis', sub: 'Cause & Effect', color: greenStroke },
            { x: 492, label: 'Conclusion', sub: 'Summary', color: '#A78BFA' },
          ].map((node, i) => {
            const active = phase === i;
            return (
              <g key={node.label} opacity={active || i <= phase ? 1 : 0.45} className="transition-opacity duration-500">
                <rect
                  x={node.x}
                  y="92"
                  width="112"
                  height="78"
                  rx="12"
                  fill="rgba(30,41,59,0.9)"
                  stroke={active ? node.color : dimStroke}
                  strokeWidth={active ? 3 : 2}
                  className={active ? pulseClass : ''}
                />
                <text x={node.x + 56} y="125" textAnchor="middle" fill="#F8FAFC" fontSize="13" fontWeight="bold">
                  {node.label}
                </text>
                <text x={node.x + 56} y="146" textAnchor="middle" fill="#94A3B8" fontSize="11">
                  {node.sub}
                </text>
                {i < 3 && (
                  <line
                    x1={node.x + 114}
                    y1="131"
                    x2={node.x + 148}
                    y2="131"
                    stroke={i < phase ? node.color : dimStroke}
                    strokeWidth="2.5"
                    markerEnd="url(#vp_arrow)"
                  />
                )}
              </g>
            );
          })}
          <text x="320" y="212" textAnchor="middle" fill="#CBD5E1" fontSize="12">
            Structured Framework &amp; Step-by-Step Analysis
          </text>
        </g>
      )}

      {/* Economics & Statistics: Supply/Demand & Distribution Graph */}
      {theme === 'econ_graph' && (
        <g transform="translate(0, 12)">
          <line x1="120" y1="215" x2="540" y2="215" stroke="#CBD5E1" strokeWidth="2.5" markerEnd="url(#vp_arrow)" />
          <line x1="120" y1="215" x2="120" y2="48" stroke="#CBD5E1" strokeWidth="2.5" markerEnd="url(#vp_arrow)" />
          <line x1="150" y1="78" x2="490" y2="195" stroke={phase >= 0 ? activeStroke : dimStroke} strokeWidth={phase === 0 ? 4 : 3} />
          <line x1="150" y1="195" x2="490" y2="78" stroke={phase >= 1 ? greenStroke : dimStroke} strokeWidth={phase === 1 ? 4 : 3} />
          <circle cx="320" cy="136.5" r={phase >= 2 ? 9 : 6} fill={amberStroke} className={phase >= 2 ? pulseClass : ''} />
          <line x1="320" y1="136.5" x2="320" y2="215" stroke={amberStroke} strokeWidth="2" strokeDasharray="5 4" />
          <line x1="120" y1="136.5" x2="320" y2="136.5" stroke={amberStroke} strokeWidth="2" strokeDasharray="5 4" />
          <text x="488" y="206" fill="#7DD3FC" fontSize="12" fontWeight="600">Demand / Curve A</text>
          <text x="462" y="70" fill="#6EE7B7" fontSize="12" fontWeight="600">Supply / Curve B</text>
          <text x="336" y="132" fill="#FDE68A" fontSize="12" fontWeight="bold">Equilibrium (E)</text>
          <text x="320" y="236" textAnchor="middle" fill="#CBD5E1" fontSize="12">Quantity / Value (X)</text>
          <text x="86" y="134" textAnchor="middle" fill="#CBD5E1" fontSize="12" transform="rotate(-90 86 134)">Price / Rate (Y)</text>
        </g>
      )}

      {/* Computer Science: Input -> CPU/Logic -> Output */}
      {theme === 'cs_logic' && (
        <g transform="translate(0, 14)">
          <rect x="60" y="96" width="120" height="72" rx="10" fill="rgba(14,165,233,0.16)" stroke={phase === 0 ? activeStroke : dimStroke} strokeWidth={phase === 0 ? 3 : 2} />
          <text x="120" y="128" textAnchor="middle" fill="#E0F2FE" fontSize="13" fontWeight="bold">INPUT</text>
          <text x="120" y="148" textAnchor="middle" fill="#7DD3FC" fontSize="11">Data / 1010</text>
          <line x1="184" y1="132" x2="236" y2="132" stroke={phase >= 1 ? activeStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow)" />
          <rect x="242" y="78" width="156" height="108" rx="12" fill="rgba(251,191,36,0.14)" stroke={phase === 1 || phase === 2 ? amberStroke : dimStroke} strokeWidth={phase === 1 || phase === 2 ? 3 : 2} className={phase === 1 ? pulseClass : ''} />
          <text x="320" y="114" textAnchor="middle" fill="#FEF3C7" fontSize="14" fontWeight="bold">CPU / LOGIC</text>
          <text x="320" y="136" textAnchor="middle" fill="#FDE68A" fontSize="11">ALU · Control Unit</text>
          <text x="320" y="158" textAnchor="middle" fill="#CBD5E1" fontSize="11">Algorithm Execution</text>
          <line x1="402" y1="132" x2="454" y2="132" stroke={phase >= 3 ? greenStroke : dimStroke} strokeWidth="2.5" markerEnd="url(#vp_arrow_green)" />
          <rect x="460" y="96" width="120" height="72" rx="10" fill="rgba(52,211,153,0.16)" stroke={phase === 3 ? greenStroke : dimStroke} strokeWidth={phase === 3 ? 3 : 2} className={phase === 3 ? pulseClass : ''} />
          <text x="520" y="128" textAnchor="middle" fill="#D1FAE5" fontSize="13" fontWeight="bold">OUTPUT</text>
          <text x="520" y="148" textAnchor="middle" fill="#6EE7B7" fontSize="11">Result / State</text>
        </g>
      )}

      {/* Bio Science / Nutrition / EVS / Biotech: Ecosystem & Nutrient Cycle */}
      {theme === 'bio_ecology' && (
        <g transform="translate(320, 142)">
          <circle r="78" fill="none" stroke="rgba(148,163,184,0.28)" strokeWidth="3" strokeDasharray="8 6" />
          {[
            { cx: 0, cy: -78, label: 'Energy', color: amberStroke },
            { cx: 78, cy: 0, label: 'Producers', color: greenStroke },
            { cx: 0, cy: 78, label: 'Metabolism', color: activeStroke },
            { cx: -78, cy: 0, label: 'Recycle', color: '#A78BFA' },
          ].map((node, i) => {
            const active = phase === i;
            return (
              <g key={node.label}>
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r={active ? 32 : 26}
                  fill="rgba(15,23,42,0.92)"
                  stroke={active ? node.color : dimStroke}
                  strokeWidth={active ? 3.5 : 2}
                  className={active ? pulseClass : ''}
                />
                <text x={node.cx} y={node.cy + 4} textAnchor="middle" fill="#F8FAFC" fontSize="10.5" fontWeight="bold">
                  {node.label}
                </text>
              </g>
            );
          })}
          <text x="0" y="4" textAnchor="middle" fill="#CBD5E1" fontSize="11" fontWeight="600">
            Balanced System
          </text>
        </g>
      )}
    </svg>
  );
};

function splitGraphemes(text: string): string[] {
  if (!text) return [];
  try {
    const IntlAny = Intl as unknown as {
      Segmenter?: new (
        locales?: string | string[],
        options?: { granularity: 'grapheme' },
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    };
    if (IntlAny.Segmenter) {
      const seg = new IntlAny.Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(seg.segment(text), (part) => part.segment);
    }
  } catch {
    // Fallback below
  }
  return Array.from(text);
}

function formatVideoTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function findStepIndexAtTime(targetSec: number, stepStartTimes: number[]): number {
  if (stepStartTimes.length === 0) return 0;
  for (let i = stepStartTimes.length - 1; i >= 0; i -= 1) {
    if (targetSec >= stepStartTimes[i] - 0.05) {
      return i;
    }
  }
  return 0;
}

const ALLOWED_MATH_WORDS = new Set([
  'lcm',
  'hcf',
  'gcd',
  'mod',
  'log',
  'ln',
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'cosec',
  'sqrt',
  'abs',
  'lhs',
  'rhs',
  'ans',
  'min',
  'max',
  'sum',
  'avg',
]);

const ENGLISH_STOPWORDS_TWO = new Set([
  'is',
  'to',
  'of',
  'so',
  'we',
  'by',
  'in',
  'or',
  'at',
  'as',
  'it',
  'on',
  'no',
  'if',
  'do',
  'be',
  'an',
  'am',
  'my',
  'up',
  'go',
  'he',
  'us',
  'me',
]);

function balanceOuterParens(expr: string): string {
  let out = expr.trim();
  while (out.startsWith('(') && out.endsWith(')')) {
    let depth = 0;
    let wrapsWhole = true;
    for (let i = 0; i < out.length; i += 1) {
      if (out[i] === '(') depth += 1;
      else if (out[i] === ')') depth -= 1;
      if (depth === 0 && i < out.length - 1) {
        wrapsWhole = false;
        break;
      }
    }
    if (!wrapsWhole || depth !== 0) break;
    out = out.slice(1, -1).trim();
  }
  return out;
}

function cleanMathExpression(raw: string): string | null {
  let cleaned = raw
    .replace(/[\u0964\u0965।,:;!?]+$/g, '')
    .replace(/^[\u0964\u0965।,:;!?]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  // Strip stray leading/trailing non-math words (e.g. "so 2x = 12" or "x = 6 is")
  const tokens = cleaned.split(' ').filter(Boolean);
  while (tokens.length > 0) {
    const first = tokens[0].toLowerCase().replace(/[^a-z]/g, '');
    if (
      /^[a-zA-Z]+$/.test(tokens[0]) &&
      ((first.length >= 2 && !ALLOWED_MATH_WORDS.has(first)) || ENGLISH_STOPWORDS_TWO.has(first))
    ) {
      tokens.shift();
      continue;
    }
    break;
  }
  while (tokens.length > 0) {
    const last = tokens[tokens.length - 1].toLowerCase().replace(/[^a-z]/g, '');
    if (
      /^[a-zA-Z]+$/.test(tokens[tokens.length - 1]) &&
      ((last.length >= 2 && !ALLOWED_MATH_WORDS.has(last)) || ENGLISH_STOPWORDS_TWO.has(last))
    ) {
      tokens.pop();
      continue;
    }
    break;
  }

  cleaned = tokens.join(' ').trim();
  cleaned = cleaned.replace(/^[=+−\-*×/÷\s]+/, '').replace(/[=+−\-*×/÷\s]+$/, '').trim();
  cleaned = balanceOuterParens(cleaned);

  if (cleaned.length < 3) return null;

  // Reject if any embedded Latin word >= 3 letters isn't a known math word
  const latinWords = cleaned.match(/[a-zA-Z]{2,}/g) || [];
  for (const w of latinWords) {
    const lw = w.toLowerCase();
    if (ENGLISH_STOPWORDS_TWO.has(lw)) return null;
    if (lw.length >= 3 && !ALLOWED_MATH_WORDS.has(lw)) return null;
  }

  const hasDigitOrVar = /[0-9০-৯०-९]|[a-zA-Z]/.test(cleaned);
  const hasOperator = /[=+\-−*×/÷^²³⁴⁵⁶⁷⁸⁹⁰√±≈≠≤≥<>%]/.test(cleaned);
  if (!hasDigitOrVar || !hasOperator) return null;

  // Require an '=' OR an arithmetic/power expression with at least 2 operands
  if (!/[=≈≠≤≥<>]/.test(cleaned)) {
    const operands = cleaned.match(/[0-9০-৯०-९]+(?:\.[0-9০-৯०-९]+)?|[a-zA-Z]/g) || [];
    if (operands.length < 2 && !/[²³√%]/.test(cleaned)) return null;
  }

  // Format operators cleanly for chalkboard readability (preserve unary minus after operators/parens)
  return cleaned
    .replace(/\s*\*\s*/g, ' × ')
    .replace(/\s*=\s*/g, ' = ')
    .replace(/\s*\+\s*/g, ' + ')
    .replace(/([^\s(\[=+−\-*×/÷])\s*-\s*/g, '$1 − ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function extractMathExpressions(text: string): string[] {
  if (!text) return [];
  // Matches runs containing strictly math characters (supports Latin vars, Bengali/Devanagari digits, math symbols)
  const runRegex =
    /[0-9০-৯०-९a-zA-Z=+\-−*×/÷^²³⁴⁵⁶⁷⁸⁹⁰√±≈≠≤≥><%°π.,()[\]{}\s]+/g;
  const rawRuns = text.match(runRegex) || [];
  const results: string[] = [];

  for (const run of rawRuns) {
    // Split multiple equations separated by top-level commas (e.g. "x = 2, y = 3")
    const parts: string[] = [];
    let current = '';
    let depth = 0;
    for (const ch of run) {
      if (ch === '(' || ch === '[' || ch === '{') depth += 1;
      else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
      if (ch === ',' && depth === 0) {
        parts.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    if (current) parts.push(current);

    for (const part of parts) {
      const cleaned = cleanMathExpression(part);
      if (cleaned) {
        results.push(cleaned);
      }
    }
  }

  // Deduplicate identical consecutive expressions within the same sentence
  const deduped: string[] = [];
  for (const expr of results) {
    const norm = expr.replace(/\s+/g, '');
    const prevNorm = deduped.length > 0 ? deduped[deduped.length - 1].replace(/\s+/g, '') : '';
    if (norm !== prevNorm) {
      deduped.push(expr);
    }
  }

  return deduped;
}

function extractOperationCue(text: string): string | null {
  if (!text) return null;
  const t = text.toLowerCase();

  // Bengali patterns
  let m =
    t.match(/([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*(?:দিয়ে|দিয়ে|দ্বারা)?\s*ভাগ(?:\s|$)/) ||
    t.match(/ভাগ\s+(?:কর[বোে]|করে|করলে).*?([0-9০-৯]+(?:\.[0-9০-৯]+)?)/);
  if (m) return `÷ ${m[1]}`;

  m =
    t.match(/([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*(?:দিয়ে|দিয়ে|দ্বারা)?\s*গুণ(?:\s|$)/) ||
    t.match(/গুণ\s+(?:কর[বোে]|করে|করলে).*?([0-9০-৯]+(?:\.[0-9০-৯]+)?)/);
  if (m) return `× ${m[1]}`;

  m =
    t.match(/([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*বিয়োগ(?:\s|$)/) ||
    t.match(/([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*বিয়োগ(?:\s|$)/) ||
    t.match(/(?:বিয়োগ|বিয়োগ)\s+(?:কর[বোে]|করে|করলে).*?([0-9০-৯]+(?:\.[0-9০-৯]+)?)/);
  if (m) return `− ${m[1]}`;

  m =
    t.match(/([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*যোগ(?:\s|$)/) ||
    t.match(/যোগ\s+(?:কর[বোে]|করে|করলে).*?([0-9০-৯]+(?:\.[0-9০-৯]+)?)/);
  if (m) return `+ ${m[1]}`;

  // Hindi patterns
  m = t.match(/([0-9०-९]+(?:\.[0-9०-९]+)?)\s*(?:से)?\s*भाग/);
  if (m) return `÷ ${m[1]}`;
  m = t.match(/([0-9०-९]+(?:\.[0-9०-९]+)?)\s*(?:से)?\s*गुणा/);
  if (m) return `× ${m[1]}`;
  m = t.match(/([0-9०-९]+(?:\.[0-9०-९]+)?)\s*घटा/);
  if (m) return `− ${m[1]}`;
  m = t.match(/([0-9०-९]+(?:\.[0-9०-९]+)?)\s*जोड़/);
  if (m) return `+ ${m[1]}`;

  // English patterns
  m = t.match(/divid(?:e|ing)(?:\s+both\s+sides)?\s+by\s+(-?[0-9]+(?:\.[0-9]+)?)/);
  if (m) return `÷ ${m[1]}`;
  m = t.match(/multipl(?:y|ying)(?:\s+both\s+sides)?\s+by\s+(-?[0-9]+(?:\.[0-9]+)?)/);
  if (m) return `× ${m[1]}`;
  m = t.match(/subtract(?:ing)?\s+(-?[0-9]+(?:\.[0-9]+)?)/);
  if (m) return `− ${m[1]}`;
  m = t.match(/add(?:ing)?\s+(-?[0-9]+(?:\.[0-9]+)?)/);
  if (m) return `+ ${m[1]}`;
  if (t.includes('square root') || t.includes('বর্গমূল') || t.includes('वर्गमूल')) return '√';
  if (t.includes('square both sides') || t.includes('উভয় পক্ষকে বর্গ') || t.includes('উভয় পক্ষকে বর্গ')) {
    return '( )²';
  }

  return null;
}

interface BoardLineEntry {
  expr: string;
  stepIdx: number;
  subIdx: number;
  subCount: number;
  isFinal: boolean;
}

interface MathWhiteboardCanvasProps {
  question: string;
  questionLabel: string;
  steps: string[];
  displayIdx: number;
  stepProgress: number;
  hasStartedOnce: boolean;
  isPlaying: boolean;
  hasFinished: boolean;
  isFullscreen: boolean;
  dir?: 'ltr' | 'rtl';
}

const MathWhiteboardCanvas: React.FC<MathWhiteboardCanvasProps> = ({
  question,
  questionLabel,
  steps,
  displayIdx,
  stepProgress,
  hasStartedOnce,
  isPlaying,
  hasFinished,
  isFullscreen,
  dir = 'ltr',
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);

  // Build pure math derivation lines mapped to each narration step (no prose sentences!)
  const { boardEntries, stepCues, hasAnyMathExpr, headerMathExpr } = useMemo(() => {
    const entries: BoardLineEntry[] = [];
    const cues: (string | null)[] = [];
    let lastNorm = '';

    steps.forEach((stepText, stepIdx) => {
      const exprs = extractMathExpressions(stepText);
      const uniqueNew = exprs.filter((e) => {
        const n = e.replace(/\s+/g, '');
        if (n === lastNorm) return false;
        lastNorm = n;
        return true;
      });

      if (uniqueNew.length > 0) {
        uniqueNew.forEach((expr, subIdx) => {
          entries.push({
            expr,
            stepIdx,
            subIdx,
            subCount: uniqueNew.length,
            isFinal: false,
          });
        });
        cues.push(null);
      } else {
        cues.push(extractOperationCue(stepText));
      }
    });

    if (entries.length > 0) {
      entries[entries.length - 1].isFinal = true;
    }

    const qExprs = extractMathExpressions(question);
    return {
      boardEntries: entries,
      stepCues: cues,
      hasAnyMathExpr: entries.length > 0,
      headerMathExpr: qExprs[0] || null,
    };
  }, [steps, question]);

  // Only reveal math lines up to the current playback step
  const visibleEntries = useMemo(() => {
    if (!hasStartedOnce) return [];
    if (hasFinished) return boardEntries;
    return boardEntries.filter((entry) => entry.stepIdx <= displayIdx);
  }, [hasStartedOnce, hasFinished, boardEntries, displayIdx]);

  // Symbolic operation hint when voice is on a prose-only step (e.g. "− 5" or "÷ 2")
  const activeCue =
    hasStartedOnce && !hasFinished && hasAnyMathExpr ? stepCues[displayIdx] || null : null;

  // Scroll smoothly so the latest written math line stays in view
  useEffect(() => {
    if (!hasStartedOnce) return;
    const container = scrollContainerRef.current;
    const activeEl = activeLineRef.current;
    if (!container || !activeEl) return;
    const elBottom = activeEl.offsetTop + activeEl.offsetHeight;
    const targetTop = Math.max(0, elBottom - container.clientHeight + 40);
    container.scrollTo({ top: targetTop, behavior: 'smooth' });
  }, [visibleEntries.length, displayIdx, hasStartedOnce, hasFinished, isFullscreen]);

  // Fallback for rare word-only proofs with zero math expressions: show only the current single line (never stacked prose)
  const fallbackLine = !hasAnyMathExpr && hasStartedOnce ? steps[displayIdx] || question : '';
  const fallbackGraphemes = useMemo(() => splitGraphemes(fallbackLine), [fallbackLine]);

  return (
    <div
      dir="ltr"
      className={`vp-whiteboard-grid relative w-full h-full flex flex-col bg-[#0C1423] text-slate-100 ${
        isFullscreen ? 'px-6 sm:px-14 py-6 sm:py-9' : 'px-5 sm:px-8 py-4 sm:py-5'
      }`}
    >
      {/* Subtle top chalk header showing just the problem equation */}
      <div className="shrink-0 pb-2.5 mb-3 border-b border-slate-800/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="shrink-0 px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-300 text-[10px] font-semibold uppercase tracking-wide">
            {headerMathExpr ? 'Q' : questionLabel}
          </span>
          <p
            dir={headerMathExpr ? 'ltr' : dir}
            className={`font-semibold text-slate-100 truncate ${
              headerMathExpr ? 'font-mono tabular-nums tracking-wide' : ''
            } ${isFullscreen ? 'text-lg sm:text-2xl' : 'text-sm sm:text-base'}`}
          >
            {headerMathExpr || question}
          </p>
        </div>

        {/* Active symbolic operation cue when voice explains the next step (zero prose!) */}
        {activeCue && (
          <span
            key={`${displayIdx}-${activeCue}`}
            className="animate-line-reveal shrink-0 px-2.5 py-0.5 rounded-lg bg-amber-400/18 border border-amber-300/45 text-amber-200 font-mono font-bold tabular-nums text-xs sm:text-sm"
          >
            {activeCue}
          </span>
        )}
      </div>

      {/* Pure chalkboard math derivation area */}
      <div
        ref={scrollContainerRef}
        className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-start gap-2 sm:gap-3 py-2"
      >
        {hasAnyMathExpr ? (
          visibleEntries.map((entry, idx) => {
            const isWritingThisStep = !hasFinished && entry.stepIdx === displayIdx;
            const isLatestLine = idx === visibleEntries.length - 1;
            const isFinalHighlighted =
              entry.isFinal && (hasFinished || (isWritingThisStep && entry.subIdx === entry.subCount - 1 && stepProgress >= 0.85));

            let renderedExpr = entry.expr;
            let showCaret = false;

            if (isWritingThisStep) {
              // Allocate step duration proportionally across multiple equations inside one spoken line
              const sliceStart = entry.subIdx / entry.subCount;
              const sliceEnd = (entry.subIdx + 1) / entry.subCount;
              const localProgress =
                !isPlaying && stepProgress <= 0.01
                  ? 1
                  : Math.max(0, Math.min(1, (stepProgress - sliceStart) / (sliceEnd - sliceStart)));

              if (localProgress <= 0.001 && entry.subIdx > 0) {
                return null;
              }
              const chars = splitGraphemes(entry.expr);
              const count = Math.max(1, Math.round(chars.length * Math.max(0.05, localProgress)));
              renderedExpr = chars.slice(0, count).join('');
              showCaret = isPlaying && count < chars.length;
            }

            const prefix = idx === 0 ? '' : isFinalHighlighted ? '∴' : '⇒';

            return (
              <div
                key={`${entry.stepIdx}-${entry.subIdx}-${entry.expr}`}
                ref={isLatestLine ? activeLineRef : undefined}
                className={`flex items-center justify-center gap-3 sm:gap-4 transition-all duration-300 ${
                  isFinalHighlighted
                    ? 'px-5 py-2 rounded-xl border-2 border-emerald-400/65 bg-emerald-500/12 mt-1'
                    : isLatestLine && !hasFinished
                      ? 'px-3 py-1 rounded-lg bg-sky-500/8'
                      : 'px-3 py-0.5'
                }`}
              >
                {prefix && (
                  <span
                    className={`font-mono font-bold select-none shrink-0 ${
                      isFullscreen ? 'text-xl sm:text-3xl' : 'text-base sm:text-xl'
                    } ${isFinalHighlighted ? 'text-emerald-300' : 'text-sky-400/80'}`}
                  >
                    {prefix}
                  </span>
                )}
                <span
                  className={`font-mono tabular-nums tracking-wider font-semibold whitespace-pre-wrap text-center ${
                    isFullscreen ? 'text-2xl sm:text-4xl' : 'text-lg sm:text-2xl'
                  } ${
                    isFinalHighlighted
                      ? 'text-emerald-200 font-bold'
                      : isLatestLine && !hasFinished
                        ? 'text-white'
                        : 'text-slate-200/85'
                  }`}
                >
                  {renderedExpr}
                  {showCaret && (
                    <span
                      aria-hidden="true"
                      className="vp-caret-blink inline-block w-[3px] h-[0.95em] ml-1 -mb-[2px] bg-sky-400 align-baseline rounded-sm"
                    />
                  )}
                </span>
              </div>
            );
          })
        ) : (
          // Single-line clean fallback when a math proof contains zero equations
          fallbackLine && (
            <div
              dir={dir}
              ref={activeLineRef}
              className="my-auto px-4 max-w-2xl text-center"
            >
              <p
                className={`font-medium leading-relaxed text-white ${
                  isFullscreen ? 'text-xl sm:text-3xl' : 'text-base sm:text-xl'
                }`}
              >
                {(() => {
                  const count =
                    !isPlaying && stepProgress <= 0.01
                      ? fallbackGraphemes.length
                      : Math.max(1, Math.round(fallbackGraphemes.length * Math.max(0.05, stepProgress)));
                  const text = fallbackGraphemes.slice(0, count).join('');
                  const show = isPlaying && count < fallbackGraphemes.length;
                  return (
                    <>
                      {text}
                      {show && (
                        <span
                          aria-hidden="true"
                          className="vp-caret-blink inline-block w-[3px] h-[0.95em] ml-1 -mb-[2px] bg-sky-400 align-baseline rounded-sm"
                        />
                      )}
                    </>
                  );
                })()}
              </p>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export const SolutionVideoPlayer: React.FC<SolutionVideoPlayerProps> = ({
  question,
  subject,
  steps,
  languageCode,
  languageNativeLabel,
  dir = 'ltr',
  activeLineIdx,
  stepProgressOverride = null,
  visibleCount,
  isPlaying,
  isPaused,
  isBuffering,
  hasFinished,
  audioNotice,
  onPlay,
  onPause,
  onReplay,
  onJumpToLine,
  onCloseVideo,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubSec, setScrubSec] = useState<number | null>(null);
  const [skipFeedback, setSkipFeedback] = useState<{ side: 'left' | 'right'; key: number } | null>(
    null,
  );

  const [webglFallback, setWebglFallback] = useState(false);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const pendingOffsetRef = useRef<{ stepIdx: number; sec: number } | null>(null);
  const lastTapRef = useRef<{ side: 'left' | 'right'; time: number } | null>(null);
  const skipTimerRef = useRef<number | null>(null);
  const scrubActiveRef = useRef(false);
  const labels = getVideoLabels(languageCode);

  const { theme, isSafeSchematic } = useMemo(
    () => pickDiagramTheme(subject, question, steps),
    [subject, question, steps],
  );
  const isWhiteboardMode = theme === 'math_whiteboard';
  const is3DMode = !isWhiteboardMode && !webglFallback;

  // Instant narration-synced storyboard (immediately active from ms 1; upgraded by AI /api/video-plan)
  const fallbackBeats = useMemo(
    () => buildFallbackStoryboard(subject, question, steps),
    [subject, question, steps],
  );
  const [aiBeats, setAiBeats] = useState<VideoSceneBeat[] | null>(null);
  const storyboard =
    aiBeats && aiBeats.length === steps.length ? aiBeats : fallbackBeats;

  useEffect(() => {
    if (isWhiteboardMode || steps.length === 0) {
      setAiBeats(null);
      return;
    }
    const cacheKey = `${languageCode}|${subject}|${question}|${steps.join('\n')}`;
    const cached = storyboardClientCache.get(cacheKey);
    if (cached) {
      setAiBeats(cached);
      return;
    }

    setAiBeats(null);
    let cancelled = false;
    fetch(apiUrl('/api/video-plan'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject,
        question,
        steps,
        languageCode,
      }),
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { beats?: VideoSceneBeat[] };
        return Array.isArray(data?.beats) && data.beats.length > 0 ? data.beats : null;
      })
      .then((beats) => {
        if (cancelled || !beats) return;
        if (storyboardClientCache.size >= 40) {
          const oldest = storyboardClientCache.keys().next().value;
          if (oldest) storyboardClientCache.delete(oldest);
        }
        storyboardClientCache.set(cacheKey, beats);
        setAiBeats(beats);
      })
      .catch(() => {
        // Fallback storyboard stays active seamlessly
      });

    return () => {
      cancelled = true;
    };
  }, [isWhiteboardMode, languageCode, subject, question, steps]);

  // Estimate per-step playback durations from character length so the timeline moves naturally
  const { stepDurations, stepStartTimes, totalDuration } = useMemo(() => {
    const durations = steps.map((line) => {
      const len = splitGraphemes((line || '').trim()).length;
      return Math.max(2.6, Math.min(11, Math.round(len * 0.095 * 10) / 10));
    });
    const starts: number[] = [];
    let acc = 0;
    for (const d of durations) {
      starts.push(acc);
      acc += d;
    }
    return {
      stepDurations: durations,
      stepStartTimes: starts,
      totalDuration: Math.max(1, acc),
    };
  }, [steps]);

  const safeTotal = Math.max(1, steps.length);
  const displayIdx =
    activeLineIdx >= 0 && activeLineIdx < steps.length
      ? activeLineIdx
      : hasFinished
        ? steps.length - 1
        : Math.max(0, Math.min(steps.length - 1, visibleCount - 1));

  // If user is dragging the timeline, preview the target step directly on screen
  const effectiveSec = isScrubbing && scrubSec !== null ? scrubSec : elapsedSec;
  const previewStepIdx =
    isScrubbing && scrubSec !== null
      ? findStepIndexAtTime(scrubSec, stepStartTimes)
      : displayIdx;

  const currentLineText = steps[previewStepIdx] || question;
  const hasStartedOnce = isPlaying || isPaused || hasFinished || visibleCount > 0;

  // Reset clock when question or steps change
  useEffect(() => {
    pendingOffsetRef.current = null;
    setElapsedSec(0);
    setScrubSec(null);
    setIsScrubbing(false);
  }, [question, steps]);

  // Snap timeline cleanly when active step changes or finishes
  useEffect(() => {
    if (hasFinished) {
      pendingOffsetRef.current = null;
      setElapsedSec(totalDuration);
      return;
    }
    if (!hasStartedOnce) {
      setElapsedSec(0);
      return;
    }
    if (activeLineIdx >= 0 && activeLineIdx < stepStartTimes.length) {
      const pending = pendingOffsetRef.current;
      if (pending && pending.stepIdx === activeLineIdx) {
        setElapsedSec(pending.sec);
        pendingOffsetRef.current = null;
      } else {
        setElapsedSec(stepStartTimes[activeLineIdx]);
      }
    }
  }, [activeLineIdx, hasFinished, hasStartedOnce, stepStartTimes, totalDuration]);

  // Smooth intra-step clock tick while audio is actively playing
  useEffect(() => {
    if (!isPlaying || isPaused || isBuffering || hasFinished || isScrubbing) return;
    const stepStart = stepStartTimes[displayIdx] ?? 0;
    const stepDur = stepDurations[displayIdx] ?? 3;
    const stepEnd = Math.min(totalDuration, stepStart + stepDur);

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev >= stepEnd - 0.05) return prev;
        return Math.min(stepEnd, prev + 0.1);
      });
    }, 100);

    return () => window.clearInterval(timer);
  }, [
    isPlaying,
    isPaused,
    isBuffering,
    hasFinished,
    isScrubbing,
    displayIdx,
    stepStartTimes,
    stepDurations,
    totalDuration,
  ]);

  useEffect(() => {
    return () => {
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
      }
    };
  }, []);

  const stepStartForPreview = stepStartTimes[previewStepIdx] ?? 0;
  const stepDurForPreview = stepDurations[previewStepIdx] ?? 1;
  const clockStepProgress = hasFinished
    ? 1
    : !hasStartedOnce
      ? 0
      : Math.max(0, Math.min(1, (effectiveSec - stepStartForPreview) / stepDurForPreview));
  const stepProgress =
    !isScrubbing && isPlaying && stepProgressOverride !== null && stepProgressOverride !== undefined
      ? Math.max(0, Math.min(1, stepProgressOverride))
      : clockStepProgress;
  const activeBeat = storyboard[previewStepIdx] || storyboard[0];

  const progressPct = hasFinished
    ? 100
    : Math.max(0, Math.min(100, (effectiveSec / totalDuration) * 100));

  const jumpToTimestamp = useCallback(
    (targetSecRaw: number) => {
      const targetSec = Math.max(0, Math.min(totalDuration, targetSecRaw));
      const targetIdx = findStepIndexAtTime(targetSec, stepStartTimes);
      pendingOffsetRef.current = { stepIdx: targetIdx, sec: targetSec };
      setElapsedSec(targetSec);
      onJumpToLine(targetIdx);
    },
    [totalDuration, stepStartTimes, onJumpToLine],
  );

  const handleSkipBy = useCallback(
    (deltaSec: number) => {
      if (!hasStartedOnce && steps.length === 0) return;
      const side: 'left' | 'right' = deltaSec < 0 ? 'left' : 'right';
      const baseSec = isScrubbing && scrubSec !== null ? scrubSec : elapsedSec;
      const targetSec = Math.max(0, Math.min(totalDuration, baseSec + deltaSec));
      jumpToTimestamp(targetSec);
      setSkipFeedback({ side, key: Date.now() });
      if (skipTimerRef.current !== null) {
        window.clearTimeout(skipTimerRef.current);
      }
      skipTimerRef.current = window.setTimeout(() => {
        setSkipFeedback(null);
      }, 650);
    },
    [hasStartedOnce, steps.length, isScrubbing, scrubSec, elapsedSec, totalDuration, jumpToTimestamp],
  );

  const handleStagePointerUp = (side: 'left' | 'right') => {
    if (!hasStartedOnce) return;
    const now = Date.now();
    const prev = lastTapRef.current;
    if (prev && prev.side === side && now - prev.time < 320) {
      lastTapRef.current = null;
      handleSkipBy(side === 'right' ? 5 : -5);
    } else {
      lastTapRef.current = { side, time: now };
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      if (!hasStartedOnce) return;
      const target = e.target as HTMLElement | null;
      const isFormEl =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (isFormEl) return;
      const insidePlayer =
        isFullscreen || (target && playerContainerRef.current?.contains(target));
      if (!insidePlayer) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSkipBy(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSkipBy(5);
      }
    };
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, [isFullscreen, hasStartedOnce, handleSkipBy]);

  const toggleFullscreen = () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    try {
      if (next && playerContainerRef.current?.requestFullscreen) {
        playerContainerRef.current.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Fallback CSS fullscreen already active
    }
  };

  const commitScrub = (val: number) => {
    if (!scrubActiveRef.current) return;
    scrubActiveRef.current = false;
    setIsScrubbing(false);
    setScrubSec(null);
    jumpToTimestamp(val);
  };

  return (
    <div
      ref={playerContainerRef}
      tabIndex={0}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between overflow-hidden outline-none'
          : 'rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-sm outline-none'
      }
    >
      {/* Top Player Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-900/90 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
            <Video className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {isWhiteboardMode ? labels.boardLesson : labels.videoLesson} · {languageNativeLabel}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {is3DMode ? labels.hint3D : `${labels.continuous} · ${labels.skipHint}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {is3DMode && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[11px] font-semibold tracking-wide">
              <Box className="w-3.5 h-3.5" />
              <span>{labels.badge3D}</span>
            </span>
          )}
          {isSafeSchematic && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{labels.textbookDiagram}</span>
            </span>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? labels.exitFullscreen : labels.fullscreen}
            title={isFullscreen ? labels.exitFullscreen : labels.fullscreen}
            className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {isFullscreen ? labels.exitFullscreen : labels.fullscreen}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (isFullscreen) {
                try {
                  if (document.fullscreenElement && document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                  }
                } catch {
                  // Ignore
                }
                setIsFullscreen(false);
              }
              onCloseVideo();
            }}
            aria-label={labels.hideVideo}
            title={labels.hideVideo}
            className="min-h-[36px] px-2.5 rounded-lg bg-slate-800 hover:bg-red-900/60 text-slate-200 hover:text-red-200 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors"
          >
            {isFullscreen ? <X className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            <span className="hidden sm:inline">{labels.hideVideo}</span>
          </button>
        </div>
      </div>

      {/* Stage (Whiteboard for normal math OR interactive 3D Studio Explainer for conceptual math & other subjects) */}
      <div className={`relative flex flex-col justify-center ${isFullscreen ? 'flex-1 min-h-0' : ''}`}>
        <div
          className={`relative w-full overflow-hidden flex items-center justify-center ${
            isWhiteboardMode
              ? isFullscreen
                ? 'flex-1 min-h-[260px]'
                : 'h-[300px] sm:h-[340px]'
              : is3DMode
                ? isFullscreen
                  ? 'flex-1 min-h-[260px] bg-[#E6EEF6]'
                  : 'aspect-[16/9] min-h-[260px] max-h-[380px] bg-[#E6EEF6]'
                : isFullscreen
                  ? 'flex-1 min-h-[260px] bg-gradient-to-b from-slate-900 to-slate-950 px-2 sm:px-4'
                  : 'aspect-[16/9] max-h-[320px] bg-gradient-to-b from-slate-900 to-slate-950 px-2 sm:px-4'
          }`}
        >
          {isWhiteboardMode ? (
            <MathWhiteboardCanvas
              question={question}
              questionLabel={labels.questionLabel}
              steps={steps}
              displayIdx={previewStepIdx}
              stepProgress={stepProgress}
              hasStartedOnce={hasStartedOnce}
              isPlaying={isPlaying && !isScrubbing}
              hasFinished={hasFinished && !isScrubbing}
              isFullscreen={isFullscreen}
              dir={dir}
            />
          ) : is3DMode ? (
            <>
              <Explainer3DCanvas
                theme={theme}
                stepIdx={previewStepIdx}
                totalSteps={safeTotal}
                isPlaying={isPlaying && !isScrubbing}
                stepProgress={stepProgress}
                beat={activeBeat}
                onDoubleTapSide={(side) => {
                  if (!hasStartedOnce) return;
                  handleSkipBy(side === 'right' ? 5 : -5);
                }}
                onWebGLUnavailable={() => setWebglFallback(true)}
              />
              {/* Crisp studio corner stage indicator (no backdrop-blur or pulse over WebGL) */}
              <div className="pointer-events-none absolute top-2.5 left-3 z-10 px-2 py-0.5 rounded bg-white/90 border border-sky-200 font-mono text-[10px] font-bold tracking-wider text-[#0C2D4A] uppercase shadow-sm">
                STAGE {String(previewStepIdx + 1).padStart(2, '0')} / {String(safeTotal).padStart(2, '0')}
              </div>
            </>
          ) : (
            <AnimatedDiagramCanvas
              theme={theme === 'bio_notochord' ? 'bio_cell' : theme}
              stepIdx={previewStepIdx}
              totalSteps={safeTotal}
              isPlaying={isPlaying}
            />
          )}

          {/* Double-tap ±5s skip zones (only for non-3D modes so OrbitControls drag works smoothly!) */}
          {hasStartedOnce && !is3DMode && (
            <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-2">
              <div
                aria-hidden="true"
                onPointerUp={() => handleStagePointerUp('left')}
                className="pointer-events-auto h-full w-full touch-manipulation select-none"
              />
              <div
                aria-hidden="true"
                onPointerUp={() => handleStagePointerUp('right')}
                className="pointer-events-auto h-full w-full touch-manipulation select-none"
              />
            </div>
          )}

          {/* Animated ±5s skip ripple overlay (solid translucent surface over WebGL, no backdrop-blur) */}
          {skipFeedback && (
            <div
              key={skipFeedback.key}
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-0 z-20 flex items-center justify-center w-1/2 ${
                skipFeedback.side === 'left' ? 'left-0' : 'right-0'
              }`}
            >
              <div
                className={`vp-skip-ripple flex flex-col items-center justify-center gap-1 w-24 h-24 rounded-full border border-white/20 text-white shadow-xl ${
                  is3DMode ? 'bg-slate-950/85' : 'bg-slate-950/75 backdrop-blur-xs'
                }`}
              >
                {skipFeedback.side === 'left' ? (
                  <Rewind className="w-6 h-6 text-sky-300" />
                ) : (
                  <FastForward className="w-6 h-6 text-sky-300" />
                )}
                <span className="text-xs font-bold tabular-nums">
                  {skipFeedback.side === 'left' ? '−' : '+'}
                  {labels.secondsShort(5)}
                </span>
              </div>
            </div>
          )}

          {/* Overlay Play Trigger before first start */}
          {!hasStartedOnce && (
            <button
              type="button"
              onClick={onPlay}
              className="absolute inset-0 z-30 bg-slate-950/55 hover:bg-slate-950/45 transition-colors flex flex-col items-center justify-center gap-3 text-white p-4 text-center cursor-pointer"
            >
              <span className="w-16 h-16 rounded-full bg-[#1D4ED8] shadow-xl ring-4 ring-white/25 flex items-center justify-center">
                <Play className="w-8 h-8 fill-white ml-1" />
              </span>
              <span className="text-sm sm:text-base font-bold max-w-md leading-snug">
                {labels.tapToStart}
              </span>
              <span className="text-xs text-slate-300">{labels.autoFlowNote}</span>
            </button>
          )}
        </div>

        {/* Status / Live Subtitle Strip */}
        {isWhiteboardMode ? (
          <div className="px-4 sm:px-6 py-2 bg-slate-900/95 border-t border-slate-800 flex items-center justify-between gap-2 text-[11px] font-medium text-sky-300 shrink-0">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isPlaying ? 'animate-pulse' : ''}`} />
              <span className="truncate">
                {isBuffering
                  ? labels.preparingVoice
                  : hasFinished && !isScrubbing
                    ? labels.completed
                    : labels.lineOf(previewStepIdx + 1, safeTotal)}
              </span>
            </span>
            {audioNotice && <span className="text-amber-300 truncate">{audioNotice}</span>}
          </div>
        ) : (
          <div
            dir={dir}
            className="px-4 sm:px-6 py-3 bg-slate-900/95 border-t border-slate-800 space-y-1.5 shrink-0"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-sky-300">
              <span className="inline-flex items-center gap-1.5">
                <Volume2 className={`w-3.5 h-3.5 ${isPlaying ? 'animate-pulse' : ''}`} />
                <span>
                  {isBuffering
                    ? labels.preparingVoice
                    : hasFinished && !isScrubbing
                      ? labels.completed
                      : labels.lineOf(previewStepIdx + 1, safeTotal)}
                </span>
              </span>
              {audioNotice && <span className="text-amber-300 truncate">{audioNotice}</span>}
            </div>
            <p
              className={`${
                isFullscreen ? 'text-base sm:text-xl' : 'text-sm sm:text-[15px]'
              } text-white font-medium leading-relaxed`}
            >
              {currentLineText}
            </p>
          </div>
        )}
      </div>

      {/* Interactive Timeline Scrubber & Controls */}
      <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 space-y-2.5 shrink-0">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
            <span className="text-slate-200 font-medium">
              {formatVideoTime(effectiveSec)} / {formatVideoTime(totalDuration)}
            </span>
            <span>
              {labels.lineOf(previewStepIdx + 1, safeTotal)}
            </span>
          </div>

          <div className="relative h-6 flex items-center">
            {/* Visual track behind native accessible range slider */}
            <div className="pointer-events-none absolute inset-x-0 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full bg-[#38BDF8] ${isScrubbing ? '' : 'transition-[width] duration-150 ease-linear'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Subtle step divider markers along the track */}
            <div className="pointer-events-none absolute inset-x-0 h-1.5">
              {stepStartTimes.slice(1).map((st, idx) => (
                <span
                  key={idx}
                  className="absolute top-0 bottom-0 w-[1.5px] bg-slate-950/80"
                  style={{ left: `${(st / totalDuration) * 100}%` }}
                />
              ))}
            </div>

            <input
              type="range"
              aria-label={labels.seekLabel}
              min={0}
              max={totalDuration}
              step={0.1}
              value={Math.min(totalDuration, Math.max(0, effectiveSec))}
              onPointerDown={() => {
                scrubActiveRef.current = true;
              }}
              onChange={(e) => {
                const val = Number(e.target.value);
                scrubActiveRef.current = true;
                setIsScrubbing(true);
                setScrubSec(val);
              }}
              onPointerUp={(e) => commitScrub(Number((e.target as HTMLInputElement).value))}
              onMouseUp={(e) => commitScrub(Number((e.target as HTMLInputElement).value))}
              onTouchEnd={(e) => commitScrub(Number((e.target as HTMLInputElement).value))}
              onKeyUp={(e) => {
                if (
                  e.key === 'ArrowLeft' ||
                  e.key === 'ArrowRight' ||
                  e.key === 'Home' ||
                  e.key === 'End'
                ) {
                  scrubActiveRef.current = true;
                  commitScrub(Number((e.target as HTMLInputElement).value));
                }
              }}
              className="vp-timeline-range relative z-10 w-full h-6"
            />
          </div>

          {/* Clickable scene-beat chapter pills so students can see & jump between narration-synced shots */}
          {is3DMode && storyboard.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {storyboard.map((b, idx) => {
                const isActive = idx === previewStepIdx;
                return (
                  <button
                    key={`${b.stepIndex}_${b.sceneTitle}`}
                    type="button"
                    onClick={() => jumpToTimestamp(stepStartTimes[idx] ?? 0)}
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-mono text-[9px] opacity-80">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="max-w-[110px] truncate">{b.sceneTitle}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isPlaying ? (
              <button
                type="button"
                onClick={onPause}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-slate-950 text-xs sm:text-sm font-semibold hover:bg-slate-200 transition-colors cursor-pointer"
              >
                {isBuffering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
                <span>{labels.pause}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlay}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold hover:bg-[#2563EB] transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{isPaused ? labels.resume : labels.playVideo}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                pendingOffsetRef.current = null;
                setElapsedSec(0);
                onReplay();
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-medium hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{labels.replay}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!hasStartedOnce || effectiveSec <= 0.1}
              onClick={() => handleSkipBy(-5)}
              aria-label={`-${labels.secondsShort(5)}`}
              title={`-${labels.secondsShort(5)}`}
              className="min-h-[36px] px-2.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-35 inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
            >
              <Rewind className="w-3.5 h-3.5" />
              <span className="tabular-nums">-5s</span>
            </button>

            <button
              type="button"
              disabled={!hasStartedOnce || effectiveSec >= totalDuration - 0.1}
              onClick={() => handleSkipBy(5)}
              aria-label={`+${labels.secondsShort(5)}`}
              title={`+${labels.secondsShort(5)}`}
              className="min-h-[36px] px-2.5 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-35 inline-flex items-center gap-1 text-xs font-medium cursor-pointer"
            >
              <span className="tabular-nums">+5s</span>
              <FastForward className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              disabled={displayIdx <= 0}
              onClick={() => jumpToTimestamp(stepStartTimes[Math.max(0, displayIdx - 1)] ?? 0)}
              aria-label={labels.prev}
              className="min-h-[36px] px-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-35 inline-flex items-center justify-center text-xs font-medium cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              disabled={displayIdx >= steps.length - 1}
              onClick={() =>
                jumpToTimestamp(stepStartTimes[Math.min(steps.length - 1, displayIdx + 1)] ?? 0)
              }
              aria-label={labels.next}
              className="min-h-[36px] px-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-35 inline-flex items-center justify-center text-xs font-medium cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
