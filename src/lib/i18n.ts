// Centralized UI translations for VidyaPath.
// Bengali & English subjects stay locked to their own language, while all other
// subjects (Physics, Chemistry, Math, Geography, History, etc.) and navigation UI
// render in the language the student selects.

export interface AppStrings {
  nav: {
    home: string;
    maps: string;
    mapsShort: string;
    history: string;
    historyShort: string;
    profile: string;
    admin: string;
    adminShort: string;
    back: string;
  };
  home: {
    welcome: (name: string) => string;
    heroDesc: string;
    openTrack: (level: string) => string;
    viewHistory: string;
    browseHeading: string;
    browseDesc: string;
    class5to10Title: string;
    class5to10Sub: string;
    class5to10Desc: string;
    explore: string;
    class1112Title: string;
    class1112Sub: string;
    class1112Desc: string;
    class11Sub: string;
    class12Sub: string;
    class1112Footer: string;
    jeeTitle: string;
    jeeSub: string;
    jeeDesc: string;
    openJee: string;
    neetTitle: string;
    neetSub: string;
    neetDesc: string;
    openNeet: string;
    mapCardEyebrow: string;
    mapCardTitle: string;
    mapCardDesc: string;
    openMaps: string;
  };
  subjects: {
    yourSubjects: string;
    subtitle: string;
    askDoubt: string;
    takeExam: string;
    mapPointing: string;
    chooseCategory: string;
    chooseCategoryDesc: string;
    selectSubjects: string;
    chooseCombo: string;
    chooseComboDesc: string;
    languages: string;
    coreElectives: string;
    selectAll: string;
    confirmLock: (n: number) => string;
    locked: string;
    changeCombo: string;
    unlockPrompt: (level: string) => string;
    cancel: string;
    unlockChange: string;
    selectedCount: (n: number) => string;
    semester: string;
    mcq: string;
    descriptive: string;
  };
  solution: {
    back: string;
    takeExam: string;
    preparingTitle: string;
    preparingDesc: string;
    errorTitle: string;
    tryAgain: string;
    goBack: string;
    savedNotice: string;
    onlySolution: string;
    stepByStep: string;
    finalAnswer: string;
    wantToHear: string;
    playExplanation: string;
    voiceHeading: (nativeLang: string) => string;
    buffering: string;
    completed: (n: number) => string;
    lineOf: (cur: number, total: number) => string;
    pause: string;
    play: string;
    resume: string;
    replay: string;
    showAllLines: string;
  };
  exam: {
    back: string;
    newExamSet: string;
    examSuffix: string;
    examDesc: string;
    syllabusLabel: string;
    generatingTitle: string;
    generatingDesc: (lang: string) => string;
    retryExam: string;
    sectionA: string;
    sectionB: string;
    saqPlaceholder: (lang: string) => string;
    checking: string;
    submitExam: string;
    examResult: string;
    savedNotice: string;
    answerReview: string;
    yourAnswer: string;
    correctAnswer: string;
    explanation: string;
    takeAnother: string;
    backToSubject: string;
    notAnswered: string;
  };
  history: {
    title: string;
    subtitle: string;
    solvedDoubts: (n: number) => string;
    examResults: (n: number) => string;
    loading: string;
    noDoubtsTitle: string;
    noDoubtsDesc: string;
    open: string;
    noExamsTitle: string;
    noExamsDesc: string;
    answerLabel: string;
  };
  profile: {
    title: string;
    subtitle: string;
    signedInGoogle: string;
    nickname: string;
    age: string;
    school: string;
    academicLevel: string;
    preferredLang: string;
    stream: string;
    changeStream: string;
    saveChanges: string;
    saving: string;
    saved: string;
    signOut: string;
    signOutDesc: string;
    logout: string;
  };
  chatExtras: {
    englishLockedNote: string;
    englishLockedPlaceholder: string;
    englishLockedVoice: string;
    mapPracticeBannerTitle: string;
    mapPracticeBannerDesc: string;
    openMapPointing: string;
  };
  map: {
    title: string;
    subtitle: string;
    chooseModeTitle: string;
    chooseModeDesc: string;
    changeMode: string;
    geoLabel: string;
    histLabel: string;
    mode1Title: string;
    mode1Desc: string;
    mode1Cta: string;
    mode2Title: string;
    mode2Desc: string;
    mode2Cta: string;
    mode3Title: string;
    mode3Desc: string;
    mode3Cta: string;
    startPracticeNow: string;
  };
}

