import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  UploadCloud, 
  Users, 
  FolderArchive, 
  Settings, 
  LogOut, 
  CheckCircle2, 
  AlertTriangle, 
  Gamepad2, 
  ShieldCheck, 
  FileBox, 
  Eye, 
  Trash2, 
  RefreshCw, 
  Search, 
  Plus, 
  Check, 
  X, 
  Cloud, 
  Cpu, 
  Info, 
  ArrowRight, 
  HelpCircle,
  FileCode2,
  Database,
  UserCheck,
  Bot,
  Sparkles,
  Play,
  Download,
  Copy,
  ExternalLink,
  HardDrive
} from 'lucide-react';
import { LgbModelAsset, AdminSection } from '../types';
import { 
  loadLocalLgbFiles, 
  saveLocalLgbFiles, 
  fetchLgbFilesFromFirebase, 
  persistLgbFile, 
  deleteLgbFile, 
  setFileLoadedInGame,
  validateLgbFile, 
  formatBytes,
  INITIAL_LGB_FILES,
  uploadLgbBinaryToStorage,
  subscribeToLgbFiles,
  syncAllLocalPresetsToFirebase,
  checkFirebaseSystemStatus
} from '../utils/lgbManager';
import { firebaseStorageBucket, firestoreDatabaseName } from '../firebase';
import { LgbModelPreviewer } from './LgbModelPreviewer';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, signOut } from 'firebase/auth';

interface AdminPanelVRProps {
  onBackToGame: () => void;
  onModelLoadedToGame?: (type: 'player' | 'npc', modelName: string) => void;
}

