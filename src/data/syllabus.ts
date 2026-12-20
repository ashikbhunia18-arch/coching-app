import { AcademicLevel } from '../types';
import { isBengaliSubject } from './curriculum';
import { getTrackSubjectSyllabus } from './syllabusTracks';

export type SemesterOption = 'Semester 1' | 'Semester 2' | 'Semester 3' | 'Semester 4';

export interface SyllabusSection {
  title: string;
  marks?: string;
  items: string[];
}

export interface SubjectSyllabus {
  heading: string;
  formatLabel: string;
  sections: SyllabusSection[];
}

export function getSemestersForLevel(level: AcademicLevel): SemesterOption[] {
  if (level === 'Class 11') return ['Semester 1', 'Semester 2'];
  if (level === 'Class 12') return ['Semester 3', 'Semester 4'];
  return [];
}

export function getDefaultSemesterForLevel(level: AcademicLevel): SemesterOption | null {
  if (level === 'Class 11') return 'Semester 1';
  if (level === 'Class 12') return 'Semester 3';
  return null;
}

const BENGALI_CLASS_11_SEM_1: SubjectSyllabus = {
  heading: 'একাদশ শ্রেণি: বাংলা (প্রথম সেমিস্টার)',
  formatLabel: 'MCQ ভিত্তিক · ৪০ নম্বর',
  sections: [
    {
      title: 'গল্প',
      items: ['পুঁইমাচা (বিভূতিভূষণ বন্দ্যোপাধ্যায়)'],
    },
    {
      title: 'প্রবন্ধ',
      items: ['বিড়াল (বঙ্কিমচন্দ্র চট্টোপাধ্যায়)'],
    },
    {
      title: 'আন্তর্জাতিক গল্প',
      items: ['বিশাল ডানাওয়ালা এক থুরথুরে বুড়ো (গ্যাব্রিয়েল গার্সিয়া মার্কেজ)'],
    },
  ],
};

const BENGALI_CLASS_11_SEM_2: SubjectSyllabus = {
  heading: 'একাদশ শ্রেণি: বাংলা (দ্বিতীয় সেমিস্টার)',
  formatLabel: 'বর্ণনামূলক / Descriptive · ৪০ নম্বর',
  sections: [
    {
      title: 'গল্প',
      items: ['ছুটি (রবীন্দ্রনাথ ঠাকুর)', 'তেলেনাপোতা আবিষ্কার (প্রেমেন্দ্র মিত্র)'],
    },
    {
      title: 'নাটক',
      items: ['আগুন (বিজন ভট্টাচার্য)'],
    },
    {
      title: 'সহায়ক গ্রন্থ (পঞ্চতন্ত্র — সৈয়দ মুজতবা আলি)',
      items: ['বই কেনা', 'আজব শহর কলকেতা', 'পঁচিশে বৈশাখ', 'আড্ডা'],
    },
  ],
};

const ENGLISH_CLASS_11_SEM_1: SubjectSyllabus = {
  heading: 'Class 11: English — Semester 1',
  formatLabel: '40 Marks · MCQ Format',
  sections: [
    {
      title: 'Prose',
      marks: '10 Marks',
      items: [
        "An Astrologer's Day — R. K. Narayan",
        'The Swami and Mother Worship — Sister Nivedita',
        'Amarnath — Sister Nivedita',
        'The Model Millionaire — Oscar Wilde',
      ],
    },
    {
      title: 'Verse',
      marks: '10 Marks',
      items: [
        'Composed upon Westminster Bridge — William Wordsworth',
        'The Bangle Sellers — Sarojini Naidu',
        'The Second Coming — W. B. Yeats',
      ],
    },
    {
      title: 'Rapid Reader',
      marks: '10 Marks',
      items: [
        'Macbeth — William Shakespeare',
        'Othello — William Shakespeare',
        'The Story of an Hour — Kate Chopin',
        'The Open Window — Saki',
      ],
    },
    {
      title: 'Grammar & Comprehension',
      marks: '10 Marks',
      items: ['Textual Grammar (5 Marks)', 'Reading Comprehension / Unseen Passage (5 Marks)'],
    },
  ],
};

