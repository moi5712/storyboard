import React from 'react';
import { cn } from '../../lib/cn';

export function SolidSvgIcon({
  size = 12,
  className,
  children,
}: {
  size?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden
      className={cn('shrink-0', className)}
      fill="currentColor"
    >
      {children}
    </svg>
  );
}

/** 角色 */
export function CharacterTagIcon({
  size = 12,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <SolidSvgIcon size={size} className={className}>
      <path d="M12 2a5 5 0 1 0 0 10 5 5 0 1 0 0-10M4 22h16c.55 0 1-.45 1-1v-1c0-3.86-3.14-7-7-7h-4c-3.86 0-7 3.14-7 7v1c0 .55.45 1 1 1" />
    </SolidSvgIcon>
  );
}

/** 世界觀設定詞 */
export function WorldTermTagIcon({
  size = 12,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <SolidSvgIcon size={size} className={className}>
      <path d="M3 9h3v10c0 1.65 1.35 3 3 3h10c1.65 0 3-1.35 3-3v-2c0-.55-.45-1-1-1h-1V5c0-1.65-1.35-3-3-3H5C3.35 2 2 3.35 2 5v3c0 .55.45 1 1 1m17 10c0 .55-.45 1-1 1h-7.17a3 3 0 0 0 .17-1v-1h8zM4 5c0-.55.45-1 1-1s1 .45 1 1v2H4z" />
    </SolidSvgIcon>
  );
}
