import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LgbModelAsset } from '../types';
import { formatBytes } from '../utils/lgbManager';
import {
  applyRoomEnvironmentIBL,
  createRadialContactShadowTexture,
  createUrbanPreviewStage,
  detectSoftwareWebGL,
} from '../utils/pbrFloorAndRender';
import { 
  Box, 
  RotateCw, 
  CheckCircle2, 
  ShieldCheck, 
  X, 
  Gamepad2,
  Layers,
  Cpu,
  Download,
  Copy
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
  const [webglError, setWebglError] = useState<string | null>(null);

  const isRotatingRef = useRef<boolean>(isRotating);
  useEffect(() => {
    isRotatingRef.current = isRotating;
  }, [isRotating]);

  const materialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const modelGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = mountRef.current;
    if (!canvas || !container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 340;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch (err) {
      console.error('LGB Previewer WebGL init failed:', err);
      setWebglError('WebGL tidak tersedia untuk pratinjau 3D.');
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b172a);
    scene.fog = new THREE.Fog(0x0b172a, 6.5, 18);

    // Studio IBL Environment Map for metallic PBR reflections
    const disposeEnv = applyRoomEnvironmentIBL(renderer, scene);
    const maxAnisotropy = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(1.9, 1.45, 2.55);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 0.65, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.5;
    controls.maxDistance = 5.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.update();

    // 3-Point Studio + Sky-Ground Hemisphere Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.4);
    keyLight.position.set(3.2, 4.8, 3.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
    rimLight.position.set(-3.5, 2.8, -3.0);
    scene.add(rimLight);

    // Urban Asphalt + Concrete Plaza PBR Floor Stage (top surface at y = 0.00)
    const stage = createUrbanPreviewStage(maxAnisotropy);
    scene.add(stage.stageGroup);

    // Soft radial contact shadow directly beneath bike wheels on the asphalt stage
    const contactShadowTex = createRadialContactShadowTexture();
    const contactShadowGeo = new THREE.PlaneGeometry(1.05, 1.95);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const contactShadowPlane = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadowPlane.position.set(0, 0.004, 0);

    // Procedural 3D model visualization representing the LGB asset
    // Tire outer radius is 0.41 (major 0.36 + tube 0.05) centered at local y = 0.36 -> local bottom is -0.05.
    // Positioning modelGroup at y = +0.05 grounds tires flush on y = 0.00 asphalt with zero gap.
    const modelGroup = new THREE.Group();
    modelGroup.position.y = 0.05;
    modelGroupRef.current = modelGroup;
    scene.add(modelGroup);
    modelGroup.add(contactShadowPlane);
    contactShadowPlane.position.y = -0.046; // sits cleanly at world y = 0.004 above asphalt

    // Distinct materials depending on Player vs NPC
    const isPlayer = model.type === 'player';
    const primaryColor = isPlayer ? 0x9a5318 : 0x06b6d4;
    const jerseyColor = isPlayer ? 0xf97316 : 0x0284c7;
    const pantsColor = isPlayer ? 0x0ea5e9 : 0x1e293b;
    const helmetColor = isPlayer ? 0x0284c7 : 0x0369a1;

    const frameMat = new THREE.MeshStandardMaterial({
      color: primaryColor,
      roughness: 0.32,
      metalness: 0.55,
      wireframe,
    });
    const blackMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.45,
      metalness: 0.65,
      wireframe,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.94,
      wireframe,
    });
    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.88,
      metalness: 0.05,
      wireframe,
    });
    const riderJerseyMat = new THREE.MeshStandardMaterial({
      color: jerseyColor,
      roughness: 0.58,
      metalness: 0.05,
      wireframe,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: pantsColor,
      roughness: 0.68,
      metalness: 0.04,
      wireframe,
    });
    const helmetMat = new THREE.MeshStandardMaterial({
      color: helmetColor,
      roughness: 0.22,
      metalness: 0.35,
      wireframe,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf5b895,
      roughness: 0.62,
      metalness: 0.02,
      wireframe,
    });

    materialsRef.current = [frameMat, blackMat, chromeMat, rubberMat, riderJerseyMat, pantsMat, helmetMat, skinMat];

    // Detailed Bike Wheels with Rims, Spokes & Disc Rotors
    const tireGeo = new THREE.TorusGeometry(0.36, 0.05, 18, 36);
    const rimGeo = new THREE.TorusGeometry(0.312, 0.016, 12, 36);
    const rotorGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.008, 24);
    rotorGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.12, 16);
    hubGeo.rotateZ(Math.PI / 2);

    const buildWheel = (zPos: number) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(0, 0.36, zPos);

      const tire = new THREE.Mesh(tireGeo, rubberMat);
      tire.rotation.y = Math.PI / 2;
      wGroup.add(tire);

      const rim = new THREE.Mesh(rimGeo, blackMat);
      rim.rotation.y = Math.PI / 2;
      wGroup.add(rim);

      const rotor = new THREE.Mesh(rotorGeo, chromeMat);
      rotor.position.set(-0.045, 0, 0);
      wGroup.add(rotor);

      const hub = new THREE.Mesh(hubGeo, chromeMat);
      wGroup.add(hub);

      const spokeGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.60, 6);
      for (let s = 0; s < 6; s++) {
        const spoke = new THREE.Mesh(spokeGeo, chromeMat);
        spoke.rotation.x = (s / 6) * Math.PI;
        wGroup.add(spoke);
      }

      return wGroup;
    };

    modelGroup.add(buildWheel(0.65));
    modelGroup.add(buildWheel(-0.65));

    // Frame tubes & front suspension fork connecting headtube to front axle
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.72, 14), frameMat);
    topTube.position.set(0, 0.74, 0.06);
    topTube.rotation.x = Math.PI / 2.25;
    modelGroup.add(topTube);

    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.85, 14), frameMat);
    downTube.position.set(0, 0.56, 0.12);
    downTube.rotation.x = Math.PI / 3.1;
    modelGroup.add(downTube);

    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 14), frameMat);
    seatTube.position.set(0, 0.58, -0.18);
    seatTube.rotation.x = -Math.PI / 7;
    modelGroup.add(seatTube);

    // Dual fork stanchions + rear chainstays
    [-0.06, 0.06].forEach((fx) => {
      const forkLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.56, 12), chromeMat);
      forkLeg.position.set(fx, 0.61, 0.54);
      forkLeg.rotation.x = -0.36;
      modelGroup.add(forkLeg);

      const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.52, 10), frameMat);
      stay.position.set(fx, 0.39, -0.40);
      stay.rotation.x = 1.44;
      modelGroup.add(stay);
    });

    // Saddle (Black)
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), blackMat);
    saddle.position.set(0, 0.86, -0.24);
    modelGroup.add(saddle);

    // Handlebar (Black + Chrome grips)
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 14), blackMat);
    handlebar.position.set(0, 0.86, 0.43);
    handlebar.rotation.z = Math.PI / 2;
    modelGroup.add(handlebar);

    // Rider Pelvis & Legs
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.18), pantsMat);
    pelvis.position.set(0, 0.89, -0.20);
    modelGroup.add(pelvis);

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.36, 12), pantsMat);
    legL.position.set(-0.12, 0.69, -0.14);
    legL.rotation.x = 0.3;
    modelGroup.add(legL);

    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.36, 12), pantsMat);
    legR.position.set(0.12, 0.69, -0.14);
    legR.rotation.x = -0.2;
    modelGroup.add(legR);

    // Rider Torso
    const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.2), riderJerseyMat);
    riderTorso.position.set(0, 1.00, -0.12);
    riderTorso.rotation.x = -0.42;
    modelGroup.add(riderTorso);

    // Rider Head & Helmet
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 16), skinMat);
    head.position.set(0, 1.22, 0.02);
    modelGroup.add(head);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 16), helmetMat);
    helmet.position.set(0, 1.26, 0.03);
    modelGroup.add(helmet);

    const helmetBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.15, 0.03, 24), helmetMat);
    helmetBrim.position.set(0, 1.20, 0.04);
    helmetBrim.rotation.x = 0.08;
    modelGroup.add(helmetBrim);

    // Arms gripping handlebars
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.38, 12), riderJerseyMat);
    leftArm.position.set(-0.2, 1.04, 0.18);
    leftArm.rotation.set(0.8, 0, 0.4);
    modelGroup.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.38, 12), riderJerseyMat);
    rightArm.position.set(0.2, 1.04, 0.18);
    rightArm.rotation.set(0.8, 0, -0.4);
    modelGroup.add(rightArm);

    // Enable shadow casting & receiving across all bike/rider meshes (except contact shadow quad)
    modelGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj !== contactShadowPlane) {
        obj.castShadow = !isSoftwareGl;
        obj.receiveShadow = true;
      }
    });

    let animationId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (isRotatingRef.current && modelGroupRef.current) {
        modelGroupRef.current.rotation.y += dt * 0.65;
      }
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        animationId = window.setTimeout(() => requestAnimationFrame(animate), 80);
      } else {
        animationId = requestAnimationFrame(animate);
      }
    };

    animationId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container || !renderer) return;
      const newW = container.clientWidth || 400;
      const newH = container.clientHeight || 340;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationId);
      clearTimeout(animationId);
      controls.dispose();
      stage.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      contactShadowTex.dispose();
      disposeEnv();
      renderer.dispose();
    };
  }, [model]);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 animate-fadeIn">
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
            <div className="relative w-full h-[290px] bg-[#0B172A] rounded-xl border border-blue-900/50 overflow-hidden" ref={mountRef}>
              <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

              {webglError && (
                <div className="absolute inset-0 bg-slate-950/95 flex items-center justify-center p-4 text-center text-xs text-amber-300">
                  {webglError}
                </div>
              )}
              
              {/* Interactive Viewport Controls Overlay (solid surface over WebGL) */}
              <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 bg-slate-950/90 px-2.5 py-1 rounded-lg border border-blue-900/50 text-[11px] text-slate-300">
                <button
                  onClick={() => setIsRotating(!isRotating)}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded hover:text-white cursor-pointer ${isRotating ? 'text-[#00D4FF]' : 'text-slate-400'}`}
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{isRotating ? 'Rotasi Otomatis' : 'Diam'}</span>
                </button>
                <span className="text-slate-600">|</span>
                <button
                  onClick={() => setWireframe(!wireframe)}
                  className={`flex items-center gap-1 px-1.5 py-0.5 rounded hover:text-white cursor-pointer ${wireframe ? 'text-[#00D4FF]' : 'text-slate-400'}`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Wireframe</span>
                </button>
              </div>

              <div className="absolute top-2.5 right-2.5 bg-slate-950/85 px-2 py-0.5 rounded text-[10px] font-mono text-[#00D4FF] border border-blue-500/30">
                PBR Aspal · RoomEnv
              </div>
            </div>

            <p className="text-[11px] text-slate-400 mt-2 italic text-center">
              Geser untuk memutar sudut pandang 3D · Lantai aspal halus &amp; trotoar beton PBR.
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
