import { AcademicLevel } from '../types';
import { isBengaliSubject } from './curriculum';
import type { SubjectSyllabus } from './syllabus';

const JEE_PHYSICS_SECTIONS = [
  {
    title: 'Core Physics Units (Paper 1)',
    items: [
      'Physics and Measurement',
      'Kinematics',
      'Laws of Motion',
      'Work-Energy-Power',
      'Rotational Motion',
      'Gravitation',
      'Properties of Solids & Liquids',
      'Thermodynamics',
      'Kinetic Theory of Gases',
      'Oscillations & Waves',
      'Electrostatics',
      'Current Electricity',
      'Magnetic Effects of Current & Magnetism',
      'Electromagnetic Induction & AC',
      'Electromagnetic Waves',
      'Optics',
      'Dual Nature of Matter',
      'Atoms & Nuclei',
      'Electronic Devices',
      'Experimental Skills',
    ],
  },
];

const JEE_CHEMISTRY_SECTIONS = [
  {
    title: 'Physical Chemistry',
    items: [
      'Basic Concepts',
      'Atomic Structure',
      'Chemical Bonding',
      'Thermodynamics',
      'Solutions',
      'Equilibrium',
      'Redox & Electrochemistry',
      'Chemical Kinetics',
    ],
  },
  {
    title: 'Inorganic Chemistry',
    items: [
      'Classification of Elements & Periodicity',
      'p-Block Elements',
      'd- and f-Block Elements',
      'Coordination Compounds',
    ],
  },
  {
    title: 'Organic Chemistry',
    items: [
      'Purification & Characterisation',
      'Basic Principles',
      'Hydrocarbons',
      'Halogens',
      'Oxygen-containing Compounds',
      'Nitrogen-containing Compounds',
      'Biomolecules',
      'Practical Chemistry',
    ],
  },
];

const JEE_MATH_SECTIONS = [
  {
    title: 'Mathematics Units (Paper 1)',
    items: [
      'Sets, Relations & Functions',
      'Complex Numbers & Quadratic Equations',
      'Matrices & Determinants',
      'Permutations & Combinations',
      'Binomial Theorem',
      'Sequence & Series',
      'Limit, Continuity & Differentiability',
      'Integral Calculus',
      'Differential Equations',
      'Coordinate Geometry',
      '3D Geometry',
      'Vector Algebra',
      'Statistics & Probability',
      'Trigonometry',
    ],
  },
];

const NEET_BIOLOGY_SECTIONS = [
  {
    title: 'Class 11 Units (Botany + Zoology)',
    items: [
      'Diversity in Living World',
      'Structural Organisation in Animals and Plants',
      'Cell Structure and Function',
      'Plant Physiology',
      'Human Physiology',
    ],
  },
  {
    title: 'Class 12 Units (Botany + Zoology)',
    items: [
      'Reproduction',
      'Genetics and Evolution',
      'Biology and Human Welfare',
      'Biotechnology and Its Applications',
      'Ecology and Environment',
    ],
  },
];

// Class 5 (WBBSE)
const CLASS_5_SYLLABUS: Record<string, SubjectSyllabus> = {
  bengali: {
    heading: 'পঞ্চম শ্রেণি: বাংলা (পাতাবাহার ও ভাষা পাঠ)',
    formatLabel: 'WBBSE সিলেবাস · প্রথম ভাষা',
    sections: [
      {
        title: 'গল্প, কবিতা ও পাঠ্য',
        items: [
          'গল্পবুড়ো',
          'বুনো হাঁস',
          'দারোগাবাবু এবং হাবু',
          'এতোয়া মুন্ডার কাহিনি',
          'পাখির কাছে ফুলের কাছে',
          'বিমলার অভিমান',
          'ছেলেবেলা',
          'লিমেরিক',
          'ঝড়',
          'মধু আনতে বাঘের মুখে',
          'মায়াতরু',
          'ফণীমনসা ও বনের পরি',
          'বোকা কুমিরের কথা',
          'মাস্টারদা',
          'তালনবমী',
          'বৃষ্টি পড়ে টাপুর টুপুর',
          'বোম্বাগড়ের রাজা',
        ],
      },
      {
        title: 'ভাষা পাঠ',
        items: ['ব্যাকরণ ও নির্মিতি'],
      },
    ],
  },
  english: {
    heading: 'Class 5: English (Butterfly)',
    formatLabel: 'WBBSE Syllabus · 2nd Language',
    sections: [
      {
        title: 'Lessons',
        items: [
          'Revision Lesson',
          'Gandhi the Mahatma',
          'A Feat on Feet',
          "Phulmani's India",
          'Memory in Marble',
          'My School Days',
          'The Clever Monkey',
          'The Rebel Poet',
          'Buildings to Remember',
          "The Bird's Eye",
          'A Great Social Reformer',
          'The Finishing Point',
          'Beyond Barriers',
        ],
      },
    ],
  },
  math: {
    heading: 'পঞ্চম শ্রেণি: গণিত (আমার গণিত)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'আগের পড়া মনে করি',
          'বড় সংখ্যার ধারণা',
          'ভগ্নাংশ',
          'দশমিক ভগ্নাংশ',
          'ল.সা.গু ও গ.সা.গু',
          'জ্যামিতিক আকার ও কোণ',
          'সময় ও পরিমাপ',
          'ক্ষেত্রফল ও পরিসীমা',
        ],
      },
    ],
  },
  evs: {
    heading: 'পঞ্চম শ্রেণি: আমাদের পরিবেশ',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'মানবদেহ',
          'ভৌত পরিবেশ (মাটি, জল, জীববৈচিত্র্য)',
          'পশ্চিমবঙ্গের সাধারণ পরিচিতি',
          'পরিবেশ ও সম্পদ',
          'পরিবেশ ও উৎপাদন (কৃষি ও মৎস্য)',
          'পরিবেশ ও বনভূমি',
          'পরিবেশ খনিজ ও শক্তিসম্পদ',
          'পরিবেশ ও পরিবহন',
          'জনবসতি ও পরিবেশ',
          'মানবাধিকার ও মূল্যবোধ',
          'আকাশ',
        ],
      },
    ],
  },
};

