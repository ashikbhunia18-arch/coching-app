import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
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
import { auth, googleProvider } from './firebase';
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
import { stopAllSpeech } from './lib/speech';
import {
  clearLockedSubjectCombination,
  clearStoredSession,
  loadLockedSubjectCombination,
  loadPreferredLanguage,
  loadSelectedSemester,
  loadStoredProfile,
  loadSubjectCombination,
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

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [language, setLanguage] = useState<string>(() => loadPreferredLanguage());
  const [routeStack, setRouteStack] = useState<RouteState[]>([INITIAL_ROUTE]);
  const [protectionToast, setProtectionToast] = useState<string | null>(null);

  const [doubts, setDoubts] = useState<StudyHistoryEntry[]>([]);
  const [exams, setExams] = useState<ExamResult[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [solutionLoading, setSolutionLoading] = useState(false);
  const [solutionError, setSolutionError] = useState<string | null>(null);
  const [solutionSaved, setSolutionSaved] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const stackRef = useRef<RouteState[]>(routeStack);
  stackRef.current = routeStack;

  const currentRoute = routeStack[routeStack.length - 1] ?? INITIAL_ROUTE;
  const isAdmin = Boolean(fbUser?.email === ADMIN_EMAIL && fbUser?.emailVerified);

  const showProtectionNotice = useCallback((message: string) => {
    setProtectionToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setProtectionToast(null);
    }, 2200);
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

  // Load user's Study History (doubts + exam results)
  const loadHistory = useCallback(async (uid: string) => {
    setHistoryLoading(true);
    try {
      const [fetchedDoubts, fetchedExams] = await Promise.all([
        listUserStudyHistory(uid),
        listUserExamResults(uid),
      ]);
      setDoubts(fetchedDoubts);
      setExams(fetchedExams);
    } catch (err) {
      console.error('Failed loading study history:', err);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  // Firebase Auth readiness gate + localStorage session persistence
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        setProfile(null);
        setNeedsProfileSetup(false);
        setDoubts([]);
        setExams([]);
        setAuthReady(true);
        return;
      }

      const nowIso = new Date().toISOString();
      saveStoredSession({
        uid: user.uid,
        email: user.email || '',
        loginTime: nowIso,
      });

      const cached = loadStoredProfile(user.uid);
      if (cached) {
        setProfile(cached);
        setLanguage(cached.preferredLanguage || loadPreferredLanguage());
      }

      setProfileLoading(!cached);
      try {
        const remote = await getUserProfile(user.uid);
        if (remote) {
          const synced = { ...remote, loginTime: nowIso };
          setProfile(synced);
          setNeedsProfileSetup(false);
          setLanguage(remote.preferredLanguage || loadPreferredLanguage());
          saveStoredProfile(synced);
          savePreferredLanguage(remote.preferredLanguage || 'en');
          await updateUserProfile(user.uid, { loginTime: nowIso }).catch(() => {});
          loadHistory(user.uid);
        } else {
          setProfile(null);
          setNeedsProfileSetup(true);
        }
      } catch (err) {
        console.error('Profile fetch error:', err);
        if (!cached) setNeedsProfileSetup(true);
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [loadHistory]);

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was canceled before finishing.');
      } else {
        setAuthError('Could not complete Google Sign-In. Please allow popups and try again.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProfileSetupSubmit = async (data: {
    nickname: string;
    age: number;
    schoolName: string;
    academicLevel: AcademicLevel;
    stream: StreamType;
  }) => {
    if (!fbUser || !fbUser.email) return;
    setSetupSaving(true);
    setSetupError(null);
    try {
      const created = await createUserProfile({
        uid: fbUser.uid,
        email: fbUser.email,
        nickname: data.nickname,
        age: data.age,
        schoolName: data.schoolName,
        academicLevel: data.academicLevel,
        stream: data.stream,
        preferredLanguage: language,
        loginTime: new Date().toISOString(),
      });
      setProfile(created);
      setNeedsProfileSetup(false);
      saveStoredProfile(created);
      loadHistory(fbUser.uid);
    } catch (err) {
      setSetupError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSetupSaving(false);
    }
  };

  const handleLanguageChange = async (code: string) => {
    setLanguage(code);
    savePreferredLanguage(code);
    if (profile && fbUser) {
      const next = { ...profile, preferredLanguage: code };
      setProfile(next);
      saveStoredProfile(next);
      await updateUserProfile(fbUser.uid, { preferredLanguage: code }).catch(() => {});
    }
  };

  const getEffectiveLockedCombo = useCallback(
    (level: AcademicLevel) => {
      if (!fbUser) return null;
      const locked = loadLockedSubjectCombination(fbUser.uid, level);
      if (locked) return locked;
      if (
        profile &&
        profile.academicLevel === level &&
        profile.stream &&
        profile.stream !== 'None'
      ) {
        const legacy = loadSubjectCombination(fbUser.uid, level, profile.stream);
        if (legacy && legacy.length > 0) {
          return saveLockedSubjectCombination(fbUser.uid, level, profile.stream, legacy);
        }
      }
      return null;
    },
    [fbUser, profile],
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
    if (!profile || !fbUser) return;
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
        const res = await fetch('/api/solve', {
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

        if (fbUser && profile) {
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
        }
      } catch (err) {
        setSolutionError(err instanceof Error ? err.message : 'Unable to generate solution.');
      } finally {
        setSolutionLoading(false);
      }
    },
    [fbUser, profile],
  );

  const handleSendQuestion = (question: string) => {
    const level = currentRoute.selectedTrack || profile?.academicLevel || 'Class 10';
    const stream = currentRoute.selectedStream || profile?.stream || 'None';
    const subject = currentRoute.selectedSubject || 'General';
    const semester =
      currentRoute.selectedSemester ||
      (fbUser ? loadSelectedSemester(fbUser.uid, level) : null) ||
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
    const saved = await saveExamResult(resultData);
    setExams((prev) => [saved, ...prev]);
  };

  const handleDeleteDoubt = async (id: string) => {
    await deleteStudyHistoryEntry(id);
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
    if (!fbUser || !profile) return;
    await updateUserProfile(fbUser.uid, patch);
    const updated: UserProfile = {
      ...profile,
      ...patch,
    };
    setProfile(updated);
    setLanguage(patch.preferredLanguage);
    saveStoredProfile(updated);
    savePreferredLanguage(patch.preferredLanguage);
  };

  const handleLogout = async () => {
    stopAllSpeech();
    clearStoredSession();
    setRouteStack([INITIAL_ROUTE]);
    await signOut(auth);
  };

  // Boot loading screen
  if (!authReady || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8FA]">
        <div className="text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#1D4ED8] mx-auto" />
          <p className="mt-3 text-sm font-medium text-slate-600">Loading VidyaPath...</p>
        </div>
      </div>
    );
  }

  // Unauthenticated -> Login screen
  if (!fbUser) {
    return (
      <LoginView
        language={language}
        onLanguageChange={handleLanguageChange}
        onGoogleLogin={handleGoogleLogin}
        loading={authLoading}
        error={authError}
      />
    );
  }

  // First login -> Mandatory Profile Setup
  if (needsProfileSetup || !profile) {
    return (
      <ProfileSetupView
        email={fbUser.email || ''}
        initialNickname={fbUser.displayName?.split(' ')[0] || ''}
        language={language}
        onSubmit={handleProfileSetupSubmit}
        saving={setupSaving}
        error={setupError}
      />
    );
  }

  const activeLevel = currentRoute.selectedTrack || profile.academicLevel;
  const activeStream = currentRoute.selectedStream || profile.stream || 'None';
  const activeSubject = currentRoute.selectedSubject || 'Mathematics';
  const activeSemester =
    currentRoute.selectedSemester ||
    loadSelectedSemester(fbUser.uid, activeLevel) ||
    getDefaultSemesterForLevel(activeLevel);

  const handleSemesterChange = (nextSemester: string) => {
    saveSelectedSemester(fbUser.uid, activeLevel, nextSemester);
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
              loadSubjectCombination(fbUser.uid, activeLevel, activeStream)
            }
            onBack={goBack}
            onConfirm={(selectedNames) => {
              const saved = saveLockedSubjectCombination(
                fbUser.uid,
                activeLevel,
                activeStream,
                selectedNames,
                true,
              );
              const finalStream = (saved?.stream || activeStream) as StreamType;
              if (!saved) {
                saveSubjectCombination(fbUser.uid, activeLevel, activeStream, selectedNames);
              }
              if (profile.academicLevel === activeLevel && profile.stream !== finalStream) {
                const updated: UserProfile = { ...profile, stream: finalStream };
                setProfile(updated);
                saveStoredProfile(updated);
                updateUserProfile(fbUser.uid, { stream: finalStream }).catch(() => {});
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
                    ? loadSubjectCombination(fbUser.uid, activeLevel, activeStream)
                    : null
              }
              isCombinationLocked={Boolean(lockedCombo)}
              onBack={goBack}
              onSemesterChange={handleSemesterChange}
              onChangeCombination={() => {
                if (fbUser) {
                  clearLockedSubjectCombination(fbUser.uid, activeLevel);
                }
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
            lockedStreamForLevel={(lvl) => {
              const locked = getEffectiveLockedCombo(lvl);
              return locked ? (locked.stream as StreamType) : null;
            }}
            onUnlockStream={(lvl) => {
              if (fbUser) {
                clearLockedSubjectCombination(fbUser.uid, lvl);
              }
            }}
            onUpdateProfile={handleProfileUpdate}
            onLogout={handleLogout}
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