const EN_STRINGS: AppStrings = {
  nav: {
    home: 'Home',
    maps: 'Map Pointing',
    mapsShort: 'Maps',
    history: 'Study History',
    historyShort: 'History',
    profile: 'Profile',
    admin: 'Admin Panel',
    adminShort: 'Admin',
    back: 'Back',
  },
  home: {
    welcome: (name) => `Welcome back, ${name}`,
    heroDesc:
      'Pick a subject to ask any question with step-by-step voice explanation, or start a fresh practice exam to test your understanding.',
    openTrack: (level) => `Open ${level}`,
    viewHistory: 'View study history',
    browseHeading: 'Browse by class & exam',
    browseDesc:
      'Switch freely between school classes, higher secondary streams with custom subject combinations, JEE, and NEET.',
    class5to10Title: 'Class 5 to 10 (Madhyamik)',
    class5to10Sub: 'WBBSE Syllabus · Text & Grammar',
    class5to10Desc:
      'Bengali, English, Mathematics, Physical Science, Life Science, History, and Geography (with Map Pointing).',
    explore: 'Explore',
    class1112Title: 'Class 11 & 12',
    class1112Sub: 'WBCHSE Semester 1–4 · One-time combination',
    class1112Desc:
      'Select Pure Science, Bio Science, Commerce, or Arts, then lock your subject combination including Bengali & English.',
    class11Sub: 'Arts · Pure Science · Bio Science · Commerce',
    class12Sub: 'Board exam preparation with one-time subject combination',
    class1112Footer: 'Includes step-by-step derivations and fresh 7-question mock tests.',
    jeeTitle: 'JEE Preparation',
    jeeSub: 'Engineering Entrance · 3 subjects',
    jeeDesc:
      'Physics, Chemistry, and Mathematics problem solving with conceptual step narration and practice tests.',
    openJee: 'Open JEE subjects',
    neetTitle: 'NEET Preparation',
    neetSub: 'Medical Entrance · 3 subjects',
    neetDesc:
      'Physics, Chemistry, and Biology doubt solving built for conceptual clarity and rapid revision.',
    openNeet: 'Open NEET subjects',
    mapCardEyebrow: 'Geography & History · Class 5–12',
    mapCardTitle: 'Map Pointing',
    mapCardDesc:
      'Watch the voiced symbol lesson first, practice on blank outline maps, and take a 10-marks random exam.',
    openMaps: 'Open Maps',
  },
  subjects: {
    yourSubjects: 'Your Subjects',
    subtitle:
      'Open a subject to view its syllabus and ask doubts with voice explanations, or take a fresh practice exam.',
    askDoubt: 'Ask doubt',
    takeExam: 'Take Exam',
    mapPointing: 'Map Pointing',
    chooseCategory: 'Choose your category',
    chooseCategoryDesc:
      'First pick your stream category, then choose your exact subject combination once. After saving, your combination is locked.',
    selectSubjects: 'Select subjects',
    chooseCombo: 'Choose your subject combination',
    chooseComboDesc:
      'Tick only the subjects you are studying. Your combination is saved and locked for quick access — and you can unlock and change it anytime.',
    languages: 'Languages',
    coreElectives: 'Core & Elective Subjects',
    selectAll: 'Select all subjects',
    confirmLock: (n) => `Confirm & lock subjects (${n})`,
    locked: 'Combination locked',
    changeCombo: 'Change combination',
    unlockPrompt: (level) =>
      `Unlock your ${level} combination to change your stream or selected subjects?`,
    cancel: 'Cancel',
    unlockChange: 'Unlock & change',
    selectedCount: (n) => `${n} selected`,
    semester: 'Semester',
    mcq: 'MCQ',
    descriptive: 'Descriptive',
  },
  solution: {
    back: 'Back',
    takeExam: 'Take Exam',
    preparingTitle: 'Preparing your solution',
    preparingDesc: 'Writing the direct answer and line-by-line voice walkthrough...',
    errorTitle: 'Could not solve question',
    tryAgain: 'Try again',
    goBack: 'Go back',
    savedNotice: 'Saved to Study History',
    onlySolution: 'Only Solution',
    stepByStep: 'Step-by-Step',
    finalAnswer: 'Final Answer',
    wantToHear: 'Want to hear how to solve it line by line?',
    playExplanation: 'Play explanation',
    voiceHeading: (nativeLang) => `Step-by-Step Voice Explanation (${nativeLang})`,
    buffering: 'Preparing realistic voice...',
    completed: (n) => `Completed · ${n} lines`,
    lineOf: (cur, total) => `Line ${cur} of ${total}`,
    pause: 'Pause',
    play: 'Play',
    resume: 'Resume',
    replay: 'Replay',
    showAllLines: 'Show all lines at once',
  },
  exam: {
    back: 'Back',
    newExamSet: 'New Exam Set',
    examSuffix: 'Exam',
    examDesc: '5 Multiple Choice Questions (1 mark each) · 2 Short Answer Questions (2 marks each) · Total 9 marks',
    syllabusLabel: 'Syllabus',
    generatingTitle: 'Generating fresh exam questions',
    generatingDesc: (lang) => `Creating 5 new MCQs and 2 SAQs in ${lang}...`,
    retryExam: 'Retry exam generation',
    sectionA: 'Section A — Multiple Choice Questions',
    sectionB: 'Section B — Short Answer Questions',
    saqPlaceholder: (lang) => `Write your short answer in ${lang}...`,
    checking: 'Checking answers...',
    submitExam: 'Submit Exam',
    examResult: 'Exam Result',
    savedNotice: 'Saved to Study History',
    answerReview: 'Answer Review',
    yourAnswer: 'Your answer',
    correctAnswer: 'Correct / Model answer',
    explanation: 'Explanation',
    takeAnother: 'Take Another Exam',
    backToSubject: 'Back to subject',
    notAnswered: 'Not answered',
  },
  history: {
    title: 'Study History',
    subtitle: 'Review every solved question with voice playback and revisit your past exam results.',
    solvedDoubts: (n) => `Solved Doubts (${n})`,
    examResults: (n) => `Exam Results (${n})`,
    loading: 'Loading your history...',
    noDoubtsTitle: 'No solved doubts yet',
    noDoubtsDesc: 'Choose any subject from Home and ask your first question to save it here.',
    open: 'Open',
    noExamsTitle: 'No exam attempts yet',
    noExamsDesc: 'Open any subject and tap Take Exam to test yourself with 5 MCQs and 2 SAQs.',
    answerLabel: 'Answer',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Update your class, stream, school details, or default study language.',
    signedInGoogle: 'Signed in with Google',
    nickname: 'Nickname',
    age: 'Age',
    school: 'School / Institute Name',
    academicLevel: 'Academic Level',
    preferredLang: 'Preferred Language',
    stream: 'Stream',
    changeStream: 'Change stream & subjects',
    saveChanges: 'Save changes',
    saving: 'Saving...',
    saved: 'Profile saved',
    signOut: 'Sign out',
    signOutDesc: 'Your profile, solved doubts, and exam results remain safely saved in your Google account.',
    logout: 'Log out',
  },
  chatExtras: {
    englishLockedNote: 'English subject answers and voice explanations are always locked to English.',
    englishLockedPlaceholder: 'Ask any question about English prose, poetry, grammar, or writing...',
    englishLockedVoice: 'Voice explanation for English subject always plays in English.',
    mapPracticeBannerTitle: 'Map Pointing (Video, Practice & 10-Marks Exam)',
    mapPracticeBannerDesc: 'Learn symbols with a voiced video lesson first, practice on blank maps, then test yourself.',
    openMapPointing: 'Open Map Pointing',
  },
  map: {
    title: 'Map Pointing',
    subtitle: 'First choose how you want to learn: voiced symbol video, interactive practice, or a 10-marks random exam.',
    chooseModeTitle: 'Select what you want to do',
    chooseModeDesc: 'New to map pointing? Start with the voiced symbol video first, then practice on the blank map.',
    changeMode: 'Change mode',
    geoLabel: 'Geography',
    histLabel: 'History',
    mode1Title: '1. Symbol Video Lesson',
    mode1Desc: 'Watch with voice narration to learn which symbol is needed for mountains, rivers, plateaus, forests, ports, cities & historical places.',
    mode1Cta: 'Watch Lesson',
    mode2Title: '2. Practice Mode',
    mode2Desc: 'Tap locations on blank printable outline maps with instant mistake explanations and exact symbol highlights.',
    mode2Cta: 'Start Practice',
    mode3Title: '3. 10-Marks Exam',
    mode3Desc: '10 random syllabus questions (1 mark each). Submit to see your score and one combined Green/Red Answer Map.',
    mode3Cta: 'Start 10-Marks Exam',
    startPracticeNow: 'Now practice on map →',
  },
};

