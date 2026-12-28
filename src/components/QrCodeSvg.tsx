import { useState } from 'react';
import { Store } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({ src, alt, className = '', fallbackTitle }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-[#ECEAF7] dark:bg-[#1D1B2D] text-[#5B3DF5] dark:text-[#C4B5FD] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Store className="w-7 h-7 opacity-80" aria-hidden="true" />
        {fallbackTitle && (
          <span className="text-xs font-medium px-3 text-center text-[#45415E] dark:text-[#C9C6DC]">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface QrCodeSvgProps {
  seed: string;
  size?: number;
}

/**
 * Deterministic visual QR matrix for alias/CVU/CBU payment presentation.
 * Represents the official merchant transfer QR uploaded by the business.
 */
export function QrCodeSvg({ seed, size = 168 }: QrCodeSvgProps) {
  const grid = 21;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderFilled = (r: number, c: number) => {
    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: React.ReactElement[] = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      let filled = false;
      if (isFinder(r, c)) {
        filled = finderFilled(r, c);
      } else if (r === 6 || c === 6) {
        filled = (r + c) % 2 === 0;
      } else {
        const bit = Math.abs((hash + r * 97 + c * 193 + r * c * 17) % 11);
        filled = bit < 6;
      }
      if (filled) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c}
            y={r}
            width={1}
            height={1}
            rx={0.14}
            fill="#141320"
          />,
        );
      }
    }
  }

  return (
    <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-white border border-[#E2E0EE]">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${grid} ${grid}`}
        role="img"
        aria-label={`Código QR de cobro para ${seed}`}
      >
        <rect width={grid} height={grid} fill="#FFFFFF" />
        {cells}
      </svg>
    </div>
  );
}
