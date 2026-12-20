import React, { useState } from 'react';
import { CheckCircle2, Loader2, LogIn, LogOut, Trash2, Unlock } from 'lucide-react';
import { ACADEMIC_LEVELS, LANGUAGES, STREAMS } from '../data/curriculum';
import { AcademicLevel, StreamType, UserProfile } from '../types';

interface ProfileViewProps {
  profile: UserProfile;
  isGuest?: boolean;
  onSwitchToAuth?: () => void;
  lockedStreamForLevel?: (level: AcademicLevel) => StreamType | null;
  onUnlockStream?: (level: AcademicLevel) => void;
  onUpdateProfile: (patch: {
    nickname: string;
    age: number;
    schoolName: string;
    academicLevel: AcademicLevel;
    stream: StreamType;
    preferredLanguage: string;
  }) => Promise<void>;
  onLogout: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  isGuest = false,
  onSwitchToAuth,
  lockedStreamForLevel,
  onUnlockStream,
  onUpdateProfile,
  onLogout,
}) => {
  const [nickname, setNickname] = useState(profile.nickname);
  const [age, setAge] = useState(String(profile.age));
  const [schoolName, setSchoolName] = useState(profile.schoolName);
  const [academicLevel, setAcademicLevel] = useState<AcademicLevel>(profile.academicLevel);
  const [stream, setStream] = useState<StreamType>(
    profile.stream === 'None' ? 'Pure Science' : profile.stream,
  );
  const [preferredLanguage, setPreferredLanguage] = useState(profile.preferredLanguage);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [unlockedLevels, setUnlockedLevels] = useState<Record<string, boolean>>({});

  const needsStream = academicLevel === 'Class 11' || academicLevel === 'Class 12';
  const rawLockedStream = needsStream && lockedStreamForLevel ? lockedStreamForLevel(academicLevel) : null;
  const lockedStream = unlockedLevels[academicLevel] ? null : rawLockedStream;
  const effectiveStream: StreamType = lockedStream || (needsStream ? stream : 'None');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const parsedAge = Number(age);
    if (!nickname.trim() || !schoolName.trim() || !Number.isFinite(parsedAge) || parsedAge < 4 || parsedAge > 100) {
      setError('Please enter valid details in all fields.');
      setSaving(false);
      return;
    }

    try {
      await onUpdateProfile({
        nickname: nickname.trim(),
        age: Math.round(parsedAge),
        schoolName: schoolName.trim(),
        academicLevel,
        stream: effectiveStream,
        preferredLanguage,
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile updates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">Profile</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Update your class, stream, school details, or default study language.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="pb-5 mb-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {isGuest ? 'Guest / Student Mode' : 'Signed in with Email'}
            </p>
            <p className="mt-1 text-base font-semibold text-slate-900 break-all">
              {isGuest ? 'Saved locally on this device' : profile.email}
            </p>
          </div>
          {isGuest && onSwitchToAuth && (
            <button
              type="button"
              onClick={onSwitchToAuth}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] text-sm font-semibold hover:bg-[#1D4ED8]/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>Sign in / Create account</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prof-nickname" className="block text-sm font-medium text-slate-800 mb-1.5">
                Nickname
              </label>
              <input
                id="prof-nickname"
                type="text"
                maxLength={60}
                required
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  setSaved(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label htmlFor="prof-age" className="block text-sm font-medium text-slate-800 mb-1.5">
                Age
              </label>
              <input
                id="prof-age"
                type="number"
                min={4}
                max={100}
                required
                value={age}
                onChange={(e) => {
                  setAge(e.target.value);
                  setSaved(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-school" className="block text-sm font-medium text-slate-800 mb-1.5">
              School / Institute Name
            </label>
            <input
              id="prof-school"
              type="text"
              maxLength={120}
              required
              value={schoolName}
              onChange={(e) => {
                setSchoolName(e.target.value);
                setSaved(false);
              }}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-level" className="block text-sm font-medium text-slate-800 mb-1.5">
                Academic Level
              </label>
              <select
                id="prof-level"
                value={academicLevel}
                onChange={(e) => {
                  setAcademicLevel(e.target.value as AcademicLevel);
                  setSaved(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              >
                {ACADEMIC_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-lang" className="block text-sm font-medium text-slate-800 mb-1.5">
                Preferred Language
              </label>
              <select
                id="prof-lang"
                value={preferredLanguage}
                onChange={(e) => {
                  setPreferredLanguage(e.target.value);
                  setSaved(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel} — {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {needsStream && (
            <div>
              <label htmlFor="prof-stream" className="block text-sm font-medium text-slate-800 mb-1.5">
                Stream ({academicLevel})
              </label>
              <select
                id="prof-stream"
                value={lockedStream || stream}
                disabled={Boolean(lockedStream)}
                onChange={(e) => {
                  setStream(e.target.value as StreamType);
                  setSaved(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
              >
                {STREAMS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              {lockedStream && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-500">
                    Locked with your saved {academicLevel} subject combination.
                  </p>
                  {onUnlockStream && (
                    <button
                      type="button"
                      onClick={() => {
                        onUnlockStream(academicLevel);
                        setUnlockedLevels((prev) => ({ ...prev, [academicLevel]: true }));
                        setStream(lockedStream);
                        setSaved(false);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] underline underline-offset-4 cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Change stream &amp; subjects</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{saving ? 'Saving...' : 'Save changes'}</span>
            </button>

            {saved && (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Profile saved</span>
              </span>
            )}
          </div>
        </form>
      </section>

      {isGuest ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Reset local data</h2>
              <p className="text-sm text-slate-600">
                Clears your saved profile, study history, exam results, and subject locks on this device.
              </p>
            </div>
            {!confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Reset data</span>
              </button>
            )}
          </div>

          {confirmReset && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-red-50 border border-red-200">
              <span className="text-sm font-medium text-red-800">
                Remove all locally saved progress on this device?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-red-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setConfirmReset(false);
                    await onLogout();
                  }}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm reset</span>
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Sign out</h2>
            <p className="text-sm text-slate-600">
              Your profile, solved doubts, and exam results remain safely saved in your account.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onLogout();
            }}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-sm font-semibold hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </section>
      )}
    </div>
  );
};