const BN_STRINGS: AppStrings = {
  nav: {
    home: 'হোম',
    maps: 'মানচিত্র চিহ্নিতকরণ',
    mapsShort: 'মানচিত্র',
    history: 'পড়ার ইতিহাস',
    historyShort: 'ইতিহাস',
    profile: 'প্রোফাইল',
    admin: 'অ্যাডমিন প্যানেল',
    adminShort: 'অ্যাডমিন',
    back: 'ফিরে যান',
  },
  home: {
    welcome: (name) => `স্বাগতম, ${name}`,
    heroDesc:
      'যেকোনো বিষয় বেছে নিয়ে ধাপে ধাপে ভয়েস ব্যাখ্যাসহ প্রশ্নোত্তর জানো, অথবা নতুন প্র্যাকটিস পরীক্ষা দিয়ে নিজেকে যাচাই করো।',
    openTrack: (level) => `${level} খোলো`,
    viewHistory: 'পড়ার ইতিহাস দেখো',
    browseHeading: 'শ্রেণি ও পরীক্ষা অনুযায়ী বেছে নাও',
    browseDesc:
      'স্কুল শ্রেণি, উচ্চমাধ্যমিকের বিভাগ ও পছন্দের সাবজেক্ট কম্বিনেশন, JEE এবং NEET-এর মধ্যে সহজেই বদলাও।',
    class5to10Title: 'পঞ্চম থেকে দশম শ্রেণি (মাধ্যমিক)',
    class5to10Sub: 'WBBSE সিলেবাস · পাঠ্য ও ব্যাকরণ',
    class5to10Desc:
      'বাংলা, ইংরেজি, গণিত, ভৌত বিজ্ঞান, জীবন বিজ্ঞান, ইতিহাস ও ভূগোল (মানচিত্র চিহ্নিতকরণসহ)।',
    explore: 'দেখুন',
    class1112Title: 'একাদশ ও দ্বাদশ শ্রেণি',
    class1112Sub: 'WBCHSE সেমিস্টার ১–৪ · সাবজেক্ট কম্বিনেশন',
    class1112Desc:
      'পিওর সায়েন্স, বায়ো সায়েন্স, কমার্স বা আর্টস বেছে নিয়ে বাংলা ও ইংরেজিসহ তোমার সাবজেক্ট লক করো।',
    class11Sub: 'আর্টস · পিওর সায়েন্স · বায়ো সায়েন্স · কমার্স',
    class12Sub: 'বোর্ড পরীক্ষার প্রস্তুতি ও নিজস্ব সাবজেক্ট কম্বিনেশন',
    class1112Footer: 'ধাপে ধাপে সমাধান ও প্রতিবার নতুন ৭টি প্রশ্নের মক টেস্ট।',
    jeeTitle: 'JEE প্রস্তুতি',
    jeeSub: 'ইঞ্জিনিয়ারিং প্রবেশিকা · ৩টি বিষয়',
    jeeDesc:
      'পদার্থবিদ্যা, রসায়ন ও গণিতের সমস্যা সমাধান এবং ধাপে ধাপে ভয়েস ব্যাখ্যা ও প্র্যাকটিস টেস্ট।',
    openJee: 'JEE বিষয়গুলো খোলো',
    neetTitle: 'NEET প্রস্তুতি',
    neetSub: 'মেডিকেল প্রবেশিকা · ৩টি বিষয়',
    neetDesc:
      'পদার্থবিদ্যা, রসায়ন ও জীববিজ্ঞানের সহজ ব্যাখ্যা ও দ্রুত রিভিশনের জন্য প্রস্তুতি।',
    openNeet: 'NEET বিষয়গুলো খোলো',
    mapCardEyebrow: 'ভূগোল ও ইতিহাস · শ্রেণি ৫–১২',
    mapCardTitle: 'মানচিত্র চিহ্নিতকরণ (Map Pointing)',
    mapCardDesc:
      'প্রথমে ভয়েসসহ ভিডিও দেখে প্রতীক শেখো, তারপর সাদা মানচিত্রে অনুশীলন ও ১০ নম্বরের র‍্যান্ডম পরীক্ষা দাও।',
    openMaps: 'মানচিত্র খোলো',
  },
  subjects: {
    yourSubjects: 'তোমার বিষয়সমূহ',
    subtitle:
      'যেকোনো বিষয় খুলে সিলেবাস দেখো ও ভয়েস ব্যাখ্যাসহ প্রশ্ন করো, অথবা নতুন প্র্যাকটিস পরীক্ষা দাও।',
    askDoubt: 'প্রশ্ন করো',
    takeExam: 'পরীক্ষা দাও',
    mapPointing: 'মানচিত্র চিহ্নিতকরণ',
    chooseCategory: 'তোমার বিভাগ বেছে নাও',
    chooseCategoryDesc:
      'প্রথমে তোমার স্ট্রিম বিভাগ বেছে নাও, তারপর সঠিক সাবজেক্ট কম্বিনেশন একবার সেভ করো।',
    selectSubjects: 'বিষয় বেছে নাও',
    chooseCombo: 'তোমার সাবজেক্ট কম্বিনেশন বেছে নাও',
    chooseComboDesc:
      'শুধুমাত্র তোমার পড়া বিষয়গুলোতে টিক দাও। পরে যেকোনো সময় পরিবর্তনও করা যাবে।',
    languages: 'ভাষাসমূহ',
    coreElectives: 'মূল ও ঐচ্ছিক বিষয়সমূহ',
    selectAll: 'সব বিষয় বেছে নাও',
    confirmLock: (n) => `নিশ্চিত ও লক করো (${n})`,
    locked: 'কম্বিনেশন লক করা আছে',
    changeCombo: 'কম্বিনেশন বদলাও',
    unlockPrompt: (level) => `${level}-এর স্ট্রিম বা বিষয় বদলাতে কম্বিনেশন আনলক করবে?`,
    cancel: 'বাতিল',
    unlockChange: 'আনলক ও পরিবর্তন',
    selectedCount: (n) => `${n}টি নির্বাচিত`,
    semester: 'সেমিস্টার',
    mcq: 'MCQ',
    descriptive: 'বর্ণনামূলক',
  },
  solution: {
    back: 'ফিরে যান',
    takeExam: 'পরীক্ষা দাও',
    preparingTitle: 'তোমার সমাধান তৈরি হচ্ছে',
    preparingDesc: 'সরাসরি উত্তর ও ধাপে ধাপে ভয়েস ব্যাখ্যা লেখা হচ্ছে...',
    errorTitle: 'সমাধান তৈরি করা যায়নি',
    tryAgain: 'আবার চেষ্টা করো',
    goBack: 'ফিরে যান',
    savedNotice: 'পড়ার ইতিহাসে সেভ হয়েছে',
    onlySolution: 'শুধু উত্তর',
    stepByStep: 'ধাপে ধাপে',
    finalAnswer: 'চূড়ান্ত উত্তর',
    wantToHear: 'লাইন ধরে ভয়েসে ব্যাখ্যা শুনতে চাও?',
    playExplanation: 'ব্যাখ্যা শোনো',
    voiceHeading: (nativeLang) => `ধাপে ধাপে ভয়েস ব্যাখ্যা (${nativeLang})`,
    buffering: 'স্বাভাবিক ভয়েস তৈরি হচ্ছে...',
    completed: (n) => `সম্পূর্ণ · ${n} লাইন`,
    lineOf: (cur, total) => `লাইন ${cur} / ${total}`,
    pause: 'থামাও',
    play: 'চালাও',
    resume: 'আবার চালাও',
    replay: 'পুনরায় শোনো',
    showAllLines: 'সব লাইন একসাথে দেখাও',
  },
  exam: {
    back: 'ফিরে যান',
    newExamSet: 'নতুন প্রশ্নপত্র',
    examSuffix: 'পরীক্ষা',
    examDesc: '৫টি বহুনির্বাচনি প্রশ্ন (প্রতিটি ১ নম্বর) · ২টি সংক্ষিপ্ত প্রশ্ন (প্রতিটি ২ নম্বর) · মোট ৯ নম্বর',
    syllabusLabel: 'সিলেবাস',
    generatingTitle: 'নতুন প্রশ্নপত্র তৈরি হচ্ছে',
    generatingDesc: (lang) => `${lang} ভাষায় ৫টি MCQ ও ২টি SAQ তৈরি হচ্ছে...`,
    retryExam: 'আবার প্রশ্ন তৈরি করো',
    sectionA: 'বিভাগ ক — বহুনির্বাচনি প্রশ্ন (MCQ)',
    sectionB: 'বিভাগ খ — সংক্ষিপ্ত উত্তরভিত্তিক প্রশ্ন (SAQ)',
    saqPlaceholder: (lang) => `${lang} ভাষায় সংক্ষিপ্ত উত্তর লেখো...`,
    checking: 'উত্তর যাচাই হচ্ছে...',
    submitExam: 'পরীক্ষা জমা দাও',
    examResult: 'পরীক্ষার ফলাফল',
    savedNotice: 'পড়ার ইতিহাসে সেভ হয়েছে',
    answerReview: 'উত্তর পর্যালোচনা',
    yourAnswer: 'তোমার উত্তর',
    correctAnswer: 'সঠিক / আদর্শ উত্তর',
    explanation: 'ব্যাখ্যা',
    takeAnother: 'আরেকটি পরীক্ষা দাও',
    backToSubject: 'বিষয়ে ফিরে যাও',
    notAnswered: 'উত্তর দাওনি',
  },
  history: {
    title: 'পড়ার ইতিহাস',
    subtitle: 'ভয়েসসহ তোমার সব সমাধান করা প্রশ্ন ও পুরনো পরীক্ষার ফলাফল আবার দেখো।',
    solvedDoubts: (n) => `সমাধান করা প্রশ্ন (${n})`,
    examResults: (n) => `পরীক্ষার ফলাফল (${n})`,
    loading: 'ইতিহাস লোড হচ্ছে...',
    noDoubtsTitle: 'এখনো কোনো প্রশ্নোত্তর সেভ নেই',
    noDoubtsDesc: 'হোম থেকে যেকোনো বিষয় বেছে প্রথম প্রশ্নটি জিজ্ঞাসা করো।',
    open: 'খোলো',
    noExamsTitle: 'এখনো কোনো পরীক্ষা দাওনি',
    noExamsDesc: 'যেকোনো বিষয় খুলে পরীক্ষা দাও বাটনে ক্লিক করে ৫টি MCQ ও ২টি SAQ পরীক্ষা দাও।',
    answerLabel: 'উত্তর',
  },
  profile: {
    title: 'প্রোফাইল',
    subtitle: 'তোমার শ্রেণি, বিভাগ, স্কুলের নাম বা পছন্দের ভাষা পরিবর্তন করো।',
    signedInGoogle: 'Google অ্যাকাউন্টে লগইন করা আছে',
    nickname: 'নাম / ডাকনাম',
    age: 'বয়স',
    school: 'স্কুল / প্রতিষ্ঠানের নাম',
    academicLevel: 'শ্রেণি / স্তর',
    preferredLang: 'পছন্দের ভাষা',
    stream: 'বিভাগ',
    changeStream: 'বিভাগ ও বিষয় বদলাও',
    saveChanges: 'পরিবর্তন সেভ করো',
    saving: 'সেভ হচ্ছে...',
    saved: 'প্রোফাইল সেভ হয়েছে',
    signOut: 'লগ আউট',
    signOutDesc: 'তোমার প্রোফাইল, প্রশ্নোত্তর ও পরীক্ষার ফলাফল Google অ্যাকাউন্টে নিরাপদে সেভ থাকবে।',
    logout: 'লগ আউট',
  },
  chatExtras: {
    englishLockedNote: 'English বিষয়ের উত্তর ও ভয়েস ব্যাখ্যা সবসময় ইংরেজিতেই থাকবে।',
    englishLockedPlaceholder: 'English গল্প, কবিতা, ব্যাকরণ বা রচনা নিয়ে যেকোনো প্রশ্ন লেখো...',
    englishLockedVoice: 'English বিষয়ের ভয়েস ব্যাখ্যা সবসময় ইংরেজিতেই চলবে।',
    mapPracticeBannerTitle: 'মানচিত্র চিহ্নিতকরণ (ভিডিও, প্র্যাকটিস ও ১০ নম্বরের পরীক্ষা)',
    mapPracticeBannerDesc: 'আগে ভয়েসসহ ভিডিও দেখে কোন জিনিসের জন্য কোন চিহ্ন লাগে তা শেখো, তারপর ম্যাপে প্র্যাকটিস করো।',
    openMapPointing: 'মানচিত্র চিহ্নিতকরণ খোলো',
  },
  map: {
    title: 'মানচিত্র চিহ্নিতকরণ (Map Pointing)',
    subtitle: 'প্রথমে বেছে নাও তুমি কী করতে চাও: ভয়েসসহ প্রতীক শেখার ভিডিও, প্র্যাকটিস মোড, নাকি ১০ নম্বরের পরীক্ষা।',
    chooseModeTitle: 'তুমি কোনটি করতে চাও তা বেছে নাও',
    chooseModeDesc: 'প্রথমে ভয়েসসহ ভিডিও দেখে শেখো কোন জিনিসের জন্য কোন চিহ্ন ব্যবহার করতে হয়, তারপর ম্যাপে প্র্যাকটিস করো।',
    changeMode: 'অন্য মোড বেছে নাও',
    geoLabel: 'ভূগোল',
    histLabel: 'ইতিহাস',
    mode1Title: '১. ভিডিও ও প্রতীক ধারণা',
    mode1Desc: 'ভয়েসসহ অ্যানিমেটেড ভিডিও দেখে শেখো পর্বত, নদী, মালভূমি, অরণ্য, বন্দর, শহর ও ঐতিহাসিক স্থানের জন্য কোন চিহ্ন দরকার।',
    mode1Cta: 'ভিডিও দেখো ও শেখো',
    mode2Title: '২. প্র্যাকটিস মোড',
    mode2Desc: 'সাদা রেখা-মানচিত্রে নিজে চিহ্ন বসিয়ে অনুশীলন করো, ভুল হলে সাথে সাথে ব্যাখ্যা ও সঠিক অবস্থান দেখাবে।',
    mode2Cta: 'প্র্যাকটিস শুরু করো',
    mode3Title: '৩. ১০ নম্বরের পরীক্ষা',
    mode3Desc: 'প্রতিবার নতুন র‍্যান্ডম ১০টি প্রশ্ন (প্রতিটি ১ নম্বর)। জমা দিলে সবুজ/লাল উত্তর-মানচিত্র ও মোট নম্বর দেখাবে।',
    mode3Cta: 'পরীক্ষা শুরু করো',
    startPracticeNow: 'এবার ম্যাপে প্র্যাকটিস করো →',
  },
};

