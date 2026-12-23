import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AcademicLevel,
  ActivityAction,
  ActivityLog,
  ExamItemReview,
  ExamResult,
  LeaderboardEntry,
  StreamType,
  StudyHistoryEntry,
  UserProfile,
} from '../types';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object' && 'seconds' in val && typeof (val as { seconds?: unknown }).seconds === 'number') {
    return new Date((val as { seconds: number }).seconds * 1000).toISOString();
  }
  return '';
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid),
      email: String(data.email),
      nickname: String(data.nickname),
      age: Number(data.age),
      schoolName: String(data.schoolName),
      academicLevel: data.academicLevel as AcademicLevel,
      stream: (data.stream as StreamType) || 'None',
      preferredLanguage: String(data.preferredLanguage || 'en'),
      loginTime: String(data.loginTime || new Date().toISOString()),
      createdAtIso: toIsoString(data.createdAt),
      updatedAtIso: toIsoString(data.updatedAt),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(input: {
  uid: string;
  email: string;
  nickname: string;
  age: number;
  schoolName: string;
  academicLevel: AcademicLevel;
  stream: StreamType;
  preferredLanguage: string;
  loginTime: string;
}): Promise<UserProfile> {
  const path = `users/${input.uid}`;
  const cleanNickname = input.nickname.trim().slice(0, 60);
  const cleanSchool = input.schoolName.trim().slice(0, 120);
  const cleanAge = Math.max(4, Math.min(100, Math.round(input.age)));
  const cleanStream: StreamType =
    input.academicLevel === 'Class 11' || input.academicLevel === 'Class 12'
      ? input.stream === 'None'
        ? 'Pure Science'
        : input.stream
      : 'None';

  const payload = {
    uid: input.uid,
    email: input.email.slice(0, 254),
    nickname: cleanNickname,
    age: cleanAge,
    schoolName: cleanSchool,
    academicLevel: input.academicLevel,
    stream: cleanStream,
    preferredLanguage: input.preferredLanguage.slice(0, 32) || 'en',
    loginTime: input.loginTime.slice(0, 64),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', input.uid), payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<
    Pick<
      UserProfile,
      'nickname' | 'age' | 'schoolName' | 'academicLevel' | 'stream' | 'preferredLanguage' | 'loginTime'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.nickname !== undefined) cleanPatch.nickname = patch.nickname.trim().slice(0, 60);
  if (patch.age !== undefined) cleanPatch.age = Math.max(4, Math.min(100, Math.round(patch.age)));
  if (patch.schoolName !== undefined) cleanPatch.schoolName = patch.schoolName.trim().slice(0, 120);
  if (patch.academicLevel !== undefined) cleanPatch.academicLevel = patch.academicLevel;
  if (patch.stream !== undefined) cleanPatch.stream = patch.stream;
  if (patch.preferredLanguage !== undefined) {
    cleanPatch.preferredLanguage = patch.preferredLanguage.slice(0, 32) || 'en';
  }
  if (patch.loginTime !== undefined) cleanPatch.loginTime = patch.loginTime.slice(0, 64);

  try {
    await updateDoc(doc(db, 'users', uid), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

const AVATAR_DATA_URL_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export async function getUserAvatar(uid: string): Promise<string | null> {
  const cleanUid = uid.trim();
  if (!cleanUid) return null;
  const path = `userAvatars/${cleanUid}`;
  try {
    const snap = await getDoc(doc(db, 'userAvatars', cleanUid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data.photoDataUrl === 'string' && AVATAR_DATA_URL_REGEX.test(data.photoDataUrl)
      ? data.photoDataUrl
      : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserAvatar(uid: string, photoDataUrl: string): Promise<void> {
  const cleanUid = uid.trim();
  if (!cleanUid) throw new Error('Invalid user ID.');
  if (
    typeof photoDataUrl !== 'string' ||
    photoDataUrl.length < 20 ||
    photoDataUrl.length > 60000 ||
    !AVATAR_DATA_URL_REGEX.test(photoDataUrl)
  ) {
    throw new Error('Invalid or oversized profile photo.');
  }
  const path = `userAvatars/${cleanUid}`;
  try {
    await setDoc(doc(db, 'userAvatars', cleanUid), {
      uid: cleanUid,
      photoDataUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserAvatar(uid: string): Promise<void> {
  const cleanUid = uid.trim();
  if (!cleanUid) return;
  const path = `userAvatars/${cleanUid}`;
  try {
    await deleteDoc(doc(db, 'userAvatars', cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminListAllUserAvatars(maxCount = 300): Promise<Record<string, string>> {
  const path = 'userAvatars';
  try {
    const q = query(collection(db, 'userAvatars'), limit(Math.min(maxCount, 300)));
    const snap = await getDocs(q);
    const map: Record<string, string> = {};
    for (const d of snap.docs) {
      const data = d.data();
      if (typeof data.photoDataUrl === 'string' && data.photoDataUrl) {
        map[String(data.uid || d.id)] = data.photoDataUrl;
      }
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listLeaderboardAvatars(maxCount = 200): Promise<Record<string, string>> {
  const safeLimit = Math.min(Math.max(1, maxCount), 200);
  try {
    const q = query(collection(db, 'userAvatars'), limit(safeLimit));
    const snap = await getDocs(q);
    const map: Record<string, string> = {};
    for (const d of snap.docs) {
      const data = d.data();
      if (typeof data.photoDataUrl === 'string' && AVATAR_DATA_URL_REGEX.test(data.photoDataUrl)) {
        map[String(data.uid || d.id)] = data.photoDataUrl;
      }
    }
    return map;
  } catch (error) {
    console.warn('[VidyaPath] Leaderboard avatars fetch failed:', error);
    return {};
  }
}

function mapLeaderboardDoc(d: { id: string; data: () => Record<string, unknown> }): LeaderboardEntry {
  const data = d.data();
  const examCount = Math.max(0, Math.round(Number(data.examCount || 0)));
  return {
    uid: String(data.uid || d.id),
    nickname: String(data.nickname || 'Student'),
    academicLevel: (data.academicLevel as AcademicLevel) || 'Class 10',
    stream: (data.stream as StreamType) || 'None',
    examCount,
    vidyaPoints: examCount * 10,
    avgPercentage: Math.max(0, Math.min(100, Math.round(Number(data.avgPercentage || 0)))),
    updatedAtIso: toIsoString(data.updatedAt),
  };
}

const ALLOWED_LEVELS = new Set<AcademicLevel>([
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
]);

const ALLOWED_STREAMS = new Set<StreamType>([
  'None',
  'Arts',
  'Pure Science',
  'Bio Science',
  'Commerce',
]);

function normalizeLevel(level: unknown): AcademicLevel {
  const s = String(level || '').trim() as AcademicLevel;
  return ALLOWED_LEVELS.has(s) ? s : 'Class 10';
}

function normalizeStream(level: AcademicLevel, stream: unknown): StreamType {
  if (level !== 'Class 11' && level !== 'Class 12') return 'None';
  const s = String(stream || '').trim() as StreamType;
  return ALLOWED_STREAMS.has(s) ? s : 'None';
}

export async function syncLeaderboardEntry(input: {
  uid: string;
  nickname: string;
  academicLevel: AcademicLevel;
  stream: StreamType;
  examCount: number;
  avgPercentage: number;
}): Promise<void> {
  const cleanUid = input.uid.trim();
  if (!cleanUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) return;
  const safeExamCount = Math.max(0, Math.min(10000, Math.round(input.examCount)));
  const safePoints = safeExamCount * 10;
  const safeAvg = Math.max(0, Math.min(100, Math.round(input.avgPercentage)));
  const cleanLevel = normalizeLevel(input.academicLevel);
  const cleanStream = normalizeStream(cleanLevel, input.stream);

  try {
    await setDoc(doc(db, 'leaderboard', cleanUid), {
      uid: cleanUid,
      nickname: (input.nickname || 'Student').trim().slice(0, 60) || 'Student',
      academicLevel: cleanLevel,
      stream: cleanStream,
      examCount: safeExamCount,
      vidyaPoints: safePoints,
      avgPercentage: safeAvg,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('[VidyaPath] Leaderboard sync failed:', error);
  }
}

export async function adminSyncAllUsersToLeaderboard(): Promise<{
  synced: number;
  skipped: number;
  failed: number;
  totalUsers: number;
}> {
  const [usersSnap, examsSnap, boardSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), limit(500))),
    getDocs(query(collection(db, 'examResults'), limit(1000))),
    getDocs(query(collection(db, 'leaderboard'), limit(500))),
  ]);

  const examStats = new Map<string, { count: number; pctSum: number }>();
  for (const d of examsSnap.docs) {
    const data = d.data();
    const uid = String(data.userId || '').trim();
    if (!uid) continue;
    const prev = examStats.get(uid) || { count: 0, pctSum: 0 };
    prev.count += 1;
    prev.pctSum += Number(data.percentage || 0);
    examStats.set(uid, prev);
  }

  const existingBoard = new Map<string, LeaderboardEntry>();
  for (const d of boardSnap.docs) {
    const entry = mapLeaderboardDoc(d);
    existingBoard.set(entry.uid, entry);
  }

  let synced = 0;
  let skipped = 0;
  let failed = 0;
  const writes: Array<Promise<void>> = [];

  for (const d of usersSnap.docs) {
    const data = d.data();
    const uid = String(data.uid || d.id).trim();
    if (!uid || !/^[a-zA-Z0-9_-]{1,128}$/.test(uid)) {
      skipped += 1;
      continue;
    }

    const stats = examStats.get(uid) || { count: 0, pctSum: 0 };
    const safeExamCount = Math.max(0, Math.min(10000, stats.count));
    const safePoints = safeExamCount * 10;
    const safeAvg =
      safeExamCount > 0
        ? Math.max(0, Math.min(100, Math.round(stats.pctSum / safeExamCount)))
        : 0;
    const cleanLevel = normalizeLevel(data.academicLevel);
    const cleanStream = normalizeStream(cleanLevel, data.stream);
    const cleanNickname =
      String(data.nickname || data.email || 'Student').trim().slice(0, 60) || 'Student';

    const cur = existingBoard.get(uid);
    if (
      cur &&
      cur.nickname === cleanNickname &&
      cur.academicLevel === cleanLevel &&
      cur.stream === cleanStream &&
      cur.examCount === safeExamCount &&
      cur.vidyaPoints === safePoints &&
      cur.avgPercentage === safeAvg
    ) {
      skipped += 1;
      continue;
    }

    writes.push(
      setDoc(doc(db, 'leaderboard', uid), {
        uid,
        nickname: cleanNickname,
        academicLevel: cleanLevel,
        stream: cleanStream,
        examCount: safeExamCount,
        vidyaPoints: safePoints,
        avgPercentage: safeAvg,
        updatedAt: serverTimestamp(),
      })
        .then(() => {
          synced += 1;
        })
        .catch((err) => {
          failed += 1;
          console.warn('[VidyaPath] Admin leaderboard sync skipped user:', uid, err);
        }),
    );
  }

  await Promise.all(writes);
  return { synced, skipped, failed, totalUsers: usersSnap.size };
}

export async function listLeaderboardEntries(maxCount = 200): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  const safeLimit = Math.min(maxCount, 200);
  try {
    const q = query(
      collection(db, 'leaderboard'),
      orderBy('vidyaPoints', 'desc'),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(mapLeaderboardDoc)
      .sort((a, b) => b.vidyaPoints - a.vidyaPoints || b.avgPercentage - a.avgPercentage || a.nickname.localeCompare(b.nickname));
  } catch {
    try {
      const fallbackQ = query(collection(db, 'leaderboard'), limit(safeLimit));
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map(mapLeaderboardDoc)
        .sort((a, b) => b.vidyaPoints - a.vidyaPoints || b.avgPercentage - a.avgPercentage || a.nickname.localeCompare(b.nickname));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export function subscribeLeaderboard(
  onUpdate: (entries: LeaderboardEntry[]) => void,
  onError?: (err: Error) => void,
  maxCount = 200,
): () => void {
  const safeLimit = Math.min(maxCount, 200);
  const q = query(
    collection(db, 'leaderboard'),
    orderBy('vidyaPoints', 'desc'),
    limit(safeLimit),
  );
  return onSnapshot(
    q,
    (snap) => {
      const sorted = snap.docs
        .map(mapLeaderboardDoc)
        .sort((a, b) => b.vidyaPoints - a.vidyaPoints || b.avgPercentage - a.avgPercentage || a.nickname.localeCompare(b.nickname));
      onUpdate(sorted);
    },
    (err) => {
      const fallbackQ = query(collection(db, 'leaderboard'), limit(safeLimit));
      getDocs(fallbackQ)
        .then((snap) => {
          const sorted = snap.docs
            .map(mapLeaderboardDoc)
            .sort((a, b) => b.vidyaPoints - a.vidyaPoints || b.avgPercentage - a.avgPercentage || a.nickname.localeCompare(b.nickname));
          onUpdate(sorted);
        })
        .catch((fallbackErr) => {
          const message =
            fallbackErr instanceof Error
              ? fallbackErr.message
              : err instanceof Error
                ? err.message
                : 'Unable to load leaderboard.';
          onError?.(new Error(message));
        });
    },
  );
}

export async function saveStudyHistory(input: {
  userId: string;
  subject: string;
  academicLevel: string;
  stream: string;
  language: string;
  question: string;
  onlySolution: string;
  steps: string[];
}): Promise<StudyHistoryEntry> {
  const id = makeSafeId('study');
  const path = `studyHistory/${id}`;
  const cleanSteps = input.steps
    .map((s) => s.trim().slice(0, 1000))
    .filter(Boolean)
    .slice(0, 40);
  if (cleanSteps.length === 0) cleanSteps.push(input.onlySolution.trim().slice(0, 1000));

  const payload = {
    id,
    userId: input.userId,
    subject: input.subject.trim().slice(0, 80),
    academicLevel: input.academicLevel.trim().slice(0, 40),
    stream: (input.stream || 'None').trim().slice(0, 40),
    language: (input.language || 'en').trim().slice(0, 32),
    question: input.question.trim().slice(0, 2000),
    onlySolution: input.onlySolution.trim().slice(0, 2000),
    steps: cleanSteps,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'studyHistory', id), payload);
    return {
      ...payload,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserStudyHistory(uid: string): Promise<StudyHistoryEntry[]> {
  const path = 'studyHistory';
  try {
    const q = query(
      collection(db, 'studyHistory'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        userId: String(data.userId),
        subject: String(data.subject),
        academicLevel: String(data.academicLevel),
        stream: String(data.stream || 'None'),
        language: String(data.language || 'en'),
        question: String(data.question),
        onlySolution: String(data.onlySolution),
        steps: Array.isArray(data.steps) ? data.steps.map(String) : [],
        createdAtIso: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    // Fallback if composite index is still building: unordered scoped query sorted client-side
    try {
      const fallbackQ = query(
        collection(db, 'studyHistory'),
        where('userId', '==', uid),
        limit(50),
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            userId: String(data.userId),
            subject: String(data.subject),
            academicLevel: String(data.academicLevel),
            stream: String(data.stream || 'None'),
            language: String(data.language || 'en'),
            question: String(data.question),
            onlySolution: String(data.onlySolution),
            steps: Array.isArray(data.steps) ? data.steps.map(String) : [],
            createdAtIso: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function deleteStudyHistoryEntry(id: string): Promise<void> {
  const path = `studyHistory/${id}`;
  try {
    await deleteDoc(doc(db, 'studyHistory', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveExamResult(input: {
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
}): Promise<ExamResult> {
  const id = makeSafeId('exam');
  const path = `examResults/${id}`;

  const payload = {
    id,
    userId: input.userId,
    userEmail: input.userEmail.slice(0, 254),
    userNickname: input.userNickname.trim().slice(0, 60),
    academicLevel: input.academicLevel.trim().slice(0, 40),
    stream: (input.stream || 'None').trim().slice(0, 40),
    subject: input.subject.trim().slice(0, 80),
    language: (input.language || 'en').trim().slice(0, 32),
    mcqScore: Math.max(0, Math.min(10, Math.round(input.mcqScore))),
    mcqTotal: Math.max(1, Math.min(10, Math.round(input.mcqTotal))),
    saqScore: Math.max(0, Math.min(10, Number(input.saqScore))),
    saqTotal: Math.max(0, Math.min(10, Math.round(input.saqTotal))),
    totalScore: Math.max(0, Math.min(20, Number(input.totalScore))),
    maxScore: Math.max(1, Math.min(20, Math.round(input.maxScore))),
    percentage: Math.max(0, Math.min(100, Math.round(input.percentage))),
    items: input.items.slice(0, 10),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'examResults', id), payload);
    return {
      ...payload,
      createdAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserExamResults(uid: string): Promise<ExamResult[]> {
  const path = 'examResults';
  try {
    const q = query(
      collection(db, 'examResults'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapExamResultDoc);
  } catch {
    try {
      const fallbackQ = query(
        collection(db, 'examResults'),
        where('userId', '==', uid),
        limit(50),
      );
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map(mapExamResultDoc)
        .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function adminListAllUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(300));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          email: String(data.email),
          nickname: String(data.nickname),
          age: Number(data.age),
          schoolName: String(data.schoolName),
          academicLevel: data.academicLevel as AcademicLevel,
          stream: (data.stream as StreamType) || 'None',
          preferredLanguage: String(data.preferredLanguage || 'en'),
          loginTime: String(data.loginTime || ''),
          createdAtIso: toIsoString(data.createdAt),
          updatedAtIso: toIsoString(data.updatedAt),
        };
      })
      .sort((a, b) => (b.loginTime || '').localeCompare(a.loginTime || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllStudyHistory(maxCount = 500): Promise<StudyHistoryEntry[]> {
  const path = 'studyHistory';
  const safeLimit = Math.min(maxCount, 500);
  try {
    const q = query(
      collection(db, 'studyHistory'),
      orderBy('createdAt', 'desc'),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        userId: String(data.userId),
        subject: String(data.subject),
        academicLevel: String(data.academicLevel),
        stream: String(data.stream || 'None'),
        language: String(data.language || 'en'),
        question: String(data.question),
        onlySolution: String(data.onlySolution),
        steps: Array.isArray(data.steps) ? data.steps.map(String) : [],
        createdAtIso: toIsoString(data.createdAt),
      };
    });
  } catch {
    try {
      const fallbackQ = query(collection(db, 'studyHistory'), limit(safeLimit));
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            userId: String(data.userId),
            subject: String(data.subject),
            academicLevel: String(data.academicLevel),
            stream: String(data.stream || 'None'),
            language: String(data.language || 'en'),
            question: String(data.question),
            onlySolution: String(data.onlySolution),
            steps: Array.isArray(data.steps) ? data.steps.map(String) : [],
            createdAtIso: toIsoString(data.createdAt),
          };
        })
        .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function adminListAllExamResults(maxCount = 500): Promise<ExamResult[]> {
  const path = 'examResults';
  try {
    const q = query(collection(db, 'examResults'), limit(Math.min(maxCount, 500)));
    const snap = await getDocs(q);
    return snap.docs
      .map(mapExamResultDoc)
      .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminDeleteUser(uid: string): Promise<{
  deletedHistory: number;
  deletedExams: number;
}> {
  const cleanUid = uid.trim();
  if (!cleanUid) {
    throw new Error('Invalid user ID.');
  }

  let deletedHistory = 0;
  let deletedExams = 0;

  try {
    const historySnap = await getDocs(
      query(collection(db, 'studyHistory'), where('userId', '==', cleanUid)),
    );
    await Promise.all(historySnap.docs.map((d) => deleteDoc(d.ref)));
    deletedHistory = historySnap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `studyHistory(userId=${cleanUid})`);
  }

  try {
    const examsSnap = await getDocs(
      query(collection(db, 'examResults'), where('userId', '==', cleanUid)),
    );
    await Promise.all(examsSnap.docs.map((d) => deleteDoc(d.ref)));
    deletedExams = examsSnap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `examResults(userId=${cleanUid})`);
  }

  try {
    const logsSnap = await getDocs(
      query(collection(db, 'activityLogs'), where('userId', '==', cleanUid), limit(200)),
    );
    await Promise.all(logsSnap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // Non-fatal if activityLogs cleanup fails
  }

  try {
    await deleteDoc(doc(db, 'userAvatars', cleanUid));
  } catch {
    // Non-fatal if user had no avatar doc
  }

  try {
    await deleteDoc(doc(db, 'leaderboard', cleanUid));
  } catch {
    // Non-fatal if user had no leaderboard doc
  }

  try {
    await deleteDoc(doc(db, 'users', cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${cleanUid}`);
  }

  return { deletedHistory, deletedExams };
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return 'Web App';
  const ua = navigator.userAgent || '';
  const hasCap = Boolean(
    (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(),
  );
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true;
  if (hasCap) return 'Android App';
  if (/android/i.test(ua)) return isStandalone ? 'Android PWA' : 'Android Web';
  if (/iphone|ipad|ipod/i.test(ua)) return isStandalone ? 'iOS PWA' : 'iOS Web';
  if (/mobile/i.test(ua)) return isStandalone ? 'Mobile PWA' : 'Mobile Web';
  return isStandalone ? 'Desktop PWA' : 'Desktop Web';
}

const lastLogFingerprints = new Map<string, number>();

export async function logUserActivity(input: {
  userId: string;
  userEmail: string;
  userNickname: string;
  action: ActivityAction;
  screen: string;
  subject?: string;
  academicLevel?: string;
  details?: string;
}): Promise<void> {
  if (!input.userId || !input.userEmail) return;

  // Quota protection: deduplicate identical screen views within 8s and repeated clicks within 2s
  const fingerprint = `${input.userId}|${input.action}|${input.screen}|${input.subject || ''}|${(input.details || '').slice(0, 60)}`;
  const now = Date.now();
  const minGapMs = input.action === 'view_screen' ? 8000 : 1500;
  const lastAt = lastLogFingerprints.get(fingerprint);
  if (lastAt && now - lastAt < minGapMs) return;
  lastLogFingerprints.set(fingerprint, now);
  if (lastLogFingerprints.size > 100) {
    const firstKey = lastLogFingerprints.keys().next().value;
    if (firstKey) lastLogFingerprints.delete(firstKey);
  }

  const id = makeSafeId('act');
  const payload = {
    id,
    userId: input.userId.slice(0, 128),
    userEmail: input.userEmail.slice(0, 254),
    userNickname: (input.userNickname || input.userEmail.split('@')[0] || 'Student').trim().slice(0, 60),
    action: input.action,
    screen: (input.screen || 'home').trim().slice(0, 40),
    subject: (input.subject || '').trim().slice(0, 80),
    academicLevel: (input.academicLevel || '').trim().slice(0, 40),
    details: (input.details || '').trim().slice(0, 400),
    device: detectDeviceLabel().slice(0, 40),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'activityLogs', id), payload);
  } catch (err) {
    // Never block student UX, but surface failures for diagnostics
    console.warn('[VidyaPath] Failed to log activity:', err);
  }
}

export async function adminListRecentActivityLogs(maxCount = 500): Promise<ActivityLog[]> {
  const path = 'activityLogs';
  const safeLimit = Math.min(maxCount, 500);
  try {
    const q = query(
      collection(db, 'activityLogs'),
      orderBy('createdAt', 'desc'),
      limit(safeLimit),
    );
    const snap = await getDocs(q);
    return snap.docs.map(mapActivityLogDoc);
  } catch {
    try {
      const fallbackQ = query(collection(db, 'activityLogs'), limit(safeLimit));
      const snap = await getDocs(fallbackQ);
      return snap.docs
        .map(mapActivityLogDoc)
        .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export function adminSubscribeActivityLogs(
  onUpdate: (logs: ActivityLog[]) => void,
  onError?: (err: Error) => void,
  maxCount = 500,
): () => void {
  const safeLimit = Math.min(maxCount, 500);
  const q = query(
    collection(db, 'activityLogs'),
    orderBy('createdAt', 'desc'),
    limit(safeLimit),
  );
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map(mapActivityLogDoc));
    },
    (err) => {
      // Fallback without orderBy if index isn't ready yet
      const fallbackQ = query(collection(db, 'activityLogs'), limit(safeLimit));
      getDocs(fallbackQ)
        .then((snap) => {
          onUpdate(
            snap.docs
              .map(mapActivityLogDoc)
              .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || '')),
          );
        })
        .catch((fallbackErr) => {
          const message =
            fallbackErr instanceof Error
              ? fallbackErr.message
              : err instanceof Error
                ? err.message
                : 'Unable to stream activity logs.';
          onError?.(new Error(message));
        });
    },
  );
}

export async function adminListUserStudyHistory(uid: string): Promise<StudyHistoryEntry[]> {
  return listUserStudyHistory(uid);
}

function mapActivityLogDoc(d: { id: string; data: () => Record<string, unknown> }): ActivityLog {
  const data = d.data();
  const iso = toIsoString(data.createdAt);
  return {
    id: String(data.id || d.id),
    userId: String(data.userId || ''),
    userEmail: String(data.userEmail || ''),
    userNickname: String(data.userNickname || 'Student'),
    action: (data.action as ActivityAction) || 'view_screen',
    screen: String(data.screen || 'home'),
    subject: String(data.subject || ''),
    academicLevel: String(data.academicLevel || ''),
    details: String(data.details || ''),
    device: String(data.device || 'Web App'),
    createdAtIso: iso || new Date().toISOString(),
  };
}

function mapExamResultDoc(d: { id: string; data: () => Record<string, unknown> }): ExamResult {
  const data = d.data();
  return {
    id: String(data.id || d.id),
    userId: String(data.userId),
    userEmail: String(data.userEmail),
    userNickname: String(data.userNickname),
    academicLevel: String(data.academicLevel),
    stream: String(data.stream || 'None'),
    subject: String(data.subject),
    language: String(data.language || 'en'),
    mcqScore: Number(data.mcqScore || 0),
    mcqTotal: Number(data.mcqTotal || 5),
    saqScore: Number(data.saqScore || 0),
    saqTotal: Number(data.saqTotal || 2),
    totalScore: Number(data.totalScore || 0),
    maxScore: Number(data.maxScore || 9),
    percentage: Number(data.percentage || 0),
    items: Array.isArray(data.items) ? (data.items as ExamItemReview[]) : [],
    createdAtIso: toIsoString(data.createdAt),
  };
}
