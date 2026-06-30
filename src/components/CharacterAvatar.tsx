import React from 'react';
import { cn } from '../lib/cn';
import { coloredSurfaceForegroundClass } from '../utils/cardColors';

const SIZE_CLASS = {
  xs: 'size-5 text-xs',
  sm: 'size-9 text-sm',
  md: 'size-16 text-lg',
  lg: 'size-20 text-xl',
} as const;

export interface CharacterAvatarProps {
  name: string;
  avatarColor: string;
  avatarImage?: string;
  size?: keyof typeof SIZE_CLASS;
  className?: string;
  title?: string;
  /** 堆疊頭像：以底色 ring 取代 border 做區隔 */
  stackRingColor?: string;
  /** 首字樣式（僅白板卡片堆疊頭像等特例） */
  initialClassName?: string;
}

/** 圓形角色頭像：有圖片時顯示圖片，否則以代表色底 + 首字 */
export function CharacterAvatar({
  name,
  avatarColor,
  avatarImage,
  size = 'sm',
  className,
  title,
  stackRingColor,
  initialClassName,
}: CharacterAvatarProps) {
  const initial = name.substring(0, 1);

  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold leading-none',
        !avatarImage && coloredSurfaceForegroundClass(avatarColor),
        SIZE_CLASS[size],
        className
      )}
      style={{
        backgroundColor: avatarImage ? undefined : avatarColor,
        backgroundImage: avatarImage ? `url(${avatarImage})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        ...(stackRingColor ? { boxShadow: `0 0 0 2px ${stackRingColor}` } : {}),
      }}
      title={title}
    >
      {!avatarImage && (
        <span className={cn('block leading-none', initialClassName)}>{initial}</span>
      )}
    </div>
  );
}