const HI_STRINGS: AppStrings = {
  nav: {
    home: 'होम',
    maps: 'मानचित्र अंकन',
    mapsShort: 'मानचित्र',
    history: 'पढ़ाई का इतिहास',
    historyShort: 'इतिहास',
    profile: 'प्रोफ़ाइल',
    admin: 'एडमिन पैनल',
    adminShort: 'एडमिन',
    back: 'वापस',
  },
  home: {
    welcome: (name) => `स्वागत है, ${name}`,
    heroDesc:
      'कोई भी विषय चुनें और वॉइस व्याख्या के साथ चरण-दर-चरण उत्तर जानें, या नया अभ्यास टेस्ट दें।',
    openTrack: (level) => `${level} खोलें`,
    viewHistory: 'इतिहास देखें',
    browseHeading: 'कक्षा और परीक्षा के अनुसार चुनें',
    browseDesc: 'स्कूल कक्षाओं, स्ट्रीम विषयों, JEE और NEET के बीच आसानी से बदलें।',
    class5to10Title: 'कक्षा 5 से 10 (माध्यमिक)',
    class5to10Sub: 'WBBSE पाठ्यक्रम · पाठ और व्याकरण',
    class5to10Desc: 'बंगाली, अंग्रेज़ी, गणित, भौतिक विज्ञान, जीव विज्ञान, इतिहास और भूगोल (मानचित्र सहित)।',
    explore: 'खोलें',
    class1112Title: 'कक्षा 11 और 12',
    class1112Sub: 'WBCHSE सेमेस्टर 1–4 · विषय संयोजन',
    class1112Desc: 'साइंस, बायो साइंस, कॉमर्स या आर्ट्स चुनें और अपने विषय लॉक करें।',
    class11Sub: 'आर्ट्स · साइंस · बायो साइंस · कॉमर्स',
    class12Sub: 'बोर्ड परीक्षा की तैयारी और विषय संयोजन',
    class1112Footer: 'चरण-दर-चरण हल और हर बार नए 7 प्रश्नों का मॉक टेस्ट।',
    jeeTitle: 'JEE तैयारी',
    jeeSub: 'इंजीनियरिंग प्रवेश · 3 विषय',
    jeeDesc: 'भौतिकी, रसायन और गणित की स्पष्ट व्याख्या और अभ्यास परीक्षाएँ।',
    openJee: 'JEE विषय खोलें',
    neetTitle: 'NEET तैयारी',
    neetSub: 'मेडिकल प्रवेश · 3 विषय',
    neetDesc: 'भौतिकी, रसायन और जीव विज्ञान के आसान समाधान और तेज़ दोहराव।',
    openNeet: 'NEET विषय खोलें',
    mapCardEyebrow: 'भूगोल और इतिहास · कक्षा 5–12',
    mapCardTitle: 'मानचित्र अंकन (Map Pointing)',
    mapCardDesc: 'पहले वॉइस वीडियो देखकर प्रतीक सीखें, फिर खाली मानचित्र पर अभ्यास और 10 अंकों की परीक्षा दें।',
    openMaps: 'मानचित्र खोलें',
  },
  subjects: {
    yourSubjects: 'आपके विषय',
    subtitle: 'सिलेबस देखने और वॉइस व्याख्या के साथ प्रश्न पूछने के लिए कोई विषय चुनें।',
    askDoubt: 'प्रश्न पूछें',
    takeExam: 'परीक्षा दें',
    mapPointing: 'मानचित्र अंकन',
    chooseCategory: 'अपना वर्ग चुनें',
    chooseCategoryDesc: 'पहले अपनी स्ट्रीम चुनें, फिर अपने विषयों को एक बार लॉक करें।',
    selectSubjects: 'विषय चुनें',
    chooseCombo: 'अपना विषय संयोजन चुनें',
    chooseComboDesc: 'केवल वही विषय चुनें जो आप पढ़ रहे हैं। आप इसे बाद में भी बदल सकते हैं।',
    languages: 'भाषाएँ',
    coreElectives: 'मुख्य और वैकल्पिक विषय',
    selectAll: 'सभी विषय चुनें',
    confirmLock: (n) => `पुष्टि करें और लॉक करें (${n})`,
    locked: 'संयोजन लॉक है',
    changeCombo: 'संयोजन बदलें',
    unlockPrompt: (level) => `${level} के विषय बदलने के लिए अनलॉक करें?`,
    cancel: 'रद्द करें',
    unlockChange: 'अनलॉक और बदलें',
    selectedCount: (n) => `${n} चयनित`,
    semester: 'सेमेस्टर',
    mcq: 'MCQ',
    descriptive: 'वर्णनात्मक',
  },
  solution: {
    back: 'वापस',
    takeExam: 'परीक्षा दें',
    preparingTitle: 'आपका समाधान तैयार हो रहा है',
    preparingDesc: 'सीधा उत्तर और चरण-दर-चरण वॉइस व्याख्या लिखी जा रही है...',
    errorTitle: 'समाधान नहीं बन सका',
    tryAgain: 'फिर से प्रयास करें',
    goBack: 'वापस जाएं',
    savedNotice: 'इतिहास में सहेजा गया',
    onlySolution: 'केवल उत्तर',
    stepByStep: 'चरण-दर-चरण',
    finalAnswer: 'अंतिम उत्तर',
    wantToHear: 'क्या आप लाइन-दर-लाइन वॉइस व्याख्या सुनना चाहते हैं?',
    playExplanation: 'व्याख्या सुनें',
    voiceHeading: (nativeLang) => `चरण-दर-चरण वॉइस व्याख्या (${nativeLang})`,
    buffering: 'आवाज़ तैयार हो रही है...',
    completed: (n) => `पूर्ण · ${n} पंक्तियाँ`,
    lineOf: (cur, total) => `पंक्ति ${cur} / ${total}`,
    pause: 'रोकें',
    play: 'चलाएं',
    resume: 'फिर चलाएं',
    replay: 'दोबारा सुनें',
    showAllLines: 'सभी पंक्तियाँ एक साथ दिखाएं',
  },
  exam: {
    back: 'वापस',
    newExamSet: 'नया प्रश्नपत्र',
    examSuffix: 'परीक्षा',
    examDesc: '5 बहुविकल्पीय प्रश्न (1 अंक) · 2 संक्षिप्त प्रश्न (2 अंक) · कुल 9 अंक',
    syllabusLabel: 'पाठ्यक्रम',
    generatingTitle: 'नए परीक्षा प्रश्न बन रहे हैं',
    generatingDesc: (lang) => `${lang} में 5 MCQ और 2 SAQ तैयार हो रहे हैं...`,
    retryExam: 'फिर से बनाएं',
    sectionA: 'खंड क — बहुविकल्पीय प्रश्न (MCQ)',
    sectionB: 'खंड ख — संक्षिप्त उत्तर प्रश्न (SAQ)',
    saqPlaceholder: (lang) => `${lang} में अपना उत्तर लिखें...`,
    checking: 'उत्तर जांचे जा रहे हैं...',
    submitExam: 'परीक्षा जमा करें',
    examResult: 'परीक्षा परिणाम',
    savedNotice: 'इतिहास में सहेजा गया',
    answerReview: 'उत्तर समीक्षा',
    yourAnswer: 'आपका उत्तर',
    correctAnswer: 'सही / आदर्श उत्तर',
    explanation: 'व्याख्या',
    takeAnother: 'दूसरी परीक्षा दें',
    backToSubject: 'विषय पर वापस',
    notAnswered: 'उत्तर नहीं दिया',
  },
  history: {
    title: 'पढ़ाई का इतिहास',
    subtitle: 'अपने सभी हल किए गए प्रश्न और पिछले परीक्षा परिणाम देखें।',
    solvedDoubts: (n) => `हल किए गए प्रश्न (${n})`,
    examResults: (n) => `परीक्षा परिणाम (${n})`,
    loading: 'इतिहास लोड हो रहा है...',
    noDoubtsTitle: 'अभी कोई प्रश्न सहेजा नहीं गया',
    noDoubtsDesc: 'होम से कोई विषय चुनें और अपना पहला प्रश्न पूछें।',
    open: 'खोलें',
    noExamsTitle: 'अभी कोई परीक्षा नहीं दी गई',
    noExamsDesc: 'किसी विषय को खोलें और परीक्षा दें दबाएं।',
    answerLabel: 'उत्तर',
  },
  profile: {
    title: 'प्रोफ़ाइल',
    subtitle: 'अपनी कक्षा, स्ट्रीम, स्कूल या पसंदीदा भाषा बदलें।',
    signedInGoogle: 'Google से लॉग इन',
    nickname: 'उपनाम',
    age: 'आयु',
    school: 'स्कूल / संस्थान का नाम',
    academicLevel: 'कक्षा / स्तर',
    preferredLang: 'पसंदीदा भाषा',
    stream: 'स्ट्रीम',
    changeStream: 'स्ट्रीम और विषय बदलें',
    saveChanges: 'बदलाव सहेजें',
    saving: 'सहेजा जा रहा है...',
    saved: 'प्रोफ़ाइल सहेजी गई',
    signOut: 'लॉग आउट',
    signOutDesc: 'आपकी प्रोफ़ाइल और परिणाम Google खाते में सुरक्षित रहते हैं।',
    logout: 'लॉग आउट',
  },
  chatExtras: {
    englishLockedNote: 'English विषय के उत्तर और आवाज़ हमेशा अंग्रेज़ी में ही रहते हैं।',
    englishLockedPlaceholder: 'English पाठ, कविता या व्याकरण से जुड़ा प्रश्न पूछें...',
    englishLockedVoice: 'English विषय की वॉइस व्याख्या हमेशा अंग्रेज़ी में होगी।',
    mapPracticeBannerTitle: 'मानचित्र अंकन (वीडियो, अभ्यास और 10 अंकों की परीक्षा)',
    mapPracticeBannerDesc: 'पहले वॉइस वीडियो देखकर प्रतीक सीखें, फिर खाली मानचित्र पर अभ्यास करें।',
    openMapPointing: 'मानचित्र अंकन खोलें',
  },
  map: {
    title: 'मानचित्र अंकन (Map Pointing)',
    subtitle: 'पहले चुनें कि आप क्या करना चाहते हैं: वॉइस वीडियो, अभ्यास या 10 अंकों की परीक्षा।',
    chooseModeTitle: 'विकल्प चुनें',
    chooseModeDesc: 'पहले वॉइस वीडियो देखकर प्रतीक सीखें, फिर खाली मानचित्र पर अभ्यास करें।',
    changeMode: 'अन्य विकल्प चुनें',
    geoLabel: 'भूगोल',
    histLabel: 'इतिहास',
    mode1Title: '1. वीडियो और प्रतीक पाठ',
    mode1Desc: 'वॉइस के साथ सीखें कि पर्वत, नदी, पठार, वन, बंदरगाह और ऐतिहासिक स्थान के लिए कौन सा चिह्न चाहिए।',
    mode1Cta: 'वीडियो देखें',
    mode2Title: '2. अभ्यास मोड',
    mode2Desc: 'खाली मानचित्र पर अभ्यास करें और गलती होने पर तुरंत सही व्याख्या देखें।',
    mode2Cta: 'अभ्यास शुरू करें',
    mode3Title: '3. 10 अंकों की परीक्षा',
    mode3Desc: '10 यादृच्छिक प्रश्न (1 अंक प्रत्येक)। जमा करने पर हरा/लाल उत्तर मानचित्र दिखेगा।',
    mode3Cta: 'परीक्षा शुरू करें',
    startPracticeNow: 'अब मानचित्र पर अभ्यास करें →',
  },
};

