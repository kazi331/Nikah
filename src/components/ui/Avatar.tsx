import React, { useState } from 'react';
import { User } from 'lucide-react';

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

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border border-[#E5DDD3] bg-[#EFE9DF] ${sizeMap[size]} ${className}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover object-top ${
            blurred ? 'scale-110 blur-md' : ''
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
