import React, { useState } from 'react';
import { AgeBracket, UserAgeProfile } from '../types';
import { AppLogo } from './AppLogo';
import { 
  ShieldAlert, CheckCircle2, UserCheck, AlertTriangle, 
  Glasses, HeartPulse, X, Lock, Sparkles, ChevronRight, Info
} from 'lucide-react';

interface AgeVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAgeProfile: UserAgeProfile;
  onSaveAgeProfile: (profile: UserAgeProfile) => void;
  onOpenPrivacyPolicy: () => void;
}

export const AgeVerificationModal: React.FC<AgeVerificationModalProps> = ({
  isOpen,
  onClose,
  currentAgeProfile,
  onSaveAgeProfile,
  onOpenPrivacyPolicy,
}) => {
  const [selectedBracket, setSelectedBracket] = useState<AgeBracket>(currentAgeProfile.bracket);
  const [agreedSafety, setAgreedSafety] = useState<boolean>(true);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const updated: UserAgeProfile = {
      bracket: selectedBracket,
      verifiedAt: new Date().toISOString(),
      isConfirmed: true,
      ratingCode: selectedBracket === 'under13' ? 'PEGI-12' : 'ESRB-TEEN',
    };
    onSaveAgeProfile(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-5 md:p-6 space-y-5 my-8">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Tutup Verifikasi Umur"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header & Logo */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <AppLogo size="md" showAgeBadge={true} />
          
          {/* ESRB / PEGI Official Rating Badge */}
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-amber-500/40">
            <div className="w-7 h-7 bg-black border-2 border-white rounded flex items-center justify-center font-display font-black text-xs text-white">
              T
            </div>
            <div className="leading-tight">
              <span className="text-[10px] font-mono font-bold text-amber-400 block">RATING RESMI: 13+</span>
              <span className="text-[9px] text-slate-400 font-semibold">ESRB TEEN / PEGI 12</span>
            </div>
          </div>
        </div>

        {/* Explanatory Context */}
        <div className="space-y-2">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-amber-400" />
            <span>Klasifikasi Usia & Panduan Penggunaan VR</span>
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Simulator <strong>DownhillVR Metropolis</strong> menyajikan sensasi meluncur kecepatan tinggi 80–120 km/jam, efek gerak spasial 3D, serta elemen aksi arcade ringan (*combat knockdown* & freestyle trik). Mohon konfirmasikan kategori umur Anda untuk pengalaman terbaik.
          </p>
        </div>

        {/* Content Advisory Tags */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-200 block">Arcade Combat Ringan</strong>
              <span className="text-slate-400 text-[10px]">Pukulan sarung tangan & lemparan botol air non-grafis.</span>
            </div>
          </div>
          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 flex items-start gap-2">
            <Glasses className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-200 block">Sensasi Gerak VR Cepat</strong>
              <span className="text-slate-400 text-[10px]">Perspektif kamera dada dengan akselerasi tinggi.</span>
            </div>
          </div>
          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 flex items-start gap-2">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-200 block">Perlindungan Data</strong>
              <span className="text-slate-400 text-[10px]">Kepatuhan COPPA & privasi cloud terenkripsi.</span>
            </div>
          </div>
        </div>

        {/* Age Tier Selection Radio Cards */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
            Pilih Kategori Umur Anda:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Option 1: Teen (Recommended) */}
            <button
              type="button"
              onClick={() => setSelectedBracket('teen13to17')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedBracket === 'teen13to17'
                  ? 'bg-amber-500/15 border-amber-500 shadow-md ring-1 ring-amber-500/50'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold text-amber-400">REMAJA (13 - 17)</span>
                {selectedBracket === 'teen13to17' && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
              </div>
              <p className="text-[10px] text-slate-300">
                Fitur penuh simulasi POV, leaderboard cloud, dan trik freestyle.
              </p>
              <span className="mt-2 inline-block text-[9px] font-bold text-emerald-400">
                ✓ Standar Disarankan
              </span>
            </button>

            {/* Option 2: Adult 18+ */}
            <button
              type="button"
              onClick={() => setSelectedBracket('adult18plus')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedBracket === 'adult18plus'
                  ? 'bg-amber-500/15 border-amber-500 shadow-md ring-1 ring-amber-500/50'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold text-white">DEWASA (18+)</span>
                {selectedBracket === 'adult18plus' && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
              </div>
              <p className="text-[10px] text-slate-300">
                Akses penuh mode kompetitif, nitro surge, dan admin panel .LGB.
              </p>
              <span className="mt-2 inline-block text-[9px] font-bold text-sky-400">
                Pro Rider
              </span>
            </button>

            {/* Option 3: Under 13 */}
            <button
              type="button"
              onClick={() => setSelectedBracket('under13')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedBracket === 'under13'
                  ? 'bg-amber-500/15 border-amber-500 shadow-md ring-1 ring-amber-500/50'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-extrabold text-slate-300">&lt; 13 TAHUN</span>
                {selectedBracket === 'under13' && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
              </div>
              <p className="text-[10px] text-slate-300">
                Mode santai (Flow Trail) dengan pembatasan data privasi anak (COPPA).
              </p>
              <span className="mt-2 inline-block text-[9px] font-bold text-amber-300">
                Mode Santai
              </span>
            </button>
          </div>
        </div>

        {/* Safety & Motion Sickness Advisory Checkbox */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 flex items-start gap-2.5">
          <input
            id="safety-ack"
            type="checkbox"
            checked={agreedSafety}
            onChange={(e) => setAgreedSafety(e.target.checked)}
            className="mt-0.5 accent-amber-500 rounded cursor-pointer"
          />
          <label htmlFor="safety-ack" className="text-[11px] text-slate-300 leading-snug cursor-pointer">
            Saya memahami panduan keamanan VR: disarankan beristirahat sejenak jika mengalami disorientasi atau pusing saat kecepatan tinggi, serta menyetujui ketentuan batas umur.
          </label>
        </div>

        {/* Modal Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onOpenPrivacyPolicy}
            className="text-xs text-sky-400 hover:text-sky-300 underline font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Baca Kebijakan Privasi Lengkap</span>
          </button>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!agreedSafety}
              className={`flex-1 sm:flex-initial px-5 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg ${
                agreedSafety
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>Simpan & Konfirmasi</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
