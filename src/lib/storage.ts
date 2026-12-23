import { UserProfile } from '../types';

const KEYS = {
  profile: 'vidyapath_profile_v1',
  session: 'vidyapath_session_v1',
  language: 'vidyapath_language_v1',
  guestMode: 'vidyapath_guest_mode_v1',
};

export interface StoredSession {
  uid: string;
  email: string;
  loginTime: string;
}

export function saveStoredSession(session: StoredSession): void {
  try {
    localStorage.setItem(KEYS.session, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(KEYS.session);
    if (!raw) return null;
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(KEYS.session);
    localStorage.removeItem(KEYS.profile);
  } catch {
    // Ignore
  }
}

export function saveStoredProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(KEYS.profile, JSON.stringify(profile));
  } catch {
    // Ignore
  }
}

export function loadStoredProfile(uid?: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.profile);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (uid && parsed.uid !== uid) return null;
    return parsed;
  } catch {
    return null;
  }
}

function avatarKey(uid: string): string {
  return `vidyapath_avatar_v1_${uid}`;
}

export function saveStoredAvatar(uid: string, photoDataUrl: string): void {
  if (!uid) return;
  try {
    localStorage.setItem(avatarKey(uid), photoDataUrl);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredAvatar(uid?: string): string | null {
  if (!uid) return null;
  try {
    return localStorage.getItem(avatarKey(uid));
  } catch {
    return null;
  }
}

export function clearStoredAvatar(uid?: string): void {
  if (!uid) return;
  try {
    localStorage.removeItem(avatarKey(uid));
  } catch {
    // Ignore
  }
}

export function savePreferredLanguage(code: string): void {
  try {
    localStorage.setItem(KEYS.language, code);
  } catch {
    // Ignore
  }
}

export function loadPreferredLanguage(): string {
  try {
    return localStorage.getItem(KEYS.language) || 'en';
  } catch {
    return 'en';
  }
}

export function saveGuestMode(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(KEYS.guestMode, 'true');
    } else {
      localStorage.removeItem(KEYS.guestMode);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadGuestMode(): boolean {
  try {
    return localStorage.getItem(KEYS.guestMode) === 'true';
  } catch {
    return false;
  }
}

function comboKey(uid: string, level: string, stream: string): string {
  return `vidyapath_combo_v1_${uid}_${level}_${stream}`.replace(/\s+/g, '_');
}

export function saveSubjectCombination(
  uid: string,
  level: string,
  stream: string,
  subjectNames: string[],
): void {
  try {
    localStorage.setItem(comboKey(uid, level, stream), JSON.stringify(subjectNames));
  } catch {
    // Ignore storage errors
  }
}

export function loadSubjectCombination(
  uid: string,
  level: string,
  stream: string,
): string[] | null {
  try {
    const raw = localStorage.getItem(comboKey(uid, level, stream));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const names = parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
    return names.length > 0 ? names : null;
  } catch {
    return null;
  }
}

export interface LockedSubjectCombination {
  stream: string;
  subjects: string[];
  lockedAt: string;
}

function lockedComboKey(uid: string, level: string): string {
  return `vidyapath_locked_combo_v1_${uid}_${level}`.replace(/\s+/g, '_');
}

export function saveLockedSubjectCombination(
  uid: string,
  level: string,
  stream: string,
  subjectNames: string[],
  allowOverwrite = false,
): LockedSubjectCombination | null {
  try {
    if (!allowOverwrite) {
      const existing = loadLockedSubjectCombination(uid, level);
      if (existing) return existing;
    }
    const record: LockedSubjectCombination = {
      stream,
      subjects: subjectNames,
      lockedAt: new Date().toISOString(),
    };
    localStorage.setItem(lockedComboKey(uid, level), JSON.stringify(record));
    localStorage.setItem(comboKey(uid, level, stream), JSON.stringify(subjectNames));
    return record;
  } catch {
    return null;
  }
}

export function clearLockedSubjectCombination(uid: string, level: string): void {
  try {
    localStorage.removeItem(lockedComboKey(uid, level));
  } catch {
    // Ignore storage errors
  }
}

export function loadLockedSubjectCombination(
  uid: string,
  level: string,
): LockedSubjectCombination | null {
  try {
    const raw = localStorage.getItem(lockedComboKey(uid, level));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LockedSubjectCombination>;
    if (!parsed || typeof parsed.stream !== 'string' || !Array.isArray(parsed.subjects)) {
      return null;
    }
    const subjects = parsed.subjects.filter(
      (x): x is string => typeof x === 'string' && x.trim().length > 0,
    );
    if (subjects.length === 0) return null;
    return {
      stream: parsed.stream,
      subjects,
      lockedAt: typeof parsed.lockedAt === 'string' ? parsed.lockedAt : '',
    };
  } catch {
    return null;
  }
}

function semKey(uid: string, level: string): string {
  return `vidyapath_sem_v1_${uid}_${level}`.replace(/\s+/g, '_');
}

export function saveSelectedSemester(uid: string, level: string, semester: string): void {
  try {
    localStorage.setItem(semKey(uid, level), semester);
  } catch {
    // Ignore storage errors
  }
}

export function loadSelectedSemester(uid: string, level: string): string | null {
  try {
    return localStorage.getItem(semKey(uid, level));
  } catch {
    return null;
  }
}

export const LOCAL_USER_ID = 'local-student';

const LOCAL_DATA_KEYS = {
  doubts: 'vidyapath_doubts_v1',
  exams: 'vidyapath_exams_v1',
};

export function createDefaultLocalProfile(preferredLanguage = 'en'): UserProfile {
  return {
    uid: LOCAL_USER_ID,
    email: '',
    nickname: 'Student',
    age: 16,
    schoolName: 'My School',
    academicLevel: 'Class 10',
    stream: 'None',
    preferredLanguage,
    loginTime: new Date().toISOString(),
  };
}

export function loadLocalDoubts(): import('../types').StudyHistoryEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEYS.doubts);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalDoubt(
  entry: Omit<import('../types').StudyHistoryEntry, 'id' | 'createdAt' | 'createdAtIso'>,
): import('../types').StudyHistoryEntry {
  const saved: import('../types').StudyHistoryEntry = {
    ...entry,
    id: `local-doubt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAtIso: new Date().toISOString(),
  };
  try {
    const current = loadLocalDoubts();
    const updated = [saved, ...current].slice(0, 100);
    localStorage.setItem(LOCAL_DATA_KEYS.doubts, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return saved;
}

export function deleteLocalDoubt(id: string): void {
  try {
    const updated = loadLocalDoubts().filter((d) => d.id !== id);
    localStorage.setItem(LOCAL_DATA_KEYS.doubts, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export function loadLocalExams(): import('../types').ExamResult[] {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEYS.exams);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalExam(
  result: Omit<import('../types').ExamResult, 'id' | 'createdAt' | 'createdAtIso'>,
): import('../types').ExamResult {
  const saved: import('../types').ExamResult = {
    ...result,
    id: `local-exam-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAtIso: new Date().toISOString(),
  };
  try {
    const current = loadLocalExams();
    const updated = [saved, ...current].slice(0, 100);
    localStorage.setItem(LOCAL_DATA_KEYS.exams, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return saved;
}

export function clearAllLocalData(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith('vidyapath_') && k !== KEYS.language) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}
