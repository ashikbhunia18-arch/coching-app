import React from 'react';
import { getUserInitials } from '../lib/avatar';

interface UserAvatarProps {
  src?: string | null;
  name?: string;
  email?: string;
  sizeClass?: string;
  textClass?: string;
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  email,
  sizeClass = 'w-12 h-12',
  textClass = 'text-base',
  className = '',
}) => {
  const initials = getUserInitials(name, email);

  if (src) {
    return (
      <img
        src={src}
        alt={name ? `${name}'s profile photo` : 'Profile photo'}
        className={`${sizeClass} rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name ? `${name} avatar` : 'User avatar'}
      className={`${sizeClass} rounded-full bg-blue-50 border border-blue-200 text-[#1D4ED8] font-display font-bold flex items-center justify-center shrink-0 select-none ${textClass} ${className}`}
    >
      {initials}
    </div>
  );
};
