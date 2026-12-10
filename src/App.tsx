/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TERRAIN_PRESETS, PROMPT_LIBRARY } from './data/promptLibrary';
import { TerrainPreset, TelemetryData, WeatherCondition } from './types';
import { MtbPovViewer3D } from './components/MtbPovViewer3D';
import { RealtimeTelemetryChart } from './components/RealtimeTelemetryChart';
import { SoundscapeConfigPanel } from './components/SoundscapeConfigPanel';
import { PromptScriptStudio } from './components/PromptScriptStudio';
import { TopographyAnalyzer } from './components/TopographyAnalyzer';
import { FirebaseSyncPanel } from './components/FirebaseSyncPanel';
import { ProjectShowcasePanel } from './components/ProjectShowcasePanel';
import { AdminPanelVR } from './components/AdminPanelVR';
import { AppLogo } from './components/AppLogo';
import { LoadingScreen } from './components/LoadingScreen';
import { AgeVerificationModal } from './components/AgeVerificationModal';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { UserAgeProfile, PrivacyConsentState } from './types';
import { getActiveModels } from './utils/lgbManager';
import { auth, db, googleProvider } from './firebase';
import { collection, addDoc } from 'firebase/firestore';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { 
  Play, Film, Mountain, Glasses, Copy, Check, 
  Sparkles, Compass, Gauge, ChevronRight, ArrowUpRight,
  Trophy, Cloud, LogIn, LogOut, User as UserIcon, LayoutDashboard, Box, Gamepad2,
  Flame, Swords, Zap, Sun, CloudRain, CloudFog, CloudLightning, Volume2, Wind,
  ShieldCheck, RefreshCw, UserCheck, ShieldAlert, Lock, Info,
  Menu, X, Smartphone
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'simulator' | 'prompts' | 'topography' | 'leaderboard' | 'showcase' | 'admin'>('simulator');
  const [activePlayerName, setActivePlayerName] = useState<string>('player_downhill_redbull_pro.lgb');
  const [activeNpcName, setActiveNpcName] = useState<string>('npc_scree_rival_chaser.lgb');
  const [selectedTerrainId, setSelectedTerrainId] = useState<string>('sunny-smooth-skyway');
  const [activeWeather, setActiveWeather] = useState<WeatherCondition>('sunny');
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [quickCopied, setQuickCopied] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [scoreSaveStatus, setScoreSaveStatus] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // Loading Screen, Age Verification & Privacy Policy Modals
  const [showLoadingScreen, setShowLoadingScreen] = useState<boolean>(true);
  const [showAgeModal, setShowAgeModal] = useState<boolean>(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState<boolean>(false);

  // Persisted Age Profile (Default: 13+ ESRB TEEN)
  const [userAgeProfile, setUserAgeProfile] = useState<UserAgeProfile>(() => {
    try {
      const saved = localStorage.getItem('downhill_user_age_profile');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return {
      bracket: 'teen13to17',
      verifiedAt: new Date().toISOString(),
      isConfirmed: false,
      ratingCode: 'ESRB-TEEN',
    };
  });

  // Persisted Privacy Consent
  const [privacyConsent, setPrivacyConsent] = useState<PrivacyConsentState>(() => {
    try {
      const saved = localStorage.getItem('downhill_privacy_consent');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return {
      hasAccepted: false,
      acceptedAt: '',
      version: '2026.11',
    };
  });

  const handleSaveAgeProfile = (profile: UserAgeProfile) => {
    setUserAgeProfile(profile);
    try {
      localStorage.setItem('downhill_user_age_profile', JSON.stringify(profile));
    } catch (e) {
      console.error(e);
    }
  };

  const handleAcceptPrivacyConsent = () => {
    const updated: PrivacyConsentState = {
      hasAccepted: true,
      acceptedAt: new Date().toISOString(),
      version: '2026.11',
    };
    setPrivacyConsent(updated);
    try {
      localStorage.setItem('downhill_privacy_consent', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCurrentUser(u);
    });
    const { activePlayer, activeNpc } = getActiveModels();
    if (activePlayer) setActivePlayerName(activePlayer.name);
    if (activeNpc) setActiveNpcName(activeNpc.name);
    return () => unsub();
  }, []);

  const currentTerrain: TerrainPreset = 
    TERRAIN_PRESETS.find((t) => t.id === selectedTerrainId) || TERRAIN_PRESETS[0];

  const handleQuickCopyPrompt = () => {
    const vrPrompt = PROMPT_LIBRARY[0].promptTextId;
    navigator.clipboard.writeText(vrPrompt);
    setQuickCopied(true);
    setTimeout(() => setQuickCopied(false), 2200);
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveDominationScore = async (stats: {
    score: number;
    position: number;
    stuntsCount: number;
    knockoutsCount: number;
    topSpeedKmh: number;
    finishTimeSec: number;
  }) => {
    try {
      await addDoc(collection(db, 'rides'), {
        userId: currentUser?.uid || 'guest-rider',
        riderName: currentUser?.displayName || 'Downhill Domination Pro',
        terrainId: currentTerrain.id,
        terrainName: currentTerrain.nameId,
        topSpeedKmh: stats.topSpeedKmh,
        distanceTraveledM: 6000,
        maxGForce: 1.85,
        completedFinish: true,
        dominationScore: stats.score,
        finishPosition: stats.position,
        stuntsLanded: stats.stuntsCount,
        knockouts: stats.knockoutsCount,
        createdAt: new Date().toISOString(),
      });
      setScoreSaveStatus('✓ Skor Downhill Domination berhasil tersimpan di Cloud Firestore!');
      setTimeout(() => setScoreSaveStatus(null), 4000);
    } catch (e) {
      console.error('Error saving domination score:', e);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-amber-200">
      {/* Universal Top Bar Contract: 3 Zones */}
      <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Zone 1: Brand Title & Animated Vector Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('simulator')}
              className="text-left group focus:outline-none focus:ring-2 focus:ring-amber-500/50 rounded-lg p-1 -m-1 transition-transform active:scale-95"
              aria-label="Kembali ke Beranda Downhill VR"
            >
              <AppLogo size="md" showAgeBadge={true} />
            </button>
            <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-md">
              <Cloud className="w-3 h-3 text-amber-400" />
              <span>Firebase Aktif</span>
            </span>
          </div>

          {/* Zone 2: Navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <button
              onClick={() => setActiveTab('simulator')}
              className={`hover:text-amber-400 transition-colors pb-1 ${
                activeTab === 'simulator' ? 'text-amber-400 border-b-2 border-amber-400 font-semibold' : ''
              }`}
            >
              Simulasi 3D POV
            </button>
            <button
              onClick={() => setActiveTab('prompts')}
              className={`hover:text-amber-400 transition-colors pb-1 ${
                activeTab === 'prompts' ? 'text-amber-400 border-b-2 border-amber-400 font-semibold' : ''
              }`}
            >
              Prompt AR, Firestore & LGB
            </button>
            <button
              onClick={() => setActiveTab('topography')}
              className={`hover:text-amber-400 transition-colors pb-1 ${
                activeTab === 'topography' ? 'text-amber-400 border-b-2 border-amber-400 font-semibold' : ''
              }`}
            >
              3D Topografi & VR
            </button>
            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`hover:text-amber-400 transition-colors pb-1 flex items-center gap-1.5 ${
                activeTab === 'leaderboard' ? 'text-amber-400 border-b-2 border-amber-400 font-semibold' : ''
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Leaderboard & Cloud</span>
            </button>
            <button
              onClick={() => setActiveTab('showcase')}
              className={`hover:text-amber-400 transition-colors pb-1 flex items-center gap-1.5 ${
                activeTab === 'showcase' ? 'text-amber-400 border-b-2 border-amber-400 font-semibold' : ''
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-amber-400" />
              <span>Panel Proyek & GLB</span>
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`hover:text-[#00D4FF] transition-colors pb-1 flex items-center gap-1.5 ${
                activeTab === 'admin' ? 'text-[#00D4FF] border-b-2 border-[#00D4FF] font-semibold' : ''
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 text-[#00D4FF]" />
              <span>Admin Panel VR (.LGB)</span>
            </button>
          </nav>

          {/* Zone 3: Primary Action, Modals & Auth */}
          <div className="flex items-center gap-2">
            {/* Age Rating Trigger */}
            <button
              onClick={() => setShowAgeModal(true)}
              className="inline-flex items-center gap-1 px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-semibold transition-colors"
              title="Klasifikasi Umur & Verifikasi Pemain (13+ TEEN)"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span className="text-amber-400">13+ TEEN</span>
            </button>

            {/* Privacy Policy Trigger */}
            <button
              onClick={() => setShowPrivacyModal(true)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-medium transition-colors"
              title="Kebijakan Privasi & Perlindungan Data Pengguna"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden lg:inline">Privasi</span>
            </button>

            {/* Loading Screen Replay Trigger */}
            <button
              onClick={() => setShowLoadingScreen(true)}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-medium transition-colors"
              title="Putar Ulang Layar Pemuatan VR & Pro Tips"
            >
              <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden lg:inline">Loading</span>
            </button>

            {currentUser ? (
              <button
                onClick={() => setActiveTab('leaderboard')}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-800 transition-colors text-xs"
              >
                {currentUser.photoURL ? (
                  <img src={currentUser.photoURL} alt={currentUser.displayName || ''} className="w-6 h-6 rounded-full border border-amber-400/50" />
                ) : (
                  <UserIcon className="w-4 h-4 text-amber-400" />
                )}
                <span className="hidden sm:inline text-white font-medium max-w-[100px] truncate">
                  {currentUser.displayName || 'Rider'}
                </span>
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded-lg text-xs font-semibold transition-colors"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400" />
                <span>Masuk</span>
              </button>
            )}

            <button
              onClick={handleQuickCopyPrompt}
              className="px-3 py-1.5 md:px-3.5 md:py-2 text-xs md:text-sm font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shadow-md flex items-center gap-1.5"
            >
              {quickCopied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span className="hidden sm:inline">Salin Prompt</span>
                  <span className="sm:hidden">Salin</span>
                </>
              )}
            </button>

            {/* Mobile Hamburger Drawer Toggle Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-lg cursor-pointer transition-colors"
              aria-label="Menu Navigasi HP"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 text-amber-400" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-down Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-slate-950/98 backdrop-blur-xl px-4 py-3 space-y-3 animate-in slide-in-from-top-2 duration-150">
            {/* Quick Navigation Tabs for Mobile */}
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <button
                onClick={() => { setActiveTab('simulator'); setIsMobileMenuOpen(false); }}
                className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  activeTab === 'simulator' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400' 
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                <Play className="w-4 h-4" />
                <span>Simulator POV</span>
              </button>

              <button
                onClick={() => { setActiveTab('prompts'); setIsMobileMenuOpen(false); }}
                className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  activeTab === 'prompts' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold' 
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                <Smartphone className="w-4 h-4 text-amber-400" />
                <span>Prompt AR & LGB</span>
              </button>

              <button
                onClick={() => { setActiveTab('topography'); setIsMobileMenuOpen(false); }}
                className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  activeTab === 'topography' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400' 
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                <Mountain className="w-4 h-4" />
                <span>Topografi & VR</span>
              </button>

              <button
                onClick={() => { setActiveTab('leaderboard'); setIsMobileMenuOpen(false); }}
                className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  activeTab === 'leaderboard' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400' 
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                <Trophy className="w-4 h-4" />
                <span>Leaderboard</span>
              </button>

              <button
                onClick={() => { setActiveTab('showcase'); setIsMobileMenuOpen(false); }}
                className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  activeTab === 'showcase' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400' 
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Showcase GLB</span>
              </button>

              <button
                onClick={() => { setActiveTab('admin'); setIsMobileMenuOpen(false); }}
                className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                  activeTab === 'admin' 
                    ? 'bg-amber-500 text-slate-950 border-amber-400' 
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                <span>Admin VR</span>
              </button>
            </div>

            {/* Quick Actions Row in Mobile Drawer */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <button
                onClick={() => { setShowAgeModal(true); setIsMobileMenuOpen(false); }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-amber-400 border border-slate-800 rounded-lg font-bold"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span>Rating: 13+ TEEN</span>
              </button>

              <button
                onClick={() => { setShowPrivacyModal(true); setIsMobileMenuOpen(false); }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-slate-300 border border-slate-800 rounded-lg"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Privasi</span>
              </button>

              <button
                onClick={() => { setShowLoadingScreen(true); setIsMobileMenuOpen(false); }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-slate-300 border border-slate-800 rounded-lg"
              >
                <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                <span>Loading VR</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        {/* Editorial Subtitle & Context Hero */}
        <section className="space-y-2 border-b border-slate-900 pb-4">
          <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
            <span className="text-amber-400 font-semibold">
              {activeWeather === 'sunny' && '☀️ Langit Cerah Siang'}
              {activeWeather === 'rain' && '🌧️ Cuaca Hujan Metropolis'}
              {activeWeather === 'night-fog' && '🌫️ Kabut Malam Kota'}
              {activeWeather === 'thunderstorm' && '⚡ Badai Petir Dahsyat'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-emerald-400 font-semibold">🛣️ Jalur Mulus (Flow Trail)</span>
            <span aria-hidden="true">·</span>
            <span>Virtual Reality 3D</span>
            <span aria-hidden="true">·</span>
            <span>Turunan 6.000m ke Kota</span>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => setShowAgeModal(true)}
              className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 font-bold bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30 transition-colors"
              title="Periksa atau Ubah Verifikasi Umur"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Umur: ESRB 13+ TEEN</span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => setShowPrivacyModal(true)}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 px-2 py-0.5 rounded border border-slate-800 transition-colors"
              title="Baca Kebijakan Privasi Lengkap"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Kebijakan Privasi</span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => setShowLoadingScreen(true)}
              className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 bg-sky-950/40 hover:bg-sky-900/60 px-2 py-0.5 rounded border border-sky-800/50 transition-colors"
              title="Tampilkan Kembali Layar Pemuatan Arcade"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Layar Pemuatan</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300 font-semibold flex items-center gap-1">
              <Cloud className="w-3.5 h-3.5" />
              <span>Firebase Cloud Sync</span>
            </span>
          </div>

          <h1 className="text-2xl md:text-4xl font-bold font-display text-white tracking-tight text-balance">
            Skrip Prompt POV Sepeda Gunung Meluncur Turun di Virtual Reality 3D
          </h1>
          <p className="text-sm md:text-base text-slate-300 max-w-3xl leading-relaxed">
            Eksplorasi simulator 3D interaktif turunan mulus di bawah langit biru cerah dengan perspektif kamera dada (POV), stang serat karbon, jalur flow trail beraspal halus tanpa guncangan kasar menembus hutan pinus hingga garis finish 6.000m, terintegrasi dengan Firebase Cloud Leaderboard dan penyimpanan skrip prompt.
          </p>
        </section>

        {/* Tab Navigation Segmented Control - Mobile Swipeable Bar */}
        <div className="flex items-center gap-1.5 p-1.5 bg-slate-900/90 rounded-2xl border border-slate-800 w-full overflow-x-auto no-scrollbar scroll-smooth whitespace-nowrap">
          <button
            onClick={() => setActiveTab('simulator')}
            className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'simulator'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Simulator 3D POV</span>
          </button>
          <button
            onClick={() => setActiveTab('prompts')}
            className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'prompts'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Prompt AR, Firestore & LGB</span>
          </button>
          <button
            onClick={() => setActiveTab('topography')}
            className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'topography'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Mountain className="w-3.5 h-3.5" />
            <span>Topografi & VR</span>
          </button>
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'leaderboard'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Leaderboard & Cloud</span>
          </button>
          <button
            onClick={() => setActiveTab('showcase')}
            className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'showcase'
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Panel Proyek & GLB</span>
          </button>
          <button
            onClick={() => setActiveTab('admin')}
            className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-[#00D4FF] text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Admin Panel (.LGB)</span>
          </button>
        </div>

        {/* TAB 1: 3D WebGL POV Mountain Bike Simulator */}
        {activeTab === 'simulator' && (
          <section className="space-y-6">
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg md:text-xl font-bold font-display text-white flex items-center gap-2">
                    <Compass className="w-5 h-5 text-amber-400" />
                    <span>Simulator Realitas Virtual: Downhill POV & 3D Topografi</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Navigasi interaktif menggunakan tombol di layar atau keyboard: [W/S] kecepatan/rem, [A/D] kemiringan setang, [SPACE] lompat. Beralih sudut pandang antara First-Person POV dan Third-Person dengan tombol di atas layar 3D.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Dynamic Spatial Sound Acoustic Profile Badge */}
                  <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-900/90 border border-slate-800 rounded-xl text-xs">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[10px] text-slate-400 font-bold uppercase">AKUSTIK SPASIAL:</span>
                    <span className="font-semibold text-slate-200">
                      💨 Audio Spasial 3D Binaural HRTF & Desing Angin Real-Time
                    </span>
                  </div>


                </div>
              </div>

              {/* Three.js Interactive 3D Canvas */}
              <MtbPovViewer3D
                terrain={currentTerrain}
                onTelemetryUpdate={setTelemetry}
                showContourOverlay={false}
                activePlayerModelName={activePlayerName}
                activeNpcModelName={activeNpcName}
                onOpenAdminPanel={() => setActiveTab('admin')}
                onSaveDominationScore={handleSaveDominationScore}
                initialWeather={activeWeather}
                onWeatherChange={setActiveWeather}
              />

              {/* Real-time Telemetry Dynamic Charts (Recharts) */}
              <RealtimeTelemetryChart telemetry={telemetry} />

              {/* VR Spatial Soundscape Audio Immersion Configuration Panel */}
              <SoundscapeConfigPanel 
                currentWeather={activeWeather}
                onWeatherChange={setActiveWeather}
              />

              {/* Downhill Domination Arcade Gameplay Guide */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-red-400 font-bold mb-1">
                    <Swords className="w-4 h-4" />
                    <span>SISTEM COMBAT</span>
                  </div>
                  <ul className="text-slate-400 space-y-0.5 text-[11px]">
                    <li><strong className="text-slate-200">[Q]</strong> Pukul Kiri (Left Cross)</li>
                    <li><strong className="text-slate-200">[E]</strong> Pukul Kanan (Right Hook)</li>
                    <li><strong className="text-slate-200">[R]</strong> Lempar Botol Air</li>
                    <li className="text-amber-400 font-semibold">+1.000 Pts Knockout!</li>
                  </ul>
                </div>

                <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-amber-400 font-bold mb-1">
                    <Trophy className="w-4 h-4" />
                    <span>TRIK FREESTYLE</span>
                  </div>
                  <ul className="text-slate-400 space-y-0.5 text-[11px]">
                    <li><strong className="text-slate-200">[1 / J]</strong> Superman (+500)</li>
                    <li><strong className="text-slate-200">[2 / K]</strong> Can-Can (+600)</li>
                    <li><strong className="text-slate-200">[3 / L]</strong> Barspin (+450)</li>
                    <li><strong className="text-slate-200">[5 / U]</strong> Backflip 360 (+1.000)</li>
                  </ul>
                </div>

                <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-cyan-400 font-bold mb-1">
                    <Smartphone className="w-4 h-4" />
                    <span>KAMERA SPASIAL AR</span>
                  </div>
                  <ul className="text-slate-400 space-y-0.5 text-[11px]">
                    <li><strong className="text-slate-200">[AR]</strong> Passthrough Kamera Nyata</li>
                    <li><strong className="text-slate-200">[POV]</strong> Stang Karbon .LGB</li>
                    <li><strong className="text-slate-200">[3RD]</strong> Sudut Pandang Ketiga</li>
                    <li className="text-cyan-400 font-semibold">WebXR 90 FPS 4K</li>
                  </ul>
                </div>

                <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-1">
                    <Flame className="w-4 h-4 text-emerald-400" />
                    <span>5 RIVAL AI PS2</span>
                  </div>
                  <ul className="text-slate-400 space-y-0.5 text-[11px]">
                    <li><strong className="text-red-400">Cosmo</strong> (#11 Rammer)</li>
                    <li><strong className="text-purple-400">Kalolo</strong> (#44 Brawler)</li>
                    <li><strong className="text-cyan-400">Mai</strong> (#7 Technician)</li>
                    <li><strong className="text-yellow-400">Tara</strong> & <strong className="text-lime-400">T-Bag</strong></li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Quick Prompt Preview Bar and Firebase Cloud CTA */}
            <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                  <span>Prompt Unggulan: AR Spasial, Aset .LGB & Cloud Firestore:</span>
                </div>
                <p className="text-xs text-slate-300 font-mono-nums line-clamp-2">
                  "[PROMPT GABUNGAN AR SPASIAL, MODEL .LGB & CLOUD FIRESTORE]: Video spasial Mixed Reality / AR fotorealistis POV memadukan balapan sepeda downhill 3D ke lingkungan fisik nyata (Passthrough Apple Vision Pro / Quest 3, 4K 90fps WebXR), aset 3D 'player_downhill_redbull_pro.lgb', pelacakan bidang lantai, dan telemetri live Cloud Firestore."
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  onClick={() => setActiveTab('admin')}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow border border-slate-700"
                >
                  <Gamepad2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Admin Panel .LGB</span>
                </button>
                <button
                  onClick={() => setActiveTab('showcase')}
                  className="px-3.5 py-2 bg-indigo-600/90 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Panel Proyek & GLB</span>
                </button>
                <button
                  onClick={() => setActiveTab('leaderboard')}
                  className="px-3.5 py-2 bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Papan Rekor Cloud</span>
                </button>
                <button
                  onClick={() => setActiveTab('prompts')}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1"
                >
                  <span>Buka Semua Skrip</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleQuickCopyPrompt}
                  className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                >
                  {quickCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{quickCopied ? 'Tersalin' : 'Salin Skrip'}</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: Full Prompt Script Studio */}
        {activeTab === 'prompts' && (
          <PromptScriptStudio
            currentTerrain={currentTerrain}
            onSelectTerrain={setSelectedTerrainId}
          />
        )}

        {/* TAB 3: Topography Analysis & VR Spatial System */}
        {activeTab === 'topography' && (
          <TopographyAnalyzer
            currentTerrain={currentTerrain}
            telemetry={telemetry || undefined}
            onSelectTerrain={setSelectedTerrainId}
            terrainPresets={TERRAIN_PRESETS}
          />
        )}

        {/* TAB 4: Firebase Cloud Leaderboard & Telemetry Sync */}
        {activeTab === 'leaderboard' && (
          <FirebaseSyncPanel
            telemetry={telemetry}
            currentTerrain={currentTerrain}
          />
        )}

        {/* TAB 5: Project Architecture Showcase & GLB 3D Specification */}
        {activeTab === 'showcase' && (
          <ProjectShowcasePanel
            onNavigateToSimulator={() => setActiveTab('simulator')}
            onNavigateToLeaderboard={() => setActiveTab('leaderboard')}
          />
        )}

        {/* TAB 6: Admin Panel VR Downhill (.LGB Player & NPC Management) */}
        {activeTab === 'admin' && (
          <AdminPanelVR
            onBackToGame={() => setActiveTab('simulator')}
            onModelLoadedToGame={(type, name) => {
              if (type === 'player') {
                setActivePlayerName(name);
              } else {
                setActiveNpcName(name);
              }
            }}
          />
        )}
      </main>

      {/* Clean Editorial Footer */}
      <footer className="mt-12 border-t border-slate-900 bg-slate-950 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-500">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <AppLogo size="sm" showAgeBadge={true} />
            <span className="hidden sm:inline">·</span>
            <span className="text-slate-400">3D Mountain Elevation & Urban Freeride POV Engine</span>
            <span className="hidden sm:inline">·</span>
            <span className="text-amber-400 font-semibold flex items-center gap-1">
              <Cloud className="w-3 h-3" />
              <span>Firebase Connected</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-slate-400">
            <button onClick={() => setActiveTab('simulator')} className="hover:text-slate-200 transition-colors">
              Simulasi 3D
            </button>
            <button onClick={() => setActiveTab('prompts')} className="hover:text-amber-400 transition-colors">
              Pustaka Prompt
            </button>
            <button onClick={() => setActiveTab('leaderboard')} className="hover:text-amber-400 transition-colors">
              Leaderboard
            </button>
            <button onClick={() => setShowAgeModal(true)} className="text-amber-400 hover:text-amber-300 font-semibold transition-colors flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Klasifikasi Umur (13+)</span>
            </button>
            <button onClick={() => setShowPrivacyModal(true)} className="text-slate-300 hover:text-white font-medium transition-colors flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>Kebijakan Privasi</span>
            </button>
            <button onClick={() => setShowLoadingScreen(true)} className="text-sky-400 hover:text-sky-300 font-medium transition-colors flex items-center gap-1">
              <RefreshCw className="w-3 h-3" />
              <span>Layar Pemuatan</span>
            </button>
            <button onClick={() => setActiveTab('admin')} className="text-[#00D4FF] hover:underline font-semibold transition-colors">
              Admin Panel .LGB
            </button>
          </div>
        </div>
      </footer>

      {/* Age Rating Verification Modal (ESRB 13+ TEEN / PEGI 12) */}
      <AgeVerificationModal
        isOpen={showAgeModal}
        currentAgeProfile={userAgeProfile}
        onSaveAgeProfile={handleSaveAgeProfile}
        onClose={() => setShowAgeModal(false)}
        onOpenPrivacyPolicy={() => {
          setShowAgeModal(false);
          setShowPrivacyModal(true);
        }}
      />

      {/* Kebijakan Privasi Modal */}
      <PrivacyPolicyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        onAcceptConsent={handleAcceptPrivacyConsent}
        hasAccepted={privacyConsent.hasAccepted}
      />

      {/* Cinematic Arcade Loading Screen */}
      {showLoadingScreen && (
        <LoadingScreen
          onComplete={() => setShowLoadingScreen(false)}
          onOpenPrivacy={() => setShowPrivacyModal(true)}
        />
      )}
    </div>
  );
}
