import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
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
import { MapPointingView } from './components/map/MapPointingView';
import { NavigationShell } from './components/NavigationShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { ScoreView } from './components/ScoreView';
import { SolutionView } from './components/SolutionView';
import { SubjectChatView } from './components/SubjectChatView';
import { getEffectiveLanguageCode, getLanguageByCode } from './data/curriculum';
import { getLocalizedSubjectName } from './data/subjectUiText';
import {
  getDefaultSemesterForLevel,
  getSubjectSyllabus,
  serializeSyllabusContext,
} from './data/syllabus';
import {
  auth,
  browserPopupRedirectResolver,
  googleProvider,
  warmUpGoogleAuth,
} from './firebase';
import { apiUrl } from './lib/api';
import {
  adminSyncAllUsersToLeaderboard,
  createUserProfile,
  deleteStudyHistoryEntry,
  deleteUserAvatar,
  getUserAvatar,
  getUserProfile,
  listUserExamResults,
  listUserStudyHistory,
  logUserActivity,
  saveExamResult,
  saveStudyHistory,
  saveUserAvatar,
  syncLeaderboardEntry,
  updateUserProfile,
} from './lib/firestoreService';
import { getAppStrings } from './lib/i18n';
import { stopAllSpeech } from './lib/speech';
import {
  clearLockedSubjectCombination,
  clearStoredAvatar,
  clearStoredSession,
  loadLockedSubjectCombination,
  loadPreferredLanguage,
  loadSelectedSemester,
  loadStoredAvatar,
  loadStoredProfile,
  loadSubjectCombination,
  saveGuestMode,
  saveLockedSubjectCombination,
  savePreferredLanguage,
  saveSelectedSemester,
  saveStoredAvatar,
  saveStoredProfile,
  saveStoredSession,
  saveSubjectCombination,
} from './lib/storage';
import {
  AcademicLevel,
  ActivityAction,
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

function computeAvgPct(list: ExamResult[]): number {
  if (!list.length) return 0;
  const total = list.reduce((sum, item) => sum + (Number(item.percentage) || 0), 0);
  return Math.max(0, Math.min(100, Math.round(total / list.length)));
}

function getPageTitle(route: RouteState, language: string): string {
  const t = getAppStrings(language);
  switch (route.screen) {
    case 'stream_select':
      return route.selectedTrack || t.subjects.chooseCategory;
    case 'subject_combo':
      return route.selectedStream ? `${route.selectedStream}` : t.subjects.chooseCombo;
    case 'subjects':
      return route.selectedTrack || t.subjects.yourSubjects;
    case 'chat':
      return route.selectedSubject
        ? getLocalizedSubjectName(route.selectedSubject, getEffectiveLanguageCode(route.selectedSubject, language))
        : t.subjects.askDoubt;
    case 'solution':
      return t.solution.onlySolution;
    case 'exam':
      return route.selectedSubject
        ? `${getLocalizedSubjectName(route.selectedSubject, getEffectiveLanguageCode(route.selectedSubject, language))} ${t.exam.examSuffix}`
        : t.subjects.takeExam;
    case 'map_pointing':
      return t.nav.maps;
    case 'score':
      return language === 'bn'
        ? 'স্কোর ও বিদ্যা পয়েন্ট'
        : language === 'hi'
          ? 'स्कोर और विद्या पॉइंट्स'
          : 'Score & Vidya Points';
    case 'history':
      return t.nav.history;
    case 'profile':
      return t.nav.profile;
    case 'admin':
      return t.nav.admin;
    default:
      return 'VidyaPath';
  }
}

function isCapacitorWebView(): boolean {
  if (typeof window === 'undefined') return false;
  const { protocol, hostname, port } = window.location;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isAndroid = /android/i.test(ua);
  const isAndroidWv = isAndroid && /;\s*wv\)/i.test(ua);
  const hasCap = Boolean(
    (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.(),
  );
  return (
    hasCap ||
    protocol === 'capacitor:' ||
    protocol === 'ionic:' ||
    protocol === 'file:' ||
    isAndroidWv ||
    (isAndroid && (protocol === 'https:' || protocol === 'http:') && hostname === 'localhost' && !port)
  );
}

function isIOSStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const standalone =
    (navigator as { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;
  return isIOS && standalone;
}

function centerPopupFeatures(width = 500, height = 620): string {
  const sx = typeof window.screenX === 'number' ? window.screenX : 0;
  const sy = typeof window.screenY === 'number' ? window.screenY : 0;
  const ow = typeof window.outerWidth === 'number' && window.outerWidth > 0 ? window.outerWidth : 1024;
  const oh = typeof window.outerHeight === 'number' && window.outerHeight > 0 ? window.outerHeight : 768;
  const left = Math.max(0, Math.round(sx + (ow - width) / 2));
  const top = Math.max(0, Math.round(sy + (oh - height) / 2));
  return `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`;
}

function getAuthErrorCode(err: unknown): string {
  return err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '';
}

function mapGoogleAuthError(err: unknown): string {
  const code = getAuthErrorCode(err);
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing login. Click Continue with Google and finish choosing your account. (auth/popup-closed-by-user)';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open or cancelled. Close any extra popup and try again. (auth/cancelled-popup-request)';
    case 'auth/popup-blocked':
      return isCapacitorWebView()
        ? 'Android WebView blocks Google Sign-In popups. Open https://coching-app-tawny.vercel.app in a regular browser to sign in with Google.'
        : 'Your browser blocked the Google Sign-In popup. In JioSphere, click the green shield (Ad-block) icon at the top right and turn it off for this site — or allow pop-ups in browser settings (Chrome, Edge, Firefox, Safari, Brave) — then click Continue with Google again. (auth/popup-blocked)';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google Sign-In is blocked in this browser mode (e.g. strict privacy or WebView). Open this link in a regular browser window. (auth/operation-not-supported-in-this-environment)';
    case 'auth/unauthorized-domain': {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
      return `Domain "${host}" is not authorized in Firebase Console. Add "${host}" under Authentication → Settings → Authorized domains. (auth/unauthorized-domain)`;
    }
    case 'auth/network-request-failed':
      return 'Network error while contacting Google Sign-In. Check your internet connection or disable strict tracking/ad blockers and try again. (auth/network-request-failed)';
    default: {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google right now. Please try again.';
      return code ? `${msg} (${code})` : msg;
    }
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [setupSaving, setSetupSaving] = useState(false);
  const [setupError, setSetupError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(() => loadStoredProfile());
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => {
    const p = loadStoredProfile();
    return p ? loadStoredAvatar(p.uid) : null;
  });
  const [language, setLanguage] = useState<string>(() => loadPreferredLanguage());
  const [routeStack, setRouteStack] = useState<RouteState[]>([INITIAL_ROUTE]);
  const [protectionToast, setProtectionToast] = useState<string | null>(null);

  const [doubts, setDoubts] = useState<StudyHistoryEntry[]>([]);
  const [exams, setExams] = useState<ExamResult[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [solutionLoading, setSolutionLoading] = useState(false);
  const [solutionError, setSolutionError] = useState<string | null>(null);
  const [solutionSaved, setSolutionSaved] = useState(false);

  const lastBackPressRef = useRef<number>(0);
  const skipNextPopRef = useRef<boolean>(false);
  const skipPopTimerRef = useRef<number | null>(null);
  const loginInFlightRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);
  const stackRef = useRef<RouteState[]>(routeStack);
  stackRef.current = routeStack;
  const isProfileSetupActive = Boolean(authReady && fbUser && (needsProfileSetup || !profile));
  const isProfileSetupActiveRef = useRef<boolean>(isProfileSetupActive);
  isProfileSetupActiveRef.current = isProfileSetupActive;
  const setupSavingRef = useRef<boolean>(setupSaving);
  setupSavingRef.current = setupSaving;
  const fbUserRef = useRef<User | null>(fbUser);
  fbUserRef.current = fbUser;
  const abandonSetupInFlightRef = useRef<boolean>(false);

  const userKey = fbUser ? fbUser.uid : '';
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

  // Firebase Auth state listener (Google Login)
  useEffect(() => {
    saveGuestMode(false);
    warmUpGoogleAuth();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setSetupError(null);

      if (!user) {
        setNeedsProfileSetup(false);
        setProfile(null);
        setAvatarUrl(null);
        setDoubts([]);
        setExams([]);
        setHistoryLoading(false);
        setAuthReady(true);
        return;
      }

      setAuthError(null);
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
      setAvatarUrl(loadStoredAvatar(user.uid));
      getUserAvatar(user.uid)
        .then((remoteAvatar) => {
          if (remoteAvatar) {
            setAvatarUrl(remoteAvatar);
            saveStoredAvatar(user.uid, remoteAvatar);
          } else {
            setAvatarUrl(null);
            clearStoredAvatar(user.uid);
          }
        })
        .catch(() => {
          // Keep cached avatar if temporary network error
        });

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
          logUserActivity({
            userId: user.uid,
            userEmail: user.email || synced.email,
            userNickname: synced.nickname,
            action: 'app_open',
            screen: 'home',
            academicLevel: synced.academicLevel,
            details: `Opened app (${synced.academicLevel}${synced.stream && synced.stream !== 'None' ? ` · ${synced.stream}` : ''})`,
          }).catch(() => {});

          setHistoryLoading(true);
          try {
            const [remoteDoubts, remoteExams] = await Promise.all([
              listUserStudyHistory(user.uid),
              listUserExamResults(user.uid),
            ]);
            setDoubts(remoteDoubts);
            setExams(remoteExams);
            syncLeaderboardEntry({
              uid: user.uid,
              nickname: synced.nickname,
              academicLevel: synced.academicLevel,
              stream: synced.stream,
              examCount: remoteExams.length,
              avgPercentage: computeAvgPct(remoteExams),
            }).catch(() => {});
            if (user.email === ADMIN_EMAIL && user.emailVerified) {
              adminSyncAllUsersToLeaderboard().catch(() => {});
            }
          } catch {
            // Keep existing list if temporary read failure
          } finally {
            setHistoryLoading(false);
          }
        } else {
          setNeedsProfileSetup(true);
          setDoubts([]);
          setExams([]);
        }
      } catch {
        if (cachedProfile) {
          setProfile(cachedProfile);
          setNeedsProfileSetup(false);
          logUserActivity({
            userId: user.uid,
            userEmail: user.email || cachedProfile.email,
            userNickname: cachedProfile.nickname,
            action: 'app_open',
            screen: 'home',
            academicLevel: cachedProfile.academicLevel,
            details: `Opened app (cached session · ${cachedProfile.academicLevel})`,
          }).catch(() => {});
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

  // Native Capacitor Android Back button + PC/Mobile Browser History API synchronization
  useEffect(() => {
    const isNativeMobile = isCapacitorWebView();

    try {
      if (isNativeMobile) {
        window.history.replaceState({ vpDepth: 0, screen: 'root' }, '');
        window.history.pushState({ vpDepth: 0, screen: 'home', guard: true }, '');
      } else {
        window.history.replaceState({ vpDepth: 0, screen: 'home' }, '');
      }
    } catch {
      // Ignore sandbox history restrictions
    }

    const handleBackAction = (fromNative: boolean, stateDepth?: number) => {
      stopAllSpeech();

      // If the user presses Back while creating their profile, cancel setup and sign out
      // so they must log in again freshly. Minimizing/switching tabs never triggers popstate.
      if (isProfileSetupActiveRef.current) {
        if (setupSavingRef.current || abandonSetupInFlightRef.current) {
          return;
        }
        abandonSetupInFlightRef.current = true;
        const activeUid = fbUserRef.current?.uid;
        clearStoredSession();
        if (activeUid) clearStoredAvatar(activeUid);
        setFbUser(null);
        setNeedsProfileSetup(false);
        setProfile(null);
        setAvatarUrl(null);
        setDoubts([]);
        setExams([]);
        setSetupError(null);
        setAuthError(null);
        setRouteStack([INITIAL_ROUTE]);
        try {
          window.history.replaceState({ vpDepth: 0, screen: 'login' }, '');
        } catch {
          // Ignore sandbox history restrictions
        }
        signOut(auth)
          .catch(() => {
            // Ensure local state remains signed out even if network is slow
          })
          .finally(() => {
            abandonSetupInFlightRef.current = false;
          });
        return;
      }

      const current = stackRef.current;

      if (current.length > 1) {
        const nextLen =
          typeof stateDepth === 'number' && stateDepth >= 0 && stateDepth < current.length - 1
            ? Math.max(1, stateDepth + 1)
            : current.length - 1;
        setRouteStack((prev) => (prev.length > nextLen ? prev.slice(0, nextLen) : prev.length > 1 ? prev.slice(0, -1) : prev));
        window.scrollTo({ top: 0, behavior: 'auto' });

        if (!fromNative && isNativeMobile) {
          const st = window.history.state as { vpDepth?: number; screen?: string } | null;
          if (!st || st.screen === 'root') {
            try {
              window.history.pushState({ vpDepth: nextLen - 1, screen: 'guard', guard: true }, '');
            } catch {
              // Ignore
            }
          }
        }
        return;
      }

      // Only apply double-back exit trap inside native Android/Capacitor WebView
      if (!fromNative && !isNativeMobile) {
        return;
      }

      const now = Date.now();
      const capApp = (
        window as {
          Capacitor?: {
            Plugins?: {
              App?: {
                exitApp?: () => Promise<void> | void;
              };
            };
          };
        }
      ).Capacitor?.Plugins?.App;

      if (now - lastBackPressRef.current < 2000) {
        if (fromNative && capApp?.exitApp) {
          capApp.exitApp();
        }
        return;
      }

      lastBackPressRef.current = now;
      showProtectionNotice('Press back again to exit VidyaPath.');
      if (!fromNative) {
        try {
          window.history.pushState({ vpDepth: 0, screen: 'home', guard: true }, '');
        } catch {
          // Ignore
        }
      }
    };

    const handlePopState = (event: PopStateEvent) => {
      if (skipNextPopRef.current) {
        skipNextPopRef.current = false;
        if (skipPopTimerRef.current !== null) {
          window.clearTimeout(skipPopTimerRef.current);
          skipPopTimerRef.current = null;
        }
        return;
      }
      const st = (event.state || window.history.state) as { vpDepth?: number } | null;
      const depth = st && typeof st.vpDepth === 'number' ? st.vpDepth : undefined;
      handleBackAction(false, depth);
    };

    window.addEventListener('popstate', handlePopState);

    // Register Capacitor native Android hardware/gesture backButton listener if available
    interface ListenerHandle {
      remove?: () => Promise<void> | void;
    }
    const capAppPlugin = (
      window as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          Plugins?: {
            App?: {
              addListener?: (
                eventName: 'backButton',
                cb: (info?: { canGoBack?: boolean }) => void,
              ) => Promise<ListenerHandle> | ListenerHandle;
            };
          };
        };
      }
    ).Capacitor?.Plugins?.App;

    let disposed = false;
    let activeHandle: ListenerHandle | null = null;

    if (capAppPlugin?.addListener) {
      const maybePromise = capAppPlugin.addListener('backButton', () => {
        handleBackAction(true);
      });
      Promise.resolve(maybePromise)
        .then((handle) => {
          if (disposed) {
            handle?.remove?.();
          } else {
            activeHandle = handle;
          }
        })
        .catch(() => {
          // Ignore listener registration errors on non-native environments
        });
    }

    return () => {
      disposed = true;
      window.removeEventListener('popstate', handlePopState);
      activeHandle?.remove?.();
      if (skipPopTimerRef.current !== null) {
        window.clearTimeout(skipPopTimerRef.current);
        skipPopTimerRef.current = null;
      }
    };
  }, [showProtectionNotice]);

  // Push a dedicated browser history entry whenever Profile Setup opens so pressing the
  // PC/browser Back button stays on the app and cleanly triggers sign-out back to Login.
  // Minimizing the browser window, switching tabs, or losing focus does not affect this.
  useEffect(() => {
    if (!isProfileSetupActive || abandonSetupInFlightRef.current) return;
    try {
      const currentState = window.history.state as { screen?: string } | null;
      if (currentState?.screen !== 'profile_setup') {
        window.history.pushState({ vpDepth: 0, screen: 'profile_setup' }, '');
      }
    } catch {
      // Ignore sandbox history restrictions
    }
  }, [isProfileSetupActive]);

  const pushRoute = useCallback((next: RouteState) => {
    stopAllSpeech();
    skipNextPopRef.current = false;
    const nextDepth = stackRef.current.length;
    setRouteStack((prev) => [...prev, next]);
    try {
      window.history.pushState({ vpDepth: nextDepth, screen: next.screen }, '');
    } catch {
      // Ignore
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const resetToTab = useCallback((screen: 'home' | 'score' | 'history' | 'profile' | 'admin') => {
    stopAllSpeech();
    skipNextPopRef.current = false;
    if (screen === 'home') {
      setRouteStack([INITIAL_ROUTE]);
      try {
        window.history.replaceState({ vpDepth: 0, screen: 'home' }, '');
      } catch {
        // Ignore
      }
    } else {
      const next: RouteState = { screen };
      const prevTop = stackRef.current[stackRef.current.length - 1];
      setRouteStack([INITIAL_ROUTE, next]);
      try {
        if (prevTop?.screen === screen && stackRef.current.length === 2) {
          window.history.replaceState({ vpDepth: 1, screen }, '');
        } else {
          window.history.pushState({ vpDepth: 1, screen }, '');
        }
      } catch {
        // Ignore
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const goBack = useCallback(() => {
    stopAllSpeech();
    if (stackRef.current.length > 1) {
      const st = window.history.state as { vpDepth?: number } | null;
      setRouteStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
      if (st && typeof st.vpDepth === 'number' && st.vpDepth > 0) {
        skipNextPopRef.current = true;
        if (skipPopTimerRef.current !== null) {
          window.clearTimeout(skipPopTimerRef.current);
        }
        skipPopTimerRef.current = window.setTimeout(() => {
          skipNextPopRef.current = false;
          skipPopTimerRef.current = null;
        }, 250);
        try {
          window.history.back();
        } catch {
          skipNextPopRef.current = false;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleGoogleLogin = async () => {
    if (isCapacitorWebView()) {
      setAuthError(
        'Google Sign-In cannot open inside an Android WebView APK (Chrome shows "The requested action is invalid."). Open https://coching-app-tawny.vercel.app in a regular browser to sign in with Google.',
      );
      return;
    }
    if (loginInFlightRef.current) return;

    // Open popup synchronously inside the direct click/tap gesture so Safari,
    // Firefox, Edge, Brave, Opera, and Chrome do not block it after Firebase's
    // internal async auth iframe/config awaits.
    let preOpened: Window | null = null;
    let origOpen: typeof window.open | null = null;
    let wrappedOpen: typeof window.open | null = null;
    let safetyTimer: number | null = null;
    let consumed = false;

    const restoreWindowOpen = () => {
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      if (origOpen && wrappedOpen && window.open === wrappedOpen) {
        window.open = origOpen;
      }
    };

    if (!isIOSStandalone()) {
      try {
        preOpened = window.open('', 'vidyapath_google_auth', centerPopupFeatures());
      } catch {
        preOpened = null;
      }

      // Some browsers (e.g. JioSphere, Brave, Opera) block sized popup windows
      // while allowing a standard tab opened synchronously from a user click.
      if (!preOpened) {
        try {
          preOpened = window.open('', 'vidyapath_google_auth');
        } catch {
          preOpened = null;
        }
      }

      if (!preOpened) {
        setAuthError(mapGoogleAuthError({ code: 'auth/popup-blocked' }));
        return;
      }

      try {
        const doc = preOpened.document;
        doc.title = 'VidyaPath — Google Sign-In';
        if (doc.body) {
          doc.body.style.fontFamily = 'system-ui, -apple-system, sans-serif';
          doc.body.style.display = 'flex';
          doc.body.style.alignItems = 'center';
          doc.body.style.justifyContent = 'center';
          doc.body.style.minHeight = '100vh';
          doc.body.style.margin = '0';
          doc.body.style.background = '#F7F8FA';
          doc.body.style.color = '#334155';
          doc.body.style.fontSize = '15px';
          doc.body.textContent = 'Connecting to Google Sign-In...';
        }
      } catch {
        // Ignore cross-origin styling errors
      }

      origOpen = window.open.bind(window);
      wrappedOpen = ((url?: string | URL, target?: string, features?: string) => {
        if (!consumed && preOpened && !preOpened.closed) {
          const urlStr =
            typeof url === 'string' ? url : url instanceof URL ? url.toString() : '';
          if (urlStr) {
            consumed = true;
            restoreWindowOpen();
            try {
              preOpened.location.replace(urlStr);
              preOpened.focus();
            } catch {
              // Ignore focus errors in strict browsers
            }
            return preOpened;
          }
        }
        restoreWindowOpen();
        return origOpen ? origOpen(url, target, features) : null;
      }) as typeof window.open;
      window.open = wrappedOpen;
      safetyTimer = window.setTimeout(restoreWindowOpen, 10_000);
    }

    loginInFlightRef.current = true;
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      if (result.user) {
        setAuthError(null);
        setRouteStack([INITIAL_ROUTE]);
      }
    } catch (err) {
      setAuthError(mapGoogleAuthError(err));
    } finally {
      restoreWindowOpen();
      if (!consumed && preOpened && !preOpened.closed) {
        try {
          preOpened.close();
        } catch {
          // Ignore close errors
        }
      }
      loginInFlightRef.current = false;
      setAuthLoading(false);
    }
  };

  const handleCompleteProfileSetup = async (data: {
    nickname: string;
    age: number;
    schoolName: string;
    academicLevel: AcademicLevel;
    stream: StreamType;
    avatarDataUrl?: string | null;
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
      if (data.avatarDataUrl) {
        try {
          await saveUserAvatar(fbUser.uid, data.avatarDataUrl);
          setAvatarUrl(data.avatarDataUrl);
          saveStoredAvatar(fbUser.uid, data.avatarDataUrl);
        } catch {
          // Non-fatal: student can retry uploading avatar from Profile later
        }
      }
      setProfile(created);
      saveStoredProfile(created);
      setNeedsProfileSetup(false);
      setRouteStack([INITIAL_ROUTE]);
      try {
        window.history.replaceState({ vpDepth: 0, screen: 'home' }, '');
      } catch {
        // Ignore sandbox history restrictions
      }
      logUserActivity({
        userId: fbUser.uid,
        userEmail: fbUser.email || created.email,
        userNickname: created.nickname,
        action: 'login',
        screen: 'home',
        academicLevel: created.academicLevel,
        details: `Completed signup (${created.schoolName})`,
      }).catch(() => {});
      setHistoryLoading(true);
      let loadedExams: ExamResult[] = [];
      try {
        const [remoteDoubts, remoteExams] = await Promise.all([
          listUserStudyHistory(fbUser.uid),
          listUserExamResults(fbUser.uid),
        ]);
        loadedExams = remoteExams;
        setDoubts(remoteDoubts);
        setExams(remoteExams);
      } catch {
        // Fresh account
      } finally {
        setHistoryLoading(false);
      }
      syncLeaderboardEntry({
        uid: fbUser.uid,
        nickname: created.nickname,
        academicLevel: created.academicLevel,
        stream: created.stream,
        examCount: loadedExams.length,
        avgPercentage: computeAvgPct(loadedExams),
      }).catch(() => {});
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
    if (fbUser && profile && !needsProfileSetup) {
      const next: UserProfile = { ...profile, preferredLanguage: code };
      setProfile(next);
      saveStoredProfile(next);
      updateUserProfile(fbUser.uid, { preferredLanguage: code }).catch(() => {});
      logUserActivity({
        userId: fbUser.uid,
        userEmail: fbUser.email || profile.email,
        userNickname: profile.nickname,
        action: 'change_language',
        screen: currentRoute.screen,
        academicLevel: profile.academicLevel,
        details: `Switched language to ${code}`,
      }).catch(() => {});
    }
  };

  const trackActivity = useCallback(
    (
      action: ActivityAction,
      meta?: { screen?: string; subject?: string; academicLevel?: string; details?: string },
    ) => {
      if (!fbUser || !profile || needsProfileSetup) return;
      logUserActivity({
        userId: fbUser.uid,
        userEmail: fbUser.email || profile.email,
        userNickname: profile.nickname,
        action,
        screen: meta?.screen || currentRoute.screen,
        subject: meta?.subject || currentRoute.selectedSubject || '',
        academicLevel: meta?.academicLevel || currentRoute.selectedTrack || profile.academicLevel || '',
        details: meta?.details || '',
      }).catch(() => {});
    },
    [fbUser, profile, needsProfileSetup, currentRoute.screen, currentRoute.selectedSubject, currentRoute.selectedTrack],
  );

  // Track which screen the user is currently viewing (deduped in logUserActivity)
  const lastTrackedRouteRef = useRef('');
  useEffect(() => {
    if (!authReady || !fbUser || !profile || needsProfileSetup) return;
    if (currentRoute.screen === 'admin') return;
    const key = `${currentRoute.screen}|${currentRoute.selectedTrack || ''}|${currentRoute.selectedSubject || ''}|${currentRoute.selectedMapSubject || ''}`;
    if (lastTrackedRouteRef.current === key) return;
    lastTrackedRouteRef.current = key;
    const detail =
      currentRoute.screen === 'map_pointing'
        ? `Opened ${currentRoute.selectedMapSubject || 'Geography'} Map Pointing`
        : currentRoute.selectedSubject
          ? `Viewing ${currentRoute.selectedSubject}`
          : currentRoute.selectedTrack
            ? `Viewing ${currentRoute.selectedTrack}`
            : `Viewing ${currentRoute.screen}`;
    trackActivity('view_screen', {
      screen: currentRoute.screen,
      subject: currentRoute.selectedSubject || currentRoute.selectedMapSubject || '',
      academicLevel: currentRoute.selectedTrack || profile.academicLevel,
      details: detail,
    });
  }, [
    authReady,
    fbUser,
    profile,
    needsProfileSetup,
    currentRoute.screen,
    currentRoute.selectedTrack,
    currentRoute.selectedSubject,
    currentRoute.selectedMapSubject,
    trackActivity,
  ]);

  // Track when a student reopens/resumes the app or PWA from background
  const hiddenAtRef = useRef<number | null>(null);
  const lastLoginTouchRef = useRef<number>(0);
  useEffect(() => {
    if (!authReady || !fbUser || !profile || needsProfileSetup) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (document.visibilityState === 'visible' && hiddenAtRef.current !== null) {
        const awayMs = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (awayMs < 15_000) return;

        const awaySec = Math.round(awayMs / 1000);
        const awayLabel =
          awaySec >= 3600
            ? `${Math.floor(awaySec / 3600)}h ${Math.floor((awaySec % 3600) / 60)}m`
            : awaySec >= 60
              ? `${Math.floor(awaySec / 60)}m`
              : `${awaySec}s`;

        const screenNow = stackRef.current[stackRef.current.length - 1]?.screen || 'home';
        if (screenNow !== 'admin') {
          trackActivity('app_open', {
            screen: screenNow,
            academicLevel: profile.academicLevel,
            details: `Returned to app after ${awayLabel}`,
          });
        }

        if (Date.now() - lastLoginTouchRef.current >= 60_000) {
          lastLoginTouchRef.current = Date.now();
          const resumedAt = new Date().toISOString();
          updateUserProfile(fbUser.uid, { loginTime: resumedAt }).catch(() => {});
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [authReady, fbUser, profile, needsProfileSetup, trackActivity]);

  const getEffectiveLockedCombo = useCallback(
    (level: AcademicLevel) => {
      if (!userKey) return null;
      const locked = loadLockedSubjectCombination(userKey, level);
      if (locked) return locked;
      if (profile && profile.academicLevel === level && profile.stream && profile.stream !== 'None') {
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
    if (!profile) return;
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
      if (!fbUser) return;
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
      } catch (err) {
        setSolutionError(err instanceof Error ? err.message : 'Unable to generate solution.');
      } finally {
        setSolutionLoading(false);
      }
    },
    [fbUser],
  );

  const handleSendQuestion = (question: string) => {
    if (!profile) return;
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
    trackActivity('ask_question', {
      screen: 'solution',
      subject,
      academicLevel: level,
      details: question.slice(0, 220),
    });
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
    trackActivity('view_solution', {
      screen: 'solution',
      subject: entry.subject,
      academicLevel: entry.academicLevel,
      details: `Reopened: ${entry.question.slice(0, 200)}`,
    });
  };

  const handleSaveExamResult = async (resultData: Omit<ExamResult, 'id' | 'createdAt' | 'createdAtIso'>) => {
    if (!fbUser || !profile) return;
    const saved = await saveExamResult({
      ...resultData,
      userId: fbUser.uid,
      userEmail: fbUser.email || profile.email,
      userNickname: profile.nickname,
    });
    const nextExams = [saved, ...exams.filter((e) => e.id !== saved.id)];
    setExams((prev) => [saved, ...prev.filter((e) => e.id !== saved.id)]);
    syncLeaderboardEntry({
      uid: fbUser.uid,
      nickname: profile.nickname,
      academicLevel: profile.academicLevel,
      stream: profile.stream,
      examCount: nextExams.length,
      avgPercentage: computeAvgPct(nextExams),
    }).catch(() => {});
    trackActivity('submit_exam', {
      screen: 'exam',
      subject: resultData.subject,
      academicLevel: resultData.academicLevel,
      details: `Score: ${resultData.totalScore}/${resultData.maxScore} (${resultData.percentage}%)`,
    });
  };

  const handleDeleteDoubt = async (id: string) => {
    if (!fbUser) return;
    const removed = doubts.find((d) => d.id === id);
    await deleteStudyHistoryEntry(id);
    setDoubts((prev) => prev.filter((d) => d.id !== id));
    trackActivity('delete_history', {
      screen: 'history',
      subject: removed?.subject || '',
      academicLevel: removed?.academicLevel || '',
      details: removed ? `Deleted: ${removed.question.slice(0, 140)}` : 'Deleted saved question',
    });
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
      uid: fbUser.uid,
      email: fbUser.email || profile.email,
    };
    setProfile(updated);
    setLanguage(patch.preferredLanguage);
    saveStoredProfile(updated);
    savePreferredLanguage(patch.preferredLanguage);
    syncLeaderboardEntry({
      uid: fbUser.uid,
      nickname: updated.nickname,
      academicLevel: updated.academicLevel,
      stream: updated.stream,
      examCount: exams.length,
      avgPercentage: computeAvgPct(exams),
    }).catch(() => {});
    trackActivity('update_profile', {
      screen: 'profile',
      academicLevel: patch.academicLevel,
      details: `Updated profile (${patch.academicLevel}${patch.stream && patch.stream !== 'None' ? ` · ${patch.stream}` : ''}, ${patch.schoolName})`,
    });
  };

  const handleSaveAvatar = async (photoDataUrl: string) => {
    if (!fbUser) return;
    await saveUserAvatar(fbUser.uid, photoDataUrl);
    setAvatarUrl(photoDataUrl);
    saveStoredAvatar(fbUser.uid, photoDataUrl);
    trackActivity('update_profile', {
      screen: 'profile',
      details: 'Updated profile photo',
    });
  };

  const handleRemoveAvatar = async () => {
    if (!fbUser) return;
    await deleteUserAvatar(fbUser.uid);
    setAvatarUrl(null);
    clearStoredAvatar(fbUser.uid);
    trackActivity('update_profile', {
      screen: 'profile',
      details: 'Removed profile photo',
    });
  };

  const handleLogout = async () => {
    stopAllSpeech();
    if (fbUser && profile) {
      await logUserActivity({
        userId: fbUser.uid,
        userEmail: fbUser.email || profile.email,
        userNickname: profile.nickname,
        action: 'logout',
        screen: currentRoute.screen,
        academicLevel: profile.academicLevel,
        details: 'Signed out from app',
      }).catch(() => {});
    }
    const prevUid = fbUser?.uid;
    await signOut(auth);
    clearStoredSession();
    if (prevUid) clearStoredAvatar(prevUid);
    lastTrackedRouteRef.current = '';
    setProfile(null);
    setAvatarUrl(null);
    setDoubts([]);
    setExams([]);
    setNeedsProfileSetup(false);
    setRouteStack([INITIAL_ROUTE]);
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

  if (!fbUser) {
    return (
      <>
        <LoginView
          language={language}
          onLanguageChange={handleLanguageChange}
          onGoogleLogin={handleGoogleLogin}
          loading={authLoading}
          error={authError}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (needsProfileSetup || !profile) {
    return (
      <>
        <ProfileSetupView
          email={fbUser.email || ''}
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
        pageTitle={getPageTitle(currentRoute, language)}
      >
        {currentRoute.screen === 'home' && (
          <HomeView
            profile={profile}
            avatarUrl={avatarUrl}
            language={language}
            onSelectLevel={handleSelectLevel}
            onOpenMyTrack={handleOpenMyTrack}
            onOpenHistory={() => resetToTab('history')}
          />
        )}

        {currentRoute.screen === 'stream_select' && (
          <StreamSelectView
            level={activeLevel}
            language={language}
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
            language={language}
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
                window.history.pushState({ vpDepth: 1, screen: 'subjects' }, '');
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
              language={language}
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
              onSelectSubject={(subjectName) => {
                trackActivity('select_subject', {
                  screen: 'chat',
                  subject: subjectName,
                  academicLevel: activeLevel,
                  details: `Opened ${subjectName} (${activeLevel})`,
                });
                pushRoute({
                  screen: 'chat',
                  selectedTrack: activeLevel,
                  selectedStream: (lockedCombo?.stream as StreamType) || activeStream,
                  selectedSemester: activeSemester,
                  selectedSubject: subjectName,
                });
              }}
              onTakeExam={(subjectName) => {
                trackActivity('take_exam', {
                  screen: 'exam',
                  subject: subjectName,
                  academicLevel: activeLevel,
                  details: `Started ${subjectName} exam`,
                });
                pushRoute({
                  screen: 'exam',
                  selectedTrack: activeLevel,
                  selectedStream: (lockedCombo?.stream as StreamType) || activeStream,
                  selectedSemester: activeSemester,
                  selectedSubject: subjectName,
                });
              }}
              onOpenMapPointing={(mapSubj) => {
                trackActivity('open_map', {
                  screen: 'map_pointing',
                  subject: mapSubj,
                  academicLevel: activeLevel,
                  details: `Opened ${mapSubj} Map Pointing`,
                });
                pushRoute({
                  screen: 'map_pointing',
                  selectedTrack: activeLevel,
                  selectedStream: (lockedCombo?.stream as StreamType) || activeStream,
                  selectedSemester: activeSemester,
                  selectedMapSubject: mapSubj,
                });
              }}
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
            onTakeExam={() => {
              trackActivity('take_exam', {
                screen: 'exam',
                subject: activeSubject,
                academicLevel: activeLevel,
                details: `Started ${activeSubject} exam`,
              });
              pushRoute({
                screen: 'exam',
                selectedTrack: activeLevel,
                selectedStream: activeStream,
                selectedSemester: activeSemester,
                selectedSubject: activeSubject,
              });
            }}
            onOpenMapPointing={(mapSubj) => {
              trackActivity('open_map', {
                screen: 'map_pointing',
                subject: mapSubj,
                academicLevel: activeLevel,
                details: `Opened ${mapSubj} Map Pointing`,
              });
              pushRoute({
                screen: 'map_pointing',
                selectedTrack: activeLevel,
                selectedStream: activeStream,
                selectedSemester: activeSemester,
                selectedSubject: activeSubject,
                selectedMapSubject: mapSubj,
              });
            }}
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
            onActivity={(action, details) =>
              trackActivity(action, {
                screen: 'solution',
                subject: currentRoute.activeSolution?.subject || activeSubject,
                academicLevel: currentRoute.activeSolution?.academicLevel || activeLevel,
                details,
              })
            }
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
            onTakeExam={() => {
              trackActivity('take_exam', {
                screen: 'exam',
                subject: activeSubject,
                academicLevel: activeLevel,
                details: `Started ${activeSubject} exam`,
              });
              pushRoute({
                screen: 'exam',
                selectedTrack: activeLevel,
                selectedStream: activeStream,
                selectedSemester: activeSemester,
                selectedSubject: activeSubject,
              });
            }}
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
            onOpenScore={() => resetToTab('score')}
            onSaveResult={handleSaveExamResult}
          />
        )}

        {currentRoute.screen === 'map_pointing' && (
          <MapPointingView
            key={`map_${activeLevel}_${currentRoute.selectedMapSubject || 'Geography'}`}
            defaultLevel={activeLevel}
            defaultSubject={currentRoute.selectedMapSubject || 'Geography'}
            language={language}
            onBack={goBack}
          />
        )}

        {currentRoute.screen === 'score' && (
          <ScoreView
            profile={profile}
            avatarUrl={avatarUrl}
            exams={exams}
            doubts={doubts}
            loading={historyLoading}
            isAdmin={isAdmin}
            language={language}
            onBack={goBack}
            onOpenMyTrack={handleOpenMyTrack}
          />
        )}

        {currentRoute.screen === 'history' && (
          <HistoryView
            doubts={doubts}
            exams={exams}
            loading={historyLoading}
            language={language}
            onOpenDoubt={handleOpenHistoryEntry}
            onDeleteDoubt={handleDeleteDoubt}
          />
        )}

        {currentRoute.screen === 'profile' && (
          <ProfileView
            profile={profile}
            avatarUrl={avatarUrl}
            language={language}
            lockedStreamForLevel={(lvl) => {
              const locked = getEffectiveLockedCombo(lvl);
              return locked ? (locked.stream as StreamType) : null;
            }}
            onUnlockStream={(lvl) => {
              clearLockedSubjectCombination(userKey, lvl);
            }}
            onSaveAvatar={handleSaveAvatar}
            onRemoveAvatar={handleRemoveAvatar}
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
