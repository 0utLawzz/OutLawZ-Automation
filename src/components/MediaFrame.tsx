import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  aspectClass?: string;
  priority?: boolean;
  className?: string;
  objectFit?: 'cover' | 'contain';
  hoverZoom?: boolean;
}

export function MediaFrame({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  priority = false,
  className = '',
  objectFit = 'cover',
  hoverZoom = false,
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);
    setLoaded(false);
  }, [src]);

  return (
    <div
      className={`group relative overflow-hidden bg-[#0E0D0E] border border-[#D4A857]/20 ${aspectClass} ${className}`}
    >
      {!hasError ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
          className={`h-full w-full ${
            objectFit === 'contain' ? 'object-contain p-2' : 'object-cover'
          } transition-all duration-500 ease-out ${
            loaded || priority ? 'opacity-100' : 'opacity-0'
          } ${hoverZoom ? 'group-hover:scale-[1.045]' : ''}`}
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