const ENGLISH_CLASS_11_SEM_2: SubjectSyllabus = {
  heading: 'Class 11: English — Semester 2',
  formatLabel: '40 Marks · Descriptive Format',
  sections: [
    {
      title: 'Prose',
      marks: '10 Marks',
      items: [
        'The Garden Party — Katherine Mansfield',
        'The Fly — Katherine Mansfield',
        'Jimmy Valentine — O. Henry',
        'Of Studies — Francis Bacon',
        'Nobel Lecture — Mother Teresa',
      ],
    },
    {
      title: 'Verse',
      marks: '10 Marks',
      items: ['My Last Duchess — Robert Browning', 'Still I Rise — Maya Angelou'],
    },
    {
      title: 'Rapid Reader',
      marks: '5 Marks',
      items: [
        'Folk Tales of Bengal',
        "Excerpts from Netaji's Autobiography",
        "The Parrot's Tale — Rabindranath Tagore",
      ],
    },
    {
      title: 'Grammar & Writing',
      marks: '15 Marks',
      items: [
        'Non-textual Grammar (5 Marks)',
        'Writing Skills: Paragraph, Letter, or Report Writing (10 Marks)',
      ],
    },
  ],
};

const BENGALI_CLASS_12_SEM_3: SubjectSyllabus = {
  heading: 'দ্বাদশ শ্রেণি: বাংলা (Bengali-A) — তৃতীয় সেমিস্টার',
  formatLabel: '৪০ নম্বর · MCQ ভিত্তিক',
  sections: [
    {
      title: 'গল্প',
      items: ['আদরিণী (প্রভাতকুমার মুখোপাধ্যায়)', 'পোটরাজ (শঙ্কররাও খরাট)'],
    },
    {
      title: 'কবিতা',
      items: [
        'অন্ধকার লেখাগুচ্ছ (শ্রীজাত)',
        'দিগ্বিজয়ের রূপকথা (নবনীতা দেবসেন)',
        'তার সঙ্গে (পাবলো নেরুদা)',
      ],
    },
    {
      title: 'প্রবন্ধ',
      items: ['বাঙ্গালা ভাষা (স্বামী বিবেকানন্দ)'],
    },
    {
      title: 'ভাষা ও শিল্প-সাহিত্য-সংস্কৃতির ইতিহাস',
      items: [
        'ভাষাবিজ্ঞানের ৩টি অধ্যায় (ধ্বনিতত্ত্ব, শব্দার্থতত্ত্ব ইত্যাদি)',
        'বাঙালির গান, বিজ্ঞানচর্চা ও ক্রীড়াসংস্কৃতির ইতিহাস',
      ],
    },
  ],
};

const BENGALI_CLASS_12_SEM_4: SubjectSyllabus = {
  heading: 'দ্বাদশ শ্রেণি: বাংলা (Bengali-A) — চতুর্থ সেমিস্টার',
  formatLabel: '৪০ নম্বর · বর্ণনামূলক / Descriptive',
  sections: [
    {
      title: 'গল্প',
      items: ['হলুদ পোড়া (মানিক বন্দ্যোপাধ্যায়)', 'হারুন সালেমের মাসি (মহাশ্বেতা দেবী)'],
    },
    {
      title: 'কবিতা',
      items: [
        'প্রার্থনা (রবীন্দ্রনাথ ঠাকুর)',
        'তিমির হননের গান (জীবনানন্দ দাশ)',
        'কেন এলো না (সুভাষ মুখোপাধ্যায়)',
      ],
    },
    {
      title: 'নাটক ও পূর্ণাঙ্গ সহায়ক গ্রন্থ',
      items: ['নানা রঙের দিন (অজিতেশ বন্দ্যোপাধ্যায়)', 'ডাকঘর (রবীন্দ্রনাথ ঠাকুর)'],
    },
    {
      title: 'সংস্কৃতি ও প্রবন্ধ রচনা',
      items: [
        'বাঙালির চিত্রকলা ও চলচ্চিত্রের ইতিহাস',
        'প্রদত্ত অনুচ্ছেদ অবলম্বনে প্রবন্ধ রচনা',
      ],
    },
  ],
};