export function getAppStrings(langCode: string): AppStrings {
  if (langCode === 'bn') return BN_STRINGS;
  if (langCode === 'hi') return HI_STRINGS;
  return EN_STRINGS;
}

const BN_CATEGORIES: Record<string, string> = {
  '1st Language': 'প্রথম ভাষা',
  '2nd Language': 'দ্বিতীয় ভাষা',
  '3rd Language': 'তৃতীয় ভাষা',
  Core: 'মূল বিষয়',
  Elective: 'ঐচ্ছিক বিষয়',
  Science: 'বিজ্ঞান',
  'Social Science': 'সমাজ বিজ্ঞান',
  Language: 'ভাষা',
  'JEE Core': 'JEE মূল বিষয়',
  'NEET Core': 'NEET মূল বিষয়',
};

const HI_CATEGORIES: Record<string, string> = {
  '1st Language': 'प्रथम भाषा',
  '2nd Language': 'द्वितीय भाषा',
  '3rd Language': 'तृतीय भाषा',
  Core: 'मुख्य विषय',
  Elective: 'वैकल्पिक विषय',
  Science: 'विज्ञान',
  'Social Science': 'सामाजिक विज्ञान',
  Language: 'भाषा',
  'JEE Core': 'JEE मुख्य',
  'NEET Core': 'NEET मुख्य',
};

