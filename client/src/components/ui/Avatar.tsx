import React, { useState } from 'react';
import { User } from 'lucide-react';
import { toBlurredPhotoSrc } from '../../utils/photoPrivacy';

export interface AvatarProps {
  src?: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  blurred?: boolean;
  className?: string;
}

const sizeMap = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-lg',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt,
  size = 'md',
  blurred = false,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const safeSrc =
    blurred && src && !src.startsWith('data:image/jpeg;base64,')
      ? toBlurredPhotoSrc(src)
      : src;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border border-[#E5DDD3] bg-[#EFE9DF] ${sizeMap[size]} ${className}`}
    >
      {safeSrc && !failed ? (
        <img
          src={safeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          draggable={!blurred}
          onContextMenu={blurred ? (e) => e.preventDefault() : undefined}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover object-top ${
            blurred ? 'pointer-events-none select-none scale-105 blur-[2px]' : ''
          }`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#F3E9DD] text-[#762F43]">
          <User className="h-1/2 w-1/2" />
        </div>
      )}
    </div>
  );
};
