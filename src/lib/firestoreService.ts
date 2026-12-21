import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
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
  ExamItemReview,
  ExamResult,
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
  return new Date().toISOString();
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
    const q = query(collection(db, 'users'), limit(200));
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
        };
      })
      .sort((a, b) => (b.loginTime || '').localeCompare(a.loginTime || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminListAllExamResults(): Promise<ExamResult[]> {
  const path = 'examResults';
  try {
    const q = query(collection(db, 'examResults'), limit(250));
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
    await deleteDoc(doc(db, 'users', cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${cleanUid}`);
  }

  return { deletedHistory, deletedExams };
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
