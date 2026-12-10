import React, { useState, useEffect } from 'react';
import { 
  collection, onSnapshot, query, orderBy, limit, addDoc, deleteDoc, doc 
} from 'firebase/firestore';
import { signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { TelemetryData, TerrainPreset } from '../types';
import { 
  Trophy, Cloud, LogIn, LogOut, UploadCloud, Trash2, Check, 
  Copy, Sparkles, User as UserIcon, Gauge, Mountain, Flag, AlertCircle 
} from 'lucide-react';

interface RideRecord {
  id: string;
  userId: string;
  riderName: string;
  terrainId: string;
  terrainName: string;
  topSpeedKmh: number;
  distanceTraveledM: number;
  maxGForce: number;
  completedFinish: boolean;
  createdAt: string;
}

interface SavedPromptRecord {
  id: string;
  userId: string;
  title: string;
  category: string;
  promptText: string;
  createdAt: string;
}

interface FirebaseSyncPanelProps {
  telemetry: TelemetryData | null;
  currentTerrain: TerrainPreset;
}

export const FirebaseSyncPanel: React.FC<FirebaseSyncPanelProps> = ({
  telemetry,
  currentTerrain,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [rides, setRides] = useState<RideRecord[]>([]);
  const [savedPrompts, setSavedPrompts] = useState<SavedPromptRecord[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'leaderboard' | 'prompts'>('leaderboard');
  const [isSavingRide, setIsSavingRide] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);

  // Monitor auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Real-time listener for leaderboard rides
  useEffect(() => {
    const ridesRef = collection(db, 'rides');
    const q = query(ridesRef, limit(30));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: RideRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            userId: data.userId || '',
            riderName: data.riderName || 'Rider Anonim',
            terrainId: data.terrainId || '',
            terrainName: data.terrainName || 'Alpine Mountain',
            topSpeedKmh: Number(data.topSpeedKmh) || 0,
            distanceTraveledM: Number(data.distanceTraveledM) || 0,
            maxGForce: Number(data.maxGForce) || 1.0,
            completedFinish: Boolean(data.completedFinish),
            createdAt: data.createdAt || new Date().toISOString(),
          });
        });

        // Sort descending by top speed
        list.sort((a, b) => b.topSpeedKmh - a.topSpeedKmh);
        setRides(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'rides');
      }
    );

    return () => unsubscribe();
  }, []);

  // Real-time listener for saved prompts
  useEffect(() => {
    const promptsRef = collection(db, 'prompts');
    const q = query(promptsRef, limit(30));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: SavedPromptRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            userId: data.userId || '',
            title: data.title || 'Custom Script',
            category: data.category || 'VR 3D',
            promptText: data.promptText || '',
            createdAt: data.createdAt || new Date().toISOString(),
          });
        });
        setSavedPrompts(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'prompts');
      }
    );

    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      setSaveErrorMsg(null);
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Sign-in error:', err);
      setSaveErrorMsg('Gagal masuk dengan Google: ' + (err.message || 'Error otentikasi'));
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err: any) {
      console.error('Sign-out error:', err);
    }
  };

  const handleSaveCurrentRide = async () => {
    if (!currentUser) {
      setSaveErrorMsg('Silakan login dengan akun Google terlebih dahulu untuk menyimpan catatan rekor ke Cloud.');
      return;
    }

    if (!telemetry || telemetry.distanceTraveledM < 100) {
      setSaveErrorMsg('Silakan mulai simulasi turunan dan kayuh sepeda setidaknya 100m sebelum mengunggah rekor.');
      return;
    }

    setIsSavingRide(true);
    setSaveErrorMsg(null);
    setSaveSuccessMsg(null);

    const payload = {
      userId: currentUser.uid,
      riderName: currentUser.displayName || 'Downhill Rider',
      terrainId: currentTerrain.id,
      terrainName: currentTerrain.nameId,
      topSpeedKmh: Math.round(telemetry.speedKmh * 10) / 10,
      distanceTraveledM: Math.round(telemetry.distanceTraveledM),
      maxGForce: Math.round(telemetry.gForce * 10) / 10,
      completedFinish: telemetry.distanceTraveledM >= 5800,
      createdAt: new Date().toISOString(),
    };

    try {
      await addDoc(collection(db, 'rides'), payload);
      setSaveSuccessMsg(`Berhasil! Rekor kecepatan ${payload.topSpeedKmh} km/jam tersimpan di Cloud Leaderboard.`);
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'rides');
      setSaveErrorMsg('Gagal menyimpan rekor ke Firestore.');
    } finally {
      setIsSavingRide(false);
    }
  };

  const handleDeleteRide = async (rideId: string) => {
    try {
      await deleteDoc(doc(db, 'rides', rideId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `rides/${rideId}`);
    }
  };

  const handleDeletePrompt = async (promptId: string) => {
    try {
      await deleteDoc(doc(db, 'prompts', promptId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `prompts/${promptId}`);
    }
  };

  const handleCopyPrompt = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPromptId(id);
    setTimeout(() => setCopiedPromptId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Firebase Status & Auth Card */}
      <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-5 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center text-slate-950 shadow-md">
            <Cloud className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold font-display text-white">Firebase Cloud Database Aktif</h2>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-md">
                Terkoneksi
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Sinkronisasi rekor downhill live global, autentikasi Google, dan penyimpanan skrip prompt VR.
            </p>
          </div>
        </div>

        {/* User Auth Info / Button */}
        <div className="flex items-center gap-3">
          {authLoading ? (
            <div className="text-xs text-slate-400 animate-pulse">Memeriksa otentikasi...</div>
          ) : currentUser ? (
            <div className="flex items-center gap-3 bg-slate-950/80 px-3.5 py-2 rounded-xl border border-slate-800">
              {currentUser.photoURL ? (
                <img 
                  src={currentUser.photoURL} 
                  alt={currentUser.displayName || 'User'} 
                  className="w-8 h-8 rounded-full border border-amber-400/50" 
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
              <div className="text-left">
                <div className="text-xs font-bold text-white leading-tight">
                  {currentUser.displayName || 'Rider MTB'}
                </div>
                <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                  {currentUser.email}
                </div>
              </div>
              <button
                onClick={handleSignOut}
                title="Keluar"
                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-colors ml-1"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk dengan Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-tab selection: Leaderboard vs Cloud Prompts */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('leaderboard')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeSubTab === 'leaderboard'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white bg-slate-900'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Papan Rekor Kecepatan Downhill</span>
          </button>
          <button
            onClick={() => setActiveSubTab('prompts')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${
              activeSubTab === 'prompts'
                ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-white bg-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Skrip Prompt Tersimpan ({savedPrompts.length})</span>
          </button>
        </div>

        {/* Upload current ride button */}
        {activeSubTab === 'leaderboard' && (
          <button
            onClick={handleSaveCurrentRide}
            disabled={isSavingRide}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all shadow-md flex items-center gap-1.5"
          >
            <UploadCloud className="w-4 h-4" />
            <span>{isSavingRide ? 'Mengunggah...' : 'Unggah Rekor Sesi Saat Ini'}</span>
          </button>
        )}
      </div>

      {/* Feedback Messages */}
      {saveSuccessMsg && (
        <div className="p-3 bg-emerald-950/80 border border-emerald-500/40 rounded-xl text-emerald-200 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {saveErrorMsg && (
        <div className="p-3 bg-rose-950/80 border border-rose-500/40 rounded-xl text-rose-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{saveErrorMsg}</span>
        </div>
      )}

      {/* SUBTAB 1: LEADERBOARD */}
      {activeSubTab === 'leaderboard' && (
        <div className="space-y-4">
          {/* Current telemetry snapshot card */}
          {telemetry && (
            <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Kecepatan Saat Ini</div>
                <div className="text-xl font-bold font-mono-nums text-amber-400 mt-0.5">
                  {telemetry.speedKmh.toFixed(1)} <span className="text-xs text-slate-400 font-normal">km/j</span>
                </div>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Jarak Meluncur</div>
                <div className="text-xl font-bold font-mono-nums text-white mt-0.5">
                  {Math.round(telemetry.distanceTraveledM)} <span className="text-xs text-slate-400 font-normal">m</span>
                </div>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Peak G-Force</div>
                <div className="text-xl font-bold font-mono-nums text-sky-400 mt-0.5">
                  {telemetry.gForce.toFixed(2)} <span className="text-xs text-slate-400 font-normal">G</span>
                </div>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                <div className="text-[10px] text-slate-400 uppercase font-mono">Status Finish (6.000m)</div>
                <div className="text-sm font-bold font-mono-nums text-emerald-400 mt-1 flex items-center justify-center gap-1">
                  <Flag className="w-3.5 h-3.5" />
                  <span>{telemetry.distanceTraveledM >= 5800 ? 'Selesai 🏁' : `${Math.round((telemetry.distanceTraveledM / 6000) * 100)}%`}</span>
                </div>
              </div>
            </div>
          )}

          {/* Leaderboard Table */}
          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Peringkat Top Speed Downhill Dunia</span>
              </h3>
              <span className="text-xs text-slate-400 font-mono-nums">{rides.length} rekor tersimpan</span>
            </div>

            {rides.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                <Trophy className="w-8 h-8 text-slate-600 mx-auto" />
                <p>Belum ada catatan rekor tersimpan di Cloud Database.</p>
                <p className="text-slate-500">Jalankan simulasi 3D dan klik "Unggah Rekor Sesi Saat Ini" untuk memimpin papan peringkat!</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/50 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800/80">
                    <tr>
                      <th className="py-3 px-4">Peringkat</th>
                      <th className="py-3 px-4">Pengendara</th>
                      <th className="py-3 px-4">Jalur Trek</th>
                      <th className="py-3 px-4 text-right">Top Speed</th>
                      <th className="py-3 px-4 text-right">Jarak Turun</th>
                      <th className="py-3 px-4 text-right">G-Force</th>
                      <th className="py-3 px-4 text-center">Finish</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono-nums text-slate-300">
                    {rides.map((r, idx) => {
                      const isSelf = currentUser && r.userId === currentUser.uid;
                      return (
                        <tr key={r.id} className={`hover:bg-slate-800/40 transition-colors ${isSelf ? 'bg-amber-500/5' : ''}`}>
                          <td className="py-3 px-4 font-bold">
                            {idx === 0 ? (
                              <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                                🥇 #1
                              </span>
                            ) : idx === 1 ? (
                              <span className="inline-flex items-center gap-1 text-slate-300 font-bold">
                                🥈 #2
                              </span>
                            ) : idx === 2 ? (
                              <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                                🥉 #3
                              </span>
                            ) : (
                              <span className="text-slate-500">#{idx + 1}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-sans font-medium text-white flex items-center gap-2">
                            <span>{r.riderName}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 text-[9px] bg-amber-500/20 text-amber-400 rounded">
                                Anda
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-sans text-slate-400">
                            {r.terrainName}
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-amber-400">
                            {r.topSpeedKmh.toFixed(1)} km/j
                          </td>
                          <td className="py-3 px-4 text-right text-slate-300">
                            {r.distanceTraveledM} m
                          </td>
                          <td className="py-3 px-4 text-right text-sky-400">
                            {r.maxGForce.toFixed(2)} G
                          </td>
                          <td className="py-3 px-4 text-center">
                            {r.completedFinish ? (
                              <span className="text-emerald-400 font-bold">✓ 6.000m</span>
                            ) : (
                              <span className="text-slate-500">Menuruni</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {isSelf && (
                              <button
                                onClick={() => handleDeleteRide(r.id)}
                                title="Hapus catatan rekor saya"
                                className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2: CLOUD SAVED PROMPTS */}
      {activeSubTab === 'prompts' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedPrompts.length === 0 ? (
              <div className="col-span-full p-8 text-center bg-slate-900/60 rounded-xl border border-slate-800 text-slate-400 text-xs">
                <Sparkles className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p>Belum ada skrip prompt kustom tersimpan di Firestore.</p>
                <p className="text-slate-500 mt-1">Gunakan Pustaka Prompt untuk menyimpan skrip sinematik Anda ke cloud.</p>
              </div>
            ) : (
              savedPrompts.map((p) => {
                const isOwner = currentUser && p.userId === currentUser.uid;
                const isCopied = copiedPromptId === p.id;
                return (
                  <div key={p.id} className="bg-slate-900/80 rounded-xl border border-slate-800 p-4 space-y-3 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-white">{p.title}</span>
                        <span className="text-[10px] bg-slate-800 text-amber-400 px-2 py-0.5 rounded-full font-mono">
                          {p.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-mono-nums line-clamp-4 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                        "{p.promptText}"
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-[10px] text-slate-500">
                      <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                      <div className="flex items-center gap-2">
                        {isOwner && (
                          <button
                            onClick={() => handleDeletePrompt(p.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-400 transition-colors"
                            title="Hapus prompt"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleCopyPrompt(p.promptText, p.id)}
                          className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg transition-colors flex items-center gap-1"
                        >
                          {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
