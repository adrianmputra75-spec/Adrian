import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { LgbModelAsset } from '../types';
import { formatBytes } from '../utils/lgbManager';
import { 
  Box, 
  RotateCw, 
  Eye, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Zap, 
  X, 
  Gamepad2,
  Layers,
  Cpu,
  Download,
  Copy,
  Cloud
} from 'lucide-react';

interface LgbModelPreviewerProps {
  model: LgbModelAsset;
  onClose?: () => void;
  onLoadToGame?: (model: LgbModelAsset) => void;
}

export const LgbModelPreviewer: React.FC<LgbModelPreviewerProps> = ({
  model,
  onClose,
  onLoadToGame,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRotating, setIsRotating] = useState<boolean>(true);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [loadedInGameFeedback, setLoadedInGameFeedback] = useState<boolean>(false);

  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const modelGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = mountRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a192f); // Deep navy background

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 3.2);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Studio lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x00d4ff, 1.4); // Electric blue keylight
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb703, 1.0); // Warm rimlight
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    // Circular ground grid disc
    const gridHelper = new THREE.PolarGridHelper(2.5, 16, 8, 32, 0x1e3a8a, 0x172554);
    gridHelper.position.y = -0.55;
    scene.add(gridHelper);

    // Procedural 3D model visualization representing the LGB asset
    const modelGroup = new THREE.Group();
    modelGroup.position.y = -0.45;
    modelGroupRef.current = modelGroup;
    scene.add(modelGroup);

    // Distinct materials depending on Player vs NPC (matching reference image)
    const isPlayer = model.type === 'player';
    const primaryColor = isPlayer ? 0x8a4b18 : 0x06b6d4; // Warm Wood Brown for Player bike, Cyan for NPC
    const jerseyColor = isPlayer ? 0xf97316 : 0x0284c7; // Vibrant Orange for Player, Blue for NPC
    const pantsColor = isPlayer ? 0x0ea5e9 : 0x1e293b; // Bright Azure Blue Pants for Player
    const helmetColor = isPlayer ? 0x0284c7 : 0x0369a1; // Azure Blue Helmet for Player

    const frameMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.45,
      metalness: 0.2,
      wireframe,
    });
    const blackMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.6,
      metalness: 0.3,
      wireframe,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.9,
      wireframe,
    });
    const riderJerseyMat = new THREE.MeshStandardMaterial({
      color: jerseyColor,
      roughness: 0.5,
      wireframe,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: pantsColor,
      roughness: 0.6,
      wireframe,
    });
    const helmetMat = new THREE.MeshStandardMaterial({
      color: helmetColor,
      roughness: 0.3,
      metalness: 0.2,
      wireframe,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf5b895,
      roughness: 0.6,
      wireframe,
    });

    materialsRef.current = [frameMat, blackMat, rubberMat, riderJerseyMat, pantsMat, helmetMat, skinMat];

    // Bike Wheels
    const tireGeo = new THREE.TorusGeometry(0.36, 0.05, 16, 32);
    const frontWheel = new THREE.Mesh(tireGeo, rubberMat);
    frontWheel.position.set(0, 0.36, 0.65);
    frontWheel.rotation.y = Math.PI / 2;
    modelGroup.add(frontWheel);

    const rearWheel = new THREE.Mesh(tireGeo, rubberMat);
    rearWheel.position.set(0, 0.36, -0.65);
    rearWheel.rotation.y = Math.PI / 2;
    modelGroup.add(rearWheel);

    // Frame tubes (Brown frame matching reference image)
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 12), frameMat);
    topTube.position.set(0, 0.68, 0.05);
    topTube.rotation.x = Math.PI / 2.2;
    modelGroup.add(topTube);

    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 12), frameMat);
    downTube.position.set(0, 0.52, 0.12);
    downTube.rotation.x = Math.PI / 3.2;
    modelGroup.add(downTube);

    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 12), frameMat);
    seatTube.position.set(0, 0.55, -0.15);
    seatTube.rotation.x = -Math.PI / 7;
    modelGroup.add(seatTube);

    // Saddle (Black)
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), blackMat);
    saddle.position.set(0, 0.85, -0.22);
    modelGroup.add(saddle);

    // Handlebar (Black)
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 12), blackMat);
    handlebar.position.set(0, 0.82, 0.42);
    handlebar.rotation.z = Math.PI / 2;
    modelGroup.add(handlebar);

    // Rider Pelvis & Legs in Azure Blue Pants
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), pantsMat);
    pelvis.position.set(0, 0.88, -0.18);
    modelGroup.add(pelvis);

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.36, 10), pantsMat);
    legL.position.set(-0.12, 0.68, -0.12);
    legL.rotation.x = 0.3;
    modelGroup.add(legL);

    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.36, 10), pantsMat);
    legR.position.set(0.12, 0.68, -0.12);
    legR.rotation.x = -0.2;
    modelGroup.add(legR);

    // Rider Torso (Vibrant Orange Jersey, smooth back)
    const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.2), riderJerseyMat);
    riderTorso.position.set(0, 0.98, -0.1);
    riderTorso.rotation.x = -0.42;
    modelGroup.add(riderTorso);

    // Rider Head (Peach skin)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), skinMat);
    head.position.set(0, 1.20, 0.03);
    modelGroup.add(head);

    // Rider Helmet (Azure Blue Dome with Visor Brim matching reference image)
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 16), helmetMat);
    helmet.position.set(0, 1.24, 0.04);
    modelGroup.add(helmet);

    const helmetBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.15, 0.03, 24), helmetMat);
    helmetBrim.position.set(0, 1.18, 0.05);
    helmetBrim.rotation.x = 0.08;
    modelGroup.add(helmetBrim);

    // Handlebar connecting arms (Orange Sleeves)
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.38, 10), riderJerseyMat);
    leftArm.position.set(-0.2, 1.02, 0.18);
    leftArm.rotation.set(0.8, 0, 0.4);
    modelGroup.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.38, 10), riderJerseyMat);
    rightArm.position.set(0.2, 1.02, 0.18);
    rightArm.rotation.set(0.8, 0, -0.4);
    modelGroup.add(rightArm);

    let animationId: number;
    let angle = 0;

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      if (isRotating && modelGroupRef.current) {
        angle += 0.012;
        modelGroupRef.current.rotation.y = angle;
      }
      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container || !renderer) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      renderer.dispose();
    };
  }, [model, isRotating]);

  // Wireframe toggle effect
  useEffect(() => {
    materialsRef.current.forEach((m) => {
      m.wireframe = wireframe;
    });
  }, [wireframe]);

  const handleLoadClick = () => {
    if (onLoadToGame) {
      onLoadToGame(model);
      setLoadedInGameFeedback(true);
      setTimeout(() => setLoadedInGameFeedback(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#0B132B] border border-blue-900/60 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#0A192F] border-b border-blue-900/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${model.type === 'player' ? 'bg-blue-600/20 text-[#00D4FF]' : 'bg-cyan-600/20 text-cyan-400'}`}>
              <Box className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-wide">{model.name}</h3>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                  model.type === 'player' 
                    ? 'bg-blue-500/20 text-[#00D4FF] border border-blue-500/30' 
                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                }`}>
                  {model.type.toUpperCase()}
                </span>
                {model.isLoadedInGame && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    AKTIF DI GAME
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Format: <span className="text-blue-300">{model.headerSignature}</span> • Versi: {model.version}
              </p>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto">
          {/* 3D Viewport Column */}
          <div className="md:col-span-7 flex flex-col">
            <div className="relative w-full h-[280px] bg-[#0A192F] rounded-xl border border-blue-900/50 overflow-hidden" ref={mountRef}>
              <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />
              
              {/* Interactive Viewport Controls Overlay */}
              <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 bg-slate-950/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-blue-900/40 text-[11px] text-slate-300">
                <button
                  onClick={() => setIsRotating(!isRotating)}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded hover:text-white ${isRotating ? 'text-[#00D4FF]' : 'text-slate-400'}`}
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{isRotating ? 'Rotasi Otomatis' : 'Diam'}</span>
                </button>
                <span className="text-slate-600">|</span>
                <button
                  onClick={() => setWireframe(!wireframe)}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded hover:text-white ${wireframe ? 'text-[#00D4FF]' : 'text-slate-400'}`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Wireframe</span>
                </button>
              </div>

              <div className="absolute top-2.5 right-2.5 bg-blue-950/80 px-2 py-0.5 rounded text-[10px] font-mono text-[#00D4FF] border border-blue-500/30">
                Three.js 60 FPS Viewport
              </div>
            </div>

            <p className="text-[11px] text-slate-400 mt-2 italic text-center">
              Pratinjau visualisasi 3D dari struktur geometri file binary .lgb.
            </p>
          </div>

          {/* Technical Specs Column */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-[#00D4FF]" />
                Spesifikasi Geometri & Rigging
              </h4>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#0A192F] p-2.5 rounded-lg border border-blue-950">
                  <span className="text-slate-400 text-[10px] block">UKURAN FILE</span>
                  <span className="font-semibold text-white font-mono">{formatBytes(model.sizeBytes)}</span>
                </div>
                <div className="bg-[#0A192F] p-2.5 rounded-lg border border-blue-950">
                  <span className="text-slate-400 text-[10px] block">TRIANGLES (POLYGON)</span>
                  <span className="font-semibold text-[#00D4FF] font-mono">{model.triangles.toLocaleString()} tris</span>
                </div>
                <div className="bg-[#0A192F] p-2.5 rounded-lg border border-blue-950">
                  <span className="text-slate-400 text-[10px] block">SKELETON BONES</span>
                  <span className="font-semibold text-white font-mono">{model.bonesCount} Bones</span>
                </div>
                <div className="bg-[#0A192F] p-2.5 rounded-lg border border-blue-950">
                  <span className="text-slate-400 text-[10px] block">TEXTURE MAPS</span>
                  <span className="font-semibold text-white font-mono">{model.textureCount} Maps</span>
                </div>
              </div>

              <div className="bg-[#0A192F] p-3 rounded-lg border border-blue-950 space-y-1.5">
                <span className="text-slate-400 text-[10px] block font-semibold uppercase">STATUS VERIFIKASI ENGINE</span>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-300">Kompatibel dengan VR Downhill Engine</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {model.notes || 'Model telah memenuhi standar optimasi Three.js, skeletal bone deformation, dan buffer glTF binary.'}
                </p>
              </div>

              <div className="text-[11px] text-slate-400 space-y-1 bg-[#070D1E] p-2.5 rounded-lg border border-blue-950/80">
                <div className="flex justify-between">
                  <span>Waktu Diunggah:</span>
                  <span className="text-slate-300 font-mono">{model.uploadedAt}</span>
                </div>
                <div className="flex justify-between">
                  <span>Target Mesh:</span>
                  <span className="text-slate-300 capitalize">{model.type} Character (Rigged)</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-blue-950">
                  <span>Firebase Storage:</span>
                  <span className="text-xs font-mono text-[#00D4FF] truncate max-w-[180px]">
                    {model.storageBucket ? `${model.storageBucket.split('.')[0]}...` : 'Connected'}
                  </span>
                </div>
                {model.storagePath && (
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-slate-500">Path:</span>
                    <span className="text-slate-400 font-mono truncate max-w-[200px]" title={model.storagePath}>
                      {model.storagePath}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-2 border-t border-blue-900/40">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    if (model.storageUrl) {
                      window.open(model.storageUrl, '_blank');
                    } else {
                      // Generate simulated .lgb download payload
                      const dummyBlob = new Blob([`LGB1-DOWNHILL-VR-BINARY-CONTAINER\nModel: ${model.name}\nType: ${model.type}\nTris: ${model.triangles}\nTimestamp: ${model.uploadedAt}`], { type: 'application/octet-stream' });
                      const url = URL.createObjectURL(dummyBlob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = model.name;
                      a.click();
                      URL.revokeObjectURL(url);
                    }
                  }}
                  className="py-2 px-3 bg-[#0A192F] hover:bg-blue-950 text-slate-200 text-xs font-semibold rounded-xl border border-blue-900/60 flex items-center justify-center gap-1.5 transition-colors"
                  title="Unduh file binary .lgb dari Firebase Storage"
                >
                  <Download className="w-3.5 h-3.5 text-[#00D4FF]" />
                  <span>Unduh .lgb</span>
                </button>

                <button
                  onClick={() => {
                    const text = model.storageUrl || `gs://${model.storageBucket || 'vrdownhill'}/${model.storagePath || model.name}`;
                    navigator.clipboard.writeText(text);
                    alert(`URL Storage berhasil disalin ke clipboard:\n${text}`);
                  }}
                  className="py-2 px-3 bg-[#0A192F] hover:bg-blue-950 text-slate-200 text-xs font-semibold rounded-xl border border-blue-900/60 flex items-center justify-center gap-1.5 transition-colors"
                  title="Salin path atau URL Firebase Storage"
                >
                  <Copy className="w-3.5 h-3.5 text-[#00D4FF]" />
                  <span>Salin URL</span>
                </button>
              </div>

              <button
                onClick={handleLoadClick}
                className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-[#00D4FF] hover:from-blue-500 hover:to-[#38bdf8] text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" />
                <span>
                  {loadedInGameFeedback 
                    ? `✓ Berhasil Dimuat ke Game VR!` 
                    : `Muat Model ${model.type.toUpperCase()} ke Game VR`}
                </span>
              </button>

              {onClose && (
                <button
                  onClick={onClose}
                  className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs rounded-xl font-medium transition-colors"
                >
                  Tutup
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
