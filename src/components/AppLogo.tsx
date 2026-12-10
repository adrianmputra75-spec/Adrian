import React from 'react';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'icon' | 'badge';
  className?: string;
  showAgeBadge?: boolean;
}

export const AppLogo: React.FC<AppLogoProps> = ({
  size = 'md',
  variant = 'full',
  className = '',
  showAgeBadge = false,
}) => {
  // Dimensions based on size
  const iconDimensions = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  }[size];

  const textSize = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
    xl: 'text-2xl',
  }[size];

  const subtextSize = {
    sm: 'text-[9px]',
    md: 'text-[10px]',
    lg: 'text-xs',
    xl: 'text-sm',
  }[size];

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* High-Impact Vector Emblem */}
      <div className={`relative ${iconDimensions} shrink-0 group`}>
        {/* Ambient Neon Glow */}
        <div className="absolute -inset-0.5 bg-gradient-to-tr from-amber-500 via-sky-500 to-indigo-600 rounded-xl blur-[3px] opacity-70 group-hover:opacity-100 transition-opacity" />
        
        {/* Main Logo Container */}
        <div className="relative w-full h-full rounded-xl bg-slate-950 border border-slate-700/80 p-1 flex items-center justify-center overflow-hidden shadow-2xl">
          <svg
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full"
          >
            {/* Mountain Crest Silhouette */}
            <path
              d="M10 82L42 28L60 52L72 38L92 82H10Z"
              fill="url(#mountainGrad)"
              opacity="0.9"
            />
            {/* Topographic Contour Lines */}
            <path
              d="M18 78L42 36L58 58L72 44L84 78"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="4 2"
              opacity="0.8"
            />
            {/* Downhill Bike Rider Path */}
            <path
              d="M32 30L68 68"
              stroke="#f59e0b"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* VR Visor Eye Band */}
            <rect
              x="36"
              y="22"
              width="24"
              height="9"
              rx="4.5"
              fill="#06b6d4"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            {/* Rider Helmet Profile */}
            <circle cx="48" cy="24" r="6" fill="#f59e0b" />
            {/* Bicycle Front & Rear Knobby Wheels */}
            <circle
              cx="38"
              cy="62"
              r="10"
              stroke="#ffffff"
              strokeWidth="2.8"
              fill="#0f172a"
            />
            <circle
              cx="68"
              cy="66"
              r="10"
              stroke="#ffffff"
              strokeWidth="2.8"
              fill="#0f172a"
            />
            {/* Spoke accents */}
            <circle cx="38" cy="62" r="2.5" fill="#f59e0b" />
            <circle cx="68" cy="66" r="2.5" fill="#f59e0b" />

            {/* Linear & Radial Gradients */}
            <defs>
              <linearGradient id="mountainGrad" x1="50" y1="28" x2="50" y2="82" gradientUnits="userSpaceOnUse">
                <stop stopColor="#1e293b" />
                <stop offset="0.6" stopColor="#0f172a" />
                <stop offset="1" stopColor="#020617" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      {/* Typography Brand Name */}
      {variant !== 'icon' && (
        <div className="flex flex-col justify-center leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`font-display font-black tracking-tight text-white uppercase ${textSize}`}>
              Downhill<span className="text-amber-400">VR</span>
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
              3D
            </span>
          </div>
          <span className={`font-mono text-slate-400 tracking-wider uppercase font-semibold mt-0.5 flex items-center gap-1 ${subtextSize}`}>
            <span>METROPOLIS FREERIDE</span>
            {showAgeBadge && (
              <>
                <span className="text-slate-600">·</span>
                <span className="text-emerald-400 font-bold bg-emerald-950/60 px-1 rounded border border-emerald-500/30">
                  13+
                </span>
              </>
            )}
          </span>
        </div>
      )}
    </div>
  );
};
