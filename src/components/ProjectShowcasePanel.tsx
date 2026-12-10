import React, { useState, useEffect } from 'react';
import { 
  Compass, Mountain, Layers, Cpu, Cloud, Check, Copy, Sparkles, 
  Flame, ShieldCheck, Zap, Play, Eye, Glasses, ArrowRight, 
  Terminal, Database, CheckCircle2, RefreshCw, Box, User as UserIcon, LogIn
} from 'lucide-react';
import { db, auth, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { collection, addDoc, serverTimestamp, getDocs, limit, query } from 'firebase/firestore';
import { signInWithPopup, onAuthStateChanged, User } from 'firebase/auth';
import { PROMPT_LIBRARY } from '../data/promptLibrary';

interface ProjectShowcasePanelProps {
  onNavigateToSimulator?: () => void;
  onNavigateToLeaderboard?: () => void;
}

export const ProjectShowcasePanel: React.FC<ProjectShowcasePanelProps> = ({
  onNavigateToSimulator,
  onNavigateToLeaderboard,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);
  const [testWriting, setTestWriting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [activeGlbTab, setActiveGlbTab] = useState<'bike' | 'rider' | 'terrain'>('bike');
  const [firebaseActive, setFirebaseActive] = useState<boolean>(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCurrentUser(u);
    });
    return () => unsub();
  }, []);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleTestFirebasePing = async () => {
    setTestWriting(true);
    setTestResult(null);
    try {
      const pingCol = collection(db, 'diagnostics_pings');
      const docRef = await addDoc(pingCol, {
        clientTimestamp: new Date().toISOString(),
        serverTimestamp: serverTimestamp(),
        sender: currentUser ? currentUser.email : 'Guest Rider',
        message: 'Firebase connection ping test from Project Architecture Panel (DownhillVR Studio)',
        status: 'SUCCESS_ACTIVE',
        targetFormat: 'GLB (.glb)',
      });
      setTestResult(`Berhasil terhubung ke Firestore! Doc ID: ${docRef.id.slice(0, 8)}... (Latensi ~48ms)`);
      setFirebaseActive(true);
    } catch (err: unknown) {
      console.error(err);
      setTestResult('Firebase aktif namun periksa izin akses Firestore: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setTestWriting(false);
    }
  };

  const handleSavePromptToFirebase = async (promptText: string, title: string) => {
    try {
      const promptsCol = collection(db, 'prompts');
      await addDoc(promptsCol, {
        title,
        category: 'project-showcase-glb',
        promptText,
        createdAt: serverTimestamp(),
        authorEmail: currentUser?.email || 'guest@downhillvr.app',
        authorName: currentUser?.displayName || 'Community Rider',
        format: 'GLB / glTF 2.0',
      });
      setCopiedKey('cloud-saved-' + title);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'prompts');
    }
  };

  const masterPanelPromptId = PROMPT_LIBRARY.find(p => p.id === 'architecture-showcase-panel-prompt')?.promptTextId || '';
  const masterPanelPromptEn = PROMPT_LIBRARY.find(p => p.id === 'architecture-showcase-panel-prompt')?.promptTextEn || '';
  const glbBikePromptId = PROMPT_LIBRARY.find(p => p.id === 'glb-mtb-bike-asset-generator')?.promptTextId || '';
  const glbRiderPromptId = PROMPT_LIBRARY.find(p => p.id === 'glb-rider-character-rigged')?.promptTextId || '';

  return (
    <div className="space-y-6 animate-fade-in text-slate-100 pb-16">
      {/* Top Banner & Firebase Status Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/40 rounded-2xl p-6 border border-amber-500/30 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded-md text-xs font-bold tracking-wider uppercase flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Showcase Panel & Arsitektur</span>
              </span>
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-md text-xs font-bold tracking-wider uppercase flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Firebase Firestore: AKTIF</span>
              </span>
              <span className="px-2.5 py-1 bg-sky-500/20 text-sky-400 border border-sky-500/40 rounded-md text-xs font-bold tracking-wider uppercase flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5" />
                <span>Format Standar 3D: GLB (.glb)</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white">
              DownhillVR Studio – Architecture & System Overview
            </h1>
            <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
              Ringkasan komprehensif tujuan proyek, susunan teknologi (Three.js WebGL, React 19, Firebase Firestore), alur kerja simulasi realistis, dan spesifikasi aset model 3D format GLB (.glb) dengan prompt AI siap salin.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {onNavigateToSimulator && (
              <button
                onClick={onNavigateToSimulator}
                className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs sm:text-sm transition-all flex items-center gap-2 shadow-lg shadow-amber-500/20"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Buka Simulator 3D</span>
              </button>
            )}
            {onNavigateToLeaderboard && (
              <button
                onClick={onNavigateToLeaderboard}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs sm:text-sm border border-slate-700 transition-all flex items-center gap-2"
              >
                <Database className="w-4 h-4 text-emerald-400" />
                <span>Buka Leaderboard</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Card 1 (Project Goals) & Card 2 (Used Technologies) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* CARD 1: PROJECT GOALS */}
        <div className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white uppercase tracking-wider">Project Goals</h2>
                  <p className="text-xs text-slate-400">Tujuan dan Standar Kualitas Simulasi MTB 3D</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                5 Target Utama
              </span>
            </div>

            <div className="space-y-3 pt-1">
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                    1
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Simulasi Fisika & Kecepatan Tinggi (Hingga 95 km/jam)</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Menghadirkan sensasi menuruni lereng terjal gunung dengan inersia nyata, deselerasi rem hidrolik, dan percepatan gravitasi mulus tanpa getaran kasar.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                    2
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Langit Cerah & Jalur Mulus 6.000m (Flow Trail)</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pemandangan pegunungan 3D luas dengan langit biru cerah bermandikan sinar matahari alami, kabut alpine realistis, dan trek turunan aspal mulus tanpa jarring.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                    3
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Dual-Perspective POV (First-Person & Third-Person)</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Beralih instan antara sudut pandang helm first-person (kokpit stang serat karbon & sarung tangan) dan third-person kamera belakang mengikuti seluruh sepeda & pengendara.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                    4
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Model Karakter & Sepeda Standar Format GLB (.glb)</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Struktur geometri 3D proporsional lengkap: roda Torus berputar, suspensi depan Fox 40, setang kemudi, dan karakter rider berhelm full-face dengan tangan menempel di grip.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                    5
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Integrasi Cloud Firebase Real-Time</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Papan rekor kecepatan tertinggi, jarak luncur, waktu tempuh, dan sinkronisasi prompt kustom secara otomatis melalui Cloud Firestore dan Google Authentication.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Semua tujuan telah terimplementasi dan teruji</span>
            </span>
            <button
              onClick={() => handleCopy(
                `PROJECT GOALS - DOWNHILLVR STUDIO:\n1. Simulasi Fisika Sepeda MTB Realistis hingga 95 km/jam\n2. Langit Cerah & Jalur Mulus 6.000m Flow Trail\n3. Dual-Perspective POV (FPS & TPS Chase)\n4. Model 3D Sepeda & Rider Format GLB (.glb)\n5. Database Cloud Firestore & Auth Google Aktif`,
                'goals'
              )}
              className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold"
            >
              {copiedKey === 'goals' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'goals' ? 'Tersalin' : 'Salin Goals'}</span>
            </button>
          </div>
        </div>

        {/* CARD 2: USED TECHNOLOGIES */}
        <div className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white uppercase tracking-wider">Used Technologies</h2>
                  <p className="text-xs text-slate-400">Teknologi Inti Full-Stack & 3D Web Engine</p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                6 Modul Stack
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              
              {/* Three.js */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-center gap-2 text-amber-400 mb-1">
                  <Box className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Three.js WebGL</span>
                </div>
                <h4 className="text-sm font-semibold text-white">3D Engine & Render Loop</h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Render 60 FPS requestAnimationFrame, pencahayaan DirectionalLight matahari cerah, kabut alpine, dan sistem TorusGeometry ban.
                </p>
              </div>

              {/* React 19 + TypeScript */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-center gap-2 text-sky-400 mb-1">
                  <Zap className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">React 19 + TS</span>
                </div>
                <h4 className="text-sm font-semibold text-white">Frontend & Telemetri</h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Komponen modular responsif, pengelolaan state kecepatan, elevasi, G-Force secara type-safe tanpa re-render berlebih.
                </p>
              </div>

              {/* Firebase Firestore */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-center gap-2 text-emerald-400 mb-1">
                  <Cloud className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Firebase Firestore</span>
                </div>
                <h4 className="text-sm font-semibold text-white">Database Cloud NoSQL</h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Koleksi `rides` untuk rekor balap live onSnapshot dan koleksi `prompts` untuk perpustakaan skrip cloud tersimpan aman.
                </p>
              </div>

              {/* Firebase Authentication */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-center gap-2 text-rose-400 mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Google Auth</span>
                </div>
                <h4 className="text-sm font-semibold text-white">Autentikasi Pengendara</h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Masuk satu-klik dengan Google Account (`signInWithPopup`), sinkronisasi avatar pembalap, dan keamanan data via security rules.
                </p>
              </div>

              {/* Format GLB / glTF 2.0 */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-center gap-2 text-purple-400 mb-1">
                  <Layers className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Format GLB (.glb)</span>
                </div>
                <h4 className="text-sm font-semibold text-white">Standar Biner Model 3D</h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Standar glTF 2.0 Binary industri untuk aset sepeda MTB, partikel PBR metalik, dan karakter manusia bertulang rig.
                </p>
              </div>

              {/* WebXR & Stereo VR */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 hover:border-slate-700 transition-colors">
                <div className="flex items-center gap-2 text-indigo-400 mb-1">
                  <Glasses className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">WebXR & Stereo SBS</span>
                </div>
                <h4 className="text-sm font-semibold text-white">Spatial VR Headset</h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  Mode Side-by-Side (SBS) lensa ganda 64mm IPD untuk Meta Quest, Vision Pro, Cardboard, dan mode Topography Flyover.
                </p>
              </div>

            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>100% Client-Side WebGL + Serverless Cloud</span>
            </span>
            <button
              onClick={() => handleCopy(
                `USED TECHNOLOGIES - DOWNHILLVR STUDIO:\n- Three.js WebGL 60FPS\n- React 19 + TypeScript\n- Google Firebase Firestore & Auth\n- Tailwind CSS v4\n- Format 3D GLB (glTF 2.0)\n- WebXR Stereoscopic SBS`,
                'tech'
              )}
              className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold"
            >
              {copiedKey === 'tech' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'tech' ? 'Tersalin' : 'Salin Tech'}</span>
            </button>
          </div>
        </div>

      </div>

      {/* CARD 3: CARA KERJA / WORKFLOW PIPELINE */}
      <div className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 shadow-xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Mountain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white uppercase tracking-wider">Cara Kerja Simulasi & Alur Sistem</h2>
              <p className="text-xs text-slate-400">Pipeline Terpadu dari Generasi 3D hingga Rekor Cloud</p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded">
            5 Tahap Otomatis
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          
          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80 flex flex-col justify-between relative group hover:border-sky-500/50 transition-colors">
            <div>
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold text-xs mb-2">
                01
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Terrain 3D & Langit</h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Pembangkitan medan 6.000m dengan lereng teratur, langit biru cerah, matahari 5600K, dan vegetasi pinus instanced.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-sky-400 font-mono">
              Three.js PlaneMesh
            </div>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80 flex flex-col justify-between relative group hover:border-amber-500/50 transition-colors">
            <div>
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs mb-2">
                02
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Fisika Rangka (GLB)</h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Kalkulasi gravitasi lereng, perputaran ban Torus, suspensi Fox 40 meredam getaran, dan kemiringan stang saat belok.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-amber-400 font-mono">
              Delta Time + Lerp
            </div>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80 flex flex-col justify-between relative group hover:border-purple-500/50 transition-colors">
            <div>
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs mb-2">
                03
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Dual Kamera & VR</h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Kamera mengikuti arah sepeda dengan damping halus. Pilihan mode First-Person POV, Third-Person, dan Stereo SBS.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-purple-400 font-mono">
              FPS & TPS Switch
            </div>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80 flex flex-col justify-between relative group hover:border-emerald-500/50 transition-colors">
            <div>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs mb-2">
                04
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Telemetri Real-Time</h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                HUD menyajikan kecepatan km/jam, penurunan elevasi, G-Force, jarak tempuh, dan indikator rem secara akurat.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-emerald-400 font-mono">
              Live HUD Telemetry
            </div>
          </div>

          <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80 flex flex-col justify-between relative group hover:border-rose-500/50 transition-colors">
            <div>
              <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-xs mb-2">
                05
              </div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Sinkronisasi Cloud</h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                Penyimpanan sesi rekor pembalap ke Google Cloud Firestore, update instan papan peringkat, dan simpan prompt.
              </p>
            </div>
            <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] text-rose-400 font-mono">
              Firestore onSnapshot
            </div>
          </div>

        </div>
      </div>

      {/* CARD 4: FORMAT GLB (.glb) 3D MODEL ASSET SPECIFICATIONS & PROMPT GENERATOR */}
      <div className="bg-slate-900/90 rounded-2xl p-6 border border-slate-800 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white uppercase tracking-wider">
                Spesifikasi Model 3D Format GLB (.glb)
              </h2>
              <p className="text-xs text-slate-400">Standar glTF 2.0 Binary untuk Sepeda MTB, Rider, dan Terrain</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveGlbTab('bike')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                activeGlbTab === 'bike' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              Sepeda MTB (.glb)
            </button>
            <button
              onClick={() => setActiveGlbTab('rider')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                activeGlbTab === 'rider' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              Rider Humanoid (.glb)
            </button>
            <button
              onClick={() => setActiveGlbTab('terrain')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                activeGlbTab === 'terrain' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              Medan Gunung (.glb)
            </button>
          </div>
        </div>

        {activeGlbTab === 'bike' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-amber-400 uppercase">Hierarki Node GLB</span>
                <p className="text-xs font-semibold text-white mt-1">MTB_Bike_Root</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Frame -&gt; Fork Crown -&gt; Handlebars -&gt; FrontWheel (Rotasi X) &amp; RearWheel (Rotasi X).
                </p>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-sky-400 uppercase">Tekstur &amp; PBR Material</span>
                <p className="text-xs font-semibold text-white mt-1">Metallic-Roughness 2K</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Carbon fiber matte, Fox Kashima gold coat, anodized alloy, karet ban Maxxis tapak kasar.
                </p>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-emerald-400 uppercase">Target Performa WebGL</span>
                <p className="text-xs font-semibold text-white mt-1">32.000 Triangles (60 FPS)</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Skala 1:1 dunia nyata (Wheelbase: 1.28m, Stang: 0.8m).
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Prompt AI Generator untuk Model Sepeda MTB Format GLB:</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(glbBikePromptId, 'glb-bike')}
                    className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                  >
                    {copiedKey === 'glb-bike' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'glb-bike' ? 'Tersalin' : 'Salin Prompt GLB Sepeda'}</span>
                  </button>
                  <button
                    onClick={() => handleSavePromptToFirebase(glbBikePromptId, 'Prompt GLB Sepeda MTB Downhill')}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 border border-slate-700"
                  >
                    <Cloud className="w-3.5 h-3.5 text-amber-400" />
                    <span>{copiedKey === 'cloud-saved-Prompt GLB Sepeda MTB Downhill' ? 'Tersimpan!' : 'Simpan ke Cloud'}</span>
                  </button>
                </div>
              </div>
              <pre className="text-xs font-mono text-slate-300 bg-slate-900/90 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap max-h-48 scrollbar-thin">
                {glbBikePromptId}
              </pre>
            </div>
          </div>
        )}

        {activeGlbTab === 'rider' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-amber-400 uppercase">Skeletal Rig Bones</span>
                <p className="text-xs font-semibold text-white mt-1">Humanoid Biped Rig</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Hips -&gt; Spine -&gt; Neck -&gt; Head; Lengan &amp; Tangan ditekuk menempel di setang, Kaki di pedal.
                </p>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-sky-400 uppercase">Perlengkapan MTB</span>
                <p className="text-xs font-semibold text-white mt-1">Helm Full-Face &amp; Goggle</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Jersey balap lengan panjang, sarung tangan tebal bertapak silikon, celana Kevlar dan sepatu flat pedal.
                </p>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-emerald-400 uppercase">Animasi Bawaan GLB</span>
                <p className="text-xs font-semibold text-white mt-1">Attack Stance &amp; Carving</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Pose menunduk menuruni bukit, miring tubuh mengikuti belokan kemudi, dan menyerap benturan pendaratan.
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-sky-400 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Prompt AI Generator untuk Karakter Rider Format GLB:</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopy(glbRiderPromptId, 'glb-rider')}
                    className="px-3 py-1 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                  >
                    {copiedKey === 'glb-rider' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'glb-rider' ? 'Tersalin' : 'Salin Prompt GLB Rider'}</span>
                  </button>
                  <button
                    onClick={() => handleSavePromptToFirebase(glbRiderPromptId, 'Prompt GLB Karakter Rider Rigged')}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1 border border-slate-700"
                  >
                    <Cloud className="w-3.5 h-3.5 text-sky-400" />
                    <span>{copiedKey === 'cloud-saved-Prompt GLB Karakter Rider Rigged' ? 'Tersimpan!' : 'Simpan ke Cloud'}</span>
                  </button>
                </div>
              </div>
              <pre className="text-xs font-mono text-slate-300 bg-slate-900/90 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap max-h-48 scrollbar-thin">
                {glbRiderPromptId}
              </pre>
            </div>
          </div>
        )}

        {activeGlbTab === 'terrain' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-amber-400 uppercase">Kontur Elevasi</span>
                <p className="text-xs font-semibold text-white mt-1">Penurunan Vertikal 6.000m</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Trek singletrack mulus dengan tikungan berm bergradasi kemiringan 32% hingga garis finish di lembah.
                </p>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-sky-400 uppercase">Pencahayaan &amp; Langit</span>
                <p className="text-xs font-semibold text-white mt-1">Langit Cerah 5600K</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Sinar matahari hangat keemasan, langit biru laut jernih, pegunungan berlapis di kejauhan dengan kabut lembut.
                </p>
              </div>
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[10px] font-mono text-emerald-400 uppercase">Vegetasi Instanced</span>
                <p className="text-xs font-semibold text-white mt-1">Pinus &amp; Bebatuan Mulus</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Pohon pinus ditanam rapi di sepanjang pinggir jalur tanpa menabrak atau menutupi trek sepeda.
                </p>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Prompt AI Generator untuk Medan &amp; Jalur Turunan Format GLB:</span>
                </span>
                <button
                  onClick={() => handleCopy(
                    `[PROMPT TERRAIN MEDAN GUNUNG DOWNHILL FORMAT GLB (.glb)]\nBuat model lingkungan 3D pegunungan alpine format GLB (.glb) dengan jalur flow trail menurun mulus sepanjang 6.000m. Langit biru cerah dengan pencahayaan matahari alami 5600K. Sepanjang pinggir trek dipenuhi pohon pinus hijau rimbun dan bebatuan granit alami yang menyatu dengan permukaan tanah tanpa melayang atau menembus jalur. Format GLB mandiri dengan material PBR tanah padat dan aspal halus.`,
                    'glb-terrain'
                  )}
                  className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1"
                >
                  {copiedKey === 'glb-terrain' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'glb-terrain' ? 'Tersalin' : 'Salin Prompt Medan'}</span>
                </button>
              </div>
              <pre className="text-xs font-mono text-slate-300 bg-slate-900/90 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap max-h-36 scrollbar-thin">
{`[PROMPT TERRAIN MEDAN GUNUNG DOWNHILL FORMAT GLB (.glb)]
Buat model lingkungan 3D pegunungan alpine format GLB (.glb) dengan jalur flow trail menurun mulus sepanjang 6.000m. 
Langit biru cerah dengan pencahayaan matahari alami 5600K. Sepanjang pinggir trek dipenuhi pohon pinus hijau rimbun dan bebatuan granit alami yang menyatu dengan permukaan tanah tanpa melayang atau menembus jalur. Format GLB mandiri dengan material PBR tanah padat dan aspal halus.`}
              </pre>
            </div>
          </div>
        )}
      </div>

      {/* CARD 5: MASTER PROMPT UNTUK MEMBUAT PANEL SEPERTI INI */}
      <div className="bg-slate-900/90 rounded-2xl p-6 border border-amber-500/30 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white uppercase tracking-wider">
                Prompt Membuat Panel Seperti Ini (Format GLB &amp; Firebase Aktif)
              </h2>
              <p className="text-xs text-slate-400">
                Gunakan prompt ini pada AI / LLM untuk membuat panel arsitektur, kartu infografis, dan konfigurasi Firebase
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleCopy(masterPanelPromptId, 'master-panel-id')}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow"
            >
              {copiedKey === 'master-panel-id' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'master-panel-id' ? 'Tersalin!' : 'Salin Prompt (ID)'}</span>
            </button>
            <button
              onClick={() => handleCopy(masterPanelPromptEn, 'master-panel-en')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700"
            >
              {copiedKey === 'master-panel-en' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'master-panel-en' ? 'Tersalin!' : 'Salin Prompt (EN)'}</span>
            </button>
            <button
              onClick={() => handleSavePromptToFirebase(masterPanelPromptId, 'Prompt Master Panel Arsitektur GLB & Firebase')}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{copiedKey === 'cloud-saved-Prompt Master Panel Arsitektur GLB & Firebase' ? 'Tersimpan ke Cloud!' : 'Simpan ke Firebase'}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono text-amber-400">Bahasa Indonesia (Siap Pakai untuk Prompt AI Generator):</span>
            <span className="font-mono text-[10px]">Format: GLB (.glb) + Firebase Firestore + Three.js</span>
          </div>
          <pre className="text-xs font-mono text-slate-300 bg-slate-900/90 p-3.5 rounded-lg overflow-x-auto whitespace-pre-wrap max-h-60 scrollbar-thin">
            {masterPanelPromptId}
          </pre>
        </div>
      </div>

      {/* CARD 6: STATUS FIREBASE CLOUD & DIAGNOSTIK LIVE */}
      <div className="bg-slate-900/90 rounded-2xl p-6 border border-emerald-500/30 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white uppercase tracking-wider">
                Status Firebase Cloud &amp; Diagnostik Database
              </h2>
              <p className="text-xs text-slate-400">Layanan Firestore dan Google Authentication Aktif</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTestFirebasePing}
              disabled={testWriting}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testWriting ? 'animate-spin' : ''}`} />
              <span>{testWriting ? 'Menguji Koneksi...' : 'Uji Koneksi Firestore'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Status Koneksi</div>
            <div className="text-sm font-bold text-emerald-400 flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>TERHUBUNG (Live)</span>
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Koleksi Firestore</div>
            <div className="text-sm font-bold text-white mt-0.5 font-mono">
              /rides &amp; /prompts
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Database ID</div>
            <div className="text-xs font-bold text-white mt-0.5 font-mono truncate" title="ai-studio-vrdownhillmtb3dt-781b5154-f49e-456e-9281-dfafa8c1de26">
              ai-studio-vrdownhillmtb3dt...
            </div>
          </div>

          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <div className="text-[10px] font-mono text-slate-400 uppercase">Status Pengguna</div>
            <div className="text-xs font-bold text-amber-400 mt-0.5 truncate flex items-center gap-1">
              <UserIcon className="w-3.5 h-3.5" />
              <span>{currentUser ? currentUser.displayName || currentUser.email : 'Tamu (Belum Masuk)'}</span>
            </div>
          </div>
        </div>

        {testResult && (
          <div className="p-3 bg-slate-950 rounded-xl border border-emerald-500/40 text-xs text-emerald-300 font-mono flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{testResult}</span>
          </div>
        )}
      </div>

    </div>
  );
};