export function getLocalizedCategory(category: string, langCode: string): string {
  if (langCode === 'bn') return BN_CATEGORIES[category] || category;
  if (langCode === 'hi') return HI_CATEGORIES[category] || category;
  return category;
}

const BN_SUBJECT_SUBTITLES: Record<string, string> = {
  Physics: 'সূত্র, প্রমাণ ও গাণিতিক সমস্যা সমাধান',
  Chemistry: 'ভৌত, জৈব ও অজৈব রসায়নের সহজ ব্যাখ্যা',
  Mathematics: 'বীজগণিত, জ্যামিতি, ত্রিকোণমিতি ও কলনবিদ্যা',
  'Physical Science': 'ভৌত বিজ্ঞান ও পরিবেশ — বল, তাপ, আলো, তড়িৎ ও রসায়ন',
  'Life Science': 'জীবন বিজ্ঞান ও পরিবেশ — কোষ, বংশগতি, বিবর্তন ও পরিবেশ',
  Science: 'পরিবেশ ও বিজ্ঞান — পদার্থ, জীবজগৎ ও শক্তি',
  Biology: 'উদ্ভিদবিদ্যা, মানব শারীরবিদ্যা, জিনতত্ত্ব ও পরিবেশ',
  'Biological Science': 'কোষবিদ্যা, জিনতত্ত্ব, উদ্ভিদ ও মানব শারীরবিদ্যা',
  History: 'ইতিহাস — মানচিত্র চিহ্নিতকরণসহ অধ্যায়ভিত্তিক প্রশ্নোত্তর',
  Geography: 'ভূগোল — মানচিত্র চিহ্নিতকরণসহ অধ্যায়ভিত্তিক প্রশ্নোত্তর',
  'Environmental Studies': 'আমাদের পরিবেশ — বিজ্ঞান, ভূগোল ও পরিবেশ',
  'Political Science': 'রাষ্ট্রবিজ্ঞান — সংবিধান ও শাসনব্যবস্থা',
  Philosophy: 'দর্শন — যুক্তিবিদ্যা, নীতিবিদ্যা ও ভারতীয় দর্শন',
  Education: 'শিক্ষাবিজ্ঞান — শিখন ও মনোবিদ্যা',
  Sociology: 'সমাজবিদ্যা — সমাজ ও সংস্কৃতি',
  Economics: 'অর্থনীতি — বাজার, উৎপাদন ও জাতীয় আয়',
  Psychology: 'মনোবিজ্ঞান — আচরণ, স্মৃতি ও ব্যক্তিত্ব',
  Nutrition: 'পুষ্টিবিজ্ঞান — বিপাক, খাদ্য ও স্বাস্থ্য',
  Sanskrit: 'সংস্কৃত — গদ্য, পদ্য ও ব্যাকরণ',
  'Computer Science': 'কম্পিউটার বিজ্ঞান — প্রোগ্রামিং, লজিক ও ডেটাবেস',
  Statistics: 'পরিসংখ্যান — সম্ভাবনা ও বিশ্লেষণ',
  Accountancy: 'হিসাবশাস্ত্র — খতিয়ান, ব্যালেন্স শিট ও অংশীদারি হিসাব',
  'Business Studies': 'কারবারী বিদ্যা — ব্যবস্থাপনা, বিপণন ও অর্থায়ন',
  'Costing & Taxation': 'ব্যয় ও করবিধি — কস্ট শিট ও আয়কর',
  'Commercial Law': 'বাণিজ্যিক আইন — চুক্তি ও অডিটিং',
  'Applied Mathematics': 'ফলিত গণিত — আর্থিক গণিত ও পরিসংখ্যান',
  'Modern Computer Application': 'কম্পিউটার অ্যাপ্লিকেশন — অফিস, ডেটাবেস ও নেটওয়ার্ক',
  Biotechnology: 'জৈবপ্রযুক্তি — অণুজীব ও জিনতত্ত্ব',
  'Home Management': 'গৃহ ব্যবস্থাপনা ও খাদ্য বিজ্ঞান',
};

