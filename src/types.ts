export type AcademicLevel =
  | 'Class 5'
  | 'Class 6'
  | 'Class 7'
  | 'Class 8'
  | 'Class 9'
  | 'Class 10'
  | 'Class 11'
  | 'Class 12'
  | 'JEE'
  | 'NEET';

export type StreamType = 'None' | 'Arts' | 'Pure Science' | 'Bio Science' | 'Commerce';

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
  speechLang: string;
  dir?: 'ltr' | 'rtl';
}

export interface SubjectItem {
  id: string;
  name: string;
  subtitle: string;
  category: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  nickname: string;
  age: number;
  schoolName: string;
  academicLevel: AcademicLevel;
  stream: StreamType;
  preferredLanguage: string;
  loginTime: string;
  createdAtIso?: string;
  updatedAtIso?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyHistoryEntry {
  id: string;
  userId: string;
  subject: string;
  academicLevel: string;
  stream: string;
  language: string;
  question: string;
  onlySolution: string;
  steps: string[];
  createdAtIso?: string;
  createdAt?: unknown;
}

export interface McqQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SaqQuestion {
  id: string;
  question: string;
  expectedAnswer: string;
  keyPoints: string[];
  explanation: string;
}

export interface ExamItemReview {
  id: string;
  type: 'MCQ' | 'SAQ';
  question: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  marksEarned: number;
  marksMax: number;
  explanation: string;
}

export interface ExamResult {
  id: string;
  userId: string;
  userEmail: string;
  userNickname: string;
  academicLevel: string;
  stream: string;
  subject: string;
  language: string;
  mcqScore: number;
  mcqTotal: number;
  saqScore: number;
  saqTotal: number;
  totalScore: number;
  maxScore: number;
  percentage: number;
  items: ExamItemReview[];
  createdAtIso?: string;
  createdAt?: unknown;
}

export type AppScreen =
  | 'home'
  | 'stream_select'
  | 'subject_combo'
  | 'subjects'
  | 'chat'
  | 'solution'
  | 'exam'
  | 'map_pointing'
  | 'score'
  | 'history'
  | 'profile'
  | 'admin';

export interface RouteState {
  screen: AppScreen;
  selectedTrack?: AcademicLevel | null;
  selectedStream?: StreamType | null;
  selectedSemester?: string | null;
  selectedSubject?: string | null;
  selectedMapSubject?: 'Geography' | 'History' | null;
  activeQuestion?: string | null;
  activeSolution?: {
    question: string;
    subject: string;
    academicLevel: string;
    stream: string;
    language: string;
    onlySolution: string;
    steps: string[];
  } | null;
  historyEntryId?: string | null;
}

export type ActivityAction =
  | 'app_open'
  | 'login'
  | 'logout'
  | 'view_screen'
  | 'select_subject'
  | 'ask_question'
  | 'view_solution'
  | 'play_video'
  | 'play_voice'
  | 'open_map'
  | 'take_exam'
  | 'submit_exam'
  | 'update_profile'
  | 'change_language'
  | 'delete_history';

export interface ActivityLog {
  id: string;
  userId: string;
  userEmail: string;
  userNickname: string;
  action: ActivityAction;
  screen: string;
  subject: string;
  academicLevel: string;
  details: string;
  device: string;
  createdAtIso?: string;
  createdAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  nickname: string;
  academicLevel: AcademicLevel;
  stream: StreamType;
  examCount: number;
  vidyaPoints: number;
  avgPercentage: number;
  updatedAtIso?: string;
}

export const ADMIN_EMAIL = 'ad0535070@gmail.com';
