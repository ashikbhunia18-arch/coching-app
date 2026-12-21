import { AcademicLevel, LanguageOption, StreamType, SubjectItem } from '../types';

export const LANGUAGES: LanguageOption[] = [
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', speechLang: 'bn-IN' },
  { code: 'en', label: 'English', nativeLabel: 'English', speechLang: 'en-US' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', speechLang: 'es-ES' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', speechLang: 'ar-SA', dir: 'rtl' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', speechLang: 'fr-FR' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', speechLang: 'de-DE' },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português', speechLang: 'pt-BR' },
  { code: 'ru', label: 'Russian', nativeLabel: 'Русский', speechLang: 'ru-RU' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', speechLang: 'ja-JP' },
  { code: 'ko', label: 'Korean', nativeLabel: '한국어', speechLang: 'ko-KR' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文', speechLang: 'zh-CN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', speechLang: 'mr-IN' },
  { code: 'ur', label: 'Urdu', nativeLabel: 'اردو', speechLang: 'ur-PK', dir: 'rtl' },
  { code: 'it', label: 'Italian', nativeLabel: 'Italiano', speechLang: 'it-IT' },
  { code: 'tr', label: 'Turkish', nativeLabel: 'Türkçe', speechLang: 'tr-TR' },
];

export function isBengaliSubject(subject: string): boolean {
  const s = (subject || '').toLowerCase();
  return s.includes('bengali') || s.includes('bangla') || s.includes('বাংলা');
}

export function isEnglishSubject(subject: string): boolean {
  const s = (subject || '').toLowerCase().trim();
  return s === 'english' || s.startsWith('english ') || s.includes('(english)');
}

export function isGeographySubject(subject: string): boolean {
  const s = (subject || '').toLowerCase();
  return s.includes('geography') || s.includes('ভূগোল') || s.includes('भूगोल');
}

export function isHistorySubject(subject: string): boolean {
  const s = (subject || '').toLowerCase();
  return s.includes('history') || s.includes('ইতিহাস') || s.includes('इतिहास');
}

export function isVideoPlayerEligibleSubject(subject: string): boolean {
  const s = (subject || '').toLowerCase();
  if (
    s.includes('bengali') ||
    s.includes('bangla') ||
    s.includes('বাংলা') ||
    s.includes('english') ||
    s.includes('sanskrit') ||
    s.includes('সংস্কৃত') ||
    s.includes('संस्कृत') ||
    s.includes('history') ||
    s.includes('ইতিহাস') ||
    s.includes('इतिहास')
  ) {
    return false;
  }
  return (
    // Science / Pure Science / Bio Science
    s.includes('physics') ||
    s.includes('physical science') ||
    s.includes('পদার্থ') ||
    s.includes('ভৌত') ||
    s.includes('भौतिक') ||
    s.includes('chemistry') ||
    s.includes('রসায়ন') ||
    s.includes('রসায়ন') ||
    s.includes('रसायन') ||
    s.includes('biology') ||
    s.includes('biological') ||
    s.includes('life science') ||
    s.includes('জীববিজ্ঞান') ||
    s.includes('জীবন') ||
    s.includes('जीव') ||
    s.includes('biotech') ||
    s.includes('জৈবপ্রযুক্তি') ||
    s.includes('math') ||
    s.includes('গণিত') ||
    s.includes('गणित') ||
    s.includes('science') ||
    s.includes('বিজ্ঞান') ||
    s.includes('विज्ञान') ||
    s.includes('computer') ||
    s.includes('কম্পিউটার') ||
    s.includes('कंप्यूटर') ||
    s.includes('stat') ||
    s.includes('পরিসংখ্যান') ||
    s.includes('सांख्यिकी') ||
    s.includes('nutrition') ||
    s.includes('পুষ্টি') ||
    s.includes('पोषण') ||
    s.includes('environment') ||
    s.includes('evs') ||
    s.includes('পরিবেশ') ||
    s.includes('पर्यावरण') ||
    s.includes('home management') ||
    s.includes('গৃহ ব্যবস্থাপনা') ||
    // Arts subjects (excluding History, Bengali, English, Sanskrit above)
    s.includes('geography') ||
    s.includes('ভূগোল') ||
    s.includes('भूगोल') ||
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
    s.includes('economics') ||
    s.includes('অর্থনীতি') ||
    s.includes('अर्थशास्त्र') ||
    s.includes('psychology') ||
    s.includes('মনোবিজ্ঞান') ||
    s.includes('मनोविज्ञान')
  );
}

export function getEffectiveLanguageCode(subject: string, selectedLangCode: string): string {
  if (isBengaliSubject(subject)) return 'bn';
  if (isEnglishSubject(subject)) return 'en';
  return selectedLangCode;
}

export function detectLanguageCodeFromText(text: string, fallbackCode: string): string {
  const sample = (text || '').trim();
  if (!sample) return fallbackCode;
  if (/[\u0980-\u09FF]/.test(sample)) return 'bn';
  if (/[\u0900-\u097F]/.test(sample)) return fallbackCode === 'mr' ? 'mr' : 'hi';
  if (/[\u0B80-\u0BFF]/.test(sample)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(sample)) return 'te';
  if (/[\u0600-\u06FF]/.test(sample)) {
    if (fallbackCode === 'ur' || /[\u0679\u0688\u0691\u06BA\u06D2]/.test(sample)) return 'ur';
    return 'ar';
  }
  if (/[\u0400-\u04FF]/.test(sample)) return 'ru';
  if (/[\u3040-\u30FF]/.test(sample)) return 'ja';
  if (/[\uAC00-\uD7AF]/.test(sample)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(sample)) return 'zh';
  return fallbackCode;
}

export function getLanguageByCode(code: string): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export const ACADEMIC_LEVELS: AcademicLevel[] = [
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'JEE',
  'NEET',
];

export const SCHOOL_CLASS_5_10: AcademicLevel[] = [
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
];

export const STREAMS: Array<{
  id: Exclude<StreamType, 'None'>;
  title: string;
  description: string;
  subjectCount: string;
}> = [
  {
    id: 'Pure Science',
    title: 'Pure Science',
    description: 'WBCHSE Semester 1–4: বাংলা, English, Physics, Chemistry, Mathematics, Computer Science & more.',
    subjectCount: 'Choose your combination',
  },
  {
    id: 'Bio Science',
    title: 'Bio Science',
    description: 'WBCHSE Semester 1–4: বাংলা, English, Biology, Chemistry, Nutrition, EVS & more.',
    subjectCount: 'Choose your combination',
  },
  {
    id: 'Commerce',
    title: 'Commerce',
    description: 'WBCHSE Semester 1–4: বাংলা, English, Accountancy, Business Studies, Economics, Costing & more.',
    subjectCount: 'Choose your combination',
  },
  {
    id: 'Arts',
    title: 'Arts',
    description: 'WBCHSE Semester 1–4: বাংলা, English, History, Geography, Political Science, Philosophy & more.',
    subjectCount: 'Choose your combination',
  },
];

export const TRACK_IMAGES = {
  hero: '/src/assets/images/hero_study_desk_1797745971596.jpg',
  school: '/src/assets/images/track_school_foundation_1797745973107.jpg',
  jee: '/src/assets/images/track_jee_stem_1797745971376.jpg',
  neet: '/src/assets/images/track_neet_bio_1797745973435.jpg',
};

export function getSubjectsFor(level: AcademicLevel, stream: StreamType): SubjectItem[] {
  if (level === 'JEE') {
    return [
      { id: 'jee-physics', name: 'Physics', subtitle: 'Mechanics, Electromagnetism, Optics & Modern Physics', category: 'JEE Core' },
      { id: 'jee-chemistry', name: 'Chemistry', subtitle: 'Physical, Organic & Inorganic Reactions', category: 'JEE Core' },
      { id: 'jee-mathematics', name: 'Mathematics', subtitle: 'Calculus, Algebra, Coordinate Geometry & Vectors', category: 'JEE Core' },
    ];
  }

  if (level === 'NEET') {
    return [
      { id: 'neet-physics', name: 'Physics', subtitle: 'Motion, Thermodynamics, Electricity & Nuclear Physics', category: 'NEET Core' },
      { id: 'neet-chemistry', name: 'Chemistry', subtitle: 'Mole Concept, Biomolecules, Equilibrium & Organic', category: 'NEET Core' },
      { id: 'neet-biology', name: 'Biology', subtitle: 'Botany, Human Physiology, Genetics & Ecology', category: 'NEET Core' },
    ];
  }

  if (level === 'Class 11' || level === 'Class 12') {
    if (stream === 'Pure Science') {
      return [
        { id: 'ps-bengali', name: 'বাংলা (Bengali)', subtitle: 'গল্প, কবিতা, নাটক, বাংলা ভাষার ইতিহাস ও ব্যাকরণ (WBCHSE)', category: 'Language' },
        { id: 'ps-english', name: 'English', subtitle: 'Prose, poetry, rapid reader, grammar & writing (WBCHSE)', category: 'Language' },
        { id: 'ps-physics', name: 'Physics', subtitle: 'Laws, derivations & numerical problem solving (Sem 1–4)', category: 'Core' },
        { id: 'ps-chemistry', name: 'Chemistry', subtitle: 'Physical, organic mechanisms & inorganic chemistry', category: 'Core' },
        { id: 'ps-math', name: 'Mathematics', subtitle: 'Algebra, trigonometry, calculus, vectors & probability', category: 'Core' },
        { id: 'ps-cs', name: 'Computer Science', subtitle: 'Programming, data structures, DBMS & logic', category: 'Elective' },
        { id: 'ps-stats', name: 'Statistics', subtitle: 'Probability distributions, correlation & regression', category: 'Elective' },
        { id: 'ps-geo', name: 'Geography', subtitle: 'Geomorphology, climate, cartography & resources', category: 'Elective' },
        { id: 'ps-bio', name: 'Biology', subtitle: 'Optional life science alongside pure science', category: 'Elective' },
      ];
    }
    if (stream === 'Bio Science') {
      return [
        { id: 'bs-bengali', name: 'বাংলা (Bengali)', subtitle: 'গল্প, কবিতা, নাটক, বাংলা ভাষার ইতিহাস ও ব্যাকরণ (WBCHSE)', category: 'Language' },
        { id: 'bs-english', name: 'English', subtitle: 'Reading comprehension, grammar & composition (WBCHSE)', category: 'Language' },
        { id: 'bs-biology', name: 'Biology', subtitle: 'Cell biology, genetics, botany & human physiology', category: 'Core' },
        { id: 'bs-chemistry', name: 'Chemistry', subtitle: 'Biochemistry, solutions, organic & inorganic', category: 'Core' },
        { id: 'bs-nutrition', name: 'Nutrition', subtitle: 'পুষ্টিবিজ্ঞান — Metabolism, dietetics & health science', category: 'Elective' },
        { id: 'bs-evs', name: 'Environmental Studies', subtitle: 'পরিবেশবিদ্যা — Ecology, biodiversity & sustainability', category: 'Elective' },
        { id: 'bs-geography', name: 'Geography', subtitle: 'ভূগোল — Environment, landforms & human geography', category: 'Elective' },
        { id: 'bs-psychology', name: 'Psychology', subtitle: 'মনোবিজ্ঞান — Behavior, memory & cognition', category: 'Elective' },
        { id: 'bs-biotech', name: 'Biotechnology', subtitle: 'Molecular genetics, microbiology & lab techniques', category: 'Elective' },
        { id: 'bs-home', name: 'Home Management', subtitle: 'Family resource management, food science & care', category: 'Elective' },
      ];
    }
    if (stream === 'Commerce') {
      return [
        { id: 'cm-bengali', name: 'বাংলা (Bengali)', subtitle: 'গল্প, কবিতা, ব্যাকরণ ও প্রবন্ধ রচনা (WBCHSE)', category: 'Language' },
        { id: 'cm-english', name: 'English', subtitle: 'Business communication & analytical writing (WBCHSE)', category: 'Language' },
        { id: 'cm-accountancy', name: 'Accountancy', subtitle: 'Ledger, balance sheets, partnerships & corporate accounts', category: 'Core' },
        { id: 'cm-business', name: 'Business Studies', subtitle: 'Management principles, marketing & finance', category: 'Core' },
        { id: 'cm-economics', name: 'Economics', subtitle: 'Microeconomics, macroeconomics & national income', category: 'Core' },
        { id: 'cm-costing', name: 'Costing & Taxation', subtitle: 'Cost sheets, overheads & income tax basics', category: 'Elective' },
        { id: 'cm-law', name: 'Commercial Law', subtitle: 'Contracts, business regulations & auditing', category: 'Elective' },
        { id: 'cm-math', name: 'Applied Mathematics', subtitle: 'Financial math, statistics & linear programming', category: 'Elective' },
        { id: 'cm-ca', name: 'Modern Computer Application', subtitle: 'Office tools, spreadsheets, DBMS & networking', category: 'Elective' },
      ];
    }
    // Arts
    return [
      { id: 'ar-bengali', name: 'বাংলা (Bengali)', subtitle: 'সাহিত্যচর্চা, ভাষা ও বাংলা সাহিত্যের ইতিহাস (WBCHSE)', category: 'Language' },
      { id: 'ar-english', name: 'English', subtitle: 'Literature analysis, grammar & essay composition (WBCHSE)', category: 'Language' },
      { id: 'ar-history', name: 'History', subtitle: 'ইতিহাস — Ancient, medieval & modern civilizations', category: 'Core' },
      { id: 'ar-geography', name: 'Geography', subtitle: 'ভূগোল — Physical landforms, climate & human geography', category: 'Core' },
      { id: 'ar-polsci', name: 'Political Science', subtitle: 'রাষ্ট্রবিজ্ঞান — Constitutions & governance', category: 'Core' },
      { id: 'ar-philosophy', name: 'Philosophy', subtitle: 'দর্শন — Logic, ethics & Indian philosophy', category: 'Elective' },
      { id: 'ar-education', name: 'Education', subtitle: 'শিক্ষাবিজ্ঞান — Pedagogy & learning psychology', category: 'Elective' },
      { id: 'ar-sociology', name: 'Sociology', subtitle: 'সমাজবিদ্যা — Social structures & culture', category: 'Elective' },
      { id: 'ar-sanskrit', name: 'Sanskrit', subtitle: 'সংস্কৃত — Classical prose, verses & grammar (WBCHSE)', category: 'Elective' },
      { id: 'ar-economics', name: 'Economics', subtitle: 'অর্থনীতি — Development, markets & public policy', category: 'Elective' },
      { id: 'ar-psychology', name: 'Psychology', subtitle: 'মনোবিজ্ঞান — Behavior, personality & development', category: 'Elective' },
    ];
  }

  // WBBSE syllabus aligned with sciencetips.in/downloads/syllabus/ (Class 5 to 10)
  const numericClass = Number(level.replace('Class ', '')) || 5;

  if (numericClass === 5) {
    return [
      { id: 'bengali', name: 'বাংলা (Bengali)', subtitle: 'পাতাবাহার ও ভাষা পাঠ (WBBSE প্রথম ভাষা)', category: '1st Language' },
      { id: 'english', name: 'English', subtitle: 'Butterfly — Stories, grammar & writing (WBBSE)', category: '2nd Language' },
      { id: 'math', name: 'Mathematics', subtitle: 'আমার গণিত — Fractions, geometry & word problems', category: 'Core' },
      { id: 'evs', name: 'Environmental Studies', subtitle: 'আমাদের পরিবেশ — Science, Geography & Environment', category: 'Core' },
    ];
  }

  if (numericClass === 6) {
    return [
      { id: 'bengali', name: 'বাংলা (Bengali)', subtitle: 'সাহিত্যমেলা ও হ-য-ব-র-ল (WBBSE প্রথম ভাষা)', category: '1st Language' },
      { id: 'english', name: 'English', subtitle: 'Blossoms — Reading, grammar & composition', category: '2nd Language' },
      { id: 'math', name: 'Mathematics', subtitle: 'গণিত প্রভা — Numbers, algebra & geometry', category: 'Core' },
      { id: 'science', name: 'Science', subtitle: 'পরিবেশ ও বিজ্ঞান — Environment, matter & living world', category: 'Science' },
      { id: 'history', name: 'History', subtitle: 'অতীত ও ঐতিহ্য — Early Indian civilization', category: 'Social Science' },
      { id: 'geography', name: 'Geography', subtitle: 'আমাদের পৃথিবী — Solar system, maps & India', category: 'Social Science' },
    ];
  }

  if (numericClass === 7) {
    return [
      { id: 'bengali', name: 'বাংলা (Bengali)', subtitle: 'সাহিত্যমেলা ও মাকু (WBBSE প্রথম ভাষা)', category: '1st Language' },
      { id: 'english', name: 'English', subtitle: 'Blossoms — Literature, grammar & writing', category: '2nd Language' },
      { id: 'sanskrit', name: 'Sanskrit', subtitle: 'সংস্কৃত — Classical prose, poetry & grammar (WBBSE তৃতীয় ভাষা)', category: '3rd Language' },
      { id: 'math', name: 'Mathematics', subtitle: 'গণিত প্রভা — Ratio, algebra & triangles', category: 'Core' },
      { id: 'science', name: 'Science', subtitle: 'পরিবেশ ও বিজ্ঞান — Heat, light, atoms, food & health', category: 'Science' },
      { id: 'history', name: 'History', subtitle: 'অতীত ও ঐতিহ্য — Medieval India & culture', category: 'Social Science' },
      { id: 'geography', name: 'Geography', subtitle: 'আমাদের পৃথিবী — Landforms, rivers & Asia/Europe', category: 'Social Science' },
    ];
  }

  if (numericClass === 8) {
    return [
      { id: 'bengali', name: 'বাংলা (Bengali)', subtitle: 'সাহিত্যমেলা ও পথের পাঁচালী (WBBSE প্রথম ভাষা)', category: '1st Language' },
      { id: 'english', name: 'English', subtitle: 'Blossoms — Literature, grammar & composition', category: '2nd Language' },
      { id: 'sanskrit', name: 'Sanskrit', subtitle: 'সংস্কৃত — Classical prose, poetry & grammar (WBBSE তৃতীয় ভাষা)', category: '3rd Language' },
      { id: 'math', name: 'Mathematics', subtitle: 'গণিত প্রভা — Equations, geometry & graphs', category: 'Core' },
      { id: 'science', name: 'Science', subtitle: 'পরিবেশ ও বিজ্ঞান — Force, pressure, cells & chemistry', category: 'Science' },
      { id: 'history', name: 'History', subtitle: 'অতীত ও ঐতিহ্য — Colonial period & freedom struggle', category: 'Social Science' },
      { id: 'geography', name: 'Geography', subtitle: 'আমাদের পৃথিবী — Interior of Earth, clouds & continents', category: 'Social Science' },
    ];
  }

  if (numericClass === 9) {
    return [
      { id: 'bengali', name: 'বাংলা (Bengali)', subtitle: 'সাহিত্য সঞ্চয়ন ও ভাষাচর্চা (WBBSE প্রথম ভাষা)', category: '1st Language' },
      { id: 'english', name: 'English', subtitle: 'Bliss — Reading, grammar & writing (WBBSE)', category: '2nd Language' },
      { id: 'math', name: 'Mathematics', subtitle: 'গণিত প্রকাশ — Real numbers, geometry & statistics', category: 'Core' },
      { id: 'physical-science', name: 'Physical Science', subtitle: 'ভৌত বিজ্ঞান ও পরিবেশ — Force, heat, acids & mole concept', category: 'Science' },
      { id: 'life-science', name: 'Life Science', subtitle: 'জীবন বিজ্ঞান ও পরিবেশ — Diversity, cells & physiology', category: 'Science' },
      { id: 'history', name: 'History', subtitle: 'ইতিহাস ও পরিবেশ — French Revolution to Modern World', category: 'Social Science' },
      { id: 'geography', name: 'Geography', subtitle: 'ভূগোল ও পরিবেশ — Earth movement, landforms & West Bengal', category: 'Social Science' },
    ];
  }

  // Class 10 (Madhyamik — WBBSE)
  return [
    { id: 'bengali', name: 'বাংলা (Bengali)', subtitle: 'সাহিত্য সঞ্চয়ন ও কোনি (Madhyamik প্রথম ভাষা)', category: '1st Language' },
    { id: 'english', name: 'English', subtitle: 'Bliss — Reading, grammar & writing (Madhyamik)', category: '2nd Language' },
    { id: 'math', name: 'Mathematics', subtitle: 'গণিত প্রকাশ — Quadratics, trigonometry & mensuration', category: 'Core' },
    { id: 'physical-science', name: 'Physical Science', subtitle: 'ভৌত বিজ্ঞান ও পরিবেশ — Gases, light, electricity & periodic table', category: 'Science' },
    { id: 'life-science', name: 'Life Science', subtitle: 'জীবন বিজ্ঞান ও পরিবেশ — Heredity, evolution & ecology', category: 'Science' },
    { id: 'history', name: 'History', subtitle: 'ইতিহাস ও পরিবেশ — Indian renaissance & independence', category: 'Social Science' },
    { id: 'geography', name: 'Geography', subtitle: 'ভূগোল ও পরিবেশ — Exogenetic processes, atmosphere & India', category: 'Social Science' },
  ];
}

export function getDefaultCombinationForStream(stream: StreamType): string[] {
  switch (stream) {
    case 'Pure Science':
      return ['বাংলা (Bengali)', 'English', 'Physics', 'Chemistry', 'Mathematics', 'Computer Science'];
    case 'Bio Science':
      return ['বাংলা (Bengali)', 'English', 'Biology', 'Chemistry', 'Nutrition', 'Environmental Studies'];
    case 'Commerce':
      return ['বাংলা (Bengali)', 'English', 'Accountancy', 'Business Studies', 'Economics', 'Costing & Taxation'];
    case 'Arts':
      return ['বাংলা (Bengali)', 'English', 'History', 'Geography', 'Political Science', 'Philosophy'];
    default:
      return [];
  }
}

export function getSubjectSamplePrompts(subject: string, level: AcademicLevel): string[] {
  const s = subject.toLowerCase();
  if (isBengaliSubject(subject)) {
    return level === 'Class 10'
      ? ['‘কোনি’ উপন্যাসে ক্ষিতীশ সিংহের চরিত্র সংক্ষেপে বিশ্লেষণ করো।', 'বাংলা ব্যাকরণে সমাস কাকে বলে ও এর প্রধান প্রকারভেদ উদাহরণসহ লেখো।']
      : ['বাংলা ব্যাকরণে সন্ধি কাকে বলে ও স্বরসন্ধির কয়েকটি নিয়ম উদাহরণসহ লেখো।', 'রবীন্দ্রনাথ ঠাকুরের একটি পরিচিত কবিতার মূলভাব সহজ বাংলায় বোঝাও।'];
  }
  if (s.includes('math')) {
    return level === 'JEE'
      ? ['Evaluate the integral of x·sin(x) dx from 0 to π.', 'Explain the shortest distance between two skew lines.']
      : ['Solve 2x + 5 = 17 step by step.', 'Explain Pythagoras theorem with a neat worked example.'];
  }
  if (s.includes('physical') || s.includes('phys')) {
    return ['Explain Newton’s Second Law with a clear real-life example.', 'State Boyle’s Law and Charles’s Law with mathematical equations.'];
  }
  if (s.includes('chem')) {
    return ['Balance the chemical equation: Fe + H2O → Fe3O4 + H2.', 'Explain the difference between ionic and covalent bonds.'];
  }
  if (s.includes('life') || s.includes('bio') || s.includes('nutrit')) {
    return ['Explain how photosynthesis converts light energy into glucose.', 'Describe the structure and role of mitochondria in cells.'];
  }
  if (s.includes('hist')) {
    return ['What were the main causes of the Industrial Revolution?', 'Summarize the key outcomes of the French Revolution.'];
  }
  if (s.includes('geo')) {
    return ['How do monsoon winds form and influence regional climate?', 'Explain the difference between renewable and non-renewable resources.'];
  }
  if (s.includes('account') || s.includes('cost')) {
    return ['Explain the difference between a Trial Balance and a Balance Sheet.', 'What is the golden rule for Nominal Accounts?'];
  }
  if (s.includes('econ')) {
    return ['Explain the Law of Demand with a simple price example.', 'What is the difference between GDP and GNP?'];
  }
  return [
    `Explain an essential foundational concept in ${subject}.`,
    `Give me a quick summary and practice example for ${subject}.`,
  ];
}