// Class 6 (WBBSE)
const CLASS_6_SYLLABUS: Record<string, SubjectSyllabus> = {
  bengali: {
    heading: 'ষষ্ঠ শ্রেণি: বাংলা (সাহিত্যমেলা ও হযবরল)',
    formatLabel: 'WBBSE সিলেবাস · প্রথম ভাষা',
    sections: [
      {
        title: 'সাহিত্যমেলা',
        items: [
          'ভরদুপুরে',
          'সেনাপতি শংকর',
          'পাইন দাঁড়িয়ে আকাশে নয়ন তুলি',
          'মন-ভালো-করা',
          'পশুপাখির ভাষা',
          'ঘাসফড়িং',
          'কুমোরে-পোকার বাসাবাড়ি',
          'বাঘ',
          'বঙ্গ আমার জননী আমার',
          'শহীদ যতীন দাস',
          'হাবুর বিপদ',
          'কিশোর বিজ্ঞানী',
          'ননীদা নট আউট',
          'চিঠি',
          'মোরগ',
          'বই',
          'আশীর্বাদ',
          'এক ভূতুড়ে কাণ্ড',
          'বাঘাযতীন',
          'ফাঁকি',
          'আঁচল',
          'ধরা-পড়া',
          'হাট',
          'মাটির ঘরে দেওয়াল চিত্র',
          'পিঁপড়ে',
          'ফাঁদ',
          'দেবতাত্মা হিমালয়',
          'ভাদু',
          'নদীর তীরে একা',
          'বর্ধমানের পথে',
        ],
      },
      {
        title: 'সহায়ক পাঠ',
        items: ['হযবরল'],
      },
    ],
  },
  english: {
    heading: 'Class 6: English (Blossoms)',
    formatLabel: 'WBBSE Syllabus · 2nd Language',
    sections: [
      {
        title: 'Lessons',
        items: [
          'It All Began With Drip-Drip',
          'The Adventurous Clown',
          'The Rainbow',
          'The Shop That Never Was',
          'Land of the Pharaohs',
          'How the Little Kite Learned to Fly',
          'The Magic Fish Bone',
          'Goodbye to the Moon',
          'I Will Go With My Father A-ploughing',
          'Smart Ice Cream',
          'The Blind Boy',
          'Rip Van Winkle',
        ],
      },
    ],
  },
  math: {
    heading: 'ষষ্ঠ শ্রেণি: গণিত (গণিতপ্রভা)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পূর্বপাঠের পুনরালোচনা',
          'সাত ও আট অঙ্কের সংখ্যার ধারণা',
          'সংখ্যা বিষয়ে যুক্তিসম্মত অনুমান',
          'একশত পর্যন্ত রোমান সংখ্যা',
          'বীজগাণিতিক চলরাশির ধারণা',
          'ভগ্নাংশকে পূর্ণসংখ্যা ও ভগ্নাংশ দিয়ে গুণ ও ভাগ',
          'দশমিক ভগ্নাংশকে পূর্ণসংখ্যা ও দশমিক ভগ্নাংশ দিয়ে গুণ ও ভাগ',
          'মেট্রিক পদ্ধতি',
          'শতকরা',
          'আবৃত্ত দশমিক সংখ্যা',
          'সুষম ঘনবস্তু গঠন বিষয়ক জ্যামিতিক ধারণা',
          'তিনটি সংখ্যার গ.সা.গু ও ল.সা.গু',
          'তথ্য সাজানো ও বিচার',
          'রেখা-রেখাংশ-রশ্মি ও বিন্দু বিষয়ক বিস্তৃত ধারণা',
          'ক্ষেত্রফল ও পরিসীমা নির্ণয়',
          'নিয়ন্ত্রিত সংখ্যা ও সংখ্যারেখা সম্পর্কিত ধারণা',
          'জ্যামিতিক বাক্সের নানা উপকরণ সহযোগে বিভিন্ন জ্যামিতিক ধারণা',
          'বর্গমূল',
          'সময়ের পরিমাপ',
          'বৃত্ত বিষয়ক জ্যামিতিক ধারণা',
          'অনুপাত ও সমানুপাতের প্রাথমিক ধারণা',
          'নানা রকম ঘনবস্তু',
          'প্রতিসাম্য',
          'নানা দিক থেকে ঘনবস্তু দেখা',
          'মজার অঙ্ক',
          'সুষম ঘনবস্তুর খোলা আকার',
          'ভগ্নাংশ-দশমিক ভগ্নাংশ-শতকরা ও অনুপাতের তুল্যতা',
        ],
      },
    ],
  },
  science: {
    heading: 'ষষ্ঠ শ্রেণি: পরিবেশ ও বিজ্ঞান',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পরিবেশ ও জীবজগতের পারস্পরিক নির্ভরতা',
          'আমাদের চারপাশের ঘটনাসমূহ',
          'মৌলিক যৌগিক ও মিশ্র পদার্থ',
          'শিলা ও খনিজ পদার্থ',
          'মাপজোক বা পরিমাপ',
          'বল ও শক্তির প্রাথমিক ধারণা',
          'তরল ও গ্যাসীয় পদার্থের স্থিতি ও গতি',
          'মানুষের শরীর',
          'সাধারণ যন্ত্রসমূহ',
          'জীববৈচিত্র্য ও তার শ্রেণিবিভাগ',
          'কতকগুলি বিশেষ প্রাণীর বাসস্থান ও আচার-আচরণ',
          'বর্জ্য পদার্থ',
        ],
      },
    ],
  },
  history: {
    heading: 'ষষ্ঠ শ্রেণি: ইতিহাস (অতীত ও ঐতিহ্য)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'ইতিহাসের ধারণা',
          'ভারতীয় উপমহাদেশের আদি মানুষ',
          'ভারতীয় উপমহাদেশের প্রাচীন ইতিহাসের ধারা (হরপ্পা সভ্যতা)',
          'বৈদিক সভ্যতা',
          'খ্রিস্টপূর্ব ষষ্ঠ শতকের ভারতীয় উপমহাদেশ',
          'সাম্রাজ্য বিস্তার ও শাসন (মৌর্য ও গুপ্ত আমল)',
          'অর্থনীতি ও জীবনযাত্রা',
          'প্রাচীন ভারতীয় উপমহাদেশের সংস্কৃতি চর্চা',
          'ভারত ও সমকালীন বহির্বিশ্ব',
        ],
      },
    ],
  },
  geography: {
    heading: 'ষষ্ঠ শ্রেণি: ভূগোল (আমাদের পৃথিবী)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'আকাশ ভরা সূর্য তারা',
          'পৃথিবী কি গোল',
          'তুমি কোথায় আছ',
          'পৃথিবীর আবর্তন',
          'জল-স্থল-বাতাস',
          'বরফে ঢাকা মহাদেশ',
          'আবহাওয়া ও জলবায়ু',
          'বায়ুদূষণ',
          'শব্দদূষণ',
          'আমাদের দেশ ভারত',
          'মানচিত্র',
        ],
      },
    ],
  },
};