const HI_SUBJECT_SUBTITLES: Record<string, string> = {
  Physics: 'नियम, व्युत्पत्ति और संख्यात्मक प्रश्न हल',
  Chemistry: 'भौतिक, कार्बनिक और अकार्बनिक रसायन',
  Mathematics: 'बीजगणित, ज्यामिति, त्रिकोणमिति और कलन',
  'Physical Science': 'बल, ऊष्मा, प्रकाश, विद्युत और रसायन',
  'Life Science': 'कोशिका, आनुवंशिकी, विकास और पारिस्थितिकी',
  Science: 'पदार्थ, सजीव जगत और ऊर्जा',
  Biology: 'वनस्पति, मानव शरीर क्रिया विज्ञान और आनुवंशिकी',
  'Biological Science': 'कोशिका, आनुवंशिकी और मानव शरीर विज्ञान',
  History: 'इतिहास — मानचित्र अंकन सहित अध्यायवार प्रश्नोत्तर',
  Geography: 'भूगोल — मानचित्र अंकन सहित अध्यायवार प्रश्नोত্তর',
};

export function getLocalizedSubjectSubtitle(
  subjectName: string,
  fallbackSubtitle: string,
  langCode: string,
): string {
  // Keep Bengali & English subject subtitles strictly locked
  if (subjectName.includes('বাংলা') || subjectName === 'English') {
    return fallbackSubtitle;
  }
  if (langCode === 'bn' && BN_SUBJECT_SUBTITLES[subjectName]) {
    return BN_SUBJECT_SUBTITLES[subjectName];
  }
  if (langCode === 'hi' && HI_SUBJECT_SUBTITLES[subjectName]) {
    return HI_SUBJECT_SUBTITLES[subjectName];
  }
  return fallbackSubtitle;
}

