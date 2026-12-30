import arzonLockup from '../assets/images/arzon_logo_lockup.png';
import arzonMark from '../assets/images/arzon_logo_mark.png';

/**
 * Official Arzon Global emblem cropped directly from the supplied
 * Arzon Global wallpaper PNG (`arzon-wallpaper-macbook-air-13-2560x1664`).
 */
export function ArzonLogoMark({
  variant = 'horizon',
  className = 'w-8 h-7',
}: {
  variant?: 'horizon' | 'light' | 'dark' | 'badge';
  className?: string;
}) {
  if (variant === 'badge') {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-xl bg-[#0B0D10] border border-white/15 p-1.5 shrink-0 ${className}`}
      >
        <img
          src={arzonMark}
          alt="Arzon Global emblem"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <img
      src={arzonMark}
      alt="Arzon Global emblem"
      referrerPolicy="no-referrer"
      className={`object-contain shrink-0 ${variant === 'dark' ? 'invert brightness-0' : ''} ${className}`}
    />
  );
}

/**
 * Official Arzon Global brand lockup.
 * Uses the full cropped wallpaper wordmark when `showToolName` is false,
 * or pairs the official sky-filled "A" emblem with the "Arzon Vigilance Lab" title.
 */
export function ArzonBrandLockup({
  theme = 'dark',
  showToolName = true,
  compact = false,
  fullWallpaper = false,
}: {
  theme?: 'dark' | 'light';
  showToolName?: boolean;
  compact?: boolean;
  fullWallpaper?: boolean;
}) {
  if (fullWallpaper) {
    return (
      <img
        src={arzonLockup}
        alt="Arzon Global — The Promises Built on Trust"
        referrerPolicy="no-referrer"
        className={`${compact ? 'h-8' : 'h-12'} w-auto object-contain shrink-0 ${
          theme === 'light' ? 'invert' : ''
        }`}
      />
    );
  }

  const isLightText = theme === 'dark';
  return (
    <div className="inline-flex items-center gap-2.5 shrink-0">
      <ArzonLogoMark
        variant={isLightText ? 'horizon' : 'dark'}
        className={compact ? 'w-7 h-6' : 'w-9 h-8'}
      />
      <div className="flex flex-col leading-none">
        <span
          className={`font-semibold tracking-[-0.02em] whitespace-nowrap ${
            compact ? 'text-[14px]' : 'text-[15px]'
          } ${isLightText ? 'text-[#F3F6FA]' : 'text-[#0F1114]'}`}
        >
          {showToolName ? 'Arzon Vigilance Lab' : 'ARZON GLOBAL'}
        </span>
        {!compact && (
          <span
            className={`text-[10px] tracking-[0.18em] mt-1 whitespace-nowrap ${
              isLightText ? 'text-[#7A8597]' : 'text-slate-500'
            }`}
          >
            ARZON GLOBAL
          </span>
        )}
      </div>
    </div>
  );
}