// Class 7 (WBBSE)
const CLASS_7_SYLLABUS: Record<string, SubjectSyllabus> = {
  bengali: {
    heading: 'সপ্তম শ্রেণি: বাংলা (সাহিত্যমেলা ও মাকু)',
    formatLabel: 'WBBSE সিলেবাস · প্রথম ভাষা',
    sections: [
      {
        title: 'সাহিত্যমেলা',
        items: [
          'ছন্দের জাদুকর',
          'পাগলা গণেশ',
          'বঙ্গভূমির প্রতি',
          'একুশের কবিতা',
          'আত্মকথা',
          'আঁকা লেখা',
          'খোকনের প্রথম ছবি',
          'কুতুব মিনারের কথা',
          'চিরদিনের',
          'ভানুসিংহের পত্রাবলী',
          'ভারততীর্থ',
          'স্বাধীনতা সংগ্রামে নারী',
          'রাস্তায় ক্রিকেট খেলা',
          'গায়ক তানসেন',
          'কাজী নজরুলের গান',
          'স্মৃতিচিহ্ন',
          'চিরস্থায়ী বন্দোবস্ত',
          'নোটবই',
          'মেঘ-চোর',
          'দুই তীরে',
          'দিনফুরানোর গান',
          'পটলবাবু ফিল্মস্টার',
          'দিন-রাতের খেলা',
        ],
      },
      {
        title: 'সহায়ক পাঠ',
        items: ['মাকু (সহায়ক পাঠ)'],
      },
    ],
  },
  english: {
    heading: 'Class 7: English (Blossoms)',
    formatLabel: 'WBBSE Syllabus · 2nd Language',
    sections: [
      {
        title: 'Lessons',
        items: [
          'The Book of Nature',
          'The Riddle',
          'We Are Seven',
          'The Beauty and the Beast',
          'Uncle Podger Hangs a Picture',
          'The Vagabond',
          'Mowgli Among the Wolves',
          'The Story of Proserpine',
          'J.C. Bose: A Beautiful Mind',
          'The Echoing Green',
          'The Axe',
          'My Diary',
          'Ghosts on the Verandah',
        ],
      },
    ],
  },
  math: {
    heading: 'সপ্তম শ্রেণি: গণিত (গণিতপ্রভা)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পূর্বপাঠের পুনরালোচনা',
          'অনুপাত',
          'সমানুপাত',
          'পূর্ণসংখ্যার যোগ বিয়োগ গুণ ও ভাগ',
          'সূচকের ধারণা',
          'বীজগাণিতিক প্রক্রিয়া',
          'কম্পাসের সাহায্যে নির্দিষ্ট কোণ অঙ্কন',
          'ত্রিভুজ অঙ্কন',
          'সর্বসমতার ধারণা',
          'আসন্নমান',
          'ভগ্নাংশের বর্গমূল',
          'বীজগাণিতিক সূত্রাবলি',
          'সমান্তরাল সরলরেখা ও ছেদকের ধারণা',
          'ত্রিভুজের ধর্ম',
          'সময় ও দূরত্ব',
          'দ্বিস্তম্ভ লেখ',
          'আয়তক্ষেত্র ও বর্গক্ষেত্রের ক্ষেত্রফল',
          'প্রতিসাম্য',
          'উৎপাদকে বিশ্লেষণ',
          'চতুর্ভুজের শ্রেণিবিভাগ',
          'চতুর্ভুজ অঙ্কন',
          'সমীকরণ গঠন ও সমাধান',
        ],
      },
    ],
  },
  science: {
    heading: 'সপ্তম শ্রেণি: পরিবেশ ও বিজ্ঞান',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'ভৌত পরিবেশ (তাপ, আলো, চুম্বক, তড়িৎ, পরিবেশবান্ধব শক্তি)',
          'সময় ও গতি',
          'পরমাণু অণু ও রাসায়নিক বিক্রিয়া',
          'পরিবেশ গঠনে পদার্থের ভূমিকা',
          'মানুষের খাদ্য',
          'পরিবেশের সজীব উপাদানের গঠনগত বৈচিত্র্য ও কার্যগত প্রক্রিয়া',
          'পরিবেশের সংকট উদ্ভিদ ও পরিবেশের সংরক্ষণ',
          'পরিবেশ ও জনস্বাস্থ্য',
        ],
      },
    ],
  },
  history: {
    heading: 'সপ্তম শ্রেণি: ইতিহাস (অতীত ও ঐতিহ্য)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'ইতিহাসের ধারণা',
          'ভারতের রাজনৈতিক ইতিহাসের কয়েকটি ধারা (খ্রিস্টীয় সপ্তম থেকে দ্বাদশ শতক)',
          'ভারতের সমাজ অর্থনীতি ও সংস্কৃতির কয়েকটি ধারা',
          'দিল্লি সুলতানি: তুর্কো-আফগান শাসন',
          'মুঘল সাম্রাজ্য',
          'নগর বণিক ও বাণিজ্য',
          'জীবনযাত্রা ও সংস্কৃতি (সুলতানি ও মুঘল যুগ)',
          'মুঘল সাম্রাজ্যের সংকট',
          'আজকের ভারত: সরকার গণতন্ত্র ও স্বায়ত্তশাসন',
        ],
      },
    ],
  },
  geography: {
    heading: 'সপ্তম শ্রেণি: ভূগোল (আমাদের পৃথিবী)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পৃথিবীর পরিক্রমণ',
          'ভূপৃষ্ঠের কোনো স্থানের অবস্থান নির্ণয়',
          'বায়ুচাপ',
          'ভূমিরূপ',
          'নদী',
          'শিলা ও মাটি',
          'জলদূষণ',
          'মাটিদূষণ',
          'এশিয়া মহাদেশ',
          'আফ্রিকা মহাদেশ',
          'ইউরোপ মহাদেশ',
        ],
      },
    ],
  },
};