export function getLocalizedSamplePrompts(
  subject: string,
  defaultPrompts: string[],
  langCode: string,
): string[] {
  const s = subject.toLowerCase();
  // Lock Bengali & English subjects
  if (s.includes('bengali') || s.includes('bangla') || s.includes('বাংলা')) return defaultPrompts;
  if (s === 'english' || s.startsWith('english ') || s.includes('(english)')) return defaultPrompts;

  if (langCode === 'bn') {
    if (s.includes('math')) {
      return ['2x + 5 = 17 সমীকরণটি ধাপে ধাপে সমাধান করো।', 'পিথাগোরাসের উপপাদ্য একটি সহজ উদাহরণসহ বোঝাও।'];
    }
    if (s.includes('phys')) {
      return ['নিউটনের দ্বিতীয় গতিসূত্র বাস্তব উদাহরণসহ সহজ বাংলায় বোঝাও।', 'বয়েল ও চার্লসের সূত্র গাণিতিক রূপসহ লেখো।'];
    }
    if (s.includes('chem')) {
      return ['Fe + H2O → Fe3O4 + H2 সমীকরণটি সমতা বিধান করো।', 'আয়নীয় ও সমযোজী বন্ধনের পার্থক্য লেখো।'];
    }
    if (s.includes('life') || s.includes('bio') || s.includes('nutrit')) {
      return ['সালোকসংশ্লেষ প্রক্রিয়ায় কীভাবে গ্লুকোজ তৈরি হয়?', 'কোষে মাইটোকন্ড্রিয়ার গঠন ও কাজ বর্ণনা করো।'];
    }
    if (s.includes('hist')) {
      return ['শিল্প বিপ্লবের প্রধান কারণগুলো কী কী?', 'ফরাসি বিপ্লবের মূল ফলাফল সংক্ষেপে লেখো।'];
    }
    if (s.includes('geo')) {
      return ['মৌসুমী বায়ু কীভাবে সৃষ্টি হয় ও জলবায়ুকে প্রভাবিত করে?', 'নবীকরণযোগ্য ও অনবীকরণযোগ্য সম্পদের পার্থক্য লেখো।'];
    }
    return [
      `${subject} বিষয়ের একটি গুরুত্বপূর্ণ মূল ধারণা সহজ বাংলায় বোঝাও।`,
      `${subject} থেকে পরীক্ষার উপযোগী একটি প্রশ্ন ও উত্তর দাও।`,
    ];
  }

  if (langCode === 'hi') {
    if (s.includes('phys')) {
      return ['न्यूटन के गति के द्वितीय नियम को उदाहरण सहित समझाओ।', 'बॉयल्स और चार्ल्स का नियम समीकरण सहित लिखो।'];
    }
    if (s.includes('chem')) {
      return ['Fe + H2O → Fe3O4 + H2 समीकरण को संतुलित करो।', 'आयनिक और सहसंयोजक बंध में अंतर बताओ।'];
    }
    return [
      `${subject} की एक मुख्य अवधारणा सरल हिन्दी में समझाओ।`,
      `${subject} से परीक्षा के लिए एक महत्वपूर्ण प्रश्न और उत्तर दो।`,
    ];
  }

  return defaultPrompts;
}
