export type VisualMode =
  | 'hero_reveal'
  | 'xray_cutaway'
  | 'closeup_focus'
  | 'flow_transport'
  | 'force_mechanism'
  | 'morph_transform'
  | 'compare_split'
  | 'cycle_ring'
  | 'formula_showcase'
  | 'summary_card';

export type CameraPreset =
  | 'wide_establish'
  | 'close_right'
  | 'close_left'
  | 'top_overview'
  | 'low_hero'
  | 'orbit_sweep'
  | 'side_profile';

export type BeatAccent = 'cyan' | 'blue' | 'amber' | 'emerald' | 'coral' | 'indigo';

export type CalloutSlot = 'top_left' | 'top_right' | 'mid_left' | 'mid_right' | 'bottom';

export interface BeatCallout {
  text: string;
  slot: CalloutSlot;
  bracket?: boolean;
}

export interface CompareCardInfo {
  title: string;
  detail: string;
}

export interface VideoSceneBeat {
  stepIndex: number;
  visualMode: VisualMode;
  sceneTitle: string;
  cameraPreset: CameraPreset;
  highlightLabel: string;
  focusBias: [number, number, number];
  accentColor: BeatAccent;
  cutawayOpacity: number;
  callouts: BeatCallout[];
  compareLeft?: CompareCardInfo;
  compareRight?: CompareCardInfo;
  formula?: string;
  stageNodes?: string[];
  narrationMood: 'intro' | 'explain' | 'action' | 'transform' | 'compare' | 'summary';
}

const SLOTS_ORDER: CalloutSlot[] = ['top_right', 'mid_left', 'top_left', 'mid_right', 'bottom'];

const CAMERA_SEQUENCE: CameraPreset[] = [
  'wide_establish',
  'close_right',
  'side_profile',
  'orbit_sweep',
  'close_left',
  'top_overview',
  'low_hero',
];