// Class 8 (WBBSE)
const CLASS_8_SYLLABUS: Record<string, SubjectSyllabus> = {
  bengali: {
    heading: 'অষ্টম শ্রেণি: বাংলা (সাহিত্যমেলা ও পথের পাঁচালী)',
    formatLabel: 'WBBSE সিলেবাস · প্রথম ভাষা',
    sections: [
      {
        title: 'সাহিত্যমেলা',
        items: [
          'বোঝাপড়া',
          'অদ্ভুত আতিথেয়তা',
          'চন্দ্রগুপ্ত',
          'বনভোজনের ব্যাপার',
          'সবুজ জামা',
          'চিঠি',
          'পরবাসী',
          'পথচলতি',
          'একটি চড়ুই পাখি',
          'দাঁড়াও',
          'পল্লীসমাজ',
          'ছন্নছাড়া',
          'গাছের কথা',
          'হাওয়ার গান',
          'কী করে বুঝব',
          'পাড়াগাঁর দু-পহর ভালোবাসি',
          'নাটোরের কথা',
          'গড়াই নদীর তীরে',
          'জেলখানার চিঠি',
          'স্বাধীনতা',
          'আদাব',
          'শিকল-পরার গান',
          'হরিচরণ বন্দ্যোপাধ্যায়',
          'ঘুরঘুট্টিয়ার ঘটনা',
          'সুভা',
          'পরাজয়',
          'টিকিটের অ্যালবাম',
          'লোকসাহিত্য',
        ],
      },
      {
        title: 'সহায়ক পাঠ',
        items: ['পথের পাঁচালী'],
      },
    ],
  },
  english: {
    heading: 'Class 8: English (Blossoms)',
    formatLabel: 'WBBSE Syllabus · 2nd Language',
    sections: [
      {
        title: 'Lessons',
        items: [
          'The Wind Cap',
          'Clouds',
          'An April Day',
          'The Great Escape',
          'Princess September',
          'The Sea',
          "A King's Tale",
          'The Happy Prince',
          'Summer Friends',
          'Tales of Childhood',
          'Midnight Express',
          'Someone',
          'The Man Who Planted Trees',
        ],
      },
    ],
  },
  math: {
    heading: 'অষ্টম শ্রেণি: গণিত (গণিতপ্রভা)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পূর্বপাঠের পুনরালোচনা',
          'পাই চিত্র',
          'মূলদ সংখ্যার ধারণা',
          'বীজগাণিতিক সংখ্যামালার গুণ ও ভাগ',
          'ঘনফল নির্ণয়',
          'পূরক কোণ সম্পূরক কোণ ও সন্নিহিত কোণ',
          'বিপ্রতীপ কোণের ধারণা',
          'সমান্তরাল সরলরেখা ও ছেদকের ধর্ম',
          'ত্রিভুজের দুটি বাহু ও তাদের বিপরীত কোণের সম্পর্ক',
          'ত্রৈরাশিক',
          'শতকরা',
          'মিশ্রণ',
          'বীজগাণিতিক সংখ্যামালার উৎপাদকে বিশ্লেষণ',
          'বীজগাণিতিক সংখ্যামালার গ.সা.গু ও ল.সা.গু',
          'বীজগাণিতিক সংখ্যামালার সরলীকরণ',
          'ত্রিভুজের কোণ ও বাহুর মধ্যে সম্পর্কের যাচাই',
          'সময় ও কার্য',
          'লেখচিত্র',
          'সমীকরণ গঠন ও সমাধান',
          'জ্যামিতিক প্রমাণ',
          'ত্রিভুজ অঙ্কন',
          'সমান্তরাল সরলরেখা অঙ্কন',
          'প্রদত্ত সরলরেখাংশকে সমান তিন বা পাঁচ ভাগে বিভক্ত করা',
        ],
      },
    ],
  },
  science: {
    heading: 'অষ্টম শ্রেণি: পরিবেশ ও বিজ্ঞান',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'ভৌত পরিবেশ (বল ও চাপ, স্পর্শ ছাড়া ক্রিয়াশীল বল, তাপ, আলো)',
          'মৌল যৌগ ও রাসায়নিক বিক্রিয়া',
          'কয়েকটি গ্যাসের পরিচিতি',
          'কার্বন ও কার্বনঘটিত যৌগ',
          'প্রাকৃতিক ঘটনা ও তার বিশ্লেষণ',
          'কোষের গঠন',
          'অণুজীবের জগৎ',
          'মানুষের খাদ্য ও খাদ্য উৎপাদন',
          'অন্তঃক্ষরা গ্রন্থি ও বয়ঃসন্ধি',
          'জীববৈচিত্র্য পরিবেশের সংকট ও বিপন্ন প্রাণী সংরক্ষণ',
          'আমাদের চারপাশের পরিবেশ ও উদ্ভিদজগৎ',
        ],
      },
    ],
  },
  history: {
    heading: 'অষ্টম শ্রেণি: ইতিহাস (অতীত ও ঐতিহ্য)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'ইতিহাসের ধারণা',
          'আঞ্চলিক শক্তির উত্থান',
          'ঔপনিবেশিক কর্তৃত্ব প্রতিষ্ঠা',
          'ঔপনিবেশিক অর্থনীতির চরিত্র',
          'ঔপনিবেশিক শাসনের প্রতিক্রিয়া সহযোগিতা ও বিদ্রোহ (১৮৫৭-র মহাবিদ্রোহ)',
          'জাতীয়তাবাদের প্রাথমিক বিকাশ',
          'ভারতের জাতীয় আন্দোলনের আদর্শ ও বিবর্তন',
          'সাম্প্রদায়িকতা থেকে দেশভাগ',
          'ভারতীয় সংবিধান গণতন্ত্রের কাঠামো ও জনগণের অধিকার',
        ],
      },
    ],
  },
  geography: {
    heading: 'অষ্টম শ্রেণি: ভূগোল (আমাদের পৃথিবী)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পৃথিবীর অন্দরমহল',
          'অস্থিত পৃথিবী',
          'শিলা',
          'চাপবলয় ও বায়ুপ্রবাহ',
          'মেঘ-বৃষ্টি',
          'জলবায়ু অঞ্চল',
          'মানুষের কার্যাবলি ও পরিবেশের অবনমন',
          'ভারতের প্রতিবেশী দেশসমূহ ও তাদের সাথে সম্পর্ক',
          'ওশিয়ানিয়া',
        ],
      },
    ],
  },
};

