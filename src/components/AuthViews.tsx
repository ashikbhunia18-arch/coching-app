import React, { useState } from 'react';
import { BookOpen, Eye, EyeOff, Globe, Loader2, Lock, Mail, User, UserRound } from 'lucide-react';
import { ACADEMIC_LEVELS, LANGUAGES, STREAMS, TRACK_IMAGES } from '../data/curriculum';
import { AcademicLevel, StreamType } from '../types';

interface LoginViewProps {
  language: string;
  onLanguageChange: (code: string) => void;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (name: string, email: string, password: string) => Promise<void>;
  onContinueAsGuest: () => void;
  loading: boolean;
  error: string | null;
  onClearError?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  language,
  onLanguageChange,
  onEmailSignIn,
  onEmailSignUp,
  onContinueAsGuest,
  loading,
  error,
  onClearError,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const switchMode = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    setLocalError(null);
    if (onClearError) onClearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (onClearError) onClearError();

    const cleanEmail = email.trim();
    const cleanName = studentName.trim();

    if (mode === 'signup' && !cleanName) {
      setLocalError('Please enter your name.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (!password || (mode === 'signup' && password.length < 6)) {
      setLocalError(
        mode === 'signup'
          ? 'Password must be at least 6 characters.'
          : 'Please enter your password.',
      );
      return;
    }

    if (mode === 'signup') {
      await onEmailSignUp(cleanName, cleanEmail, password);
    } else {
      await onEmailSignIn(cleanEmail, password);
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-6 py-5 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2.5 shrink-0">
          <img
            src="/app-logo.png"
            alt="VidyaPath logo"
            className="w-9 h-9 object-contain shrink-0"
          />
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
            VidyaPath
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Globe className="w-4 h-4 text-slate-500" aria-hidden="true" />
          <label htmlFor="login-lang" className="sr-only">
            Language
          </label>
          <select
            id="login-lang"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeLabel} ({l.label})
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-6 py-6 lg:py-12 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#1D4ED8]">
              Class 5–12 · JEE · NEET
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
              Understand every concept, step by step.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
              Sign in to sync your solved doubts and exam results across devices, or continue as a guest right away.
            </p>

            <div className="mt-6 w-full max-w-md bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => switchMode('signin')}
                  disabled={loading}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                    mode === 'signin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => switchMode('signup')}
                  disabled={loading}
                  className={`min-h-[40px] rounded-lg text-sm font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                    mode === 'signup'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Student Name
                    </label>
                    <div className="relative">
                      <User
                        className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        maxLength={60}
                        autoComplete="name"
                        value={studentName}
                        onChange={(e) => {
                          setStudentName(e.target.value);
                          setLocalError(null);
                        }}
                        placeholder="e.g. Aarav Sen"
                        disabled={loading}
                        className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] disabled:bg-slate-50"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      inputMode="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setLocalError(null);
                      }}
                      placeholder="student@example.com"
                      disabled={loading}
                      className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] disabled:bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'signup' ? 6 : 1}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setLocalError(null);
                      }}
                      placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                      disabled={loading}
                      className="w-full min-h-[46px] pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] disabled:bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {displayError && (
                  <p
                    role="alert"
                    className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
                  >
                    {displayError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {loading
                      ? mode === 'signup'
                        ? 'Creating account...'
                        : 'Signing in...'
                      : mode === 'signup'
                        ? 'Create Account'
                        : 'Sign In'}
                  </span>
                </button>
              </form>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-medium text-slate-400">or</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <button
                type="button"
                onClick={onContinueAsGuest}
                disabled={loading}
                className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-100 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
              >
                <UserRound className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>Continue as Guest</span>
              </button>

              <p className="mt-3.5 text-center text-xs text-slate-500 leading-relaxed">
                {mode === 'signup'
                  ? 'Email & password sign-in works smoothly on web and Android without browser popups.'
                  : 'Guest mode saves your study progress directly on this device.'}
              </p>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-6">
            <div className="relative h-[540px] rounded-2xl overflow-hidden bg-slate-200 border border-slate-200">
              <img
                src={TRACK_IMAGES.hero}
                alt="Sunlit study desk with open geometry notebook and fountain pen"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent flex flex-col justify-end p-8">
                <div className="text-white/90 text-xs font-medium flex items-center gap-2">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Direct Answers · Spoken Walkthroughs · Practice Exams</span>
                </div>
                <p className="mt-1.5 text-xl font-display font-semibold text-white max-w-md">
                  Focused study across 18 world languages with natural voice guidance.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

interface ProfileSetupViewProps {
  email: string;
  initialNickname: string;
  language: string;
  onSubmit: (data: {
    nickname: string;
    age: number;
    schoolName: string;
    academicLevel: AcademicLevel;
    stream: StreamType;
  }) => Promise<void>;
  saving: boolean;
  error: string | null;
}

export const ProfileSetupView: React.FC<ProfileSetupViewProps> = ({
  email,
  initialNickname,
  onSubmit,
  saving,
  error,
}) => {
  const [nickname, setNickname] = useState(initialNickname || '');
  const [age, setAge] = useState('15');
  const [schoolName, setSchoolName] = useState('');
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>('Class 10');
  const [stream, setStream] = useState<StreamType>('Pure Science');
  const [validationError, setValidationError] = useState<string | null>(null);

  const needsStream = academicLevel === 'Class 11' || academicLevel === 'Class 12';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    const parsedAge = Number(age);
    if (!nickname.trim()) {
      setValidationError('Please enter your nickname.');
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 4 || parsedAge > 100) {
      setValidationError('Please enter a valid age between 4 and 100.');
      return;
    }
    if (!schoolName.trim()) {
      setValidationError('Please enter your school or institute name.');
      return;
    }
    await onSubmit({
      nickname: nickname.trim(),
      age: Math.round(parsedAge),
      schoolName: schoolName.trim(),
      academicLevel,
      stream: needsStream ? stream : 'None',
    });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <div className="flex items-center gap-2.5 mb-4">
            <img
              src="/app-logo.png"
              alt="VidyaPath logo"
              className="w-10 h-10 object-contain shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              VidyaPath
            </span>
          </div>
          <p className="text-sm font-medium text-[#1D4ED8]">One-time setup</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Complete your student profile
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{email}</span>. We use this to show the right subjects and exam difficulty for you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="setup-nickname" className="block text-sm font-medium text-slate-800 mb-1.5">
                Nickname
              </label>
              <input
                id="setup-nickname"
                type="text"
                required
                maxLength={60}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. Aarav"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label htmlFor="setup-age" className="block text-sm font-medium text-slate-800 mb-1.5">
                Age
              </label>
              <input
                id="setup-age"
                type="number"
                required
                min={4}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="setup-school" className="block text-sm font-medium text-slate-800 mb-1.5">
              School / Institute Name
            </label>
            <input
              id="setup-school"
              type="text"
              required
              maxLength={120}
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="e.g. St. Xavier’s High School / Coaching Institute"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label htmlFor="setup-level" className="block text-sm font-medium text-slate-800 mb-1.5">
              Academic Level
            </label>
            <select
              id="setup-level"
              value={academicLevel}
              onChange={(e) => setAcademicLevel(e.target.value as AcademicLevel)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
            >
              {ACADEMIC_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {needsStream && (
            <div>
              <label htmlFor="setup-stream" className="block text-sm font-medium text-slate-800 mb-1.5">
                Stream ({academicLevel})
              </label>
              <select
                id="setup-stream"
                value={stream}
                onChange={(e) => setStream(e.target.value as StreamType)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              >
                {STREAMS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(validationError || error) && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {validationError || error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? 'Saving profile...' : 'Save and start learning'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