function extractShortPhrase(line: string, maxWords = 4): string {
  const cleaned = line
    .replace(/[*#`_~]/g, '')
    .replace(/^[0-9০-৯]+[.)।:-]\s*/, '')
    .trim();
  if (!cleaned) return 'KEY CONCEPT';
  const parts = cleaned.split(/[।,.?!:;—–]+/)[0]?.trim() || cleaned;
  const words = parts.split(/\s+/).filter(Boolean).slice(0, maxWords);
  const result = words.join(' ').trim();
  return result.length > 34 ? `${result.slice(0, 32)}…` : result;
}

function extractFormulaCandidate(line: string): string | undefined {
  const match = line.match(
    /[A-Za-z0-9θλμπαβγΔ∑√²³⁰¹⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]+\s*(?:[=≈∝±×÷+\-*/^→⇌]+)\s*[A-Za-z0-9θλμπαβγΔ∑√²³⁰¹⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉\s()+\-*/^.,]+/,
  );
  if (!match) return undefined;
  const expr = match[0].trim().replace(/[।.,;]+$/, '');
  if (expr.length >= 4 && expr.length <= 36) return expr;
  return undefined;
}

function detectBeatKeywords(text: string): {
  mode: VisualMode;
  mood: VideoSceneBeat['narrationMood'];
  accent: BeatAccent;
  cutawayOpacity: number;
  highlight: string;
} | null {
  const lower = text.toLowerCase();

  if (
    /\b(replace|replaced|transform|turns into|becomes|evolv|develop into|converts|product|forms|daughter|verebr|vertebr|backbone|spine)\b/.test(
      lower,
    ) ||
    /(রূপান্তর|পরিণত|প্রতিস্থাপিত|মেরুদণ্ড|তৈরি হয়|গঠন করে|কশেরুকা|পরিবর্তন|বদলে|बदल|परिवर्तित|बनता|कशेरुकी|रीढ़)/.test(
      lower,
    )
  ) {
    return {
      mode: 'morph_transform',
      mood: 'transform',
      accent: 'emerald',
      cutawayOpacity: 0.24,
      highlight: /vertebr|মেরুদণ্ড|কশেরুকা|कशेरुकी|रीढ़|backbone|spine/.test(lower)
        ? 'VERTEBRAL COLUMN'
        : 'TRANSFORMATION',
    };
  }

  if (
    /\b(compare|versus|vs|difference|differ|whereas|unlike|while|contrast|both|advantage|disadvantage)\b/.test(
      lower,
    ) ||
    /(পার্থক্য|তুলনা|বিপরীত|কিন্তু|অন্যদিকে|যখন|তুলনায়|अंतर|तुलना|जबकि|बल्कि)/.test(lower)
  ) {
    return {
      mode: 'compare_split',
      mood: 'compare',
      accent: 'indigo',
      cutawayOpacity: 0.45,
      highlight: 'COMPARISON',
    };
  }

  if (
    /\b(force|support|axial|flexible|elastic|bend|push|pull|pressure|stress|weight|gravity|friction|tension|rigid|strong|protect)\b/.test(
      lower,
    ) ||
    /(বল|চাপ|ভর|অক্ষীয়|নমনীয়|সহায়তা|আশ্রয়|রক্ষা|টান|ধাক্কা|অভিকর্ষ|ঘর্ষণ|बल|दाब|लचीला|सहायता|रक्षा|गुरुत्व)/.test(
      lower,
    )
  ) {
    return {
      mode: 'force_mechanism',
      mood: 'action',
      accent: 'amber',
      cutawayOpacity: 0.34,
      highlight: /notochord|নটোকর্ড|नोटोकॉर्ड/.test(lower) ? 'AXIAL SUPPORT' : 'FORCE & SUPPORT',
    };
  }

  if (
    /\b(flow|transport|travel|pass|moves|moving|signal|current|electron|ray|refract|reflect|wind|monsoon|rain|energy|light|photon|blood|oxygen|glucose|water|river|heat|wave|input|output)\b/.test(
      lower,
    ) ||
    /(প্রবাহ|চলাচল|সঞ্চার|শক্তি|তড়িৎ|ইলেকট্রন|রশ্মি|আলো|প্রতিসরণ|বায়ু|বৃষ্টি|মৌসুমী|অক্সিজেন|গ্লুকোজ|জল|নদী|তাপ|তরঙ্গ|প্রবাহিত|प्रवाह|ऊर्जा|विद्युत|प्रकाश|किरण|वायु|वर्षा|तरंग)/.test(
      lower,
    )
  ) {
    return {
      mode: 'flow_transport',
      mood: 'action',
      accent: 'cyan',
      cutawayOpacity: 0.32,
      highlight: 'ACTIVE FLOW',
    };
  }

  if (
    /\b(cycle|repeat|loop|stage|phase|step|process|series|orbit|shell|ring|layer|chain|ecosystem|food web)\b/.test(
      lower,
    ) ||
    /(চক্র|ধাপ|পর্যায়|স্তর|প্রক্রিয়া|কক্ষপথ|শৃঙ্খল|খাদ্যশৃঙ্খল|চক্রাকার|चक्र|चरण|प्रक्रिया|परत|कक्षा)/.test(
      lower,
    )
  ) {
    return {
      mode: 'cycle_ring',
      mood: 'explain',
      accent: 'blue',
      cutawayOpacity: 0.48,
      highlight: 'STAGE CYCLE',
    };
  }

  if (
    /\b(inside|internal|beneath|below|under|dorsal|ventral|hollow|rod|nerve cord|core|nucleus|organelle|structure|cross|section|interior|located|situated|between)\b/.test(
      lower,
    ) ||
    /(ভিতরে|ভেতরে|অভ্যন্তরীণ|নিচে|নীচে|উপরে|পৃষ্ঠদেশ|ফাঁপা|দণ্ড|স্নায়ুরজ্জু|কেন্দ্র|নিউক্লিয়াস|গঠন|অবস্থিত|মাঝখানে|अंदर|नीचे|ऊपर|खोखला|छड़|तंत्रिका|केंद्र|नाभिक|संरचना|स्थित)/.test(
      lower,
    )
  ) {
    const isNerve = /nerve|dorsal|hollow|স্নায়ু|तंत्रिका/.test(lower);
    const isNoto = /notochord|rod|নটোকর্ড|দণ্ড|नोटोकॉर्ड/.test(lower);
    return {
      mode: isNerve ? 'closeup_focus' : 'xray_cutaway',
      mood: 'explain',
      accent: isNerve ? 'blue' : 'cyan',
      cutawayOpacity: isNerve ? 0.28 : 0.22,
      highlight: isNerve ? 'NERVE CORD' : isNoto ? 'NOTOCHORD' : 'INTERNAL STRUCTURE',
    };
  }

  if (extractFormulaCandidate(text)) {
    return {
      mode: 'formula_showcase',
      mood: 'explain',
      accent: 'cyan',
      cutawayOpacity: 0.52,
      highlight: 'FORMULA',
    };
  }

  return null;
}

/**
 * Generates an instant, narration-synchronized storyboard from the exact spoken lines.
 * Used immediately on millisecond 1 (before /api/video-plan resolves) and as a reliable fallback,
 * ensuring every single spoken line triggers a distinct shot, camera angle, cutaway, and callout.
 */
export function buildFallbackStoryboard(
  subject: string,
  question: string,
  steps: string[],
): VideoSceneBeat[] {
  const total = Math.max(1, steps.length);

  return steps.map((rawLine, idx) => {
    const line = (rawLine || '').trim();
    const formula = extractFormulaCandidate(line);
    const matched = detectBeatKeywords(line);

    let visualMode: VisualMode;
    let narrationMood: VideoSceneBeat['narrationMood'];
    let accentColor: BeatAccent;
    let cutawayOpacity: number;
    let highlightLabel: string;

    if (idx === 0) {
      visualMode = 'hero_reveal';
      narrationMood = 'intro';
      accentColor = 'blue';
      cutawayOpacity = 0.82;
      highlightLabel = extractShortPhrase(question || subject, 3).toUpperCase();
    } else if (idx === total - 1 && total >= 3) {
      visualMode = 'summary_card';
      narrationMood = 'summary';
      accentColor = 'emerald';
      cutawayOpacity = 0.62;
      highlightLabel = 'KEY TAKEAWAY';
    } else if (matched) {
      visualMode = matched.mode;
      narrationMood = matched.mood;
      accentColor = matched.accent;
      cutawayOpacity = matched.cutawayOpacity;
      highlightLabel = matched.highlight;
    } else {
      // Rotate visual modes so adjacent lines NEVER look like a static loop
      const rotation: VisualMode[] = [
        'xray_cutaway',
        'closeup_focus',
        'flow_transport',
        'force_mechanism',
        'cycle_ring',
      ];
      visualMode = rotation[idx % rotation.length];
      narrationMood = 'explain';
      accentColor = idx % 2 === 0 ? 'cyan' : 'blue';
      cutawayOpacity = visualMode === 'xray_cutaway' ? 0.25 : 0.42;
      highlightLabel = extractShortPhrase(line, 2).toUpperCase();
    }

    // Ensure consecutive beats never repeat identical camera presets
    const cameraPreset: CameraPreset =
      idx === 0
        ? 'wide_establish'
        : idx === total - 1
          ? 'low_hero'
          : CAMERA_SEQUENCE[(idx * 2 + 1) % CAMERA_SEQUENCE.length];

    const shortTitle = extractShortPhrase(line, 4);

    // Split line into 2 short callout phrases so labels actively track the narration
    const clauses = line
      .split(/[।,.?!;—–]+/)
      .map((c) => c.trim())
      .filter((c) => c.length >= 4);
    const callouts: BeatCallout[] = [];
    if (clauses[0]) {
      callouts.push({
        text: extractShortPhrase(clauses[0], 3),
        slot: SLOTS_ORDER[idx % SLOTS_ORDER.length],
        bracket: visualMode === 'xray_cutaway' || visualMode === 'closeup_focus',
      });
    }
    if (clauses[1]) {
      callouts.push({
        text: extractShortPhrase(clauses[1], 3),
        slot: SLOTS_ORDER[(idx + 2) % SLOTS_ORDER.length],
        bracket: false,
      });
    }

    // Extract simple compare pair if line has contrast words
    let compareLeft: CompareCardInfo | undefined;
    let compareRight: CompareCardInfo | undefined;
    if (visualMode === 'compare_split' || visualMode === 'morph_transform') {
      const splitParts = clauses.length >= 2 ? clauses : [line, 'Result'];
      compareLeft = {
        title: visualMode === 'morph_transform' ? 'BEFORE' : 'CONCEPT A',
        detail: extractShortPhrase(splitParts[0], 5),
      };
      compareRight = {
        title: visualMode === 'morph_transform' ? 'AFTER' : 'CONCEPT B',
        detail: extractShortPhrase(splitParts[1] || splitParts[0], 5),
      };
    }

    const focusBias: [number, number, number] =
      cameraPreset === 'close_right'
        ? [0.42, 0.14, 0]
        : cameraPreset === 'close_left'
          ? [-0.38, 0.08, 0]
          : cameraPreset === 'top_overview'
            ? [0, 0.25, 0]
            : cameraPreset === 'side_profile'
              ? [0.22, -0.08, 0.05]
              : [0, 0, 0];

    return {
      stepIndex: idx,
      visualMode,
      sceneTitle: shortTitle,
      cameraPreset,
      highlightLabel,
      focusBias,
      accentColor,
      cutawayOpacity,
      callouts,
      compareLeft,
      compareRight,
      formula: visualMode === 'formula_showcase' ? formula : undefined,
      stageNodes:
        visualMode === 'cycle_ring' || visualMode === 'flow_transport'
          ? clauses.slice(0, 3).map((c) => extractShortPhrase(c, 2))
          : undefined,
      narrationMood,
    };
  });
}