// Class 9 (WBBSE)
const CLASS_9_SYLLABUS: Record<string, SubjectSyllabus> = {
  bengali: {
    heading: 'নবম শ্রেণি: বাংলা (সাহিত্য সঞ্চয়ন ও প্রফেসর শঙ্কুর ডায়েরি)',
    formatLabel: 'WBBSE সিলেবাস · প্রথম ভাষা',
    sections: [
      {
        title: 'সাহিত্য সঞ্চয়ন',
        items: [
          'কলিঙ্গদেশে ঝড়-বৃষ্টি',
          'ধীবর-বৃত্তান্ত',
          'ইলিয়াস',
          'দাম',
          'নোঙর',
          'স্বদেশপ্রেম',
          'খেয়া',
          'নব নব সৃষ্টি',
          'এই জীবন',
          'আকাশের সাতটি তারা',
          'রাধারানি',
          'চিঠি',
          'আবহমান',
          'আমরা',
          'ছুটি',
          'হিমালয় দর্শন',
          'ভাঙার গান',
          'নিরুদ্দেশ',
          'জন্মভূমি আজ',
        ],
      },
      {
        title: 'সহায়ক পাঠ (প্রফেসর শঙ্কুর ডায়েরি)',
        items: ['ব্যোমযাত্রীর ডায়েরি', 'কর্ভাস', 'স্বর্ণপর্ণী'],
      },
    ],
  },
  english: {
    heading: 'Class 9: English (Bliss)',
    formatLabel: 'WBBSE Syllabus · 2nd Language',
    sections: [
      {
        title: 'Lessons',
        items: [
          'Tales of Bhola Grandpa',
          'All About a Dog',
          'Autumn',
          'A Day in the Zoo',
          'All Summer in a Day',
          'Mild the Mist Upon the Hill',
          'Tom Loses a Tooth',
          'His First Flight',
          'The North Ship',
          'The Price of Bananas',
          'A Shipwrecked Sailor',
          'Hunting Snake',
        ],
      },
    ],
  },
  math: {
    heading: 'নবম শ্রেণি: গণিত (গণিত প্রকাশ)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'বাস্তব সংখ্যা',
          'সূচকের নিয়মাবলি',
          'লেখচিত্র',
          'স্থানাঙ্ক জ্যামিতি (দূরত্ব নির্ণয়)',
          'রৈখিক সহসমীকরণ (দুই চলবিশিষ্ট)',
          'সামান্তরিকের ধর্ম',
          'বহুপদী সংখ্যামালা',
          'উৎপাদকে বিশ্লেষণ',
          'ভেদক ও মধ্যবিন্দু সংক্রান্ত উপপাদ্য',
          'লাভ ও ক্ষতি',
          'রাশিবিজ্ঞান',
          'ক্ষেত্রফল সংক্রান্ত উপপাদ্য',
          'সম্পাদ্য (ত্রিভুজ ও সামান্তরিকের সমান ক্ষেত্রফলবিশিষ্ট চিত্র অঙ্কন)',
          'চতুর্ভুজের পরিসীমা ও ক্ষেত্রফল',
          'বৃত্তের পরিধি',
          'সমবিন্দু সংক্রান্ত উপপাদ্য',
          'বৃত্তের ক্ষেত্রফল',
          'স্থানাঙ্ক জ্যামিতি (অন্তর্বিভক্ত ও বহির্বিভক্ত, ত্রিভুজের ক্ষেত্রফল)',
          'লগারিদম',
          'সেট তত্ত্ব',
          'সম্ভাবনা তত্ত্ব',
        ],
      },
    ],
  },
  'physical-science': {
    heading: 'নবম শ্রেণি: ভৌতবিজ্ঞান',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পরিমাপ',
          'বল ও গতি',
          'পদার্থ: গঠন ও ধর্ম',
          'পরমাণুর গঠন',
          'মোলের ধারণা',
          'দ্রবণ',
          'অ্যাসিড ক্ষার ও লবণ',
          'কার্য ক্ষমতা ও শক্তি',
          'তাপ',
          'শব্দ',
        ],
      },
    ],
  },
  'life-science': {
    heading: 'নবম শ্রেণি: জীবনবিজ্ঞান',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'জীবন ও তার বৈচিত্র্য',
          'জীবন সংগঠনের স্তর',
          'জৈবনিক প্রক্রিয়া (সালোকসংশ্লেষ, খনিজ পুষ্টি, বাষ্পমোচন, সংবহন, শ্বসন, পুষ্টি, রেচন)',
          'জীববিদ্যা ও মানবকল্যাণ',
          'পরিবেশ ও তার সম্পদ',
        ],
      },
    ],
  },
  history: {
    heading: 'নবম শ্রেণি: ইতিহাস (ইতিহাস ও পরিবেশ)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'ফরাসি বিপ্লবের কয়েকটি দিক',
          'বিপ্লবী আদর্শ নেপোলিয়নীয় সাম্রাজ্য ও জাতীয়তাবাদ',
          'উনবিংশ শতকের ইউরোপ: রাজতান্ত্রিক ও জাতীয়তাবাদী ভাবধারার সংঘাত',
          'শিল্পবিপ্লব উপনিবেশবাদ ও সাম্রাজ্যবাদ',
          'বিংশ শতকের ইউরোপ',
          'দ্বিতীয় বিশ্বযুদ্ধ ও তার পরবর্তীকাল',
          'জাতিসংঘ ও সম্মিলিত জাতিপুঞ্জ',
        ],
      },
    ],
  },
  geography: {
    heading: 'নবম শ্রেণি: ভূগোল (ভূগোল ও পরিবেশ)',
    formatLabel: 'WBBSE সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'গ্রহরূপে পৃথিবী',
          'পৃথিবীর গতিসমূহ',
          'ভূপৃষ্ঠের কোনো স্থানের অবস্থান নির্ণয়',
          'ভূমিরূপ গঠনকারী প্রক্রিয়া ও পৃথিবীর বিভিন্ন ভূমিরূপ',
          'আবহবিকার',
          'দুর্যোগ ও বিপর্যয়',
          'ভারতের সম্পদ',
          'পশ্চিমবঙ্গ',
          'মানচিত্র ও স্কেল',
        ],
      },
    ],
  },
};

