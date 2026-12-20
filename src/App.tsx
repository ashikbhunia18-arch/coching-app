import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AdminPanelView } from './components/AdminPanelView';
import { LoginView, ProfileSetupView } from './components/AuthViews';
import { ExamView } from './components/ExamView';
import { HistoryView } from './components/HistoryView';
import {
  HomeView,
  StreamSelectView,
  SubjectCombinationView,
  SubjectListView,
} from './components/HomeAndCurriculum';
import { NavigationShell } from './components/NavigationShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { SolutionView } from './components/SolutionView';
import { SubjectChatView } from './components/SubjectChatView';
import { getEffectiveLanguageCode, getLanguageByCode } from './data/curriculum';
import {
  getDefaultSemesterForLevel,
  getSubjectSyllabus,
  serializeSyllabusContext,
} from './data/syllabus';
import { auth } from './firebase';
import {
  createUserProfile,
  deleteStudyHistoryEntry,
  getUserProfile,
  listUserExamResults,
  listUserStudyHistory,
  saveExamResult,
  saveStudyHistory,
  updateUserProfile,
} from './lib/firestoreService';
import { apiUrl } from './lib/api';
import { stopAllSpeech } from './lib/speech';
import {
  clearAllLocalData,
  clearLockedSubjectCombination,
  clearStoredSession,
  createDefaultLocalProfile,
  deleteLocalDoubt,
  loadGuestMode,
  loadLocalDoubts,
  loadLocalExams,
  loadLockedSubjectCombination,
  loadPreferredLanguage,
  loadSelectedSemester,
  loadStoredProfile,
  loadSubjectCombination,
  LOCAL_USER_ID,
  saveGuestMode,
  saveLocalDoubt,
  saveLocalExam,
  saveLockedSubjectCombination,
  savePreferredLanguage,
  saveSelectedSemester,
  saveStoredProfile,
  saveStoredSession,
  saveSubjectCombination,
} from './lib/storage';
import {
  AcademicLevel,
  ADMIN_EMAIL,
  ExamResult,
  RouteState,
  StreamType,
  StudyHistoryEntry,
  UserProfile,
} from './types';

const INITIAL_ROUTE: RouteState = {
  screen: 'home',
  selectedTrack: null,
  selectedStream: null,
  selectedSubject: null,
  activeQuestion: null,
  activeSolution: null,
};

function getPageTitle(route: RouteState): string {
  switch (route.screen) {
    case 'stream_select':
      return route.selectedTrack || 'Choose Category';
    case 'subject_combo':
      return route.selectedStream ? `${route.selectedStream} Subjects` : 'Subject Combination';
    case 'subjects':
      return route.selectedTrack || 'Subjects';
    case 'chat':
      return route.selectedSubject || 'Ask Doubt';
    case 'solution':
      return 'Solution';
    case 'exam':
      return route.selectedSubject ? `${route.selectedSubject} Exam` : 'Exam';
    case 'history':
      return 'Study History';
    case 'profile':
      return 'Profile';
    case 'admin':
      return 'Admin Panel';
    default:
      return 'VidyaPath';
  }
}

