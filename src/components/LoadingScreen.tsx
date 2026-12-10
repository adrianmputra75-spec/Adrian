import React, { useState, useEffect } from 'react';
import { AppLogo } from './AppLogo';
import { 
  Compass, Flame, ShieldAlert, Sparkles, 
  Play, FastForward, Swords, Zap, Mountain, Volume2, Trophy, Maximize2 
} from 'lucide-react';

interface LoadingScreenProps {
  onComplete: () => void;
  autoEnter?: boolean;
  onOpenPrivacy?: () => void;
}

const DOWNHILL_TIPS = [
  'TIPS SPASIAL AR: Aktifkan mode [AR] di simulator untuk passthrough kamera dunia nyata bersama stang sepeda .LGB!',
  'TIPS COMBAT: Gunakan [Q] untuk Pukul Kiri dan [E] untuk Pukul Kanan guna menjatuhkan rival (+1.000 Pts)!',
  'TIPS FREESTYLE: Saat melayang di udara tanjakan kicker, tekan angka [1]-[5] untuk melancarkan trik Superman atau Backflip!',
  'TIPS BOTOL AIR: Tekan [R] untuk melempar botol air pelumpuh ke arah pembalap lawan di depan Anda!',
  'TIPS MINIMAP: Pantau radar real-time 6.000m di sudut kanan bawah untuk melihat posisi rival dan gerbang finish!',
  'TIPS AKUSTIK: Gunakan headphone stereo untuk menikmati audio spasial hembusan angin dan guntur 3D!'
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onComplete,
  autoEnter = false,
  onOpenPrivacy,
}) => {
  const [progress, setProgress] = useState<number>(10);
  const [currentTipIdx, setCurrentTipIdx] = useState<number>(0);
  const [isReady, setIsReady] = useState<boolean>(false);

  // Rotate tips periodically
  useEffect(() => {
    const tipInterval = setInterval(() => {
      setCurrentTipIdx((prev) => (prev + 1) % DOWNHILL_TIPS.length);
    }, 2800);
    return () => clearInterval(tipInterval);
  }, []);

  // Smooth loading progress simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsReady(true);
          if (autoEnter) {
            setTimeout(onComplete, 400);
          }
          return 100;
        }
        const increment = Math.floor(Math.random() * 8) + 4;
        return Math.min(100, prev + increment);
      });
    }, 110);

    return () => clearInterval(timer);
  }, [autoEnter, onComplete]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between p-6 sm:p-10 bg-slate-950 text-white select-none overflow-hidden animate-in fade-in duration-300">
      {/* Background Ambience: Cyber Grid & Radial Glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-gradient-to-tr from-amber-500/15 via-sky-500/10 to-indigo-600/15 rounded-full blur-[120px]" />
        <div 
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: `linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* Top Header: Rating Badge & Status */}
      <div className="relative z-10 w-full max-w-4xl flex items-center justify-between border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-slate-400">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-emerald-400 uppercase tracking-widest">VR ENGINE INITIALIZING</span>
        </div>

        {/* ESRB Teen Age Rating Badge */}
        <div className="flex items-center gap-2.5 bg-slate-900/90 border border-slate-700/80 px-3 py-1.5 rounded-xl shadow-lg">
          <div className="w-6 h-6 bg-black border border-white rounded flex items-center justify-center font-display font-black text-[11px] text-white">
            T
          </div>
          <div className="leading-tight text-left">
            <span className="text-[10px] font-mono font-bold text-amber-400 block">RATING: TEEN 13+</span>
            <span className="text-[9px] text-slate-400">Arcade Action & VR Motion</span>
          </div>
        </div>
      </div>

      {/* Center Stage: Hero Logo & Dynamic Pulse */}
      <div className="relative z-10 flex flex-col items-center text-center space-y-6 max-w-lg my-auto">
        {/* Animated Main Logo */}
        <div className="relative transform hover:scale-105 transition-transform duration-300">
          <AppLogo size="xl" variant="full" showAgeBadge={true} />
        </div>

        {/* Game Title & Subtitle */}
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-black font-display tracking-tight text-white uppercase">
            Metropolis Downhill Domination
          </h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Simulasi Sepeda Gunung 3D Virtual Reality · Turunan Epik 6.000m Menembus Kota Metropolitan
          </p>
        </div>

        {/* Dynamic Loading Progress Bar */}
        <div className="w-full max-w-md space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400 flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>MEMUAT SIMULASI VR 3D</span>
            </span>
            <span className="font-extrabold text-amber-400 text-sm ml-2 font-mono">{progress}%</span>
          </div>

          {/* Neon Progress Bar */}
          <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800 p-0.5 shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-400 to-sky-400 transition-all duration-150 shadow-[0_0_15px_rgba(245,158,11,0.6)]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Action Buttons: Enter in Fullscreen or Standard Mode */}
        <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5 w-full max-w-sm mx-auto">
          <button
            type="button"
            onClick={async () => {
              try {
                if (document.documentElement.requestFullscreen) {
                  await document.documentElement.requestFullscreen();
                } else if ((document.documentElement as any).webkitRequestFullscreen) {
                  await (document.documentElement as any).webkitRequestFullscreen();
                }
              } catch (e) {
                console.warn('Fullscreen blocked by browser or iframe:', e);
              }
              onComplete();
            }}
            className={`w-full py-3.5 px-6 rounded-xl font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xl ${
              isReady
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/30 scale-105 animate-pulse'
                : 'bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold'
            }`}
          >
            <Maximize2 className="w-4 h-4" />
            <span>MULAI LAYAR PENUH</span>
          </button>

          <button
            type="button"
            onClick={onComplete}
            className="w-full py-2.5 px-4 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 rounded-xl font-bold text-xs uppercase tracking-wide cursor-pointer transition-all"
          >
            Tampilan Biasa
          </button>
        </div>
      </div>

      {/* Bottom Footer: Dynamic Pro Tips & Disclaimers */}
      <div className="relative z-10 w-full max-w-4xl pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2 max-w-xl">
          <Flame className="w-4 h-4 text-amber-500 shrink-0 animate-pulse" />
          <p className="text-[11px] text-amber-200/90 font-medium italic transition-all duration-300">
            {DOWNHILL_TIPS[currentTipIdx]}
          </p>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-slate-500 shrink-0">
          {onOpenPrivacy ? (
            <button
              onClick={onOpenPrivacy}
              className="text-slate-400 hover:text-amber-400 underline transition-colors"
            >
              Kepatuhan Privasi 13+
            </button>
          ) : (
            <span>Kepatuhan Privasi 13+</span>
          )}
          <span>·</span>
          <span>60 FPS WebGL 3D</span>
        </div>
      </div>
    </div>
  );
};