// Class 10 (Madhyamik — WBBSE)
const CLASS_10_SYLLABUS: Record<string, SubjectSyllabus> = {
  bengali: {
    heading: 'দশম শ্রেণি: বাংলা (সাহিত্য সঞ্চয়ন ও কোনি)',
    formatLabel: 'WBBSE মাধ্যমিক সিলেবাস · প্রথম ভাষা',
    sections: [
      {
        title: 'সাহিত্য সঞ্চয়ন',
        items: [
          'জ্ঞানচক্ষু',
          'অসুখী একজন',
          'আয় আরো বেঁধে বেঁধে থাকি',
          'আফ্রিকা',
          'হারিয়ে যাওয়া কালি কলম',
          'অভিষেক',
          'প্রলয়োল্লাস',
          'বহুরূপী',
          'সিরাজদ্দৌলা',
          'পথের দাবী',
          'অদল বদল',
          'অস্ত্রের বিরুদ্ধে গান',
          'সিন্ধুতীরে',
          'নদীর বিদ্রোহ',
          'বাংলা ভাষায় বিজ্ঞান',
        ],
      },
      {
        title: 'সহায়ক পাঠ',
        items: ['কোনি (মতি নন্দী)'],
      },
    ],
  },
  english: {
    heading: 'Class 10: English (Bliss)',
    formatLabel: 'WBBSE Madhyamik Syllabus · 2nd Language',
    sections: [
      {
        title: 'Lessons',
        items: [
          "Father's Help",
          'Fable',
          'The Passing Away of Bapu',
          'My Own True Family',
          'Our Runaway Kite',
          'Sea Fever',
          'The Cat',
          'The Snail',
        ],
      },
    ],
  },
  math: {
    heading: 'দশম শ্রেণি: গণিত (গণিত প্রকাশ)',
    formatLabel: 'WBBSE মাধ্যমিক সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'একচলবিশিষ্ট দ্বিঘাত সমীকরণ',
          'সরল সুদকষা',
          'বৃত্ত সম্পর্কিত উপপাদ্য',
          'আয়তঘন',
          'অনুপাত ও সমানুপাত',
          'চক্রবৃদ্ধি সুদ ও সমহার বৃদ্ধি বা হ্রাস',
          'বৃত্তস্থ কোণ সম্পর্কিত উপপাদ্য',
          'লম্ব বৃত্তাকার চোঙ',
          'দ্বিঘাত করণী',
          'বৃত্তস্থ চতুর্ভুজ সংক্রান্ত উপপাদ্য',
          'সম্পাদ্য (পরিবৃত্ত ও অন্তর্বৃত্ত অঙ্কন)',
          'গোলক',
          'ভেদ',
          'অংশীদারি কারবার',
          'বৃত্তের স্পর্শক সংক্রান্ত উপপাদ্য',
          'লম্ব বৃত্তাকার শঙ্কু',
          'সম্পাদ্য (বৃত্তের স্পর্শক অঙ্কন)',
          'সদৃশতা',
          'বিভিন্ন ঘনবস্তু সংক্রান্ত বাস্তব সমস্যা',
          'ত্রিকোণমিতি (কোণ পরিমাপের ধারণা, ত্রিকোণমিতিক অনুপাত ও অভেদাবলি, পূরক কোণের ত্রিকোণমিতিক অনুপাত, উচ্চতা ও দূরত্ব)',
          'সম্পাদ্য (মধ্যসমানুপাতী নির্ণয়)',
          'পিথাগোরাসের উপপাদ্য',
          'রাশিবিজ্ঞান (গড়, মধ্যমা, ওজাইভ, সংখ্যাগুরুমান)',
        ],
      },
    ],
  },
  'physical-science': {
    heading: 'দশম শ্রেণি: ভৌতবিজ্ঞান',
    formatLabel: 'WBBSE মাধ্যমিক সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'পরিবেশের জন্য ভাবনা',
          'গ্যাসের আচরণ',
          'রাসায়নিক গণনা',
          'তাপের ঘটনাসমূহ',
          'আলো',
          'চলতড়িৎ',
          'পরমাণুর নিউক্লিয়াস',
          'পদার্থের ভৌত ও রাসায়নিক ধর্মসমূহ (পর্যায় সারণি, আয়নীয় ও সমযোজী বন্ধন, তড়িৎপ্রবাহ ও রাসায়নিক বিক্রিয়া, পরীক্ষাগার ও রাসায়নিক শিল্পে অজৈব রসায়ন, ধাতুবিদ্যা, জৈব রসায়ন)',
        ],
      },
    ],
  },
  'life-science': {
    heading: 'দশম শ্রেণি: জীবনবিজ্ঞান',
    formatLabel: 'WBBSE মাধ্যমিক সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'জীবজগতে নিয়ন্ত্রণ ও সমন্বয়',
          'জীবনের প্রবহমানতা',
          'বংশগতি এবং কয়েকটি সাধারণ জিনগত রোগ',
          'অভিব্যক্তি ও অভিযোজন',
          'পরিবেশ তার সম্পদ এবং তাদের সংরক্ষণ',
        ],
      },
    ],
  },
  history: {
    heading: 'দশম শ্রেণি: ইতিহাস (ইতিহাস ও পরিবেশ)',
    formatLabel: 'WBBSE মাধ্যমিক সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'ইতিহাসের ধারণা',
          'সংস্কার: বৈশিষ্ট্য ও পর্যালোচনা',
          'প্রতিরোধ ও বিদ্রোহ: বৈশিষ্ট্য ও বিশ্লেষণ',
          'সংঘবদ্ধতার গোড়ার কথা: বৈশিষ্ট্য ও বিশ্লেষণ',
          'বিকল্প চিন্তা ও উদ্যোগ (উনিশ শতকের মধ্যভাগ থেকে বিশ শতকের প্রথম ভাগ পর্যন্ত)',
          'বিংশ শতকের ভারতে কৃষক শ্রমিক ও বামপন্থী আন্দোলন',
          'বিংশ শতকের ভারতে নারী ছাত্র ও প্রান্তিক জনগোষ্ঠীর আন্দোলন',
          'উত্তর-ঔপনিবেশিক ভারত: বিংশ শতকের দ্বিতীয় পর্ব (১৯৪৭–১৯৬৪)',
        ],
      },
    ],
  },
  geography: {
    heading: 'দশম শ্রেণি: ভূগোল (ভূগোল ও পরিবেশ)',
    formatLabel: 'WBBSE মাধ্যমিক সিলেবাস',
    sections: [
      {
        title: 'অধ্যায়সমূহ',
        items: [
          'বহির্জাত প্রক্রিয়া ও তাদের দ্বারা সৃষ্ট ভূমিরূপ',
          'বায়ুমণ্ডল',
          'বারিমণ্ডল',
          'বর্জ্য ব্যবস্থাপনা',
          'ভারত (প্রাকৃতিক পরিবেশ ও অর্থনৈতিক পরিবেশ)',
          'উপগ্রহ চিত্র ও ভূবৈচিত্র্যসূচক মানচিত্র',
        ],
      },
    ],
  },
};