function loadInitialGuestProfile(): UserProfile {
  const preferredLang = loadPreferredLanguage();
  const saved = loadStoredProfile(LOCAL_USER_ID);
  if (saved) {
    const normalized: UserProfile = {
      ...saved,
      uid: LOCAL_USER_ID,
      preferredLanguage: saved.preferredLanguage || preferredLang,
    };
    saveStoredProfile(normalized);
    return normalized;
  }
  const fresh = createDefaultLocalProfile(preferredLang);
  saveStoredProfile(fresh);
  return fresh;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not enabled in Firebase Console yet. Enable it under Authentication → Sign-in method, or tap Continue as Guest.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection or tap Continue as Guest.';
    default:
      return err instanceof Error ? err.message : 'Unable to authenticate right now. Please try again.';
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => loadGuestMode());
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(() =>
    loadGuestMode() ? loadInitialGuestProfile() : createDefaultLocalProfile(loadPreferredLanguage()),
  );
  const [language, setLanguage] = useState<string>(() => loadPreferredLanguage());
  const [routeStack, setRouteStack] = useState<RouteState[]>([INITIAL_ROUTE]);
  const [protectionToast, setProtectionToast] = useState<string | null>(null);

  const [doubts, setDoubts] = useState<StudyHistoryEntry[]>(() =>
    loadGuestMode() ? loadLocalDoubts() : [],
  );
  const [exams, setExams] = useState<ExamResult[]>(() =>
    loadGuestMode() ? loadLocalExams() : [],
  );
  const [historyLoading, setHistoryLoading] = useState(false);

  const [solutionLoading, setSolutionLoading] = useState(false);
  const [solutionError, setSolutionError] = useState<string | null>(null);
  const [solutionSaved, setSolutionSaved] = useState(false);

  const pendingStudentNameRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);
  const stackRef = useRef<RouteState[]>(routeStack);
  stackRef.current = routeStack;

  const isAuthenticated = Boolean(fbUser);
  const activeGuestMode = !isAuthenticated && isGuest;
  const userKey = fbUser ? fbUser.uid : LOCAL_USER_ID;
  const currentRoute = routeStack[routeStack.length - 1] ?? INITIAL_ROUTE;
  const isAdmin = Boolean(fbUser && fbUser.email === ADMIN_EMAIL && fbUser.emailVerified);

  const showProtectionNotice = useCallback((message: string) => {
    setProtectionToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setProtectionToast(null);
    }, 2200);
  }, []);

  // Firebase Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthError(null);
      setSetupError(null);

      if (!user) {
        setNeedsProfileSetup(false);
        const guestEnabled = loadGuestMode();
        setIsGuest(guestEnabled);
        if (guestEnabled) {
          setProfile(loadInitialGuestProfile());
          setDoubts(loadLocalDoubts());
          setExams(loadLocalExams());
        } else {
          setDoubts([]);
          setExams([]);
        }
        setHistoryLoading(false);
        setAuthReady(true);
        return;
      }

      // Signed in with Firebase Email & Password
      saveGuestMode(false);
      setIsGuest(false);

      const loginTime = new Date().toISOString();
      saveStoredSession({
        uid: user.uid,
        email: user.email || '',
        loginTime,
      });

      const cachedProfile = loadStoredProfile(user.uid);
      if (cachedProfile) {
        setProfile(cachedProfile);
      }

      try {
        const remoteProfile = await getUserProfile(user.uid);
        if (remoteProfile) {
          const synced: UserProfile = { ...remoteProfile, loginTime };
          setProfile(synced);
          setLanguage(synced.preferredLanguage || loadPreferredLanguage());
          savePreferredLanguage(synced.preferredLanguage || loadPreferredLanguage());
          saveStoredProfile(synced);
          setNeedsProfileSetup(false);
          updateUserProfile(user.uid, { loginTime }).catch(() => {});

          setHistoryLoading(true);
          try {
            const [remoteDoubts, remoteExams] = await Promise.all([
              listUserStudyHistory(user.uid),
              listUserExamResults(user.uid),
            ]);
            setDoubts(remoteDoubts);
            setExams(remoteExams);
          } catch {
            // Keep existing local state if list fails temporarily
          } finally {
            setHistoryLoading(false);
          }
        } else {
          setNeedsProfileSetup(true);
          setDoubts([]);
          setExams([]);
        }
      } catch {
        // Fallback smoothly if Firestore read fails right after sign-in
        if (cachedProfile) {
          setProfile(cachedProfile);
          setNeedsProfileSetup(false);
        } else {
          setNeedsProfileSetup(true);
        }
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Global content protection: block right-click, copy/cut, PrintScreen, Ctrl+P, Ctrl+S
  useEffect(() => {
    const isEditable = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
      showProtectionNotice('Content protection is active on VidyaPath.');
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
      showProtectionNotice('Copying study content is disabled.');
    };

    const handleDragStart = (e: DragEvent) => {
      if (isEditable(e.target)) return;
      e.preventDefault();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      if (e.key === 'PrintScreen') {
        e.preventDefault();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText('').catch(() => {});
          }
        } catch {
          // Ignore clipboard permission errors
        }
        showProtectionNotice('Screenshots are restricted to protect study materials.');
        return;
      }

      if (ctrlOrMeta && (key === 'p' || key === 's')) {
        e.preventDefault();
        showProtectionNotice(key === 'p' ? 'Printing is disabled.' : 'Saving this page is disabled.');
        return;
      }

      if (ctrlOrMeta && key === 'c' && !isEditable(e.target)) {
        e.preventDefault();
        showProtectionNotice('Copying study content is disabled.');
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);
    document.addEventListener('dragstart', handleDragStart);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
      document.removeEventListener('dragstart', handleDragStart);
      window.removeEventListener('keydown', handleKeyDown);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, [showProtectionNotice]);

  // Browser History API synchronization so hardware/gesture Back navigates inside the app
  useEffect(() => {
    try {
      window.history.replaceState({ depth: 0, screen: 'home' }, '');
      window.history.pushState({ depth: 0, screen: 'home', guard: true }, '');
    } catch {
      // Ignore sandbox history restrictions
    }

    const handlePopState = () => {
      stopAllSpeech();
      const current = stackRef.current;
      if (current.length > 1) {
        setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
      } else {
        try {
          window.history.pushState({ depth: 0, screen: 'home', guard: true }, '');
        } catch {
          // Ignore
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const pushRoute = useCallback((next: RouteState) => {
    stopAllSpeech();
    setRouteStack((prev) => {
      const updated = [...prev, next];
      try {
        window.history.pushState({ depth: updated.length - 1, screen: next.screen }, '');
      } catch {
        // Ignore
      }
      return updated;
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const resetToTab = useCallback((screen: 'home' | 'history' | 'profile' | 'admin') => {
    stopAllSpeech();
    if (screen === 'home') {
      setRouteStack([INITIAL_ROUTE]);
      try {
        window.history.pushState({ depth: 0, screen: 'home' }, '');
      } catch {
        // Ignore
      }
    } else {
      const next: RouteState = { screen };
      setRouteStack([INITIAL_ROUTE, next]);
      try {
        window.history.pushState({ depth: 1, screen }, '');
      } catch {
        // Ignore
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(() => {
    stopAllSpeech();
    if (stackRef.current.length > 1) {
      setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleEmailSignIn = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      pendingStudentNameRef.current = '';
      await signInWithEmailAndPassword(auth, email, password);
      setRouteStack([INITIAL_ROUTE]);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      pendingStudentNameRef.current = name.trim();
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});
      setRouteStack([INITIAL_ROUTE]);
    } catch (err) {
      pendingStudentNameRef.current = '';
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleContinueAsGuest = () => {
    setAuthError(null);
    saveGuestMode(true);
    setIsGuest(true);
    setProfile(loadInitialGuestProfile());
    setDoubts(loadLocalDoubts());
    setExams(loadLocalExams());
    setRouteStack([INITIAL_ROUTE]);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSwitchToAuth = () => {
    stopAllSpeech();
    saveGuestMode(false);
    setIsGuest(false);
    setAuthError(null);
    setRouteStack([INITIAL_ROUTE]);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleCompleteProfileSetup = async (data: {
    nickname: string;
    age: number;
    schoolName: string;
    academicLevel: AcademicLevel;
    stream: StreamType;
  }) => {
    if (!fbUser) return;
    setSetupSaving(true);
    setSetupError(null);
    const loginTime = new Date().toISOString();
    try {
      const created = await createUserProfile({
        uid: fbUser.uid,
        email: fbUser.email || '',
        nickname: data.nickname,
        age: data.age,
        schoolName: data.schoolName,
        academicLevel: data.academicLevel,
        stream: data.stream,
        preferredLanguage: language,
        loginTime,
      });
      pendingStudentNameRef.current = '';
      setProfile(created);
      saveStoredProfile(created);
      setNeedsProfileSetup(false);
      setRouteStack([INITIAL_ROUTE]);
      setHistoryLoading(true);
      try {
        const [remoteDoubts, remoteExams] = await Promise.all([
          listUserStudyHistory(fbUser.uid),
          listUserExamResults(fbUser.uid),
        ]);
        setDoubts(remoteDoubts);
        setExams(remoteExams);
      } catch {
        // Keep empty list if fresh account
      } finally {
        setHistoryLoading(false);
      }
    } catch (err) {
      setSetupError(
        err instanceof Error
          ? err.message
          : 'Unable to save your profile right now. Please try again.',
      );
    } finally {
      setSetupSaving(false);
    }
  };

  const handleLanguageChange = (code: string) => {
    setLanguage(code);
    savePreferredLanguage(code);
    if (fbUser && !needsProfileSetup) {
      const next: UserProfile = { ...profile, preferredLanguage: code };
      setProfile(next);
      saveStoredProfile(next);
      updateUserProfile(fbUser.uid, { preferredLanguage: code }).catch(() => {});
    } else if (activeGuestMode) {
      const next: UserProfile = { ...profile, preferredLanguage: code };
      setProfile(next);
      saveStoredProfile(next);
    }
  };

  const getEffectiveLockedCombo = useCallback(
    (level: AcademicLevel) => {
      const locked = loadLockedSubjectCombination(userKey, level);
      if (locked) return locked;
      if (profile.academicLevel === level && profile.stream && profile.stream !== 'None') {
        const legacy = loadSubjectCombination(userKey, level, profile.stream);
        if (legacy && legacy.length > 0) {
          return saveLockedSubjectCombination(userKey, level, profile.stream, legacy);
        }
      }
      return null;
    },
    [profile, userKey],
  );

  const handleSelectLevel = (level: AcademicLevel) => {
    if (level === 'Class 11' || level === 'Class 12') {
      const locked = getEffectiveLockedCombo(level);
      if (locked) {
        pushRoute({
          screen: 'subjects',
          selectedTrack: level,
          selectedStream: locked.stream as StreamType,
          selectedSemester: null,
          selectedSubject: null,
        });
        return;
      }
      pushRoute({
        screen: 'stream_select',
        selectedTrack: level,
        selectedStream: null,
        selectedSemester: null,
        selectedSubject: null,
      });
    } else {
      pushRoute({
        screen: 'subjects',
        selectedTrack: level,
        selectedStream: 'None',
        selectedSemester: null,
        selectedSubject: null,
      });
    }
  };

  const handleOpenMyTrack = () => {
    if (profile.academicLevel === 'Class 11' || profile.academicLevel === 'Class 12') {
      const locked = getEffectiveLockedCombo(profile.academicLevel);
      if (locked) {
        pushRoute({
          screen: 'subjects',
          selectedTrack: profile.academicLevel,
          selectedStream: locked.stream as StreamType,
          selectedSemester: null,
          selectedSubject: null,
        });
        return;
      }
      if (profile.stream && profile.stream !== 'None') {
        pushRoute({
          screen: 'subject_combo',
          selectedTrack: profile.academicLevel,
          selectedStream: profile.stream,
          selectedSemester: null,
          selectedSubject: null,
        });
      } else {
        pushRoute({
          screen: 'stream_select',
          selectedTrack: profile.academicLevel,
          selectedSemester: null,
          selectedSubject: null,
        });
      }
    } else {
      pushRoute({
        screen: 'subjects',
        selectedTrack: profile.academicLevel,
        selectedStream: 'None',
        selectedSemester: null,
        selectedSubject: null,
      });
    }
  };

  const requestSolution = useCallback(
    async (
      question: string,
      subject: string,
      level: AcademicLevel,
      stream: StreamType,
      langCode: string,
      semester?: string | null,
    ) => {
      setSolutionLoading(true);
      setSolutionError(null);
      setSolutionSaved(false);
      const effectiveLangCode = getEffectiveLanguageCode(subject, langCode);
      const langInfo = getLanguageByCode(effectiveLangCode);
      const resolvedSemester = semester || getDefaultSemesterForLevel(level);
      const syllabus = getSubjectSyllabus(level, subject, resolvedSemester);
      const syllabusContext = serializeSyllabusContext(syllabus);

      try {
        const res = await fetch(apiUrl('/api/solve'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question,
            subject,
            academicLevel: level,
            stream,
            semester: resolvedSemester || '',
            syllabusContext,
            languageName: langInfo.label,
            languageCode: effectiveLangCode,
          }),
        });
        const rawText = await res.text();
        let data: { error?: string; onlySolution?: string; steps?: unknown[]; languageCode?: string } = {};
        try {
          data = rawText ? (JSON.parse(rawText) as typeof data) : {};
        } catch {
          throw new Error(
            res.status === 404
              ? 'API route /api/solve was not found (404). Please redeploy with the /api folder and vercel.json included.'
              : `Server returned an unexpected response (${res.status}). Please try again.`,
          );
        }
        if (!res.ok) {
          throw new Error(data?.error || 'Unable to solve your question right now.');
        }

        const resolvedLanguage =
          typeof data.languageCode === 'string' && data.languageCode.trim()
            ? data.languageCode.trim().toLowerCase()
            : effectiveLangCode;

        const activeSolution = {
          question,
          subject,
          academicLevel: level,
          stream,
          language: resolvedLanguage,
          onlySolution: String(data.onlySolution || ''),
          steps: Array.isArray(data.steps) ? data.steps.map(String) : [],
        };

        setRouteStack((prev) => {
          const copy = [...prev];
          const topIdx = copy.length - 1;
          if (copy[topIdx]?.screen === 'solution') {
            copy[topIdx] = { ...copy[topIdx], activeSolution };
          }
          return copy;
        });

        if (fbUser) {
          try {
            const savedEntry = await saveStudyHistory({
              userId: fbUser.uid,
              subject,
              academicLevel: level,
              stream,
              language: resolvedLanguage,
              question,
              onlySolution: activeSolution.onlySolution,
              steps: activeSolution.steps,
            });
            setDoubts((prev) => [savedEntry, ...prev]);
            setSolutionSaved(true);
          } catch {
            // Do not hide the generated solution if saving history fails
          }
        } else {
          const savedEntry = saveLocalDoubt({
            userId: LOCAL_USER_ID,
            subject,
            academicLevel: level,
            stream,
            language: resolvedLanguage,
            question,
            onlySolution: activeSolution.onlySolution,
            steps: activeSolution.steps,
          });
          setDoubts((prev) => [savedEntry, ...prev]);
          setSolutionSaved(true);
        }
      } catch (err) {
        setSolutionError(err instanceof Error ? err.message : 'Unable to generate solution.');
      } finally {
        setSolutionLoading(false);
      }
    },
    [fbUser],
  );

  const handleSendQuestion = (question: string) => {
    const level = currentRoute.selectedTrack || profile.academicLevel || 'Class 10';
    const stream = currentRoute.selectedStream || profile.stream || 'None';
    const subject = currentRoute.selectedSubject || 'General';
    const semester =
      currentRoute.selectedSemester ||
      loadSelectedSemester(userKey, level) ||
      getDefaultSemesterForLevel(level);

    pushRoute({
      screen: 'solution',
      selectedTrack: level,
      selectedStream: stream,
      selectedSemester: semester,
      selectedSubject: subject,
      activeQuestion: question,
      activeSolution: null,
    });

    requestSolution(question, subject, level, stream, language, semester);
  };

  const handleOpenHistoryEntry = (entry: StudyHistoryEntry) => {
    setSolutionLoading(false);
    setSolutionError(null);
    setSolutionSaved(true);
    pushRoute({
      screen: 'solution',
      selectedTrack: entry.academicLevel as AcademicLevel,
      selectedStream: (entry.stream || 'None') as StreamType,
      selectedSubject: entry.subject,
      activeQuestion: entry.question,
      activeSolution: {
        question: entry.question,
        subject: entry.subject,
        academicLevel: entry.academicLevel,
        stream: entry.stream || 'None',
        language: entry.language || language,
        onlySolution: entry.onlySolution,
        steps: entry.steps,
      },
    });
  };

  const handleSaveExamResult = async (resultData: Omit<ExamResult, 'id' | 'createdAt' | 'createdAtIso'>) => {
    if (fbUser) {
      const saved = await saveExamResult({
        ...resultData,
        userId: fbUser.uid,
        userEmail: fbUser.email || profile.email,
        userNickname: profile.nickname,
      });
      setExams((prev) => [saved, ...prev]);
    } else {
      const saved = saveLocalExam({ ...resultData, userId: LOCAL_USER_ID });
      setExams((prev) => [saved, ...prev]);
    }
  };

  const handleDeleteDoubt = async (id: string) => {
    if (fbUser) {
      await deleteStudyHistoryEntry(id);
    } else {
      deleteLocalDoubt(id);
    }
    setDoubts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleProfileUpdate = async (patch: {
    nickname: string;
    age: number;
    schoolName: string;
    academicLevel: AcademicLevel;
    stream: StreamType;
    preferredLanguage: string;
  }) => {
    if (fbUser) {
      await updateUserProfile(fbUser.uid, patch);
      const updated: UserProfile = {
        ...profile,
        ...patch,
        uid: fbUser.uid,
        email: fbUser.email || profile.email,
      };
      setProfile(updated);
      setLanguage(patch.preferredLanguage);
      saveStoredProfile(updated);
      savePreferredLanguage(patch.preferredLanguage);
    } else {
      const updated: UserProfile = {
        ...profile,
        ...patch,
        uid: LOCAL_USER_ID,
      };
      setProfile(updated);
      setLanguage(patch.preferredLanguage);
      saveStoredProfile(updated);
      savePreferredLanguage(patch.preferredLanguage);
    }
  };

  const handleLogoutOrReset = async () => {
    stopAllSpeech();
    if (fbUser) {
      await signOut(auth);
      clearStoredSession();
      saveGuestMode(false);
      setIsGuest(false);
      setDoubts([]);
      setExams([]);
      setNeedsProfileSetup(false);
      setRouteStack([INITIAL_ROUTE]);
    } else {
      clearAllLocalData();
      saveGuestMode(true);
      const fresh = createDefaultLocalProfile(language);
      saveStoredProfile(fresh);
      setProfile(fresh);
      setDoubts([]);
      setExams([]);
      setRouteStack([INITIAL_ROUTE]);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-6">
        <img
          src="/app-logo.png"
          alt="VidyaPath logo"
          className="w-14 h-14 object-contain mb-4"
        />
        <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8]" />
        <p className="mt-3 text-sm font-medium text-slate-600">Loading VidyaPath...</p>
      </div>
    );
  }

  if (!isAuthenticated && !isGuest) {
    return (
      <>
        <LoginView
          language={language}
          onLanguageChange={handleLanguageChange}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onContinueAsGuest={handleContinueAsGuest}
          loading={authLoading}
          error={authError}
          onClearError={() => setAuthError(null)}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (fbUser && needsProfileSetup) {
    const prefillName =
      pendingStudentNameRef.current ||
      fbUser.displayName ||
      (fbUser.email ? fbUser.email.split('@')[0] : '');
    return (
      <>
        <ProfileSetupView
          email={fbUser.email || ''}
          initialNickname={prefillName}
          language={language}
          onSubmit={handleCompleteProfileSetup}
          saving={setupSaving}
          error={setupError}
        />
        <OfflineIndicator />
      </>
    );
  }

  const activeLevel = currentRoute.selectedTrack || profile.academicLevel;
  const activeStream = currentRoute.selectedStream || profile.stream || 'None';
  const activeSubject = currentRoute.selectedSubject || 'Mathematics';
  const activeSemester =
    currentRoute.selectedSemester ||
    loadSelectedSemester(userKey, activeLevel) ||
    getDefaultSemesterForLevel(activeLevel);

  const handleSemesterChange = (nextSemester: string) => {
    saveSelectedSemester(userKey, activeLevel, nextSemester);
    setRouteStack((prev) => {
      const copy = [...prev];
      const topIdx = copy.length - 1;
      if (copy[topIdx]) {
        copy[topIdx] = { ...copy[topIdx], selectedSemester: nextSemester };
      }
      return copy;
    });
  };

  return (
    <>
      <NavigationShell
        activeScreen={currentRoute.screen}
        canGoBack={routeStack.length > 1}
        isAdmin={isAdmin}
        language={language}
        onLanguageChange={handleLanguageChange}
        onNavigateTab={(tab) => {
          if (tab === 'admin' && !isAdmin) return;
          resetToTab(tab);
        }}
        onBack={goBack}
        pageTitle={getPageTitle(currentRoute)}
      >
        {currentRoute.screen === 'home' && (
          <HomeView
            profile={profile}
            onSelectLevel={handleSelectLevel}
            onOpenMyTrack={handleOpenMyTrack}
            onOpenHistory={() => resetToTab('history')}
          />
        )}

        {currentRoute.screen === 'stream_select' && (
          <StreamSelectView
            level={activeLevel}
            onBack={goBack}
            onSelectStream={(stream) =>
              pushRoute({
                screen: 'subject_combo',
                selectedTrack: activeLevel,
                selectedStream: stream,
              })
            }
          />
        )}

        {currentRoute.screen === 'subject_combo' && (
          <SubjectCombinationView
            level={activeLevel}
            stream={activeStream}
            initialSelected={
              getEffectiveLockedCombo(activeLevel)?.subjects ??
              loadSubjectCombination(userKey, activeLevel, activeStream)
            }
            onBack={goBack}
            onConfirm={(selectedNames) => {
              const saved = saveLockedSubjectCombination(
                userKey,
                activeLevel,
                activeStream,
                selectedNames,
                true,
              );
              const finalStream = (saved?.stream || activeStream) as StreamType;
              if (!saved) {
                saveSubjectCombination(userKey, activeLevel, activeStream, selectedNames);
              }
              if (profile.academicLevel === activeLevel && profile.stream !== finalStream) {
                const updated: UserProfile = { ...profile, stream: finalStream };
                setProfile(updated);
                saveStoredProfile(updated);
                if (fbUser) {
                  updateUserProfile(fbUser.uid, { stream: finalStream }).catch(() => {});
                }
              }
              const subjectsRoute: RouteState = {
                screen: 'subjects',
                selectedTrack: activeLevel,
                selectedStream: finalStream,
                selectedSemester: activeSemester,
              };
              setRouteStack([INITIAL_ROUTE, subjectsRoute]);
              try {
                window.history.pushState({ depth: 1, screen: 'subjects' }, '');
              } catch {
                // Ignore
              }
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        )}

        {currentRoute.screen === 'subjects' && (() => {
          const lockedCombo =
            activeLevel === 'Class 11' || activeLevel === 'Class 12'
              ? getEffectiveLockedCombo(activeLevel)
              : null;
          return (
            <SubjectListView
              level={activeLevel}
              stream={(lockedCombo?.stream as StreamType) || activeStream}
              selectedSemester={activeSemester}
              selectedSubjectNames={
                lockedCombo
                  ? lockedCombo.subjects
                  : activeLevel === 'Class 11' || activeLevel === 'Class 12'
                    ? loadSubjectCombination(userKey, activeLevel, activeStream)
                    : null
              }
              isCombinationLocked={Boolean(lockedCombo)}
              onBack={goBack}
              onSemesterChange={handleSemesterChange}
              onChangeCombination={() => {
                clearLockedSubjectCombination(userKey, activeLevel);
                pushRoute({
                  screen: 'stream_select',
                  selectedTrack: activeLevel,
                  selectedStream: null,
                  selectedSemester: activeSemester,
                  selectedSubject: null,
                });
              }}
              onSelectSubject={(subjectName) =>
                pushRoute({
                  screen: 'chat',
                  selectedTrack: activeLevel,
                  selectedStream: (lockedCombo?.stream as StreamType) || activeStream,
                  selectedSemester: activeSemester,
                  selectedSubject: subjectName,
                })
              }
              onTakeExam={(subjectName) =>
                pushRoute({
                  screen: 'exam',
                  selectedTrack: activeLevel,
                  selectedStream: (lockedCombo?.stream as StreamType) || activeStream,
                  selectedSemester: activeSemester,
                  selectedSubject: subjectName,
                })
              }
            />
          );
        })()}

        {currentRoute.screen === 'chat' && (
          <SubjectChatView
            level={activeLevel}
            stream={activeStream}
            semester={activeSemester}
            subject={activeSubject}
            language={language}
            recentEntries={doubts}
            onBack={goBack}
            onSemesterChange={handleSemesterChange}
            onTakeExam={() =>
              pushRoute({
                screen: 'exam',
                selectedTrack: activeLevel,
                selectedStream: activeStream,
                selectedSemester: activeSemester,
                selectedSubject: activeSubject,
              })
            }
            onSendQuestion={handleSendQuestion}
            onOpenHistoryEntry={handleOpenHistoryEntry}
          />
        )}

        {currentRoute.screen === 'solution' && (
          <SolutionView
            solution={currentRoute.activeSolution || null}
            loading={solutionLoading}
            error={solutionError}
            savedNotice={solutionSaved}
            onBack={goBack}
            onRetry={() => {
              if (currentRoute.activeQuestion) {
                requestSolution(
                  currentRoute.activeQuestion,
                  activeSubject,
                  activeLevel,
                  activeStream,
                  language,
                  activeSemester,
                );
              }
            }}
            onTakeExam={() =>
              pushRoute({
                screen: 'exam',
                selectedTrack: activeLevel,
                selectedStream: activeStream,
                selectedSemester: activeSemester,
                selectedSubject: activeSubject,
              })
            }
          />
        )}

        {currentRoute.screen === 'exam' && (
          <ExamView
            profile={profile}
            level={activeLevel}
            stream={activeStream}
            semester={activeSemester}
            subject={activeSubject}
            language={language}
            onBack={goBack}
            onSemesterChange={handleSemesterChange}
            onSaveResult={handleSaveExamResult}
          />
        )}

        {currentRoute.screen === 'history' && (
          <HistoryView
            doubts={doubts}
            exams={exams}
            loading={historyLoading}
            onOpenDoubt={handleOpenHistoryEntry}
            onDeleteDoubt={handleDeleteDoubt}
          />
        )}

        {currentRoute.screen === 'profile' && (
          <ProfileView
            profile={profile}
            isGuest={activeGuestMode}
            onSwitchToAuth={handleSwitchToAuth}
            lockedStreamForLevel={(lvl) => {
              const locked = getEffectiveLockedCombo(lvl);
              return locked ? (locked.stream as StreamType) : null;
            }}
            onUnlockStream={(lvl) => {
              clearLockedSubjectCombination(userKey, lvl);
            }}
            onUpdateProfile={handleProfileUpdate}
            onLogout={handleLogoutOrReset}
          />
        )}

        {currentRoute.screen === 'admin' && isAdmin && <AdminPanelView />}
      </NavigationShell>

      <OfflineIndicator />

      {protectionToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {protectionToast}
        </div>
      )}
    </>
  );
}
