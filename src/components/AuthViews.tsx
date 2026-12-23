import React, { useRef, useState } from 'react';
import { BookOpen, Camera, Globe, Loader2, Trash2 } from 'lucide-react';
import { ACADEMIC_LEVELS, LANGUAGES, STREAMS, TRACK_IMAGES } from '../data/curriculum';
import { compressImageToAvatarDataUrl } from '../lib/avatar';
import { AcademicLevel, StreamType } from '../types';
import { UserAvatar } from './UserAvatar';

interface LoginViewProps {
  language: string;
  onLanguageChange: (code: string) => void;
  onGoogleLogin: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({
  language,
  onLanguageChange,
  onGoogleLogin,
  loading,
  error,
}) => {
  return (
    <div className="min-h-screen bg-[#F7F8FA] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-2 sm:gap-4">
        <div className="inline-flex items-center gap-2 shrink-0">
          <img
            src="/app-logo.png"
            alt="VidyaPath logo"
            className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
          />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
            VidyaPath
          </span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0 shrink">
          <Globe className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
          <label htmlFor="login-lang" className="sr-only">
            Language
          </label>
          <select
            id="login-lang"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="max-w-[148px] sm:max-w-[220px] min-w-0 truncate text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 sm:px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeLabel} ({l.label})
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8 lg:py-14 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#1D4ED8]">
              Class 5–12 · JEE · NEET
            </p>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              Understand every concept, step by step.
            </h1>
            <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-lg">
              Ask doubts in your preferred language, listen to line-by-line voice explanations, and practice with fresh exams tailored to your class and stream.
            </p>

            <div className="mt-8 max-w-sm">
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={loading}
                className="w-full min-h-[48px] flex items-center justify-center gap-3 px-6 py-3 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-semibold hover:bg-slate-50 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" />
                ) : (
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              {error && (
                <div role="alert" className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 space-y-2">
                  <p>{error}</p>
                  {error.includes('coching-app-tawny.vercel.app') &&
                    error.includes('Android WebView') && (
                      <a
                        href="https://coching-app-tawny.vercel.app"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center w-full min-h-[40px] px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors"
                      >
                        Open VidyaPath in Chrome
                      </a>
                    )}
                </div>
              )}

              <p className="mt-4 text-xs text-slate-500">
                Your profile, solved doubts, and exam results stay saved securely until you choose to log out.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full rounded-2xl overflow-hidden bg-slate-200 border border-slate-200">
              <img
                src={TRACK_IMAGES.hero}
                alt="Sunlit study desk with open geometry notebook and fountain pen"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent flex flex-col justify-end p-6 sm:p-8">
                <div className="text-white/90 text-xs font-medium flex items-center gap-2">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>Direct Answers · Spoken Walkthroughs · Practice Exams</span>
                </div>
                <p className="mt-1.5 text-lg sm:text-xl font-display font-semibold text-white max-w-md">
                  Focused study across 18 world languages with voice guidance.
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
  initialNickname?: string;
  language: string;
  onSubmit: (data: {
    nickname: string;
    age: number;
    schoolName: string;
    academicLevel: AcademicLevel;
    stream: StreamType;
    avatarDataUrl?: string | null;
  }) => Promise<void>;
  saving: boolean;
  error: string | null;
}

export const ProfileSetupView: React.FC<ProfileSetupViewProps> = ({
  email,
  language,
  onSubmit,
  saving,
  error,
}) => {
  const [nickname, setNickname] = useState('');
  const [age, setAge] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel | ''>('');
  const [stream, setStream] = useState<StreamType | ''>('');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isBn = language === 'bn';
  const isHi = language === 'hi';
  const needsStream = academicLevel === 'Class 11' || academicLevel === 'Class 12';

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAvatarBusy(true);
    setAvatarError(null);
    try {
      const dataUrl = await compressImageToAvatarDataUrl(file);
      setAvatarDataUrl(dataUrl);
    } catch (err) {
      setAvatarError(
        err instanceof Error
          ? err.message
          : isBn
            ? 'ছবিটি আপলোড করা যায়নি।'
            : isHi
              ? 'फ़ोटो अपलोड नहीं हो सकी।'
              : 'Could not upload profile photo.',
      );
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    const parsedAge = Number(age);
    if (!nickname.trim()) {
      setValidationError('Please enter your nickname.');
      return;
    }
    if (!age.trim() || !Number.isFinite(parsedAge) || parsedAge < 4 || parsedAge > 100) {
      setValidationError('Please enter a valid age between 4 and 100.');
      return;
    }
    if (!schoolName.trim()) {
      setValidationError('Please enter your school or institute name.');
      return;
    }
    if (!academicLevel) {
      setValidationError('Please select your class / academic level.');
      return;
    }
    if (needsStream && !stream) {
      setValidationError('Please select your stream.');
      return;
    }
    await onSubmit({
      nickname: nickname.trim(),
      age: Math.round(parsedAge),
      schoolName: schoolName.trim(),
      academicLevel,
      stream: needsStream ? (stream as StreamType) : 'None',
      avatarDataUrl,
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
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Complete your student profile
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{email}</span>. Please fill in your details below to get started.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Optional Profile Picture Picker */}
          <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
            <div className="relative shrink-0">
              <UserAvatar
                src={avatarDataUrl}
                name={nickname}
                email={email}
                sizeClass="w-16 h-16 sm:w-18 sm:h-18"
                textClass="text-xl"
                className="ring-2 ring-slate-100"
              />
              <button
                type="button"
                disabled={avatarBusy || saving}
                onClick={() => fileInputRef.current?.click()}
                aria-label={isBn ? 'প্রোফাইল ছবি যোগ করো' : isHi ? 'प्रोफ़ाइल फ़ोटो जोड़ें' : 'Upload profile photo'}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#1D4ED8] text-white border-2 border-white flex items-center justify-center shadow-sm hover:bg-[#1E40AF] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {avatarBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                onChange={handlePhotoSelected}
                className="hidden"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800">
                {isBn
                  ? 'প্রোফাইল ছবি (ঐচ্ছিক)'
                  : isHi
                    ? 'प्रोफ़ाइल फ़ोटो (वैकल्पिक)'
                    : 'Profile Photo (Optional)'}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={avatarBusy || saving}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-200 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>
                    {avatarDataUrl
                      ? isBn
                        ? 'ছবি পরিবর্তন'
                        : isHi
                          ? 'फ़ोटो बदलें'
                          : 'Change Photo'
                      : isBn
                        ? 'ছবি যোগ করো'
                        : isHi
                          ? 'फ़ोटो चुनें'
                          : 'Upload Photo'}
                  </span>
                </button>
                {avatarDataUrl && (
                  <button
                    type="button"
                    disabled={avatarBusy || saving}
                    onClick={() => {
                      setAvatarDataUrl(null);
                      setAvatarError(null);
                    }}
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'মুছে ফেলো' : isHi ? 'हटाएं' : 'Remove'}</span>
                  </button>
                )}
              </div>
              {avatarError ? (
                <p role="alert" className="mt-1.5 text-xs text-red-600">
                  {avatarError}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {isBn
                    ? 'JPG, PNG বা WebP — স্বয়ংক্রিয়ভাবে ক্রপ ও ছোট করে সেভ হবে।'
                    : isHi
                      ? 'JPG, PNG या WebP — अपने आप क्रॉप व रिसाइज़ होकर सेव होगी।'
                      : 'JPG, PNG, or WebP — auto-cropped and resized cleanly.'}
                </p>
              )}
            </div>
          </div>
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
                placeholder="Enter your name"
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
                placeholder="Age"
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
              placeholder="Enter your school or institute name"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label htmlFor="setup-level" className="block text-sm font-medium text-slate-800 mb-1.5">
              Academic Level
            </label>
            <select
              id="setup-level"
              required
              value={academicLevel}
              onChange={(e) => {
                const next = e.target.value as AcademicLevel | '';
                setAcademicLevel(next);
                if (next !== 'Class 11' && next !== 'Class 12') {
                  setStream('');
                }
              }}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] ${
                academicLevel ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              <option value="" disabled>
                Select class / academic level
              </option>
              {ACADEMIC_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl} className="text-slate-900">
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
                required
                value={stream}
                onChange={(e) => setStream(e.target.value as StreamType | '')}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] ${
                  stream ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                <option value="" disabled>
                  Select stream
                </option>
                {STREAMS.map((s) => (
                  <option key={s.id} value={s.id} className="text-slate-900">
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