function normalizeSubjectKey(subject: string): string {
  if (isBengaliSubject(subject)) return 'bengali';
  const s = (subject || '').toLowerCase();
  if (s.includes('english')) return 'english';
  if (s.includes('physical science')) return 'physical-science';
  if (s.includes('life science')) return 'life-science';
  if (s.includes('environmental')) return 'evs';
  if (s.includes('math')) return 'math';
  if (s.includes('physics')) return 'physics';
  if (s.includes('chemistry')) return 'chemistry';
  if (s.includes('biology')) return 'biology';
  if (s.includes('science')) return 'science';
  if (s.includes('history')) return 'history';
  if (s.includes('geography')) return 'geography';
  return s.trim();
}

export function getTrackSubjectSyllabus(
  level: AcademicLevel,
  subject: string,
): SubjectSyllabus | null {
  const key = normalizeSubjectKey(subject);

  if (level === 'JEE') {
    if (key === 'physics') {
      return {
        heading: 'JEE Main (Paper 1): Physics',
        formatLabel: 'NTA JEE Main Syllabus',
        sections: JEE_PHYSICS_SECTIONS,
      };
    }
    if (key === 'chemistry') {
      return {
        heading: 'JEE Main (Paper 1): Chemistry',
        formatLabel: 'NTA JEE Main Syllabus',
        sections: JEE_CHEMISTRY_SECTIONS,
      };
    }
    if (key === 'math') {
      return {
        heading: 'JEE Main (Paper 1): Mathematics',
        formatLabel: 'NTA JEE Main Syllabus',
        sections: JEE_MATH_SECTIONS,
      };
    }
    return null;
  }

  if (level === 'NEET') {
    if (key === 'physics') {
      return {
        heading: 'NEET (UG): Physics',
        formatLabel: 'Refined NCERT Class 11 & 12 · Aligned with JEE Main Core',
        sections: JEE_PHYSICS_SECTIONS,
      };
    }
    if (key === 'chemistry') {
      return {
        heading: 'NEET (UG): Chemistry',
        formatLabel: 'Refined NCERT Class 11 & 12 · Aligned with JEE Main Core',
        sections: JEE_CHEMISTRY_SECTIONS,
      };
    }
    if (key === 'biology') {
      return {
        heading: 'NEET (UG): Biology (Botany + Zoology)',
        formatLabel: 'Refined NCERT Class 11 & 12 Syllabus',
        sections: NEET_BIOLOGY_SECTIONS,
      };
    }
    return null;
  }

  const classMap: Partial<Record<AcademicLevel, Record<string, SubjectSyllabus>>> = {
    'Class 5': CLASS_5_SYLLABUS,
    'Class 6': CLASS_6_SYLLABUS,
    'Class 7': CLASS_7_SYLLABUS,
    'Class 8': CLASS_8_SYLLABUS,
    'Class 9': CLASS_9_SYLLABUS,
    'Class 10': CLASS_10_SYLLABUS,
  };

  return classMap[level]?.[key] ?? null;
}