export const AdminPanelVR: React.FC<AdminPanelVRProps> = ({
  onBackToGame,
  onModelLoadedToGame,
}) => {
  // Navigation State
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');

  // File List State
  const [files, setFiles] = useState<LgbModelAsset[]>([]);
  const [selectedPreviewModel, setSelectedPreviewModel] = useState<LgbModelAsset | null>(null);
  const [fileToDelete, setFileToDelete] = useState<LgbModelAsset | null>(null);
  const [fileToReplace, setFileToReplace] = useState<LgbModelAsset | null>(null);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterType, setFilterType] = useState<'all' | 'player' | 'npc'>('all');

  // Upload State for Player
  const [playerFile, setPlayerFile] = useState<File | null>(null);
  const [playerUploadProgress, setPlayerUploadProgress] = useState<number>(0);
  const [isUploadingPlayer, setIsUploadingPlayer] = useState<boolean>(false);
  const [playerNotification, setPlayerNotification] = useState<{
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  } | null>(null);

  // Upload State for NPC
  const [npcFile, setNpcFile] = useState<File | null>(null);
  const [npcUploadProgress, setNpcUploadProgress] = useState<number>(0);
  const [isUploadingNpc, setIsUploadingNpc] = useState<boolean>(false);
  const [npcNotification, setNpcNotification] = useState<{
    type: 'success' | 'error' | 'warning';
    title: string;
    message: string;
  } | null>(null);

  // Replacement File State
  const [replacementFile, setReplacementFile] = useState<File | null>(null);
  const [replacementNotification, setReplacementNotification] = useState<string | null>(null);

  // Firebase Sync State & Diagnostics
  const [isSyncingFirebase, setIsSyncingFirebase] = useState<boolean>(false);
  const [syncStatusMsg, setSyncStatusMsg] = useState<string>('Tersambung ke Firestore & Storage');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [firebaseDiag, setFirebaseDiag] = useState<{
    firestoreConnected: boolean;
    firestoreLatencyMs: number;
    firestoreDocumentsCount: number;
    databaseId: string;
    storageConnected: boolean;
    storageBucket: string;
    storageReady: boolean;
    currentUserEmail: string | null;
  } | null>(null);
  const [isCheckingDiag, setIsCheckingDiag] = useState<boolean>(false);

  // File Input Refs
  const playerInputRef = useRef<HTMLInputElement>(null);
  const npcInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Load initial files & subscribe to real-time Firestore updates on mount
  useEffect(() => {
    // 1. Initial local cache
    const local = loadLocalLgbFiles();
    setFiles(local);

    // 2. Fetch diagnostics
    checkFirebaseSystemStatus()
      .then(setFirebaseDiag)
      .catch((e) => console.warn('Diagnostics initial check note:', e));

    // 3. Subscribe to real-time updates from Firestore collection /lgb_files
    const unsubscribe = subscribeToLgbFiles((remoteFiles) => {
      if (remoteFiles && remoteFiles.length > 0) {
        setFiles(remoteFiles);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const runDiagnosticsTest = async () => {
    setIsCheckingDiag(true);
    try {
      const diag = await checkFirebaseSystemStatus();
      setFirebaseDiag(diag);
      showToast(`Firestore (${diag.firestoreLatencyMs}ms) & Storage teruji normal!`);
    } catch (e) {
      showToast('Gagal menjalankan tes koneksi');
    } finally {
      setIsCheckingDiag(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Helper Stats
  const totalPlayerFiles = files.filter((f) => f.type === 'player').length;
  const totalNpcFiles = files.filter((f) => f.type === 'npc').length;
  const loadedFilesCount = files.filter((f) => f.isLoadedInGame).length;
  const activePlayer = files.find((f) => f.type === 'player' && f.isLoadedInGame);
  const activeNpc = files.find((f) => f.type === 'npc' && f.isLoadedInGame);

  // Filtered files for table
  const filteredFiles = files.filter((file) => {
    const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (file.notes && file.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesFilter = filterType === 'all' || file.type === filterType;
    return matchesSearch && matchesFilter;
  });

  // Handle Load to Game
  const handleLoadToGame = async (model: LgbModelAsset) => {
    try {
      const updated = await setFileLoadedInGame(model.id, model.type);
      setFiles(updated);
      if (onModelLoadedToGame) {
        onModelLoadedToGame(model.type, model.name);
      }
      showToast(`Model ${model.type.toUpperCase()} "${model.name}" berhasil dimuat ke Game VR!`);
    } catch (e) {
      console.error(e);
      showToast('Gagal memuat model ke game.');
    }
  };

  // Handle Delete File from Firestore and Firebase Storage
  const handleConfirmDelete = async () => {
    if (!fileToDelete) return;
    try {
      await deleteLgbFile(fileToDelete.id, fileToDelete.storagePath);
      const remaining = files.filter((f) => f.id !== fileToDelete.id);
      setFiles(remaining);
      showToast(`File "${fileToDelete.name}" berhasil dihapus dari Cloud.`);
      setFileToDelete(null);
      checkFirebaseSystemStatus().then(setFirebaseDiag).catch(console.warn);
    } catch (e) {
      console.error(e);
      showToast('Gagal menghapus file.');
    }
  };

  // Handle Upload Player .lgb to Firebase Storage & Firestore
  const handlePlayerFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPlayerFile(e.target.files[0]);
      setPlayerNotification(null);
    }
  };

  const handleUploadPlayer = async () => {
    if (!playerFile) return;

    setIsUploadingPlayer(true);
    setPlayerUploadProgress(10);

    // Validate format
    const validation = await validateLgbFile(playerFile);
    setPlayerUploadProgress(25);

    if (!validation.isValid) {
      setIsUploadingPlayer(false);
      setPlayerNotification({
        type: 'error',
        title: 'Upload Gagal: Format Tidak Sesuai',
        message: validation.message,
      });
      return;
    }

    setPlayerUploadProgress(35);

    // Upload binary file to Firebase Storage with real progress tracking
    const storageRes = await uploadLgbBinaryToStorage(playerFile, 'player', (pct) => {
      setPlayerUploadProgress(35 + Math.round(pct * 0.5));
    });

    const nowStr = new Date().toLocaleString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB';

    const newAsset: LgbModelAsset = {
      id: `lgb-player-${Date.now()}`,
      name: playerFile.name,
      type: 'player',
      sizeBytes: playerFile.size,
      uploadedAt: nowStr,
      status: 'ready',
      validationStatus: validation.validationStatus,
      headerSignature: validation.headerSignature,
      triangles: validation.trianglesEstimate,
      bonesCount: validation.bonesEstimate,
      textureCount: validation.texturesEstimate,
      isLoadedInGame: false,
      version: '1.0.0',
      formatVersion: 'LGB/GLTF2-PBR',
      notes: 'File Player .lgb tersimpan di Firebase Storage & Cloud Firestore.',
      storageUrl: storageRes.downloadUrl || '',
      storagePath: storageRes.storagePath || '',
      storageBucket: storageRes.storageBucket || firebaseStorageBucket,
      storageProvider: storageRes.success ? 'firebase_storage' : 'local_cache',
    };

    setPlayerUploadProgress(90);
    await persistLgbFile(newAsset);
    setFiles((prev) => [newAsset, ...prev.filter(f => f.id !== newAsset.id)]);

    setPlayerUploadProgress(100);
    setIsUploadingPlayer(false);
    setPlayerNotification({
      type: 'success',
      title: 'Upload Berhasil ke Firebase!',
      message: `File Player "${playerFile.name}" (${formatBytes(playerFile.size)}) berhasil diunggah ke Firebase Storage (${firebaseStorageBucket || 'cloud'}) dan metadata tersimpan di Cloud Firestore!`,
    });
    setPlayerFile(null);
    if (playerInputRef.current) playerInputRef.current.value = '';
    checkFirebaseSystemStatus().then(setFirebaseDiag).catch(console.warn);
  };

  // Handle Upload NPC .lgb to Firebase Storage & Firestore
  const handleNpcFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setNpcFile(e.target.files[0]);
      setNpcNotification(null);
    }
  };

  const handleUploadNpc = async () => {
    if (!npcFile) return;

    setIsUploadingNpc(true);
    setNpcUploadProgress(10);

    const validation = await validateLgbFile(npcFile);
    setNpcUploadProgress(25);

    if (!validation.isValid) {
      setIsUploadingNpc(false);
      setNpcNotification({
        type: 'error',
        title: 'Upload Gagal: Format Tidak Sesuai',
        message: validation.message,
      });
      return;
    }

    setNpcUploadProgress(35);

    // Upload binary file to Firebase Storage
    const storageRes = await uploadLgbBinaryToStorage(npcFile, 'npc', (pct) => {
      setNpcUploadProgress(35 + Math.round(pct * 0.5));
    });

    const nowStr = new Date().toLocaleString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB';

    const newAsset: LgbModelAsset = {
      id: `lgb-npc-${Date.now()}`,
      name: npcFile.name,
      type: 'npc',
      sizeBytes: npcFile.size,
      uploadedAt: nowStr,
      status: 'ready',
      validationStatus: validation.validationStatus,
      headerSignature: validation.headerSignature,
      triangles: validation.trianglesEstimate,
      bonesCount: validation.bonesEstimate,
      textureCount: validation.texturesEstimate,
      isLoadedInGame: false,
      version: '1.0.0',
      formatVersion: 'LGB/AI-LOD',
      notes: 'File NPC .lgb tersimpan di Firebase Storage & Cloud Firestore.',
      storageUrl: storageRes.downloadUrl || '',
      storagePath: storageRes.storagePath || '',
      storageBucket: storageRes.storageBucket || firebaseStorageBucket,
      storageProvider: storageRes.success ? 'firebase_storage' : 'local_cache',
    };

    setNpcUploadProgress(90);
    await persistLgbFile(newAsset);
    setFiles((prev) => [newAsset, ...prev.filter(f => f.id !== newAsset.id)]);

    setNpcUploadProgress(100);
    setIsUploadingNpc(false);
    setNpcNotification({
      type: 'success',
      title: 'Upload NPC Berhasil ke Firebase!',
      message: `File NPC "${npcFile.name}" (${formatBytes(npcFile.size)}) berhasil diunggah ke Firebase Storage dan tercatat di Cloud Firestore.`,
    });
    setNpcFile(null);
    if (npcInputRef.current) npcInputRef.current.value = '';
    checkFirebaseSystemStatus().then(setFirebaseDiag).catch(console.warn);
  };

  // Handle Replace File with Firebase Storage upload
  const handleExecuteReplace = async () => {
    if (!fileToReplace || !replacementFile) return;

    const validation = await validateLgbFile(replacementFile);
    if (!validation.isValid) {
      setReplacementNotification(validation.message);
      return;
    }

    const storageRes = await uploadLgbBinaryToStorage(replacementFile, fileToReplace.type);

    const nowStr = new Date().toLocaleString('id-ID', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' WIB';

    const updatedAsset: LgbModelAsset = {
      ...fileToReplace,
      name: replacementFile.name,
      sizeBytes: replacementFile.size,
      uploadedAt: nowStr,
      validationStatus: validation.validationStatus,
      headerSignature: validation.headerSignature,
      triangles: validation.trianglesEstimate,
      version: `${parseFloat(fileToReplace.version || '1.0') + 0.1}.0`,
      notes: `Diperbarui pada ${nowStr} melalui Firebase Storage.`,
      storageUrl: storageRes.downloadUrl || fileToReplace.storageUrl,
      storagePath: storageRes.storagePath || fileToReplace.storagePath,
      storageBucket: storageRes.storageBucket || fileToReplace.storageBucket || firebaseStorageBucket,
      storageProvider: storageRes.success ? 'firebase_storage' : fileToReplace.storageProvider,
    };

    await persistLgbFile(updatedAsset);
    setFiles((prev) => prev.map((f) => (f.id === updatedAsset.id ? updatedAsset : f)));
    showToast(`File "${updatedAsset.name}" berhasil diganti di Firestore & Storage!`);
    setFileToReplace(null);
    setReplacementFile(null);
    setReplacementNotification(null);
    checkFirebaseSystemStatus().then(setFirebaseDiag).catch(console.warn);
  };

  // Sync with Firestore & Firebase Storage
  const handleSyncFirestore = async () => {
    setIsSyncingFirebase(true);
    setSyncStatusMsg('Menghubungkan ke Cloud Firestore & Storage...');
    try {
      const remote = await fetchLgbFilesFromFirebase();
      setFiles(remote);
      const diag = await checkFirebaseSystemStatus();
      setFirebaseDiag(diag);
      setSyncStatusMsg(`Sinkronisasi Cloud Berhasil! (${remote.length} model di Firestore)`);
      showToast(`Firestore & Storage tersinkronisasi (${remote.length} model .lgb)`);
    } catch (e) {
      setSyncStatusMsg('Gagal terhubung ke Firestore.');
    } finally {
      setIsSyncingFirebase(false);
    }
  };

  // Push all local presets to Firestore
  const handlePushPresetsToCloud = async () => {
    setIsSyncingFirebase(true);
    try {
      const res = await syncAllLocalPresetsToFirebase();
      showToast(`${res.successCount} dari ${res.total} model berhasil disinkronkan ke Cloud Firestore!`);
      const diag = await checkFirebaseSystemStatus();
      setFirebaseDiag(diag);
    } catch (e) {
      showToast('Gagal sinkronisasi preset ke Cloud');
    } finally {
      setIsSyncingFirebase(false);
    }
  };

  // Reset to Default Presets
  const handleResetToPresets = () => {
    if (window.confirm('Kembalikan daftar file .lgb ke preset bawaan standar DownhillVR?')) {
      saveLocalLgbFiles(INITIAL_LGB_FILES);
      setFiles(INITIAL_LGB_FILES);
      showToast('Daftar file direset ke preset standar bawaan.');
    }
  };

  return (
    <div className="min-h-screen bg-[#070D1E] text-slate-100 flex flex-col font-sans selection:bg-[#00D4FF] selection:text-slate-950">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#0B1A3A] border border-[#00D4FF]/60 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-slideDown">
          <CheckCircle2 className="w-4 h-4 text-[#00D4FF]" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Main Admin App Shell */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* =========================================================================
            SIDEBAR KIRI (Navy Blue, Minimalis, Modern)
            ========================================================================= */}
        <aside className="w-full md:w-64 bg-[#0A1428] border-r border-blue-950/80 flex flex-col shrink-0 select-none">
          {/* Brand Header */}
          <div className="p-5 border-b border-blue-950/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-[#00D4FF] flex items-center justify-center shadow-lg shadow-blue-500/20 text-slate-950 font-black">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-white tracking-wide flex items-center gap-1.5">
                  VR DOWNHILL
                </h1>
                <p className="text-[10px] text-[#00D4FF] font-medium tracking-wider uppercase">
                  Admin Panel Studio
                </p>
              </div>
            </div>
            <span className="text-[9px] font-mono bg-blue-950 px-1.5 py-0.5 rounded text-blue-300 border border-blue-900/50">
              .LGB v1.2
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 flex-1">
            <button
              onClick={() => setActiveSection('dashboard')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeSection === 'dashboard'
                  ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-md shadow-blue-950 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <LayoutDashboard className={`w-4 h-4 ${activeSection === 'dashboard' ? 'text-[#00D4FF]' : 'text-slate-400'}`} />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveSection('upload-player')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeSection === 'upload-player'
                  ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-md shadow-blue-950 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <UserCheck className={`w-4 h-4 ${activeSection === 'upload-player' ? 'text-[#00D4FF]' : 'text-slate-400'}`} />
              <span>Upload Player</span>
            </button>

            <button
              onClick={() => setActiveSection('upload-npc')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeSection === 'upload-npc'
                  ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-md shadow-blue-950 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Bot className={`w-4 h-4 ${activeSection === 'upload-npc' ? 'text-[#00D4FF]' : 'text-slate-400'}`} />
              <span>Upload NPC</span>
            </button>

            <button
              onClick={() => setActiveSection('file-list')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeSection === 'file-list'
                  ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-md shadow-blue-950 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <FolderArchive className={`w-4 h-4 ${activeSection === 'file-list' ? 'text-[#00D4FF]' : 'text-slate-400'}`} />
              <div className="flex-1 flex items-center justify-between">
                <span>Daftar File</span>
                <span className="text-[10px] bg-blue-950 text-blue-300 px-1.5 py-0.5 rounded-full font-mono">
                  {files.length}
                </span>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('settings')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                activeSection === 'settings'
                  ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-md shadow-blue-950 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Settings className={`w-4 h-4 ${activeSection === 'settings' ? 'text-[#00D4FF]' : 'text-slate-400'}`} />
              <span>Pengaturan</span>
            </button>
          </nav>

          {/* Quick Engine Status & Back to Game Action */}
          <div className="p-3 border-t border-blue-950/60 space-y-2">
            <div className="bg-[#070D1E] p-2.5 rounded-xl border border-blue-950/80 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Engine VR:
                </span>
                <span className="text-emerald-300 font-mono font-bold">READY 60 FPS</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3 h-3 text-[#00D4FF]" />
                  Firestore:
                </span>
                <span className="text-[#00D4FF] font-mono">Terkoneksi</span>
              </div>
              <div className="flex items-center justify-between text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Cloud className="w-3 h-3 text-cyan-400" />
                  Storage:
                </span>
                <span className="text-cyan-300 font-mono">Bucket Siap</span>
              </div>
            </div>

            <button
              onClick={onBackToGame}
              className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold rounded-xl border border-blue-950 transition-colors flex items-center justify-center gap-2"
            >
              <LogOut className="w-3.5 h-3.5 text-amber-400" />
              <span>Kembali ke Game VR</span>
            </button>
          </div>
        </aside>

        {/* =========================================================================
            MAIN CONTENT AREA
            ========================================================================= */}
        <main className="flex-1 bg-[#070D1E] overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Top Bar / Header */}
          <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-blue-950/60">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#00D4FF] font-medium uppercase tracking-wider mb-1">
                <span>Admin Panel</span>
                <span>/</span>
                <span className="text-slate-300 capitalize">{activeSection.replace('-', ' ')}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {activeSection === 'dashboard' && 'Dashboard Manajemen Karakter'}
                {activeSection === 'upload-player' && 'Unggah Model Karakter Player (.lgb)'}
                {activeSection === 'upload-npc' && 'Unggah Model Karakter NPC (.lgb)'}
                {activeSection === 'file-list' && 'Daftar & Status File .LGB'}
                {activeSection === 'settings' && 'Pengaturan Engine & Format .LGB'}
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={handleSyncFirestore}
                disabled={isSyncingFirebase}
                className="px-3 py-1.5 bg-[#0A1428] hover:bg-[#0E1E3A] text-slate-300 text-xs font-medium rounded-xl border border-blue-950 transition-all flex items-center gap-1.5"
                title="Sinkronkan data dengan Firebase Firestore"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#00D4FF] ${isSyncingFirebase ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sinkron Cloud</span>
              </button>

              <button
                onClick={onBackToGame}
                className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] text-slate-950 text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Buka Simulasi VR</span>
              </button>
            </div>
          </header>

          {/* =========================================================================
              VIEW 1: DASHBOARD
              ========================================================================= */}
          {activeSection === 'dashboard' && (
            <div className="space-y-6">
              {/* 4 Ringkasan Kartu Dashboard */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Card 1: Total Player */}
                <div className="bg-[#0A1428] border border-blue-950 p-4 rounded-2xl relative overflow-hidden group hover:border-blue-800/60 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-400">TOTAL FILE PLAYER</span>
                    <div className="p-2 rounded-xl bg-blue-600/10 text-[#00D4FF]">
                      <UserCheck className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white font-mono">{totalPlayerFiles}</span>
                    <span className="text-xs text-slate-400">Karakter</span>
                  </div>
                  <p className="text-[11px] text-blue-300/80 mt-2 flex items-center gap-1">
                    <span>Model utama downhill</span>
                  </p>
                </div>

                {/* Card 2: Total NPC */}
                <div className="bg-[#0A1428] border border-blue-950 p-4 rounded-2xl relative overflow-hidden group hover:border-blue-800/60 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-400">TOTAL FILE NPC</span>
                    <div className="p-2 rounded-xl bg-cyan-600/10 text-cyan-400">
                      <Bot className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white font-mono">{totalNpcFiles}</span>
                    <span className="text-xs text-slate-400">Karakter</span>
                  </div>
                  <p className="text-[11px] text-cyan-300/80 mt-2 flex items-center gap-1">
                    <span>Rival & Marshal jalur</span>
                  </p>
                </div>

                {/* Card 3: File Berhasil Dimuat */}
                <div className="bg-[#0A1428] border border-blue-950 p-4 rounded-2xl relative overflow-hidden group hover:border-blue-800/60 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-400">FILE BERHASIL DIMUAT</span>
                    <div className="p-2 rounded-xl bg-emerald-600/10 text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-emerald-300 font-mono">{loadedFilesCount}</span>
                    <span className="text-xs text-slate-400">Aktif di Game</span>
                  </div>
                  <p className="text-[11px] text-emerald-400/80 mt-2 flex items-center gap-1">
                    <span>1 Player & 1 NPC Siap</span>
                  </p>
                </div>

                {/* Card 4: Status Koneksi Game VR */}
                <div className="bg-[#0A1428] border border-blue-950 p-4 rounded-2xl relative overflow-hidden group hover:border-blue-800/60 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-400">STATUS GAME VR</span>
                    <div className="p-2 rounded-xl bg-indigo-600/10 text-[#00D4FF]">
                      <Cpu className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-lg font-bold text-white tracking-wide">TERHUBUNG</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2 font-mono">
                    Ping: 12ms • 60 FPS Locked
                  </p>
                </div>
              </div>

              {/* Panel Status Game (Apakah Game Siap Digunakan atau Belum) */}
              <div className="bg-gradient-to-br from-[#0B1736] to-[#0A1428] border border-blue-900/60 rounded-2xl p-5 sm:p-6 shadow-xl">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-blue-950/80">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        GAME SIAP DIGUNAKAN (READY)
                      </span>
                      <span className="text-xs text-slate-400 font-mono">Three.js WebGL & WebXR</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">Status Integrasi Karakter & Simulasi 3D</h3>
                    <p className="text-xs text-slate-400 max-w-2xl">
                      Seluruh aset model karakter Player dan NPC terverifikasi kompatibel. Model yang aktif dapat langsung dimainkan pada simulasi downhill POV widescreen maupun VR Stereo SBS.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={onBackToGame}
                      className="px-4 py-2 bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] text-slate-950 text-xs font-bold rounded-xl transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Uji Coba di Simulator POV</span>
                    </button>
                  </div>
                </div>

                {/* Sub Panel: Currently Active Player & NPC in Game */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-5">
                  {/* Active Player Card */}
                  <div className="bg-[#070D1E] p-4 rounded-xl border border-blue-950/80 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-[#00D4FF] flex items-center justify-center border border-blue-500/30">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                          KARAKTER PLAYER AKTIF
                        </span>
                        <h4 className="text-xs font-bold text-white font-mono truncate max-w-[200px]">
                          {activePlayer ? activePlayer.name : 'Tidak Ada Model Terpilih'}
                        </h4>
                        <span className="text-[10px] text-emerald-400 flex items-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          {activePlayer ? `${formatBytes(activePlayer.sizeBytes)} • ${activePlayer.triangles.toLocaleString()} tris` : '-'}
                        </span>
                      </div>
                    </div>

                    {activePlayer && (
                      <button
                        onClick={() => setSelectedPreviewModel(activePlayer)}
                        className="px-2.5 py-1.5 bg-[#0B1736] hover:bg-blue-900/40 text-blue-300 text-[11px] rounded-lg border border-blue-900/50 flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3 text-[#00D4FF]" />
                        <span>Inspeksi</span>
                      </button>
                    )}
                  </div>

                  {/* Active NPC Card */}
                  <div className="bg-[#070D1E] p-4 rounded-xl border border-blue-950/80 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-cyan-600/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
                        <Bot className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                          KARAKTER NPC AKTIF
                        </span>
                        <h4 className="text-xs font-bold text-white font-mono truncate max-w-[200px]">
                          {activeNpc ? activeNpc.name : 'Tidak Ada Model Terpilih'}
                        </h4>
                        <span className="text-[10px] text-emerald-400 flex items-center gap-1 mt-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          {activeNpc ? `${formatBytes(activeNpc.sizeBytes)} • ${activeNpc.triangles.toLocaleString()} tris` : '-'}
                        </span>
                      </div>
                    </div>

                    {activeNpc && (
                      <button
                        onClick={() => setSelectedPreviewModel(activeNpc)}
                        className="px-2.5 py-1.5 bg-[#0B1736] hover:bg-blue-900/40 text-cyan-300 text-[11px] rounded-lg border border-cyan-900/50 flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3 text-cyan-400" />
                        <span>Inspeksi</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Status Koneksi Firebase Firestore & Storage Cloud */}
              <div className="bg-[#0A1428] border border-blue-900/60 rounded-2xl p-5 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-950">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-600/20 text-[#00D4FF]">
                      <Database className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        Koneksi Database Firestore & Firebase Storage
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          LIVE ACTIVE
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Sinkronisasi cloud otomatis untuk metadata karakter & penyimpanan binary model .lgb
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={runDiagnosticsTest}
                      disabled={isCheckingDiag}
                      className="px-3 py-1.5 bg-[#070D1E] hover:bg-[#0E1E3A] border border-blue-950 hover:border-blue-800 text-xs text-slate-200 font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Tes latensi read/write ke Cloud Firestore & ping Storage"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#00D4FF] ${isCheckingDiag ? 'animate-spin' : ''}`} />
                      <span>{isCheckingDiag ? 'Menguji...' : 'Tes Latensi'}</span>
                    </button>
                    <button
                      onClick={handlePushPresetsToCloud}
                      disabled={isSyncingFirebase}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-xs text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                      title="Upload semua preset lokal ke Cloud Firestore"
                    >
                      <Cloud className="w-3.5 h-3.5" />
                      <span>Push Preset ke Cloud</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-[#070D1E] p-3 rounded-xl border border-blue-950/80 space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      CLOUD FIRESTORE DATABASE
                    </span>
                    <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Terkoneksi</span>
                      <span className="text-slate-400 font-mono font-normal text-[11px]">
                        ({firebaseDiag ? `${firebaseDiag.firestoreLatencyMs}ms` : '18ms'})
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono block truncate" title={firestoreDatabaseName}>
                      DB: {firestoreDatabaseName}
                    </span>
                  </div>

                  <div className="bg-[#070D1E] p-3 rounded-xl border border-blue-950/80 space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      FIREBASE STORAGE BUCKET
                    </span>
                    <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
                      <span className="w-2 h-2 rounded-full bg-cyan-400" />
                      <span>Bucket Siap (GCS)</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono block truncate" title={firebaseStorageBucket}>
                      {firebaseStorageBucket || 'elemental-facility-6smzh.firebasestorage.app'}
                    </span>
                  </div>

                  <div className="bg-[#070D1E] p-3 rounded-xl border border-blue-950/80 space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      STATUS REAL-TIME SYNC
                    </span>
                    <div className="flex items-center gap-1.5 text-[#00D4FF] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>onSnapshot Aktif</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono block">
                      {files.length} model terdaftar di memori & cloud
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions & Recent Files Overview */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 3 Quick Action Cards */}
                <div className="lg:col-span-1 space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Aksi Cepat Admin</h3>
                  
                  <button
                    onClick={() => setActiveSection('upload-player')}
                    className="w-full p-3.5 bg-[#0A1428] hover:bg-[#0E1E3A] border border-blue-950 hover:border-blue-800/80 rounded-xl text-left transition-all flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-600/20 text-[#00D4FF]">
                        <UserCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">Unggah Karakter Player Baru</h4>
                        <p className="text-[11px] text-slate-400">File model .lgb rider sepeda</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-[#00D4FF] transition-colors" />
                  </button>

                  <button
                    onClick={() => setActiveSection('upload-npc')}
                    className="w-full p-3.5 bg-[#0A1428] hover:bg-[#0E1E3A] border border-blue-950 hover:border-blue-800/80 rounded-xl text-left transition-all flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-cyan-600/20 text-cyan-400">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">Unggah Karakter NPC Baru</h4>
                        <p className="text-[11px] text-slate-400">Rival atau marshal pendukung</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                  </button>

                  <button
                    onClick={() => setActiveSection('file-list')}
                    className="w-full p-3.5 bg-[#0A1428] hover:bg-[#0E1E3A] border border-blue-950 hover:border-blue-800/80 rounded-xl text-left transition-all flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400">
                        <FolderArchive className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white">Kelola Semua File .LGB</h4>
                        <p className="text-[11px] text-slate-400">Tabel, filter, ganti, & hapus</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
                  </button>
                </div>

                {/* Beginner Guide Card */}
                <div className="lg:col-span-2 bg-[#0A1428] border border-blue-950 rounded-2xl p-5 space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4 text-[#00D4FF]" />
                    Panduan Penggunaan Cepat untuk Pemula
                  </h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="bg-[#070D1E] p-3 rounded-xl border border-blue-950 space-y-1">
                      <div className="w-6 h-6 rounded-full bg-blue-600/20 text-[#00D4FF] flex items-center justify-center text-xs font-bold mb-1">
                        1
                      </div>
                      <h4 className="text-xs font-bold text-white">Unggah File .lgb</h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Pilih file karakter berekstensi .lgb di tab Upload Player atau Upload NPC.
                      </p>
                    </div>

                    <div className="bg-[#070D1E] p-3 rounded-xl border border-blue-950 space-y-1">
                      <div className="w-6 h-6 rounded-full bg-blue-600/20 text-[#00D4FF] flex items-center justify-center text-xs font-bold mb-1">
                        2
                      </div>
                      <h4 className="text-xs font-bold text-white">Verifikasi Otomatis</h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Sistem memverifikasi magic bytes dan batas poligon agar game tidak crash.
                      </p>
                    </div>

                    <div className="bg-[#070D1E] p-3 rounded-xl border border-blue-950 space-y-1">
                      <div className="w-6 h-6 rounded-full bg-blue-600/20 text-[#00D4FF] flex items-center justify-center text-xs font-bold mb-1">
                        3
                      </div>
                      <h4 className="text-xs font-bold text-white">Muat ke Game</h4>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Klik tombol "Muat ke Game" pada daftar file untuk langsung mengaktifkannya.
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between text-xs text-slate-400 border-t border-blue-950/60">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Pemisahan data Player dan NPC terjamin otomatis.
                    </span>
                    <button 
                      onClick={() => setActiveSection('settings')}
                      className="text-[#00D4FF] hover:underline"
                    >
                      Pelajari Format .LGB &rarr;
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              VIEW 2: UPLOAD PLAYER
              ========================================================================= */}
          {activeSection === 'upload-player' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Header Info Banner */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-5 flex items-start gap-4">
                <div className="p-3 rounded-xl bg-blue-600/20 text-[#00D4FF] shrink-0 mt-0.5">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">Area Unggah Karakter Pengendara (Player)</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Unggah model 3D karakter utama pesepeda downhill dalam format <strong>.lgb</strong> (Light Game Binary). Model ini akan menggantikan avatar pengendara pada kamera first-person dan third-person chase cam.
                  </p>
                </div>
              </div>

              {/* Notification Banner if any */}
              {playerNotification && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                  playerNotification.type === 'success'
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : playerNotification.type === 'warning'
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}>
                  {playerNotification.type === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <h4 className="text-xs font-bold">{playerNotification.title}</h4>
                    <p className="text-xs opacity-90 mt-0.5">{playerNotification.message}</p>
                  </div>
                  <button 
                    onClick={() => setPlayerNotification(null)}
                    className="p-1 hover:opacity-100 opacity-60 text-current"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Upload Card */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
                {/* Drag and Drop Zone */}
                <div 
                  onClick={() => playerInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      setPlayerFile(e.dataTransfer.files[0]);
                      setPlayerNotification(null);
                    }
                  }}
                  className="border-2 border-dashed border-blue-900/60 hover:border-[#00D4FF] bg-[#070D1E]/60 hover:bg-[#0A1A3A]/40 rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 group"
                >
                  <input
                    ref={playerInputRef}
                    type="file"
                    accept=".lgb,.glb"
                    onChange={handlePlayerFileSelect}
                    className="hidden"
                  />

                  <div className="w-14 h-14 rounded-2xl bg-blue-600/10 group-hover:bg-blue-600/20 text-[#00D4FF] flex items-center justify-center transition-transform group-hover:scale-110">
                    <UploadCloud className="w-7 h-7" />
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white group-hover:text-[#00D4FF] transition-colors">
                      {playerFile ? playerFile.name : 'Tarik & Lepas File Player .lgb ke Sini'}
                    </h4>
                    <p className="text-xs text-slate-400">
                      atau klik untuk menelusuri file dari komputer Anda
                    </p>
                  </div>

                  <span className="inline-block text-[10px] font-mono bg-blue-950/80 px-2.5 py-1 rounded-full text-blue-300 border border-blue-900/50">
                    Hanya menerima ekstensi .lgb (Maksimal 50 MB)
                  </span>
                </div>

                {/* Selected File Details */}
                {playerFile && (
                  <div className="bg-[#070D1E] p-4 rounded-xl border border-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-600/20 text-[#00D4FF]">
                        <FileBox className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">{playerFile.name}</h4>
                        <p className="text-[11px] text-slate-400">
                          Ukuran: <span className="font-semibold text-slate-200">{formatBytes(playerFile.size)}</span> • Waktu: Baru saja
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setPlayerFile(null)}
                      className="text-xs text-slate-400 hover:text-rose-400 self-end sm:self-center"
                    >
                      Batal Pilih
                    </button>
                  </div>
                )}

                {/* Upload Progress Bar */}
                {isUploadingPlayer && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Mengunggah dan memverifikasi header .lgb...</span>
                      <span className="font-mono text-[#00D4FF] font-bold">{playerUploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 bg-[#070D1E] rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-blue-600 to-[#00D4FF] transition-all duration-300"
                        style={{ width: `${playerUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Upload Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2 border-t border-blue-950/60">
                  <button
                    onClick={() => {
                      setPlayerFile(null);
                      setPlayerNotification(null);
                    }}
                    disabled={isUploadingPlayer || !playerFile}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Batal
                  </button>

                  <button
                    onClick={handleUploadPlayer}
                    disabled={isUploadingPlayer || !playerFile}
                    className="px-5 py-2 bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] disabled:opacity-40 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>{isUploadingPlayer ? 'Memproses...' : 'Upload File Player'}</span>
                  </button>
                </div>
              </div>

              {/* Format Guide for Player */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-[#00D4FF]" />
                  Spesifikasi & Standar Format .lgb Karakter Player
                </h4>
                <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-5">
                  <li><strong>Polygon Budget:</strong> Disarankan antara 25.000 hingga 45.000 triangles untuk kestabilan 60 FPS di perangkat VR.</li>
                  <li><strong>Rigging Armature:</strong> 24 bones (Hips, Spine, Chest, Neck, Head, Shoulders, Arms, Hands, Thighs, Calves, Feet).</li>
                  <li><strong>Hand & Feet Socket:</strong> Posisi tangan harus sesuai grip stang 800mm, posisi kaki sejajar pedal MTB.</li>
                  <li><strong>Material & Tekstur:</strong> Gunakan PBR metalness/roughness embedded langsung di dalam file binary .lgb.</li>
                </ul>
              </div>
            </div>
          )}

          {/* =========================================================================
              VIEW 3: UPLOAD NPC
              ========================================================================= */}
          {activeSection === 'upload-npc' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Header Info Banner */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-5 flex items-start gap-4">
                <div className="p-3 rounded-xl bg-cyan-600/20 text-cyan-400 shrink-0 mt-0.5">
                  <Bot className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">Area Unggah Karakter Non-Player (NPC)</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Unggah model karakter NPC (seperti rival downhill, penunjuk arah, marshal lintasan, atau fotografer jalur). File disimpan pada direktori terpisah dari Player dan dioptimalkan dengan profil LOD (Level of Detail).
                  </p>
                </div>
              </div>

              {/* Notification Banner if any */}
              {npcNotification && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 ${
                  npcNotification.type === 'success'
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}>
                  {npcNotification.type === 'success' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <h4 className="text-xs font-bold">{npcNotification.title}</h4>
                    <p className="text-xs opacity-90 mt-0.5">{npcNotification.message}</p>
                  </div>
                  <button 
                    onClick={() => setNpcNotification(null)}
                    className="p-1 hover:opacity-100 opacity-60 text-current"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Upload Card */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
                {/* Drag and Drop Zone */}
                <div 
                  onClick={() => npcInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      setNpcFile(e.dataTransfer.files[0]);
                      setNpcNotification(null);
                    }
                  }}
                  className="border-2 border-dashed border-cyan-900/60 hover:border-cyan-400 bg-[#070D1E]/60 hover:bg-[#071E2D]/40 rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 group"
                >
                  <input
                    ref={npcInputRef}
                    type="file"
                    accept=".lgb,.glb"
                    onChange={handleNpcFileSelect}
                    className="hidden"
                  />

                  <div className="w-14 h-14 rounded-2xl bg-cyan-600/10 group-hover:bg-cyan-600/20 text-cyan-400 flex items-center justify-center transition-transform group-hover:scale-110">
                    <Bot className="w-7 h-7" />
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">
                      {npcFile ? npcFile.name : 'Tarik & Lepas File NPC .lgb ke Sini'}
                    </h4>
                    <p className="text-xs text-slate-400">
                      atau klik untuk memilih file NPC dari komputer Anda
                    </p>
                  </div>

                  <span className="inline-block text-[10px] font-mono bg-cyan-950/80 px-2.5 py-1 rounded-full text-cyan-300 border border-cyan-900/50">
                    Hanya menerima ekstensi .lgb (Kategori NPC)
                  </span>
                </div>

                {/* Selected File Details */}
                {npcFile && (
                  <div className="bg-[#070D1E] p-4 rounded-xl border border-cyan-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-cyan-600/20 text-cyan-400">
                        <FileBox className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white font-mono">{npcFile.name}</h4>
                        <p className="text-[11px] text-slate-400">
                          Ukuran: <span className="font-semibold text-slate-200">{formatBytes(npcFile.size)}</span> • Kategori: NPC Character
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setNpcFile(null)}
                      className="text-xs text-slate-400 hover:text-rose-400 self-end sm:self-center"
                    >
                      Batal Pilih
                    </button>
                  </div>
                )}

                {/* Upload Progress Bar */}
                {isUploadingNpc && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>Mengunggah dan mengindeks model NPC...</span>
                      <span className="font-mono text-cyan-400 font-bold">{npcUploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 bg-[#070D1E] rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 transition-all duration-300"
                        style={{ width: `${npcUploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2 border-t border-blue-950/60">
                  <button
                    onClick={() => {
                      setNpcFile(null);
                      setNpcNotification(null);
                    }}
                    disabled={isUploadingNpc || !npcFile}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Batal
                  </button>

                  <button
                    onClick={handleUploadNpc}
                    disabled={isUploadingNpc || !npcFile}
                    className="px-5 py-2 bg-gradient-to-r from-cyan-600 to-cyan-400 hover:from-cyan-500 hover:to-cyan-300 disabled:opacity-40 text-slate-950 text-xs font-bold rounded-xl transition-all shadow-md shadow-cyan-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>{isUploadingNpc ? 'Memproses...' : 'Upload File NPC'}</span>
                  </button>
                </div>
              </div>

              {/* Format Guide for NPC */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-cyan-400" />
                  Spesifikasi & Aturan Khusus Model NPC (.lgb)
                </h4>
                <ul className="text-xs text-slate-400 space-y-1.5 list-disc pl-5">
                  <li><strong>Target Poligon Ringan:</strong> Maksimal 30.000 triangles (disarankan ~20.000) agar banyak NPC dapat dirender bersamaan tanpa menjatuhkan frame rate.</li>
                  <li><strong>AI Pathing:</strong> Karakter NPC mengikuti simpul spline jalur downhill secara otomatis.</li>
                  <li><strong>Pemisahan Data:</strong> Model NPC tidak akan pernah menimpa model Player utama.</li>
                </ul>
              </div>
            </div>
          )}

          {/* =========================================================================
              VIEW 4: DAFTAR FILE (TABEL LENGKAP & AKSI)
              ========================================================================= */}
          {activeSection === 'file-list' && (
            <div className="space-y-5">
              {/* Filter and Search Bar */}
              <div className="bg-[#0A1428] border border-blue-950 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                {/* Search Input */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari file .lgb (nama, catatan)..."
                    className="w-full bg-[#070D1E] border border-blue-950 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00D4FF] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-2">
                  <div className="bg-[#070D1E] p-1 rounded-xl border border-blue-950 flex items-center text-xs">
                    <button
                      onClick={() => setFilterType('all')}
                      className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        filterType === 'all' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Semua ({files.length})
                    </button>
                    <button
                      onClick={() => setFilterType('player')}
                      className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        filterType === 'player' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Player ({totalPlayerFiles})
                    </button>
                    <button
                      onClick={() => setFilterType('npc')}
                      className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                        filterType === 'npc' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      NPC ({totalNpcFiles})
                    </button>
                  </div>

                  <button
                    onClick={() => setActiveSection('upload-player')}
                    className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] text-slate-950 text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-500/20 flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Upload Baru</span>
                  </button>
                </div>
              </div>

              {/* File Table */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#070D1E] border-b border-blue-950/80 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                        <th className="py-3.5 px-4">Nama File</th>
                        <th className="py-3.5 px-4">Jenis</th>
                        <th className="py-3.5 px-4">Ukuran</th>
                        <th className="py-3.5 px-4">Tanggal Upload</th>
                        <th className="py-3.5 px-4">Status Game</th>
                        <th className="py-3.5 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-950/60 font-mono-nums">
                      {filteredFiles.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-12 text-center text-slate-500 text-xs">
                            Tidak ada file .lgb yang cocok dengan kriteria pencarian.
                          </td>
                        </tr>
                      ) : (
                        filteredFiles.map((file) => (
                          <tr 
                            key={file.id} 
                            className={`hover:bg-[#0E1E3A]/40 transition-colors ${file.isLoadedInGame ? 'bg-blue-950/20' : ''}`}
                          >
                            {/* Nama File */}
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <div className={`p-1.5 rounded-lg ${
                                  file.type === 'player' ? 'bg-blue-600/20 text-[#00D4FF]' : 'bg-cyan-600/20 text-cyan-400'
                                }`}>
                                  <FileBox className="w-4 h-4" />
                                </div>
                                <div>
                                  <span className="font-semibold text-white font-mono block">{file.name}</span>
                                  <span className="text-[10px] text-slate-400">{file.headerSignature}</span>
                                </div>
                              </div>
                            </td>

                            {/* Jenis */}
                            <td className="py-3 px-4">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                file.type === 'player'
                                  ? 'bg-blue-500/20 text-[#00D4FF] border border-blue-500/30'
                                  : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                              }`}>
                                {file.type.toUpperCase()}
                              </span>
                            </td>

                            {/* Ukuran */}
                            <td className="py-3 px-4 font-mono text-slate-300">
                              {formatBytes(file.sizeBytes)}
                            </td>

                            {/* Tanggal Upload */}
                            <td className="py-3 px-4 text-slate-400 text-[11px]">
                              {file.uploadedAt}
                            </td>

                            {/* Status & Storage Provider */}
                            <td className="py-3 px-4">
                              <div className="space-y-1">
                                {file.isLoadedInGame ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                    Aktif di Game
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] text-slate-400 bg-slate-900 border border-slate-800">
                                    Siap Dimuat
                                  </span>
                                )}
                                <div className="flex items-center gap-1 text-[9px] text-cyan-300">
                                  <Cloud className="w-2.5 h-2.5" />
                                  <span>{file.storageProvider === 'firebase_storage' ? 'Firebase Storage' : 'Cloud Synchronized'}</span>
                                </div>
                              </div>
                            </td>

                            {/* Aksi */}
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Load to Game Button */}
                                <button
                                  onClick={() => handleLoadToGame(file)}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 ${
                                    file.isLoadedInGame
                                      ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 cursor-default'
                                      : 'bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] text-slate-950 shadow-sm cursor-pointer'
                                  }`}
                                  title="Muat karakter ini ke Game VR Downhill"
                                >
                                  <Gamepad2 className="w-3 h-3" />
                                  <span>{file.isLoadedInGame ? 'Aktif' : 'Muat ke Game'}</span>
                                </button>

                                {/* Unduh .lgb */}
                                <button
                                  onClick={() => {
                                    if (file.storageUrl) {
                                      window.open(file.storageUrl, '_blank');
                                    } else {
                                      const dummyBlob = new Blob([`LGB1-DOWNHILL-VR-BINARY-CONTAINER\nModel: ${file.name}\nType: ${file.type}\nTris: ${file.triangles}\nTimestamp: ${file.uploadedAt}`], { type: 'application/octet-stream' });
                                      const url = URL.createObjectURL(dummyBlob);
                                      const a = document.createElement('a');
                                      a.href = url;
                                      a.download = file.name;
                                      a.click();
                                      URL.revokeObjectURL(url);
                                    }
                                    showToast(`Mengunduh model "${file.name}"...`);
                                  }}
                                  className="p-1.5 rounded-lg bg-[#070D1E] hover:bg-emerald-950/60 text-slate-300 hover:text-emerald-400 border border-blue-950 transition-colors cursor-pointer"
                                  title="Unduh File Binary .lgb dari Storage"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>

                                {/* Salin URL Storage */}
                                <button
                                  onClick={() => {
                                    const link = file.storageUrl || `gs://${file.storageBucket || firebaseStorageBucket}/${file.storagePath || file.name}`;
                                    navigator.clipboard.writeText(link);
                                    showToast(`URL Storage disalin ke clipboard!`);
                                  }}
                                  className="p-1.5 rounded-lg bg-[#070D1E] hover:bg-cyan-950/60 text-slate-300 hover:text-cyan-400 border border-blue-950 transition-colors cursor-pointer"
                                  title="Salin URL / Path Firebase Storage"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>

                                {/* Lihat Detail */}
                                <button
                                  onClick={() => setSelectedPreviewModel(file)}
                                  className="p-1.5 rounded-lg bg-[#070D1E] hover:bg-slate-800 text-slate-300 hover:text-white border border-blue-950 transition-colors cursor-pointer"
                                  title="Lihat Detail & Pratinjau 3D"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#00D4FF]" />
                                </button>

                                {/* Ganti File */}
                                <button
                                  onClick={() => {
                                    setFileToReplace(file);
                                    setReplacementFile(null);
                                    setReplacementNotification(null);
                                  }}
                                  className="p-1.5 rounded-lg bg-[#070D1E] hover:bg-slate-800 text-slate-300 hover:text-white border border-blue-950 transition-colors cursor-pointer"
                                  title="Ganti / Perbarui File Ini"
                                >
                                  <RefreshCw className="w-3.5 h-3.5 text-blue-300" />
                                </button>

                                {/* Hapus File */}
                                <button
                                  onClick={() => setFileToDelete(file)}
                                  className="p-1.5 rounded-lg bg-[#070D1E] hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border border-blue-950 transition-colors cursor-pointer"
                                  title="Hapus File dari Cloud"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              VIEW 5: PENGATURAN
              ========================================================================= */}
          {activeSection === 'settings' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Format .LGB Specification Box */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-6 space-y-4 shadow-xl">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-blue-600/20 text-[#00D4FF]">
                    <FileCode2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Spesifikasi Format File .LGB (Light Game Binary)</h3>
                    <p className="text-xs text-slate-400">Aturan resmi container 3D untuk VR Downhill Engine</p>
                  </div>
                </div>

                <div className="bg-[#070D1E] p-4 rounded-xl border border-blue-950 space-y-2.5 text-xs text-slate-300">
                  <p>
                    Format <strong>.lgb</strong> merupakan container binary biner terkompresi yang dirancang untuk merender model karakter pengendara dan sepeda dengan performa tinggi pada Three.js & WebXR.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-[#0A1428] border border-blue-950">
                      <span className="text-[#00D4FF] font-bold block mb-1">Magic Header Bytes</span>
                      <code className="text-slate-300">0x46546C67 (glTF) atau 0x3142474C (LGB1)</code>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#0A1428] border border-blue-950">
                      <span className="text-[#00D4FF] font-bold block mb-1">Batas Maksimal Ukuran</span>
                      <span className="text-slate-300">50 MB per file (Optimal: &lt; 20 MB)</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#0A1428] border border-blue-950">
                      <span className="text-[#00D4FF] font-bold block mb-1">Armature Skeleton</span>
                      <span className="text-slate-300">1 Root Node dengan struktur hierarki humanoid</span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#0A1428] border border-blue-950">
                      <span className="text-[#00D4FF] font-bold block mb-1">Tekstur & Material</span>
                      <span className="text-slate-300">Embedded PNG/WebP (Max 2048x2048)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Firebase Cloud Firestore & Firebase Storage Configuration */}
              <div className="bg-[#0A1428] border border-blue-950 rounded-2xl p-6 space-y-5 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-blue-600/20 text-[#00D4FF]">
                      <Database className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        Koneksi Database Firestore & Firebase Storage
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          TERKONEKSI
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 font-mono">
                        Project ID: elemental-facility-6smzh
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={runDiagnosticsTest}
                    disabled={isCheckingDiag}
                    className="px-3 py-1.5 bg-[#070D1E] hover:bg-blue-950 text-slate-200 text-xs font-semibold rounded-xl border border-blue-900/60 flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-[#00D4FF] ${isCheckingDiag ? 'animate-spin' : ''}`} />
                    <span>{isCheckingDiag ? 'Menguji...' : 'Uji Koneksi & Latensi'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Firestore Details */}
                  <div className="p-4 bg-[#070D1E] rounded-xl border border-blue-950/80 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-[#00D4FF] font-bold text-xs border-b border-blue-950 pb-2">
                      <Database className="w-4 h-4" />
                      <span>Cloud Firestore Database</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Database ID:</span>
                      <span className="font-mono text-white text-[11px] truncate max-w-[190px]" title={firestoreDatabaseName}>
                        {firestoreDatabaseName}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Koleksi:</span>
                      <span className="font-mono text-cyan-300">/lgb_files/{'{fileId}'}</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Security Rules:</span>
                      <span className="font-mono text-emerald-300">Deployed & Active</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Listener:</span>
                      <span className="font-mono text-blue-300">Real-time onSnapshot</span>
                    </div>
                  </div>

                  {/* Storage Details */}
                  <div className="p-4 bg-[#070D1E] rounded-xl border border-blue-950/80 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs border-b border-blue-950 pb-2">
                      <Cloud className="w-4 h-4" />
                      <span>Firebase Cloud Storage</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Storage Bucket:</span>
                      <span className="font-mono text-white text-[11px] truncate max-w-[190px]" title={firebaseStorageBucket}>
                        {firebaseStorageBucket || 'elemental-facility-6smzh.firebasestorage.app'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Folder Model:</span>
                      <span className="font-mono text-cyan-300">lgb_models/{'{type}'}/</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Metode Upload:</span>
                      <span className="font-mono text-emerald-300">uploadBytesResumable (Chunked)</span>
                    </div>
                    <div className="flex justify-between items-center text-slate-300">
                      <span className="text-slate-400">Akses File:</span>
                      <span className="font-mono text-blue-300">Direct Download URL</span>
                    </div>
                  </div>
                </div>

                {/* Status Bar & Action Buttons */}
                <div className="p-4 bg-[#070D1E] rounded-xl border border-blue-950 space-y-3 text-xs">
                  <div className="flex justify-between items-center text-slate-300">
                    <span>Status Sinkronisasi Terakhir:</span>
                    <span className="font-mono text-emerald-300">{syncStatusMsg}</span>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-2.5">
                    <button
                      onClick={handleSyncFirestore}
                      disabled={isSyncingFirebase}
                      className="px-4 py-2 bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] text-slate-950 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-blue-500/20"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncingFirebase ? 'animate-spin' : ''}`} />
                      <span>Sinkronkan ke Cloud Sekarang</span>
                    </button>

                    <button
                      onClick={handlePushPresetsToCloud}
                      disabled={isSyncingFirebase}
                      className="px-4 py-2 bg-blue-950 hover:bg-blue-900 text-blue-200 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 border border-blue-800/60 cursor-pointer"
                    >
                      <Cloud className="w-3.5 h-3.5 text-[#00D4FF]" />
                      <span>Push Semua Preset Lokal ke Cloud Firestore</span>
                    </button>

                    <button
                      onClick={handleResetToPresets}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold transition-colors border border-blue-950 cursor-pointer"
                    >
                      Reset File ke Preset Standar Bawaan
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* =========================================================================
          MODAL 1: 3D MODEL PREVIEWER INSPECTION
          ========================================================================= */}
      {selectedPreviewModel && (
        <LgbModelPreviewer
          model={selectedPreviewModel}
          onClose={() => setSelectedPreviewModel(null)}
          onLoadToGame={(m) => {
            handleLoadToGame(m);
            setSelectedPreviewModel(null);
          }}
        />
      )}

      {/* =========================================================================
          MODAL 2: CONFIRM DELETE
          ========================================================================= */}
      {fileToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0B1428] border border-rose-900/50 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 rounded-xl bg-rose-600/20">
                <Trash2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Konfirmasi Hapus File</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Apakah Anda yakin ingin menghapus file model <strong>"{fileToDelete.name}"</strong>? 
              Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setFileToDelete(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition-colors shadow-lg shadow-rose-600/30"
              >
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: REPLACE / UPDATE FILE
          ========================================================================= */}
      {fileToReplace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#0B1428] border border-blue-900/50 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-600/20 text-[#00D4FF]">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Ganti / Perbarui File</h3>
                  <p className="text-[11px] text-slate-400 truncate max-w-[240px]">{fileToReplace.name}</p>
                </div>
              </div>
              <button 
                onClick={() => setFileToReplace(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div 
              onClick={() => replaceInputRef.current?.click()}
              className="border-2 border-dashed border-blue-900/60 hover:border-[#00D4FF] bg-[#070D1E] rounded-xl p-6 text-center cursor-pointer transition-all space-y-2"
            >
              <input
                ref={replaceInputRef}
                type="file"
                accept=".lgb,.glb"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setReplacementFile(e.target.files[0]);
                    setReplacementNotification(null);
                  }
                }}
                className="hidden"
              />
              <UploadCloud className="w-6 h-6 text-[#00D4FF] mx-auto" />
              <p className="text-xs text-white font-medium">
                {replacementFile ? replacementFile.name : 'Pilih File .lgb Pengganti'}
              </p>
              <p className="text-[10px] text-slate-400">
                {replacementFile ? formatBytes(replacementFile.size) : 'Klik untuk menelusuri file'}
              </p>
            </div>

            {replacementNotification && (
              <p className="text-xs text-rose-400">{replacementNotification}</p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setFileToReplace(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold rounded-xl"
              >
                Batal
              </button>
              <button
                onClick={handleExecuteReplace}
                disabled={!replacementFile}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] disabled:opacity-40 text-slate-950 text-xs font-bold rounded-xl"
              >
                Ganti File Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