const ENGLISH_CLASS_12_SEM_3: SubjectSyllabus = {
  heading: 'Class 12: English (English-B) — Semester 3',
  formatLabel: '40 Marks · MCQ Format',
  sections: [
    {
      title: 'Prose',
      marks: '10 Marks',
      items: [
        'The Night Train at Deoli — Ruskin Bond',
        'Strong Roots — A.P.J. Abdul Kalam',
        'The Bet — Anton Chekhov',
      ],
    },
    {
      title: 'Verse',
      marks: '10 Marks',
      items: [
        'Our Casuarina Tree — Toru Dutt',
        'Ulysses — Alfred Lord Tennyson',
      ],
    },
    {
      title: 'Drama',
      marks: '5 Marks',
      items: ['Riders to the Sea — J.M. Synge'],
    },
    {
      title: 'Grammar & Comprehension',
      marks: '15 Marks',
      items: ['Textual Grammar (5 Marks)', 'Reading Comprehension / Unseen Passage (10 Marks)'],
    },
  ],
};

const ENGLISH_CLASS_12_SEM_4: SubjectSyllabus = {
  heading: 'Class 12: English (English-B) — Semester 4',
  formatLabel: '40 Marks · Descriptive Format',
  sections: [
    {
      title: 'Prose',
      marks: '10 Marks',
      items: [
        'Alice in Wonderland (Down the Rabbit Hole) — Lewis Carroll',
        'Three Questions — Leo Tolstoy',
        'Hawk Roosting / selected prose units',
      ],
    },
    {
      title: 'Verse',
      marks: '10 Marks',
      items: [
        'Sonnet 73 — William Shakespeare',
        'The Greenhouse Effect — Carl Dennis',
        'That Time of Year',
      ],
    },
    {
      title: 'Drama',
      marks: '5 Marks',
      items: ['Continuation / concluding scenes of Riders to the Sea — J.M. Synge'],
    },
    {
      title: 'Grammar & Writing',
      marks: '15 Marks',
      items: [
        'Non-textual Grammar (5 Marks)',
        'Writing Skills: Essay, Formal Letter/Email, or Substance/Critical Appreciation (10 Marks)',
      ],
    },
  ],
};

export function getSubjectSyllabus(
  level: AcademicLevel,
  subject: string,
  semester?: string | null,
): SubjectSyllabus | null {
  const isBn = isBengaliSubject(subject);
  const isEn = subject.toLowerCase().includes('english');

  if (level === 'Class 11') {
    const sem = semester === 'Semester 2' ? 'Semester 2' : 'Semester 1';
    if (isBn) return sem === 'Semester 1' ? BENGALI_CLASS_11_SEM_1 : BENGALI_CLASS_11_SEM_2;
    if (isEn) return sem === 'Semester 1' ? ENGLISH_CLASS_11_SEM_1 : ENGLISH_CLASS_11_SEM_2;
  }

  if (level === 'Class 12') {
    const sem = semester === 'Semester 4' ? 'Semester 4' : 'Semester 3';
    if (isBn) return sem === 'Semester 3' ? BENGALI_CLASS_12_SEM_3 : BENGALI_CLASS_12_SEM_4;
    if (isEn) return sem === 'Semester 3' ? ENGLISH_CLASS_12_SEM_3 : ENGLISH_CLASS_12_SEM_4;
  }

  return getTrackSubjectSyllabus(level, subject);
}

export function serializeSyllabusContext(syllabus: SubjectSyllabus | null): string {
  if (!syllabus) return '';
  const lines = [
    `${syllabus.heading} (${syllabus.formatLabel})`,
    ...syllabus.sections.map(
      (sec) =>
        `${sec.title}${sec.marks ? ` [${sec.marks}]` : ''}: ${sec.items.join('; ')}`,
    ),
  ];
  return lines.join('\n').slice(0, 3500);
}
