import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Loader2, LogOut, Trash2, Unlock } from 'lucide-react';
import { ACADEMIC_LEVELS, LANGUAGES, STREAMS } from '../data/curriculum';
import { compressImageToAvatarDataUrl } from '../lib/avatar';
import { getAppStrings } from '../lib/i18n';
import { AcademicLevel, StreamType, UserProfile } from '../types';
import { UserAvatar } from './UserAvatar';

interface ProfileViewProps {
  profile: UserProfile;
  avatarUrl?: string | null;
  language?: string;
  lockedStreamForLevel?: (level: AcademicLevel) => StreamType | null;
  onUnlockStream?: (level: AcademicLevel) => void;
  onSaveAvatar?: (photoDataUrl: string) => Promise<void>;
  onRemoveAvatar?: () => Promise<void>;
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
  avatarUrl,
  language,
  lockedStreamForLevel,
  onUnlockStream,
  onSaveAvatar,
  onRemoveAvatar,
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
  const activeLang = language || preferredLanguage;
  const t = getAppStrings(activeLang).profile;
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarNotice, setAvatarNotice] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [unlockedLevels, setUnlockedLevels] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const needsStream = academicLevel === 'Class 11' || academicLevel === 'Class 12';
  const rawLockedStream = needsStream && lockedStreamForLevel ? lockedStreamForLevel(academicLevel) : null;
  const lockedStream = unlockedLevels[academicLevel] ? null : rawLockedStream;
  const effectiveStream: StreamType = lockedStream || (needsStream ? stream : 'None');

  const isBn = activeLang === 'bn';

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onSaveAvatar) return;

    setAvatarBusy(true);
    setAvatarError(null);
    setAvatarNotice(null);
    try {
      const dataUrl = await compressImageToAvatarDataUrl(file);
      await onSaveAvatar(dataUrl);
      setAvatarNotice(isBn ? 'প্রোফাইল ছবি সেভ হয়েছে' : 'Profile photo updated');
    } catch (err) {
      setAvatarError(
        err instanceof Error
          ? err.message
          : isBn
            ? 'ছবিটি আপলোড করা যায়নি।'
            : 'Could not upload profile photo.',
      );
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (!onRemoveAvatar) return;
    setAvatarBusy(true);
    setAvatarError(null);
    setAvatarNotice(null);
    try {
      await onRemoveAvatar();
      setAvatarNotice(isBn ? 'প্রোফাইল ছবি মুছে ফেলা হয়েছে' : 'Profile photo removed');
    } catch (err) {
      setAvatarError(
        err instanceof Error
          ? err.message
          : isBn
            ? 'ছবিটি মুছে ফেলা যায়নি।'
            : 'Could not remove profile photo.',
      );
    } finally {
      setAvatarBusy(false);
    }
  };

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
        <h1 className="font-display text-3xl font-bold text-slate-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {t.subtitle}
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="pb-6 mb-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative self-start">
            <UserAvatar
              src={avatarUrl}
              name={nickname || profile.nickname}
              email={profile.email}
              sizeClass="w-20 h-20 sm:w-22 sm:h-22"
              textClass="text-2xl"
              className="ring-2 ring-slate-100"
            />
            {onSaveAvatar && (
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                aria-label={isBn ? 'প্রোফাইল ছবি পরিবর্তন করো' : 'Change profile photo'}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#1D4ED8] text-white border-2 border-white flex items-center justify-center shadow-sm hover:bg-[#1E40AF] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {avatarBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*"
              onChange={handlePhotoSelected}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-500">{t.signedInGoogle}</p>
            <p className="mt-0.5 text-base font-semibold text-slate-900 break-all">
              {profile.email}
            </p>

            {onSaveAvatar && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-200 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>
                    {avatarUrl
                      ? isBn
                        ? 'ছবি পরিবর্তন'
                        : 'Change Photo'
                      : isBn
                        ? 'ছবি যোগ করো'
                        : 'Upload Photo'}
                  </span>
                </button>

                {avatarUrl && onRemoveAvatar && (
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={handleRemovePhoto}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'মুছে ফেলো' : 'Remove'}</span>
                  </button>
                )}
              </div>
            )}

            <p className="mt-2 text-[11px] text-slate-500">
              {isBn
                ? 'JPG, PNG বা WebP — স্বয়ংক্রিয়ভাবে ক্রপ ও ছোট করে সেভ হবে।'
                : 'JPG, PNG, or WebP — auto-cropped and resized to save cleanly.'}
            </p>

            {avatarNotice && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{avatarNotice}</span>
              </p>
            )}
            {avatarError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                {avatarError}
              </p>
            )}
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="prof-nickname" className="block text-sm font-medium text-slate-800 mb-1.5">
                {t.nickname}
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
                {t.age}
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
              {t.school}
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
                {t.academicLevel}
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
                {t.preferredLang}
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
                {t.stream} ({academicLevel})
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
                      <span>{t.changeStream}</span>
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
              <span>{saving ? t.saving : t.saveChanges}</span>
            </button>

            {saved && (
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.saved}</span>
              </span>
            )}
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">{t.signOut}</h2>
          <p className="text-sm text-slate-600">
            {t.signOutDesc}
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
          <span>{t.logout}</span>
        </button>
      </section>
    </div>
  );
};
