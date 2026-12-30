import type { SVGProps } from 'react';

/** Official multi-color Google "G" mark */
export function GoogleBrandIcon({ className = 'w-4 h-4', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...props}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

/** Authentic Instagram gradient rounded-square mark */
export function InstagramBrandIcon({ className = 'w-4 h-4', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="igGradArzon" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FEDA75" />
          <stop offset="28%" stopColor="#FA7E1E" />
          <stop offset="55%" stopColor="#D62976" />
          <stop offset="80%" stopColor="#962FBF" />
          <stop offset="100%" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.6" fill="url(#igGradArzon)" />
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="3.6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.7"
      />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
      <circle cx="15.8" cy="8.2" r="1.05" fill="#FFFFFF" />
    </svg>
  );
}

/** Authentic LinkedIn #0A66C2 rounded-square mark */
export function LinkedInBrandIcon({ className = 'w-4 h-4', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#0A66C2" />
      <path
        fill="#FFFFFF"
        d="M7.5 10.2h2.1v6.8H7.5v-6.8zm1.05-3.4a1.23 1.23 0 110 2.46 1.23 1.23 0 010-2.46zM11.1 10.2h2v.93h.03c.28-.53.97-1.1 2-1.1 2.13 0 2.52 1.4 2.52 3.22v3.75h-2.1v-3.32c0-.79-.01-1.8-1.1-1.8s-1.27.86-1.27 1.75v3.37h-2.08v-6.8z"
      />
    </svg>
  );
}

/** Authentic AmbitionBox-style brand badge (royal blue AB box) */
export function AmbitionBoxBrandIcon({ className = 'w-4 h-4', ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#5670FB" />
      <path
        d="M12 6.2l4.8 8.3-1.9 1.1-2.9-5.1-2.9 5.1-1.9-1.1L12 6.2z"
        fill="#FFFFFF"
      />
      <rect x="8.2" y="15.8" width="7.6" height="2.2" rx="1.1" fill="#A5F3FC" />
    </svg>
  );
}
