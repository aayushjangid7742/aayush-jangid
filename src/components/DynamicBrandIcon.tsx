import { useEffect } from 'react';
import { DynamicIconId } from '../types';

interface DynamicBrandIconProps {
  iconId: DynamicIconId;
  size?: number;
  className?: string;
}

const SVG_PATHS: Record<DynamicIconId, string> = {
  prism:
    '<path d="M9.5 7.5h13a2.2 2.2 0 0 1 0 4.4H13.5v2.1h7.2a2.1 2.1 0 0 1 0 4.2h-7.2v2.3h9a2.2 2.2 0 0 1 0 4.4h-13A2.5 2.5 0 0 1 7 22.4V10a2.5 2.5 0 0 1 2.5-2.5z" fill="url(#eGrad)"/>',
  lens: '<rect width="32" height="32" rx="9" fill="url(#eGrad)"/><circle cx="16" cy="16" r="6.5" stroke="white" stroke-width="2.5" fill="none"/><circle cx="16" cy="16" r="2.2" fill="white"/>',
  orbit: '<rect width="32" height="32" rx="9" fill="url(#eGrad)"/><ellipse cx="16" cy="16" rx="9" ry="4.5" transform="rotate(-30 16 16)" stroke="white" stroke-width="2.2" fill="none"/><ellipse cx="16" cy="16" rx="9" ry="4.5" transform="rotate(30 16 16)" stroke="white" stroke-width="2.2" fill="none"/><circle cx="16" cy="16" r="2.3" fill="white"/>',
  flame: '<rect width="32" height="32" rx="9" fill="url(#eGrad)"/><path d="M16 6c2 4 6 6.2 6 11a6 6 0 1 1-12 0c0-3 1.7-5.6 3.2-7.3.5 1.8 1.8 2.6 2.8 2.8-.6-2.4-.5-4.4 0-6.5z" fill="white"/>',
  shield: '<rect width="32" height="32" rx="9" fill="url(#eGrad)"/><path d="M16 6.5 24 10v5.5c0 4.8-3.4 8.7-8 10-4.6-1.3-8-5.2-8-10V10l8-3.5z" stroke="white" stroke-width="2.3" fill="none"/><path d="M12.8 16.2 15 18.4l4.5-4.6" stroke="white" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
};

export function DynamicBrandIcon({ iconId, size = 32, className = '' }: DynamicBrandIconProps) {
  useEffect(() => {
    const link = document.getElementById('dynamic-favicon') as HTMLLinkElement | null;
    if (!link) return;
    const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="eGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="35%" stop-color="#8b5cf6"/><stop offset="70%" stop-color="#ec4899"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs>${SVG_PATHS[iconId] || SVG_PATHS.prism}</svg>`;
    link.href = `data:image/svg+xml,${encodeURIComponent(rawSvg)}`;
  }, [iconId]);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={`shrink-0 ${iconId !== 'prism' ? 'rounded-xl shadow-sm text-white' : ''} ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="enjoyRainbowE" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="35%" stopColor="#6366f1" />
          <stop offset="68%" stopColor="#ec4899" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      {iconId === 'prism' ? (
        /* Vibrant Rainbow Rounded "E" Emblem matching screenshots */
        <path
          d="M10.5 6.5h12.2a2.3 2.3 0 0 1 0 4.6H13.2v2.7h7.3a2.1 2.1 0 0 1 0 4.2h-7.3v2.9h9.5a2.3 2.3 0 0 1 0 4.6H10.5A3.2 3.2 0 0 1 7.3 22.3V9.7a3.2 3.2 0 0 1 3.2-3.2Z"
          fill="url(#enjoyRainbowE)"
        />
      ) : (
        <>
          <rect width="32" height="32" rx="9" fill="url(#enjoyRainbowE)" />
          {iconId === 'lens' && (
            <>
              <circle cx="16" cy="16" r="6.5" stroke="currentColor" strokeWidth="2.5" fill="none" />
              <circle cx="16" cy="16" r="2.2" fill="currentColor" />
              <circle cx="22.5" cy="9.5" r="1.4" fill="currentColor" />
            </>
          )}
          {iconId === 'orbit' && (
            <>
              <ellipse cx="16" cy="16" rx="9" ry="4.5" transform="rotate(-30 16 16)" stroke="currentColor" strokeWidth="2.2" fill="none" />
              <ellipse cx="16" cy="16" rx="9" ry="4.5" transform="rotate(30 16 16)" stroke="currentColor" strokeWidth="2.2" fill="none" />
              <circle cx="16" cy="16" r="2.3" fill="currentColor" />
            </>
          )}
          {iconId === 'flame' && (
            <path
              d="M16 6c2 4 6 6.2 6 11a6 6 0 1 1-12 0c0-3 1.7-5.6 3.2-7.3.5 1.8 1.8 2.6 2.8 2.8-.6-2.4-.5-4.4 0-6.5z"
              fill="currentColor"
            />
          )}
          {iconId === 'shield' && (
            <>
              <path d="M16 6.5 24 10v5.5c0 4.8-3.4 8.7-8 10-4.6-1.3-8-5.2-8-10V10l8-3.5z" stroke="currentColor" strokeWidth="2.3" fill="none" />
              <path d="M12.8 16.2 15 18.4l4.5-4.6" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </>
          )}
        </>
      )}
    </svg>
  );
}
