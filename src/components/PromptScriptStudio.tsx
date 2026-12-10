import React, { useState, useEffect } from 'react';
import { PromptItem, TerrainPreset, CloudSavedPrompt, LgbModelAsset } from '../types';
import { PROMPT_LIBRARY } from '../data/promptLibrary';
import { INITIAL_LGB_FILES } from '../utils/lgbManager';
import { db, auth, handleFirestoreError, OperationType, firestoreDatabaseName } from '../firebase';
import { 
  collection, 
  addDoc, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  query, 
  orderBy 
} from 'firebase/firestore';
import { 
  Copy, Check, Sparkles, Sliders, Film, Glasses, 
  Gamepad2, Clapperboard, Share2, Layers, Volume2, 
  Maximize, Eye, Code, Terminal, Compass, ArrowDown,
  Cloud, UploadCloud, Box, ShieldCheck, ShieldAlert, Lock, UserCheck, Flame,
  Smartphone, Database, Trash2, RefreshCw, ExternalLink, Cpu, CheckCircle2,
  Radio, HardDrive, Play, ArrowRight, User
} from 'lucide-react';

interface PromptScriptStudioProps {
  currentTerrain: TerrainPreset;
  onSelectTerrain: (terrainId: string) => void;
}

export const PromptScriptStudio: React.FC<PromptScriptStudioProps> = ({
  currentTerrain,
  onSelectTerrain,
}) => {
  // Navigation Sub-tab
  const [activeSubTab, setActiveSubTab] = useState<'ar-lgb-studio' | 'library' | 'cloud-collection' | 'custom-builder'>('ar-lgb-studio');
  const [selectedPromptId, setSelectedPromptId] = useState<string>('ar-spatial-lgb-descent');
  const [languageMode, setLanguageMode] = useState<'id' | 'en'>('id');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cloudSaving, setCloudSaving] = useState<boolean>(false);
  const [cloudMsg, setCloudMsg] = useState<string | null>(null);

  // AR + LGB + Firestore Studio States
  const [arMode, setArMode] = useState<'spatial-passthrough' | 'tabletop' | 'street-anchor'>('spatial-passthrough');
  const [selectedPlayerLgbId, setSelectedPlayerLgbId] = useState<string>('lgb-player-01');
  const [selectedNpcLgbId, setSelectedNpcLgbId] = useState<string>('lgb-npc-01');
  const [arSurfacePlane, setArSurfacePlane] = useState<'floor' | 'tabletop' | 'outdoor-street'>('floor');
  const [arLightingMode, setArLightingMode] = useState<'dynamic-lux' | 'golden-hour' | 'cyber-neon'>('dynamic-lux');
  const [includeFirestoreTelemetry, setIncludeFirestoreTelemetry] = useState<boolean>(true);
  const [includeHandTracking, setIncludeHandTracking] = useState<boolean>(true);
  const [includeContactShadows, setIncludeContactShadows] = useState<boolean>(true);
  const [includeOcclusionMesh, setIncludeOcclusionMesh] = useState<boolean>(true);

  // Firestore Saved Prompts Collection State
  const [cloudPrompts, setCloudPrompts] = useState<CloudSavedPrompt[]>([]);
  const [loadingCloudPrompts, setLoadingCloudPrompts] = useState<boolean>(true);
  const [filterCategory, setFilterCategory] = useState<string>('all');

  // Custom Prompt Builder state
  const [customRig, setCustomRig] = useState<string>('GoPro Chest Mount 155°');
  const [customSpeed, setCustomSpeed] = useState<string>('82 km/h Supersonic');
  const [customLighting, setCustomLighting] = useState<string>('Golden Hour Sunbeams (2800K)');
  const [customParticles, setCustomParticles] = useState<string>('Violent dust roost & flying shale chips');
  const [customAudio, setCustomAudio] = useState<string>('Binaural whistling wind & knobby tire crunch');

  // Brand, Loading, Age, and Privacy Modifiers
  const [includeLogoIntro, setIncludeLogoIntro] = useState<boolean>(true);
  const [includeAgeRating, setIncludeAgeRating] = useState<boolean>(true);
  const [includeLoadingScreen, setIncludeLoadingScreen] = useState<boolean>(false);
  const [includePrivacyPolicy, setIncludePrivacyPolicy] = useState<boolean>(true);

  // Selected Model Asset Lookups
  const selectedPlayerModel = INITIAL_LGB_FILES.find((f) => f.id === selectedPlayerLgbId) || INITIAL_LGB_FILES[0];
  const selectedNpcModel = INITIAL_LGB_FILES.find((f) => f.id === selectedNpcLgbId) || INITIAL_LGB_FILES[3];

  // Subscribe to Cloud Firestore 'prompts' collection
  useEffect(() => {
    const q = query(collection(db, 'prompts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: CloudSavedPrompt[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          list.push({
            id: docSnap.id,
            userId: data.userId || '',
            title: data.title || 'Untitled Prompt',
            category: data.category || 'General',
            promptText: data.promptText || '',
            arMode: data.arMode,
            lgbModelName: data.lgbModelName,
            terrainId: data.terrainId,
            createdAt: data.createdAt || '',
          });
        });
        setCloudPrompts(list);
        setLoadingCloudPrompts(false);
      },
      (error) => {
        console.warn('Firestore prompts listener note (reading fallback):', error);
        setLoadingCloudPrompts(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleSaveToCloud = async (
    title: string, 
    category: string, 
    text: string, 
    options?: { arMode?: string; lgbModelName?: string }
  ) => {
    if (!auth.currentUser) {
      setCloudMsg('Silakan masuk dengan akun Google terlebih dahulu untuk menyimpan skrip prompt ke Cloud Firestore.');
      setTimeout(() => setCloudMsg(null), 4500);
      return;
    }
    setCloudSaving(true);
    setCloudMsg(null);
    try {
      await addDoc(collection(db, 'prompts'), {
        userId: auth.currentUser.uid,
        title,
        category,
        promptText: text,
        arMode: options?.arMode || arMode,
        lgbModelName: options?.lgbModelName || selectedPlayerModel.name,
        terrainId: currentTerrain.id,
        createdAt: new Date().toISOString(),
      });
      setCloudMsg('✓ Sukses! Skrip prompt tersimpan dan tersinkronisasi di Cloud Firestore.');
      setTimeout(() => setCloudMsg(null), 3500);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'prompts');
      setCloudMsg('Gagal menyimpan skrip ke Cloud Firestore.');
      setTimeout(() => setCloudMsg(null), 3500);
    } finally {
      setCloudSaving(false);
    }
  };

  const handleDeleteCloudPrompt = async (promptId: string) => {
    try {
      await deleteDoc(doc(db, 'prompts', promptId));
      setCloudMsg('✓ Prompt berhasil dihapus dari Cloud Firestore.');
      setTimeout(() => setCloudMsg(null), 3000);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `prompts/${promptId}`);
      setCloudMsg('Gagal menghapus prompt dari Cloud.');
      setTimeout(() => setCloudMsg(null), 3500);
    }
  };

  // Compile Dynamic Combined AR + LGB + Firestore Prompt
  const dynamicArPromptEn = `[AUGMENTED REALITY (AR) SPATIAL DOWNHILL POV]: Photorealistic mixed reality spatial video shot in real-world environment (${
    arMode === 'spatial-passthrough'
      ? 'Apple Vision Pro / Meta Quest 3 Ultra-low latency RGB video passthrough at 4K per eye 90fps'
      : arMode === 'tabletop'
      ? 'WebXR AR Tabletop Holographic Scale (1:15 miniature mountain flow trail diorama with planar shadow receiver)'
      : 'Geospatial Street Overlay AR anchored to real-world street topography via GPS spatial anchors'
  }).

3D BINARY MODEL BINDING (.LGB ASSET):
- Primary Rider Asset: "${selectedPlayerModel.name}" (glTF 2.0 Binary compliant, ${selectedPlayerModel.triangles.toLocaleString()} triangles, ${selectedPlayerModel.bonesCount} skeletal joints, PBR metallic-roughness material, 8K carbon texture).
- Rival AI Cyclist Asset: "${selectedNpcModel.name}" (${selectedNpcModel.triangles.toLocaleString()} triangles LOD rig, aggressive chasing behavior).
- Physical Binding: Matte carbon handlebars and titanium brake levers are locked to ${
    includeHandTracking ? 'user 6DoF hand-tracking coordinates with sub-millimeter precision' : 'front POV camera gyro-rig'
  }.

REAL-WORLD ENVIRONMENT & AR COMPOSITING:
- Surface Tracking: Anchored to physical ${
    arSurfacePlane === 'floor' ? 'room floor plane' : arSurfacePlane === 'tabletop' ? 'tabletop surface' : 'outdoor asphalt road'
  } using WebXR hit-test.
- Contact Shadows: ${includeContactShadows ? 'Soft directional ray-traced contact shadows projected onto real-world floor' : 'Disabled'}.
- Occlusion: ${includeOcclusionMesh ? 'Real-time room depth mesh occlusion: mountain trail & rival cyclist seamlessly clip behind physical furniture and doors' : 'Disabled'}.
- Lighting Estimation: ${
    arLightingMode === 'dynamic-lux'
      ? 'Dynamic physical room lighting estimation matching ambient indoor lux and color temperature'
      : arLightingMode === 'golden-hour'
      ? 'Warm 2800K alpine golden hour sunlight cutting through room boundaries'
      : 'Cyberpunk neon rim lighting reflecting off physical floor'
  }.

CLOUD FIRESTORE REAL-TIME SYNCHRONIZATION:
${
  includeFirestoreTelemetry
    ? '- Database Endpoint: Google Cloud Firestore collection "/rides/{rideId}" & "/prompts/{promptId}".\n- Live Telemetry Stream: Holographic HUD floating at 1.2m forward depth broadcasting 85 km/h velocity, 6,000m descent progress bar, G-Force telemetry (1.85G), and leaderboard position (#1 of 6) synchronized in real-time.\n- Cloud Persistence: Ride records, freestyle stunt landings, and prompt scripts saved to Firestore database ID "' + firestoreDatabaseName + '".'
    : '- Standalone offline simulation telemetry HUD.'
}

AUDIO & MOTION DESIGN:
- Audio: Binaural 3D spatial audio with Head-Related Transfer Function (HRTF), tire humming against terrain, and room acoustic reverberation.
- Motion Dynamics: Kinetic velocity blur at peripheral edges, zero jarring camera shake, smooth 60-90 FPS frame lock.`;

  const dynamicArPromptId = `[PROMPT GABUNGAN AUGMENTED REALITY (AR) SPASIAL, MODEL .LGB & CLOUD FIRESTORE]:
Video spasial Mixed Reality / Augmented Reality (AR) fotorealistis sudut pandang orang pertama (POV) yang memadukan balapan sepeda gunung downhill 3D secara imersif ke dalam lingkungan fisik dunia nyata (${
    arMode === 'spatial-passthrough'
      ? 'Passthrough video latensi rendah Apple Vision Pro / Meta Quest 3, resolusi 4K per mata, 90fps, standar WebXR'
      : arMode === 'tabletop'
      ? 'Skala Hologram Meja WebXR (Diorama miniatur jalur gunung 6.000m berskala 1:15 dengan bayangan jatuh ke atas meja fisik)'
      : 'Hamparan AR Jalanan Nyata (Geospatial Street Overlay) terikat ke kontur jalan fisik kota via GPS spatial anchor'
  }).

INTEGRASI ASET MODEL 3D BINER (.LGB):
- Aset Pembalap Utama: "${selectedPlayerModel.name}" (Format biner glTF 2.0 compliant, ${selectedPlayerModel.triangles.toLocaleString()} poligon segitiga, ${selectedPlayerModel.bonesCount} sendi tulang skeletal, material PBR tekstur karbon matte).
- Aset Rival AI Tandem: "${selectedNpcModel.name}" (Rig AI-LOD ${selectedNpcModel.triangles.toLocaleString()} poligon, mengejar dan menyalip di lintasan).
- Ikatan Kemudi Fisik: Stang sepeda karbon dan tuas rem hidrolik terkunci presisi pada ${
    includeHandTracking ? 'koordinat pelacakan tangan 6DoF pengguna dengan akurasi sub-milimeter' : 'kamera POV dada gyro'
  }.

KOMPOSISI LINGKUNGAN AR & PERMUKAAN DUNIA NYATA:
- Pelacakan Bidang: Terikat ke permukaan ${
    arSurfacePlane === 'floor' ? 'lantai ruangan / karpet fisik' : arSurfacePlane === 'tabletop' ? 'meja kerja kayu / kaca fisik' : 'jalan aspal dan trotoar fisik nyata'
  } via WebXR Hit-Test.
- Bayangan Kontak: ${includeContactShadows ? 'Proyeksi bayangan kontak dinamis lembut (contact shadow) langsung ke lantai nyata' : 'Nonaktif'}.
- Oklusi Kedalaman: ${includeOcclusionMesh ? 'Oklusi mesh kedalaman ruangan: jalur turunan dan sepeda rival menghilang secara realistis di balik furnitur, sofa, dan pintu fisik' : 'Nonaktif'}.
- Estimasi Pencahayaan: ${
    arLightingMode === 'dynamic-lux'
      ? 'Estimasi pencahayaan ruangan otomatis menyesuaikan lux dan suhu warna lampu ruangan fisik'
      : arLightingMode === 'golden-hour'
      ? 'Sinar matahari sore keemasan 2800K menembus jendela ruangan fisik'
      : 'Pendar neon futuristik amber dan sian memantul di lantai fisik'
  }.

SINKRONISASI REAL-TIME GOOGLE CLOUD FIRESTORE:
${
  includeFirestoreTelemetry
    ? '- Endpoint Database: Koleksi Google Cloud Firestore "/rides/{rideId}" dan "/prompts/{promptId}".\n- Aliran Telemetri Langsung: HUD holografik melayang di kedalaman 1.2m menampilkan kecepatan 85 km/jam, progres turunan 6.000m, beban G-Force (1.85G), dan posisi balap (#1 dari 6) tersinkronisasi live.\n- Persistensi Cloud: Rekor skor, trik freestyle, dan skrip prompt tersimpan permanen di Firestore database "' + firestoreDatabaseName + '".'
    : '- HUD telemetri offline tanpa sinkronisasi cloud.'
}

TATA SUARA & KINETIKA:
- Audio Spasial 3D Binaural dengan fungsi HRTF, desing tapak ban di jalur, dan pantulan gema akustik ruangan nyata.
- Gerak kamera stabil tanpa getaran kasar, kecepatan kinetik mulus pada 60-90 FPS.`;

  // Dynamic Custom Prompt output
  const dynamicCustomPromptEn = `${includeLogoIntro ? '[0:00 - 0:04 OPENING LOGO REVEAL]: Cinematic 3D animated studio logo reveal of "DOWNHILL VR: METROPOLIS DOMINATION", cyan and amber neon rim-lit mountain crest emblem etched into dark carbon fiber slate with laser contours.\n\n' : ''}${includeAgeRating ? '[0:04 - 0:06 CONTENT ADVISORY]: Official ESRB TEEN 13+ / PEGI 12 title card ("Mild Arcade Action, High-Speed VR Spatial Motion Blur").\n\n' : ''}${includeLoadingScreen ? '[0:06 - 0:08 MISSION LOADING HUD]: Floating 3D holographic wireframe loading ring ticking 0% to 100%, checkpoint radar route map of 6,000m metropolis descent, audio confirmation chime.\n\n' : ''}Cinematic ultra-realistic first-person POV shot from a downhill mountain biker's chest camera hurtling down a steep ${currentTerrain.name.toLowerCase()} at ${customSpeed}. In the immediate foreground, matte black carbon fiber handlebars, titanium stem, and hydraulic brake levers visible with gloved hands gripping tight. 

Plunging downward into extreme 3D topography with ${currentTerrain.steepnessGrade}% slope gradient: razor-sharp ridges, loose shale switchbacks, and deep canyon drop-offs. Extreme kinetic peripheral motion blur, GoPro HyperSmooth gyro-stabilized camera dynamics, with ${customParticles}. 

Lighting: ${customLighting}. 3D contour lines and elevation drop-offs visible across the valley. Audio cue: ${customAudio}. Camera rig: ${customRig}, 8K 60fps, 180° shutter angle.${includePrivacyPolicy ? '\n\n[LEGAL & PRIVACY CARD]: "© 2026 DownhillVR Studio. Cloud Firestore telemetry sync & COPPA 13+ compliant privacy safeguards active."' : ''}`;

  const dynamicCustomPromptId = `${includeLogoIntro ? '[DETIK 0:00 - 0:04 PEMBUKA LOGO 3D]: Rangkaian animasi pembuka logo studio resmi "DOWNHILL VR: METROPOLIS DOMINATION", lambang perisai gunung geometris beraksen pendar neon sian dan amber di atas lempengan batu slate karbon dengan garis laser kontur.\n\n' : ''}${includeAgeRating ? '[DETIK 0:04 - 0:06 KLASIFIKASI USIA]: Kartu rating resmi ESRB TEEN 13+ / PEGI 12 ("Aksi Arcade Ringan, Gerakan Kecepatan Tinggi Virtual Reality 3D").\n\n' : ''}${includeLoadingScreen ? '[DETIK 0:06 - 0:08 SEQUENCE LOADING HUD]: Layar pemuatan holografik VR dengan bar cincin progres 0% - 100%, peta radar checkpoint rute 6.000m, dan panduan taktik balap.\n\n' : ''}POV kamera sudut pandang orang pertama sinematik ultra-realistis dari dada pengendara sepeda gunung downhill yang meluncur curam menuruni ${currentTerrain.nameId} dengan kecepatan ${customSpeed}. Di bagian bawah layar tampak stang sepeda karbon matte, stem titanium, dan tuas rem hidrolik yang dicengkeram erat sarung tangan pengendara.

Meluncur menuruni topografi 3D ekstrem dengan kemiringan lereng ${currentTerrain.steepnessGrade}%: punggung bukit sempit setajam silet, tikungan tajam berm berkerikil lepas, dan jurang tebing menganga. Efek motion blur tepi sangat intens, stabilisasi gyro kamera dinamis ala GoPro, disertai ${customParticles === 'Violent dust roost & flying shale chips' ? 'semburan debu tanah tebal dan lontaran batu kerikil ke arah lensa' : customParticles}.

Pencahayaan: ${customLighting === 'Golden Hour Sunbeams (2800K)' ? 'Sinar matahari sore keemasan (golden hour) dengan flare lensa anamorfik' : customLighting}. Kontur topografi elevasi 3D dan lembah terhampar megah di bawah. Tata suara: ${customAudio === 'Binaural whistling wind & knobby tire crunch' ? 'Deru angin kencang binaural dan derit tapak ban bergerigi mencakar tanah' : customAudio}. Format kamera: ${customRig}, kualitas 8K 60fps.${includePrivacyPolicy ? '\n\n[KLAUSUL HUKUM & KEBIJAKAN PRIVASI]: "© 2026 DownhillVR Studio. Sinkronisasi telemetri Cloud Firestore & standar perlindungan privasi kepatuhan 13+ aktif."' : ''}`;

  const selectedPresetPrompt = PROMPT_LIBRARY.find((p) => p.id === selectedPromptId) || PROMPT_LIBRARY[0];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
              AUGMENTED REALITY · FIRESTORE · LGB 3D
            </span>
            <span className="text-slate-500 text-xs">·</span>
            <span className="text-xs text-emerald-400 font-mono font-semibold">
              Firebase Cloud Connected
            </span>
          </div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white tracking-tight flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-amber-400" />
            <span>Studio Prompt Gabungan: AR Spasial, Firestore & .LGB</span>
          </h2>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Rancang dan sinkronisasikan skrip prompt sinematik fotorealistis untuk Augmented Reality (AR Passthrough/Tabletop), pengikatan aset 3D biner .LGB, dan penyimpanan Cloud Firestore.
          </p>
        </div>

        {/* Language switch & Quick stats */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setLanguageMode('id')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                languageMode === 'id' ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Bahasa Indonesia
            </button>
            <button
              onClick={() => setLanguageMode('en')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                languageMode === 'en' ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              English
            </button>
          </div>
        </div>
      </div>

      {/* Primary Sub-Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-900/90 rounded-2xl border border-slate-800 overflow-x-auto no-scrollbar whitespace-nowrap">
        <button
          onClick={() => setActiveSubTab('ar-lgb-studio')}
          className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'ar-lgb-studio'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-black shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Prompt Gabungan AR + Firestore + LGB</span>
        </button>

        <button
          onClick={() => setActiveSubTab('cloud-collection')}
          className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'cloud-collection'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Cloud className="w-4 h-4 text-sky-400" />
          <span>Koleksi Prompt Cloud Firestore</span>
          <span className="px-1.5 py-0.5 rounded-md bg-slate-950 text-amber-300 font-mono text-[10px]">
            {cloudPrompts.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('library')}
          className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'library'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Film className="w-4 h-4" />
          <span>Pustaka Prompt Preset</span>
        </button>

        <button
          onClick={() => setActiveSubTab('custom-builder')}
          className={`shrink-0 py-2.5 px-4 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeSubTab === 'custom-builder'
              ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Custom Prompt Builder</span>
        </button>
      </div>

      {cloudMsg && (
        <div className="p-3 bg-slate-900 border border-amber-500/50 rounded-xl text-amber-300 text-xs flex items-center justify-between shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{cloudMsg}</span>
          </div>
          <button onClick={() => setCloudMsg(null)} className="text-slate-400 hover:text-white text-xs">
            ✕
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUB-TAB 1: DEDICATED COMBINED AR + FIRESTORE + LGB STUDIO     */}
      {/* ============================================================== */}
      {activeSubTab === 'ar-lgb-studio' && (
        <div className="space-y-6">
          {/* Main Controls Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Column 1: Mode AR & Sensor Lingkungan */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">1. Mode Spasial AR</h3>
                  <span className="text-[10px] text-slate-400 font-mono">Augmented Reality & WebXR</span>
                </div>
              </div>

              {/* AR Mode Radio Cards */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setArMode('spatial-passthrough')}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    arMode === 'spatial-passthrough'
                      ? 'bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/40 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5 text-amber-300">
                      <Glasses className="w-4 h-4" />
                      <span>Spatial Passthrough POV</span>
                    </span>
                    <span className="text-[9px] font-mono text-emerald-400 uppercase">Vision Pro / Quest</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Kamera dada di dunia nyata dengan setang sepeda serat karbon virtual melayang di depan mata.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setArMode('tabletop')}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    arMode === 'tabletop'
                      ? 'bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/40 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5 text-amber-300">
                      <Box className="w-4 h-4" />
                      <span>Tabletop AR Hologram</span>
                    </span>
                    <span className="text-[9px] font-mono text-sky-400 uppercase">ARCore / ARKit</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Diorama miniatur gunung 6.000m & sepeda downhill meluncur di atas meja fisik nyata.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setArMode('street-anchor')}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    arMode === 'street-anchor'
                      ? 'bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/40 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5 text-amber-300">
                      <Compass className="w-4 h-4" />
                      <span>Geospatial Street Overlay</span>
                    </span>
                    <span className="text-[9px] font-mono text-purple-400 uppercase">GPS Spatial</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Hamparan jalur turunan ekstrem dan 5 AI rival di atas jalanan kota fisik nyata via GPS.
                  </p>
                </button>
              </div>

              {/* Surface & Sensor Knobs */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <label className="text-[11px] font-semibold text-slate-300 block">Bidang Penempatan Fisik:</label>
                <select
                  value={arSurfacePlane}
                  onChange={(e) => setArSurfacePlane(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                >
                  <option value="floor">Lantai Ruangan / Karpet Fisik (Floor Plane)</option>
                  <option value="tabletop">Meja Kerja / Meja Kaca (Tabletop Surface)</option>
                  <option value="outdoor-street">Jalanan Aspal / Trotoar Kota Nyata (Street Surface)</option>
                </select>

                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeContactShadows}
                      onChange={(e) => setIncludeContactShadows(e.target.checked)}
                      className="accent-amber-500 rounded"
                    />
                    <span className="text-slate-300 truncate">Bayangan Nyata</span>
                  </label>
                  <label className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-950 border border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeOcclusionMesh}
                      onChange={(e) => setIncludeOcclusionMesh(e.target.checked)}
                      className="accent-amber-500 rounded"
                    />
                    <span className="text-slate-300 truncate">Oklusi Ruangan</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Column 2: Binding Model 3D .LGB */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-lg bg-[#00D4FF]/10 text-[#00D4FF] flex items-center justify-center border border-[#00D4FF]/20">
                  <Box className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">2. Binding Model 3D .LGB</h3>
                  <span className="text-[10px] text-slate-400 font-mono">glTF 2.0 Binary Format</span>
                </div>
              </div>

              {/* Primary Player Model Selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                  <span>Model Karakter / Sepeda Player:</span>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold">LGB-V1</span>
                </label>
                <select
                  value={selectedPlayerLgbId}
                  onChange={(e) => setSelectedPlayerLgbId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-200 focus:border-amber-500"
                >
                  {INITIAL_LGB_FILES.filter((f) => f.type === 'player').map((file) => (
                    <option key={file.id} value={file.id}>
                      {file.name} ({file.triangles.toLocaleString()} tris)
                    </option>
                  ))}
                </select>
              </div>

              {/* Active Player Model Spec Card */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono">Status Validasi:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1 font-mono">
                    <CheckCircle2 className="w-3 h-3" />
                    VALID PBR SHADER
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono">Poligon Mesh:</span>
                  <span className="text-amber-300 font-bold font-mono">
                    {selectedPlayerModel.triangles.toLocaleString()} Segitiga
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono">Skeletal Bones:</span>
                  <span className="text-sky-300 font-bold font-mono">
                    {selectedPlayerModel.bonesCount} Joints
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 italic pt-1 border-t border-slate-850">
                  {selectedPlayerModel.notes}
                </p>
              </div>

              {/* Rival NPC Model Selector */}
              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-semibold text-slate-300 block">
                  Model Rival Tandem AI (.LGB):
                </label>
                <select
                  value={selectedNpcLgbId}
                  onChange={(e) => setSelectedNpcLgbId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-slate-200"
                >
                  {INITIAL_LGB_FILES.filter((f) => f.type === 'npc').map((file) => (
                    <option key={file.id} value={file.id}>
                      {file.name} ({file.triangles.toLocaleString()} tris)
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeHandTracking}
                  onChange={(e) => setIncludeHandTracking(e.target.checked)}
                  className="accent-amber-500 rounded"
                />
                <span className="text-slate-300">Kunci Stang ke Pelacakan Tangan (Hand-Tracking)</span>
              </label>
            </div>

            {/* Column 3: Sinkronisasi Cloud Firestore */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                  <Cloud className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">3. Sinkronisasi Firestore</h3>
                  <span className="text-[10px] text-slate-400 font-mono">Google Cloud Firestore</span>
                </div>
              </div>

              {/* Firestore Telemetry Endpoint Info */}
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono text-[10px]">Database ID:</span>
                  <span className="text-emerald-400 font-bold font-mono text-[10px] truncate max-w-[150px]">
                    {firestoreDatabaseName}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono text-[10px]">Koleksi Telemetri:</span>
                  <span className="text-amber-300 font-mono text-[10px]">/rides/{'{rideId}'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-mono text-[10px]">Koleksi Prompt:</span>
                  <span className="text-sky-300 font-mono text-[10px]">/prompts/{'{promptId}'}</span>
                </div>
              </div>

              {/* Firestore Options */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 p-2 rounded-lg bg-slate-950 border border-slate-800 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeFirestoreTelemetry}
                    onChange={(e) => setIncludeFirestoreTelemetry(e.target.checked)}
                    className="accent-amber-500 rounded"
                  />
                  <span className="text-slate-300">Sematkan Live Telemetri Firestore ke HUD AR</span>
                </label>

                <div className="p-2.5 bg-slate-950/70 rounded-lg border border-slate-800 text-[11px] text-slate-400 space-y-1">
                  <div className="font-semibold text-slate-300">Data yang Disinkronkan:</div>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-400 font-mono text-[10px]">
                    <li>Kecepatan realtime (km/jam) & Elevasi (m)</li>
                    <li>Posisi pembalap vs 5 rival AI</li>
                    <li>Trik freestyle & knockdown knockout</li>
                    <li>Skor Downhill Domination</li>
                  </ul>
                </div>
              </div>

              {/* Save Directly to Cloud Button */}
              <button
                type="button"
                onClick={() => handleSaveToCloud(
                  languageMode === 'id'
                    ? `Prompt AR Spasial [${arMode.toUpperCase()}] · Model LGB: ${selectedPlayerModel.name}`
                    : `Spatial AR Prompt [${arMode.toUpperCase()}] · LGB Model: ${selectedPlayerModel.name}`,
                  'ar-spatial-lgb',
                  languageMode === 'id' ? dynamicArPromptId : dynamicArPromptEn,
                  { arMode, lgbModelName: selectedPlayerModel.name }
                )}
                disabled={cloudSaving}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{cloudSaving ? 'Menyimpan ke Cloud...' : 'Simpan Prompt AR ke Cloud Firestore'}</span>
              </button>
            </div>
          </div>

          {/* Generated Combined AR + LGB + Firestore Prompt Viewer */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <Smartphone className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {languageMode === 'id' ? 'Hasil Skrip Prompt Gabungan AR Spasial, Model .LGB & Firestore' : 'Compiled AR Spatial, .LGB Mesh & Cloud Firestore Prompt Script'}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                    <span className="text-amber-400 font-bold uppercase">{arMode}</span>
                    <span>·</span>
                    <span className="text-sky-300">{selectedPlayerModel.name}</span>
                    <span>·</span>
                    <span className="text-emerald-400">Firestore Telemetry Sync</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveToCloud(
                    languageMode === 'id'
                      ? `Prompt AR [${arMode.toUpperCase()}] · Model LGB: ${selectedPlayerModel.name}`
                      : `AR Prompt [${arMode.toUpperCase()}] · LGB: ${selectedPlayerModel.name}`,
                    'ar-spatial-lgb',
                    languageMode === 'id' ? dynamicArPromptId : dynamicArPromptEn,
                    { arMode, lgbModelName: selectedPlayerModel.name }
                  )}
                  disabled={cloudSaving}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold rounded-xl transition-colors border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Simpan ke Cloud</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy(languageMode === 'id' ? dynamicArPromptId : dynamicArPromptEn, 'compiled-ar-lgb')}
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  {copiedId === 'compiled-ar-lgb' ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Tersalin ke Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin Prompt Gabungan Ini</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Prompt Text Box */}
            <div className="p-4 md:p-5 bg-slate-950 rounded-xl border border-slate-800/80 font-mono-nums text-xs md:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap selection:bg-amber-500/30 selection:text-amber-200">
              {languageMode === 'id' ? dynamicArPromptId : dynamicArPromptEn}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUB-TAB 2: CLOUD FIRESTORE SAVED PROMPTS COLLECTION           */}
      {/* ============================================================== */}
      {activeSubTab === 'cloud-collection' && (
        <div className="space-y-4">
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-400 flex items-center justify-center border border-sky-500/20">
                  <Database className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Koleksi Skrip Prompt Tersimpan di Cloud Firestore
                  </h3>
                  <p className="text-xs text-slate-400">
                    Koleksi dokumen path <span className="font-mono text-amber-300">/prompts</span> di database <span className="font-mono text-emerald-400">{firestoreDatabaseName}</span>
                  </p>
                </div>
              </div>

              {/* Filter Buttons */}
              <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  onClick={() => setFilterCategory('all')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    filterCategory === 'all' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Semua ({cloudPrompts.length})
                </button>
                <button
                  onClick={() => setFilterCategory('ar-spatial-lgb')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    filterCategory === 'ar-spatial-lgb' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  AR + LGB ({cloudPrompts.filter((p) => p.category === 'ar-spatial-lgb').length})
                </button>
              </div>
            </div>

            {/* List of Cloud Prompts */}
            {loadingCloudPrompts ? (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto text-amber-400" />
                <p className="text-xs font-mono">Memuat koleksi prompt dari Google Cloud Firestore...</p>
              </div>
            ) : cloudPrompts.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-3">
                <Cloud className="w-10 h-10 mx-auto text-slate-600" />
                <p className="text-sm font-semibold text-slate-300">Belum ada prompt yang tersimpan di Cloud Firestore.</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Gunakan tab "Prompt Gabungan AR + Firestore + LGB" atau "Custom Prompt Builder" lalu klik tombol "Simpan ke Cloud".
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {cloudPrompts
                  .filter((p) => filterCategory === 'all' || p.category === filterCategory)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="p-4 bg-slate-950 rounded-xl border border-slate-800 hover:border-slate-700 transition-all space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            item.category === 'ar-spatial-lgb'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                          }`}>
                            {item.category === 'ar-spatial-lgb' ? '🕶️ AR + LGB + FIRESTORE' : item.category}
                          </span>
                          {item.lgbModelName && (
                            <span className="px-2 py-0.5 rounded bg-blue-950 text-blue-300 text-[10px] font-mono border border-blue-800">
                              📦 {item.lgbModelName}
                            </span>
                          )}
                          {item.arMode && (
                            <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 text-[10px] font-mono border border-purple-800 uppercase">
                              AR: {item.arMode}
                            </span>
                          )}
                          <span className="text-[10px] text-slate-500 font-mono">
                            {item.createdAt ? new Date(item.createdAt).toLocaleString('id-ID') : '-'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopy(item.promptText, item.id)}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 text-amber-400 text-xs font-semibold rounded-lg border border-slate-800 flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === item.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === item.id ? 'Tersalin!' : 'Salin'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteCloudPrompt(item.id)}
                            className="p-1.5 bg-slate-900 hover:bg-red-950 text-slate-400 hover:text-red-400 rounded-lg border border-slate-800 transition-colors cursor-pointer"
                            title="Hapus dari Cloud Firestore"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-white">{item.title}</h4>

                      <div className="p-3 bg-slate-900/80 rounded-lg font-mono text-xs text-slate-300 max-h-24 overflow-y-auto whitespace-pre-wrap leading-relaxed border border-slate-850">
                        {item.promptText}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUB-TAB 3: PRESET PROMPT LIBRARY                               */}
      {/* ============================================================== */}
      {activeSubTab === 'library' && (
        <div className="space-y-6">
          {/* Preset Categories Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {PROMPT_LIBRARY.map((prompt) => {
              const isSelected = prompt.id === selectedPromptId;
              const Icon = getCategoryIcon(prompt.category);

              return (
                <button
                  key={prompt.id}
                  onClick={() => setSelectedPromptId(prompt.id)}
                  className={`p-3.5 rounded-xl text-left border transition-all flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-amber-500/60 shadow-lg ring-1 ring-amber-500/30'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-2">
                    <span className={`p-2 rounded-lg ${isSelected ? 'bg-amber-500/10 text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[10px] font-mono-nums text-slate-400">
                      {prompt.targetPlatform.split('/')[0]}
                    </span>
                  </div>
                  <div>
                    <h3 className={`text-xs md:text-sm font-semibold line-clamp-2 ${isSelected ? 'text-amber-300' : 'text-slate-200'}`}>
                      {languageMode === 'id' ? prompt.titleId : prompt.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-2 font-mono-nums">
                      <span>{prompt.speedRating.split(' ')[0]}</span>
                      <span>·</span>
                      <span>{prompt.aspectRatio.split(' ')[0]}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detailed Prompt Viewer Box */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-xl space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-xs text-amber-400 font-semibold mb-1">
                  <span>{selectedPresetPrompt.targetPlatform}</span>
                  <span className="text-slate-600">·</span>
                  <span>{selectedPresetPrompt.aspectRatio}</span>
                  <span className="text-slate-600">·</span>
                  <span>{selectedPresetPrompt.speedRating}</span>
                </div>
                <h3 className="text-lg md:text-xl font-bold text-white">
                  {languageMode === 'id' ? selectedPresetPrompt.titleId : selectedPresetPrompt.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSaveToCloud(
                    languageMode === 'id' ? selectedPresetPrompt.titleId : selectedPresetPrompt.title,
                    selectedPresetPrompt.category,
                    languageMode === 'id' ? selectedPresetPrompt.promptTextId : selectedPresetPrompt.promptTextEn
                  )}
                  disabled={cloudSaving}
                  className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-semibold text-xs md:text-sm rounded-lg transition-colors border border-slate-700 cursor-pointer"
                  title="Simpan ke Firebase Firestore"
                >
                  <UploadCloud className="w-4 h-4" />
                  <span>Simpan ke Cloud</span>
                </button>
                <button
                  onClick={() => handleCopy(
                    languageMode === 'id' ? selectedPresetPrompt.promptTextId : selectedPresetPrompt.promptTextEn, 
                    selectedPresetPrompt.id
                  )}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs md:text-sm rounded-lg transition-colors shadow-md cursor-pointer"
                >
                  {copiedId === selectedPresetPrompt.id ? (
                    <>
                      <Check className="w-4 h-4 text-slate-950" />
                      <span>Tersalin ke Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin Prompt Utama</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Prompt Text Block */}
            <div className="relative group">
              <div className="p-4 md:p-5 bg-slate-950 rounded-xl border border-slate-800/80 font-mono-nums text-xs md:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap selection:bg-amber-500/30 selection:text-amber-200">
                {languageMode === 'id' ? selectedPresetPrompt.promptTextId : selectedPresetPrompt.promptTextEn}
              </div>
            </div>

            {/* Negative Prompt */}
            {selectedPresetPrompt.negativePrompt && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  <span>Negative Prompt (Kata Kunci yang Dihindari):</span>
                </div>
                <div className="p-3 bg-red-950/20 border border-red-900/30 rounded-lg text-xs font-mono-nums text-red-200/90">
                  {selectedPresetPrompt.negativePrompt}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* SUB-TAB 4: CUSTOM PROMPT BUILDER                               */}
      {/* ============================================================== */}
      {activeSubTab === 'custom-builder' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 md:p-6 shadow-xl space-y-6">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Sliders className="w-5 h-5 text-amber-400" />
              <span>Custom Prompt Script Builder</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Sesuaikan rig kamera dada, kecepatan meluncur, pencahayaan, partikel debu, dan modul hukum/rating.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {/* Camera Rig */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-semibold">Rig Kamera & Lensa:</label>
              <select
                value={customRig}
                onChange={(e) => setCustomRig(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="GoPro Chest Mount 155°">GoPro Chest Mount 155° (HyperSmooth POV)</option>
                <option value="Insta360 X3 Chest Rig">Insta360 X3 Chest Rig (Dual 180° Stereoscopic)</option>
                <option value="RED Komodo 6K Helmet Cam">RED Komodo 6K Helmet Cam (Cinematic Prime)</option>
                <option value="FPV Chase Drone Gimbal">FPV Chase Drone Gimbal (Aerial Proximity)</option>
              </select>
            </div>

            {/* Speed Tier */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-semibold">Kecepatan Meluncur (Downhill Velocity):</label>
              <select
                value={customSpeed}
                onChange={(e) => setCustomSpeed(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="85 km/h Supersonic Terminal Velocity">85 km/jam (Kecepatan Ekstrem Puncak)</option>
                <option value="70 km/h High-Speed Flow">70 km/jam (Kecepatan Tinggi Meluncur Cepat)</option>
                <option value="55 km/h Technical Berm Drift">55 km/jam (Teknikal Berkelok Tajam)</option>
                <option value="95 km/h Red Bull Rampage Drop">95 km/jam (Terjun Bebas Gravitasi Penuh)</option>
              </select>
            </div>

            {/* Lighting Condition */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-semibold">Kondisi Pencahayaan & Atmosfer:</label>
              <select
                value={customLighting}
                onChange={(e) => setCustomLighting(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="Golden Hour Sunbeams (2800K)">Matahari Senja Keemasan (Golden Hour 2800K)</option>
                <option value="Misty Morning with Volumetric God-Rays">Kabut Pagi dengan Sinar Volumetrik</option>
                <option value="Harsh High-Noon Direct Alpine Sun">Matahari Terik Siang Hari Kontras Tinggi</option>
                <option value="Stormy Overcast Moody Sky">Langit Mendung Dramatis (Moody Overcast)</option>
              </select>
            </div>
          </div>

          {/* Modifiers Toggles: Logo, Umur, Loading, Privasi */}
          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Modul Intro, Rating Umur, Loading Screen & Privasi:</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <label className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                includeLogoIntro ? 'bg-amber-500/10 border-amber-500/50 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}>
                <input
                  type="checkbox"
                  checked={includeLogoIntro}
                  onChange={(e) => setIncludeLogoIntro(e.target.checked)}
                  className="accent-amber-500 rounded"
                />
                <span className="font-semibold truncate">Logo 3D Intro</span>
              </label>

              <label className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                includeAgeRating ? 'bg-amber-500/10 border-amber-500/50 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}>
                <input
                  type="checkbox"
                  checked={includeAgeRating}
                  onChange={(e) => setIncludeAgeRating(e.target.checked)}
                  className="accent-amber-500 rounded"
                />
                <span className="font-semibold truncate">Rating Umur 13+</span>
              </label>

              <label className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                includeLoadingScreen ? 'bg-amber-500/10 border-amber-500/50 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}>
                <input
                  type="checkbox"
                  checked={includeLoadingScreen}
                  onChange={(e) => setIncludeLoadingScreen(e.target.checked)}
                  className="accent-amber-500 rounded"
                />
                <span className="font-semibold truncate">Loading Screen HUD</span>
              </label>

              <label className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-colors ${
                includePrivacyPolicy ? 'bg-amber-500/10 border-amber-500/50 text-amber-300' : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}>
                <input
                  type="checkbox"
                  checked={includePrivacyPolicy}
                  onChange={(e) => setIncludePrivacyPolicy(e.target.checked)}
                  className="accent-amber-500 rounded"
                />
                <span className="font-semibold truncate">Kebijakan Privasi</span>
              </label>
            </div>
          </div>

          {/* Resulting Custom Prompt Output */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-amber-400" />
                <span>Hasil Skrip Prompt Kustom Anda:</span>
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSaveToCloud(
                    `Custom MTB POV - ${currentTerrain.nameId}`,
                    'Custom POV Builder',
                    languageMode === 'id' ? dynamicCustomPromptId : dynamicCustomPromptEn
                  )}
                  disabled={cloudSaving}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 border border-slate-700 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Simpan Cloud</span>
                </button>
                <button
                  onClick={() => handleCopy(languageMode === 'id' ? dynamicCustomPromptId : dynamicCustomPromptEn, 'custom-result')}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 shadow cursor-pointer"
                >
                  {copiedId === 'custom-result' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Tersalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Skrip Ini</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs md:text-sm font-mono-nums text-slate-200 leading-relaxed whitespace-pre-wrap">
              {languageMode === 'id' ? dynamicCustomPromptId : dynamicCustomPromptEn}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function getCategoryIcon(category: string) {
  switch (category) {
    case 'ar-spatial-lgb':
      return Smartphone;
    case 'vr-headset':
      return Glasses;
    case 'ai-video':
      return Film;
    case 'ue5-engine':
      return Gamepad2;
    case 'director-script':
      return Clapperboard;
    case 'project-showcase':
      return Sparkles;
    case 'glb-asset':
      return Box;
    case 'branding-intro':
      return Flame;
    case 'ui-loading-legal':
      return ShieldCheck;
    default:
      return Eye;
  }
}
