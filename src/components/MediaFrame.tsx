import { useState } from 'react';
import { Layers } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  aspectClass?: string;
  priority?: boolean;
  className?: string;
}

export function MediaFrame({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  priority = false,
  className = '',
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-[#141214] border border-[#D4A857]/20 ${aspectClass} ${className}`}
    >
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out"
        />
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#161315] via-[#100E10] to-[#261114] p-6 text-center"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#D4A857]/30 bg-[#0B0A0B] text-[#D4A857]">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="max-w-xs text-xs font-medium text-[#C5BEB2]">{alt}</p>
        </div>
      )}
    </div>
  );
}
