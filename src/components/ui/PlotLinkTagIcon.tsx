import React from 'react';
import { SolidSvgIcon } from './SolidSvgIcon';

export function PlotLinkTagIcon({
  size = 12,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <SolidSvgIcon size={size} className={className}>
      <path d="M21.3,11.3l-8.7-8.7C12.2,2.2,11.7,2,11.2,2H4C2.9,2,2,2.9,2,4v7.2c0,0.5,0.2,1,0.6,1.4l8.7,8.7c0.9,0.9,2.5,0.9,3.4,0l6.6-6.6C22.2,13.8,22.2,12.2,21.3,11.3z M7.5,9C6.7,9,6,8.3,6,7.5S6.7,6,7.5,6S9,6.7,9,7.5S8.3,9,7.5,9z" />
    </SolidSvgIcon>
  );
}
