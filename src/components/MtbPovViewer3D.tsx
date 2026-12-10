import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { TerrainPreset, TelemetryData, ViewMode, StuntType, CombatAction, RivalRacerData, WeatherCondition, SoundscapeConfig } from '../types';
import { soundSynth } from '../utils/audioSynthesizer';
import { spatialSoundManager } from '../utils/spatialSoundManager';
import {
  applyRoomEnvironmentIBL,
  createAsphaltRoadPbrMaps,
  createRadialContactShadowTexture,
  createUrbanConcretePbrMaps,
  detectSoftwareWebGL,
} from '../utils/pbrFloorAndRender';
import { 
  Play, Pause, Volume2, VolumeX, Eye, Glasses, Mountain, 
  RotateCcw, Zap, Compass, TreePine, Flag, 
  ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Sun, Sparkles, Activity,
  User, Flame, Swords, ShieldAlert, Award, Trophy, Target, Droplets, Building2,
  CloudRain, CloudFog, CloudLightning, Wind, Sliders, MapPin, Maximize2, Minimize2, Navigation,
  Gamepad2, Smartphone
} from 'lucide-react';

interface MtbPovViewer3DProps {
  terrain: TerrainPreset;
  onTelemetryUpdate?: (data: TelemetryData) => void;
  speedMultiplier?: number;
  showContourOverlay?: boolean;
  activePlayerModelName?: string;
  activeNpcModelName?: string;
  onOpenAdminPanel?: () => void;
  initialWeather?: WeatherCondition;
  onWeatherChange?: (weather: WeatherCondition) => void;
  onSaveDominationScore?: (stats: {
    score: number;
    position: number;
    stuntsCount: number;
    knockoutsCount: number;
    topSpeedKmh: number;
    finishTimeSec: number;
  }) => void;
}

// Pre-allocated static scratch objects for zero-allocation 60 FPS render loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _orthoUp = new THREE.Vector3();
const _tempMat = new THREE.Matrix4();
const _tempPos = new THREE.Vector3();
const _tempQuat = new THREE.Quaternion();
const _tempBankQuat = new THREE.Quaternion();
const _tempPitchQuat = new THREE.Quaternion();
const _tempScale = new THREE.Vector3();
const _tempEuler = new THREE.Euler();
const _localX = new THREE.Vector3(1, 0, 0);
const _localY = new THREE.Vector3(0, 1, 0);
const _tempYawQuat = new THREE.Quaternion();

// Downhill Domination AI Rivals Roster (Lined up on the Starting Grid at progress = 0.02)
const INITIAL_RIVALS: RivalRacerData[] = [
  { id: 'rival-1', name: 'COSMO', riderTitle: 'Aggressive Rammer', bikeColor: 0xdc2626, jerseyColor: 0xb91c1c, helmetColor: 0xe2e8f0, pantsColor: 0x1e293b, progress: 0.023, speedKmh: 77, laneOffset: -1.2, isKnockedDown: false, knockdownTimer: 0, wipeoutRoll: 0, aggression: 0.8 },
  { id: 'rival-2', name: 'KALOLO', riderTitle: 'Heavy Brawler', bikeColor: 0x581c87, jerseyColor: 0x7c3aed, helmetColor: 0xfacc15, pantsColor: 0x0f172a, progress: 0.019, speedKmh: 74, laneOffset: 1.3, isKnockedDown: false, knockdownTimer: 0, wipeoutRoll: 0, aggression: 0.9 },
  { id: 'rival-3', name: 'MAI', riderTitle: 'Speed Technician', bikeColor: 0x0e7490, jerseyColor: 0x06b6d4, helmetColor: 0xffffff, pantsColor: 0x164e63, progress: 0.024, speedKmh: 80, laneOffset: 0.6, isKnockedDown: false, knockdownTimer: 0, wipeoutRoll: 0, aggression: 0.5 },
  { id: 'rival-4', name: 'TARA', riderTitle: 'Freestyle Queen', bikeColor: 0xc2410c, jerseyColor: 0xf59e0b, helmetColor: 0x1e293b, pantsColor: 0x78350f, progress: 0.018, speedKmh: 73, laneOffset: -0.8, isKnockedDown: false, knockdownTimer: 0, wipeoutRoll: 0, aggression: 0.6 },
  { id: 'rival-5', name: 'T-BAG', riderTitle: 'Wild Card', bikeColor: 0x365314, jerseyColor: 0x84cc16, helmetColor: 0x15803d, pantsColor: 0x14532d, progress: 0.021, speedKmh: 78, laneOffset: 1.5, isKnockedDown: false, knockdownTimer: 0, wipeoutRoll: 0, aggression: 0.85 },
];

// Telemetry-driven Rock Garden Sectors along the 6,000m descent track
export const ROCK_GARDEN_SECTORS = [
  { start: 0.12, end: 0.22, name: '🪨 ROCK GARDEN 1: ALPINE SCREE CHUTE', roughnessBoost: 2.7 },
  { start: 0.36, end: 0.46, name: '🪨 ROCK GARDEN 2: BOULDER FIELDS PASS', roughnessBoost: 3.2 },
  { start: 0.58, end: 0.68, name: '🪨 ROCK GARDEN 3: COBBLESTONE VIADUCT', roughnessBoost: 2.5 },
  { start: 0.77, end: 0.83, name: '🪨 ROCK GARDEN 4: QUARRY ROCK SLAB RIDGE', roughnessBoost: 2.9 },
];

// Checkpoints along the 6,000m descent track for Real-time Minimap & HUD
export interface CourseCheckpoint {
  id: string;
  name: string;
  shortName: string;
  progress: number;
  nominalDistM: number;
  color: string;
}

export const COURSE_CHECKPOINTS: CourseCheckpoint[] = [
  { id: 'start', name: 'START: SUMMIT SKYLINE', shortName: 'START', progress: 0.023, nominalDistM: 0, color: '#22c55e' },
  { id: 'cp1', name: 'CP 1: KICKER RAMP 1 & VIADUCT', shortName: 'CP 1 (1.000m)', progress: 0.16, nominalDistM: 1000, color: '#38bdf8' },
  { id: 'cp2', name: 'CP 2: NITRO SPEED TRAP', shortName: 'CP 2 (2.200m)', progress: 0.35, nominalDistM: 2200, color: '#f59e0b' },
  { id: 'cp3', name: 'CP 3: MIDTOWN BOULEVARD', shortName: 'CP 3 (3.400m)', progress: 0.55, nominalDistM: 3400, color: '#a855f7' },
  { id: 'cp4', name: 'CP 4: METROPOLIS BRIDGE', shortName: 'CP 4 (4.600m)', progress: 0.75, nominalDistM: 4600, color: '#ec4899' },
  { id: 'finish', name: 'FINISH: PODIUM ARENA 6.000M', shortName: 'FINISH 6.000m', progress: 0.94, nominalDistM: 6000, color: '#eab308' },
];

// Function to render Real-time High-FPS Minimap on 2D Canvas
function drawRealtimeMinimap(
  canvas: HTMLCanvasElement,
  track: THREE.CatmullRomCurve3,
  playerProgress: number,
  playerLane: number,
  rivals: RivalRacerData[],
  currentTime: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;

  ctx.clearRect(0, 0, width, height);

  // Dark sci-fi radar mesh background
  ctx.fillStyle = '#090e17';
  ctx.fillRect(0, 0, width, height);

  // Subtle radar grid
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.40)';
  ctx.lineWidth = 1;
  for (let x = 30; x < width; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 30; y < height; y += 45) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Minimap dimensions & padding
  const padX = 40;
  const padY = 32;
  const mapW = width - padX * 2;
  const mapH = height - padY * 2;

  // Map 3D spline position to 2D canvas coordinates
  const getCanvasCoords = (prog: number, laneOffset: number = 0) => {
    const clampedP = Math.max(0, Math.min(1, prog));
    const pt = track.getPointAt(clampedP);
    const xRatio = Math.max(-1.0, Math.min(1.0, pt.x / 140));
    const cx = padX + mapW * 0.5 + xRatio * (mapW * 0.44) + (laneOffset / 3.4) * 6;
    const cy = padY + clampedP * mapH;
    return { x: cx, y: cy };
  };

  const totalSamples = 80;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Draw Course Track Bed Underlay (Dark Wide Roadbed)
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.90)';
  ctx.beginPath();
  for (let i = 0; i <= totalSamples; i++) {
    const p = i / totalSamples;
    const pt = getCanvasCoords(p);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // 2. Draw Upcoming Road Path (Slate grey)
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#334155';
  ctx.beginPath();
  for (let i = 0; i <= totalSamples; i++) {
    const p = i / totalSamples;
    const pt = getCanvasCoords(p);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();

  // 3. Draw Completed Trail Traveled by Player (Neon Cyan Glowing Trail)
  if (playerProgress > 0.01) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#06b6d4';
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    const playerSteps = Math.ceil(playerProgress * totalSamples);
    for (let i = 0; i <= playerSteps; i++) {
      const p = Math.min(playerProgress, i / totalSamples);
      const pt = getCanvasCoords(p);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // 4. Draw Checkpoint Waypoint Pins Along the Course
  COURSE_CHECKPOINTS.forEach((cp, idx) => {
    const pos = getCanvasCoords(cp.progress);
    const isPassed = playerProgress >= cp.progress;
    const isFinish = idx === COURSE_CHECKPOINTS.length - 1;
    const isStart = idx === 0;

    // Checkpoint outer pin circle
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, isFinish ? 9 : 7, 0, Math.PI * 2);
    if (isPassed) {
      ctx.fillStyle = '#22c55e';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = isFinish ? '#f59e0b' : '#0f172a';
      ctx.fill();
      ctx.strokeStyle = isFinish ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Inner icon/number
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isFinish) {
      ctx.fillStyle = '#0f172a';
      ctx.fillText('🏁', pos.x, pos.y);
    } else if (isStart) {
      ctx.fillStyle = isPassed ? '#ffffff' : '#22c55e';
      ctx.fillText('S', pos.x, pos.y);
    } else {
      ctx.fillStyle = isPassed ? '#ffffff' : '#38bdf8';
      ctx.fillText(`${idx}`, pos.x, pos.y);
    }

    // Checkpoint label text on left/right side
    const labelX = pos.x > width * 0.5 ? pos.x - 14 : pos.x + 14;
    ctx.textAlign = pos.x > width * 0.5 ? 'right' : 'left';
    ctx.font = 'bold 8px system-ui, sans-serif';
    ctx.fillStyle = isPassed ? '#86efac' : isFinish ? '#fde047' : '#94a3b8';
    ctx.fillText(cp.shortName, labelX, pos.y);
  });

  // 5. Draw 5 AI Rivals Markers
  rivals.forEach((rival) => {
    const rPos = getCanvasCoords(rival.progress, rival.laneOffset);
    ctx.beginPath();
    ctx.arc(rPos.x, rPos.y, 4.5, 0, Math.PI * 2);
    const hexColor = '#' + rival.bikeColor.toString(16).padStart(6, '0');
    ctx.fillStyle = hexColor;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (rival.isKnockedDown) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rPos.x - 3, rPos.y - 3);
      ctx.lineTo(rPos.x + 3, rPos.y + 3);
      ctx.moveTo(rPos.x + 3, rPos.y - 3);
      ctx.lineTo(rPos.x - 3, rPos.y + 3);
      ctx.stroke();
    }
  });

  // 6. Draw Player Marker (Pulsing Amber Radar Blip)
  const pPos = getCanvasCoords(playerProgress, playerLane);

  // Radar ping expanding halo
  const pingR = 7 + (Math.sin(currentTime * 0.008) * 0.5 + 0.5) * 11;
  ctx.beginPath();
  ctx.arc(pPos.x, pPos.y, pingR, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(245, 158, 11, ${(1 - (pingR - 7) / 11).toFixed(2)})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Solid golden player core
  ctx.beginPath();
  ctx.arc(pPos.x, pPos.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.shadowColor = '#f59e0b';
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // White center pip
  ctx.beginPath();
  ctx.arc(pPos.x, pPos.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // "YOU" Label Badge
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 8px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU', pPos.x, pPos.y - 10);
}

// Mathematical modern city terraced terrain elevation function
function getTerrainElevation(vx: number, vz: number, track: THREE.CatmullRomCurve3): number {
  const tZ = Math.max(0, Math.min(1, (350 - vz) / 3700));
  const ptOnTrack = track.getPointAt(tZ);
  const baseElevation = ptOnTrack.y;

  // Modern city terracing: stepped hillside urban plateaus for building foundations
  const stepHeight = 22.0;
  const rawTier = Math.floor(baseElevation / stepHeight) * stepHeight;
  const tierProgress = (baseElevation % stepHeight) / stepHeight;
  const smoothTier = THREE.MathUtils.smoothstep(tierProgress, 0.2, 0.8);
  const steppedPlateau = rawTier + smoothTier * stepHeight;

  // Subtle architectural contours across city blocks
  const blockGridX = Math.floor(vx / 60) * 60;
  const blockGridZ = Math.floor(vz / 60) * 60;
  const blockPlateau = Math.sin(blockGridX * 0.008 + blockGridZ * 0.006) * 12.0;

  // Gentle urban foothills fading smoothly in the downtown finish plaza (tZ >= 0.80)
  const downtownDamp = 1 - THREE.MathUtils.smoothstep(tZ, 0.78, 0.88);
  const urbanTerrainHeight = THREE.MathUtils.lerp(baseElevation, steppedPlateau + blockPlateau, 0.40) * downtownDamp + baseElevation * (1 - downtownDamp);

  let height = urbanTerrainHeight;

  // Depress terrain cleanly beneath the 6-vertex solid road+curb ribbon (<= 5.8m) so terrain never pierces asphalt,
  // then blend smoothly across the surrounding urban concrete sidewalk/plaza corridor (5.8m .. 34m).
  const distToTrack = Math.hypot(vx - ptOnTrack.x, vz - ptOnTrack.z);
  const corridorInner = 5.6;
  const corridorOuter = 34.0;
  if (distToTrack <= corridorInner) {
    height = ptOnTrack.y - 0.36;
  } else if (distToTrack < corridorOuter) {
    const factor = (distToTrack - corridorInner) / (corridorOuter - corridorInner);
    const smoothFactor = factor * factor * (3 - 2 * factor);
    const edgeShoulderY = ptOnTrack.y - 0.04;
    height = edgeShoulderY * (1 - smoothFactor) + height * smoothFactor;
  }

  return height;
}

export const MtbPovViewer3D: React.FC<MtbPovViewer3DProps> = ({
  terrain,
  onTelemetryUpdate,
  speedMultiplier = 1.0,
  showContourOverlay = false,
  activePlayerModelName = 'player_downhill_redbull_pro.lgb',
  activeNpcModelName = 'npc_scree_rival_chaser.lgb',
  onOpenAdminPanel,
  onSaveDominationScore,
  initialWeather = 'sunny',
  onWeatherChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // States
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [audioVolume, setAudioVolume] = useState<number>(85);
  const [showAudioHud, setShowAudioHud] = useState<boolean>(false);
  const [soundscapeConfig, setSoundscapeConfig] = useState<SoundscapeConfig>(() => spatialSoundManager.getSoundscapeConfig());
  const [audioTelemetry, setAudioTelemetry] = useState({
    windIntensity: 45,
    rainIntensity: 0,
    isThunderActive: false,
  });

  // Keep audio telemetry and soundscape in sync
  useEffect(() => {
    const unsub = spatialSoundManager.subscribeState((st) => {
      setSoundscapeConfig(st.soundscapeConfig);
      setIsMuted(st.isMuted);
      setAudioVolume(Math.round(st.masterVolume * 100));
    });
    return () => unsub();
  }, []);
  const [viewMode, setViewMode] = useState<ViewMode>('pov-cinematic');
  const [weather, setWeather] = useState<WeatherCondition>(initialWeather);
  const [lightningFlashVisible, setLightningFlashVisible] = useState<boolean>(false);
  const isSunnySky = weather === 'sunny';
  const [wireframeContour, setWireframeContour] = useState<boolean>(showContourOverlay);
  const [currentSpeed, setCurrentSpeed] = useState<number>(76);
  const [currentAltitude, setCurrentAltitude] = useState<number>(1527);
  const [currentGForce, setCurrentGForce] = useState<number>(1.36);
  const [currentFps, setCurrentFps] = useState<number>(60);
  const [currentBiome, setCurrentBiome] = useState<string>('🏙️ METROPOLIS SKYSCRAPER SUMMIT');
  const [isBrakingState, setIsBrakingState] = useState<boolean>(false);
  const [isJumpingState, setIsJumpingState] = useState<boolean>(false);
  const [isCrashedState, setIsCrashedState] = useState<boolean>(false);
  const [hasFinishedState, setHasFinishedState] = useState<boolean>(false);

  // Downhill Domination Gameplay States
  const [dominationScore, setDominationScore] = useState<number>(0);
  const [adrenaline, setAdrenaline] = useState<number>(45); // 0 - 100
  const [isBoosting, setIsBoosting] = useState<boolean>(false);
  const [activeStunt, setActiveStunt] = useState<StuntType>('none');
  const [activeCombat, setActiveCombat] = useState<CombatAction>('none');
  const [comboMultiplier, setComboMultiplier] = useState<number>(1);
  const [stuntsLandedCount, setStuntsLandedCount] = useState<number>(0);
  const [rivalsKnockedCount, setRivalsKnockedCount] = useState<number>(0);
  const [playerRank, setPlayerRank] = useState<number>(3);
  const [topSpeedAchieved, setTopSpeedAchieved] = useState<number>(76);
  const [raceElapsedSeconds, setRaceElapsedSeconds] = useState<number>(0);
  const [showScoreModal, setShowScoreModal] = useState<boolean>(false);
  const [hasSavedScore, setHasSavedScore] = useState<boolean>(false);

  // Fullscreen Mode & Mobile Virtual Controller States
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(true);
  const [activeTouchControl, setActiveTouchControl] = useState<string | null>(null);

  const steerIntervalRef = useRef<number | null>(null);
  const gasIntervalRef = useRef<number | null>(null);

  // AR Spatial Passthrough Camera State & Video Stream
  const arVideoRef = useRef<HTMLVideoElement | null>(null);
  const [arCameraActive, setArCameraActive] = useState<boolean>(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    if (viewMode === 'ar-passthrough') {
      if (rendererRef.current) {
        rendererRef.current.setClearColor(0x000000, 0);
      }
      if (skyDomeRef.current) {
        skyDomeRef.current.visible = false;
      }
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices
          .getUserMedia({ video: { facingMode: 'environment' } })
          .then((s) => {
            stream = s;
            if (arVideoRef.current) {
              arVideoRef.current.srcObject = s;
              arVideoRef.current.play().catch(() => {});
            }
            setArCameraActive(true);
          })
          .catch((err) => {
            console.warn('AR camera stream note:', err);
            setArCameraActive(false);
          });
      }
    } else {
      if (rendererRef.current) {
        rendererRef.current.setClearColor(terrain.fogColor, 1);
      }
      if (skyDomeRef.current) {
        skyDomeRef.current.visible = true;
      }
      setArCameraActive(false);
    }
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [viewMode, terrain.fogColor]);

  // Fullscreen Toggle - "mulai game nya saat full screen layar"
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        if (containerRef.current) {
          if (containerRef.current.requestFullscreen) {
            await containerRef.current.requestFullscreen();
          } else if ((containerRef.current as any).webkitRequestFullscreen) {
            await (containerRef.current as any).webkitRequestFullscreen();
          }
        }
        setIsFullscreen(true);
        // "Mulai game nya saat full screen layar": Auto start/unpause & start audio!
        setIsPlaying(true);
        spatialSoundManager.initContext();
        spatialSoundManager.start();
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
        setIsFullscreen(false);
      }
    } catch (e) {
      console.warn('Native requestFullscreen failed or blocked by iframe, applying simulated fullscreen overlay:', e);
      setIsFullscreen((prev) => {
        const next = !prev;
        if (next) {
          setIsPlaying(true);
          spatialSoundManager.initContext();
          spatialSoundManager.start();
        }
        return next;
      });
    }
  }, []);

  // Listen to browser fullscreen changes and resize Three.js renderer
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = Boolean(document.fullscreenElement);
      setIsFullscreen(isFull);
      if (isFull) {
        setIsPlaying(true);
      }
      setTimeout(() => {
        if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
      }, 80);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Touch Steer Handlers for smooth continuous mobile thumb control
  const startSteerLeft = () => {
    setActiveTouchControl('steer-left');
    if (steerIntervalRef.current) clearInterval(steerIntervalRef.current);
    const step = () => {
      const sim = simStateRef.current;
      if (sim.isCrashed) return;
      sim.targetLean = Math.max(sim.targetLean - 0.08, -0.42);
      sim.laneOffset = Math.max(sim.laneOffset - 0.09, -2.4);
    };
    step();
    steerIntervalRef.current = window.setInterval(step, 25);
  };

  const startSteerRight = () => {
    setActiveTouchControl('steer-right');
    if (steerIntervalRef.current) clearInterval(steerIntervalRef.current);
    const step = () => {
      const sim = simStateRef.current;
      if (sim.isCrashed) return;
      sim.targetLean = Math.min(sim.targetLean + 0.08, 0.42);
      sim.laneOffset = Math.min(sim.laneOffset + 0.09, 2.4);
    };
    step();
    steerIntervalRef.current = window.setInterval(step, 25);
  };

  const stopSteer = () => {
    setActiveTouchControl(null);
    if (steerIntervalRef.current) {
      clearInterval(steerIntervalRef.current);
      steerIntervalRef.current = null;
    }
    const sim = simStateRef.current;
    sim.targetLean = 0;
  };

  // Touch Gas & Brake Handlers
  const startGas = () => {
    setActiveTouchControl('gas');
    if (gasIntervalRef.current) clearInterval(gasIntervalRef.current);
    const step = () => {
      const sim = simStateRef.current;
      sim.targetSpeed = Math.min(sim.targetSpeed + 2.5, 98);
    };
    step();
    gasIntervalRef.current = window.setInterval(step, 40);
  };

  const stopGas = () => {
    setActiveTouchControl(null);
    if (gasIntervalRef.current) {
      clearInterval(gasIntervalRef.current);
      gasIntervalRef.current = null;
    }
  };

  const startBrake = () => {
    setActiveTouchControl('brake');
    const sim = simStateRef.current;
    sim.targetSpeed = Math.max(sim.targetSpeed - 8, 20);
    sim.isBraking = true;
    setIsBrakingState(true);
    soundSynth.playBrakeSqueal();
  };

  const stopBrake = () => {
    setActiveTouchControl(null);
    const sim = simStateRef.current;
    sim.isBraking = false;
    setIsBrakingState(false);
  };

  // Real-time Course Radar Minimap State & Canvas Ref
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isMinimapExpanded, setIsMinimapExpanded] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [checkpointHud, setCheckpointHud] = useState({
    name: 'START: SUMMIT SKYLINE',
    shortName: 'CP 1 (1.000m)',
    distRemainingM: 1000,
    percent: 0,
  });

  // Arcade Floating Callout Announcement
  const [arcadeBanner, setArcadeBanner] = useState<{
    id: number;
    title: string;
    subtext: string;
    score: number;
    color: string;
  } | null>(null);

  // Rivals runtime state
  const rivalsStateRef = useRef<RivalRacerData[]>(JSON.parse(JSON.stringify(INITIAL_RIVALS)));

  // Simulation & physics state ref
  const simStateRef = useRef({
    progress: 0.02,
    laneOffset: 0.0,
    baseSpeed: 76,
    targetSpeed: 76,
    leanAngle: -0.16,
    targetLean: 0,
    pitchAngle: 0,
    rampPitch: 0,
    wheelAngle: 0,
    suspensionOffset: 0,
    jumpAirTime: 0,
    totalAirTime: 1.6,
    jumpStartLipHeight: 0,
    verticalVelocity: 0,
    isAirborne: false,
    isBraking: false,
    isBoosting: false,
    stuntType: 'none' as StuntType,
    stuntProgress: 0,
    combatAction: 'none' as CombatAction,
    combatTimer: 0,
    distanceTraveled: 0,
    altitude: 1527,
    gForce: 1.36,
    adrenaline: 45,
    dominationScore: 0,
    combo: 1,
    comboTimer: 0,
    stuntsCount: 0,
    knockoutsCount: 0,
    topSpeed: 76,
    startTime: performance.now(),
    hasStartedRace: false,
    hasCrossedFinish: false,
    camSmoothPos: new THREE.Vector3(),
    camSmoothLook: new THREE.Vector3(),
    chaseSmoothPos: new THREE.Vector3(),
    chaseSmoothLook: new THREE.Vector3(),
    camInitialised: false,
    lastTime: performance.now(),
    frameCount: 0,
    lastFpsUpdate: performance.now(),
    bottleActive: false,
    bottleProgress: 0,
    bottleTargetId: null as string | null,
    bottlePosition: new THREE.Vector3(),
    isCrashed: false,
    crashTimer: 0,
    crashDuration: 2.1,
    crashSide: 1,
    crashInvulnTimer: 0,
  });

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const leftEyeCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rightEyeCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const aerialCameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  
  // Bike and Rider Sub-mesh References
  const bikeRootGroupRef = useRef<THREE.Group | null>(null);
  const frontWheelRef = useRef<THREE.Group | null>(null);
  const rearWheelRef = useRef<THREE.Group | null>(null);
  const riderTorsoRef = useRef<THREE.Group | null>(null);
  const riderCockpitRef = useRef<THREE.Group | null>(null);
  const riderLegLRef = useRef<THREE.Group | null>(null);
  const riderLegRRef = useRef<THREE.Group | null>(null);
  const riderArmLRef = useRef<THREE.Group | null>(null);
  const riderArmRRef = useRef<THREE.Group | null>(null);
  const frameGroupRef = useRef<THREE.Group | null>(null);

  // Nitro Thruster Particles Group
  const nitroParticlesRef = useRef<THREE.Points | null>(null);
  // Finish Line Confetti Particles Group
  const finishConfettiRef = useRef<THREE.Points | null>(null);
  // Flying Water Bottle Projectile Mesh
  const waterBottleMeshRef = useRef<THREE.Group | null>(null);
  // Rock Crash Debris Particles & Track Rock Colliders
  const crashDustParticlesRef = useRef<THREE.Points | null>(null);
  const crashDustVelRef = useRef<Float32Array | null>(null);
  const rockCollidersRef = useRef<{ progress: number; laneOffset: number; radius: number }[]>([]);

  // Rivals & Contact Shadow 3D Meshes
  const rivalGroupsRef = useRef<{ [id: string]: { group: THREE.Group; frontWheel: THREE.Group; rearWheel: THREE.Group; torso: THREE.Group; contactShadow: THREE.Mesh } }>({});
  const playerContactShadowRef = useRef<THREE.Mesh | null>(null);

  const terrainMeshRef = useRef<THREE.Mesh | null>(null);
  const contourLinesRef = useRef<THREE.LineSegments | null>(null);
  const trackCurveRef = useRef<THREE.CatmullRomCurve3 | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.HemisphereLight | null>(null);
  const skyDomeRef = useRef<THREE.Mesh | null>(null);
  const sunDiscRef = useRef<THREE.Mesh | null>(null);

  // Weather & Atmosphere References
  const weatherRef = useRef<WeatherCondition>(initialWeather);
  const lightningLightRef = useRef<THREE.PointLight | null>(null);
  const lightningTimerRef = useRef<number>(3.5);
  const lightningFlashDurationRef = useRef<number>(0);
  const lightningFlashActiveRef = useRef<boolean>(false);
  const rainParticlesRef = useRef<THREE.Points | null>(null);
  const rainVelocitiesRef = useRef<Float32Array | null>(null);
  const trailMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  // Trigger floating arcade callout banner
  const triggerArcadeBanner = useCallback((title: string, subtext: string, score: number, color: string = '#f59e0b') => {
    setArcadeBanner({
      id: Date.now(),
      title,
      subtext,
      score,
      color,
    });
    setTimeout(() => {
      setArcadeBanner(prev => (prev && Date.now() - prev.id > 2200 ? null : prev));
    }, 2400);
  }, []);

  // Generate 6,000m Mega Descent Smooth Highway Track Spline
  const generateTrackSpline = useCallback(() => {
    const points: THREE.Vector3[] = [];
    const totalWaypoints = 140; // High resolution for silky smooth curves
    
    for (let i = 0; i <= totalWaypoints; i++) {
      const t = i / totalWaypoints;
      const z = 350 - t * 3700; // 4,050 meter total horizontal span
      
      // 1. ELEVATION PROFILE:
      // Steep summit descent (560m) transitioning smoothly into a gentle stadium valley (24m)
      const baseElevation = 24 + Math.pow(1 - t, 1.42) * 536;
      // Gentle natural mountain ridges that smoothly fade out as approaching the finish straightaway
      const ridgeDamp = 1 - THREE.MathUtils.smoothstep(t, 0.78, 0.88);
      const undulatingRidges = (Math.sin(t * 18.0) * 3.5 + Math.cos(t * 32.0) * 1.8) * ridgeDamp;
      const y = baseElevation + undulatingRidges;

      // 2. LATERAL SWEEPING BERMS & STRAIGHTAWAYS:
      // Mountain curves smoothly damp to 0 as entering the final sprint straightaway (t = 0.82 to 0.88)
      const curveDamp = 1 - THREE.MathUtils.smoothstep(t, 0.82, 0.88);
      // Downhill Domination signature sweeping curves through mountain, forest & canyon
      const sweepingCurves = Math.sin(t * 13.5) * 88 + Math.cos(t * 6.8) * 62 + Math.sin(t * 2.4) * 38;
      const x = sweepingCurves * curveDamp;

      points.push(new THREE.Vector3(x, y, z));
    }
    return new THREE.CatmullRomCurve3(points);
  }, []);

  // Helper to create procedural sky texture with modern city skyline for any weather condition
  const createSkyTexture = (targetWeather: WeatherCondition) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (targetWeather === 'sunny') {
      grad.addColorStop(0.0, '#0284c7');
      grad.addColorStop(0.25, '#0ea5e9');
      grad.addColorStop(0.55, '#38bdf8');
      grad.addColorStop(0.80, '#bae6fd');
      grad.addColorStop(1.0, '#f0f9ff');
    } else if (targetWeather === 'rain') {
      grad.addColorStop(0.0, '#1e293b');
      grad.addColorStop(0.30, '#334155');
      grad.addColorStop(0.65, '#475569');
      grad.addColorStop(0.85, '#64748b');
      grad.addColorStop(1.0, '#94a3b8');
    } else if (targetWeather === 'night-fog') {
      grad.addColorStop(0.0, '#020617');
      grad.addColorStop(0.35, '#090e17');
      grad.addColorStop(0.70, '#0f172a');
      grad.addColorStop(1.0, '#1e293b');
    } else {
      // Thunderstorm: turbulent bruised clouds
      grad.addColorStop(0.0, '#02040a');
      grad.addColorStop(0.30, '#090d16');
      grad.addColorStop(0.60, '#111827');
      grad.addColorStop(0.85, '#1e1b4b');
      grad.addColorStop(1.0, '#0f172a');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Glowing Moon in Night Fog sky
    if (targetWeather === 'night-fog') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
      ctx.beginPath();
      ctx.arc(380, 110, 24, 0, Math.PI * 2);
      ctx.fill();
      // Subtle moonlight halo
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(380, 110, 32, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Distant Panoramic Skyscraper Skyline Silhouette on Horizon (y = 440 to 512)
    const isNight = targetWeather === 'night-fog' || targetWeather === 'thunderstorm';
    const skyCol = targetWeather === 'sunny' ? '#94a3b8' : targetWeather === 'rain' ? '#334155' : '#090d16';

    for (let x = 0; x < 512; x += 14) {
      const bldH = 22 + Math.abs(Math.sin(x * 0.12) * 48) + Math.abs(Math.cos(x * 0.05) * 28);
      const bldW = 10 + (x % 3) * 4;
      const bldY = 512 - bldH;
      ctx.fillStyle = skyCol;
      ctx.fillRect(x, bldY, bldW, bldH);

      // Skyscraper Spire
      if (x % 5 === 0) {
        ctx.fillStyle = skyCol;
        ctx.fillRect(x + bldW * 0.5 - 1, bldY - 14, 2, 14);
        ctx.fillStyle = '#ef4444'; // Red beacon
        ctx.fillRect(x + bldW * 0.5 - 1, bldY - 15, 2, 2);
      }

      // Small glowing skyline windows
      for (let wy = bldY + 6; wy < 508; wy += 8) {
        for (let wx = x + 2; wx < x + bldW - 2; wx += 4) {
          if ((wx + wy) % 3 === 0) {
            if (targetWeather === 'sunny') {
              ctx.fillStyle = '#f8fafc';
            } else if (targetWeather === 'rain') {
              ctx.fillStyle = '#7dd3fc';
            } else if (targetWeather === 'night-fog') {
              const tone = (wx + wy) % 4;
              ctx.fillStyle = tone === 0 ? '#38bdf8' : tone === 1 ? '#f43f5e' : tone === 2 ? '#facc15' : '#a855f7';
            } else {
              ctx.fillStyle = (wx + wy) % 2 === 0 ? '#fbbf24' : '#38bdf8';
            }
            ctx.fillRect(wx, wy, 2, 3);
          }
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  // Real-time Weather Condition Controller
  const applyWeatherConditions = useCallback((targetWeather: WeatherCondition) => {
    weatherRef.current = targetWeather;
    setWeather(targetWeather);
    spatialSoundManager.setWeather(targetWeather);
    if (onWeatherChange) onWeatherChange(targetWeather);

    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene) return;

    // 1. Sky Dome Texture
    if (skyDomeRef.current) {
      const skyMat = skyDomeRef.current.material as THREE.MeshBasicMaterial;
      if (skyMat.map) skyMat.map.dispose();
      skyMat.map = createSkyTexture(targetWeather);
      skyMat.needsUpdate = true;
    }

    // 2. Lighting & Fog Parameters
    let skyColorHex = 0x38bdf8;
    let fogNear = 6000;
    let fogFar = 40000;
    let hemiSky = 0xdbeafe;
    let hemiGround = 0x475569;
    let hemiIntensity = 1.7;
    let sunColorHex = 0xfffaed;
    let sunIntensity = 3.2;
    let toneExp = 1.28;
    let isMoon = false;

    if (targetWeather === 'sunny') {
      skyColorHex = 0x38bdf8;
      fogNear = 6000;
      fogFar = 40000;
      hemiSky = 0xdbeafe;
      hemiGround = 0x475569;
      hemiIntensity = 1.7;
      sunColorHex = 0xfffaed;
      sunIntensity = 3.2;
      toneExp = 1.28;
    } else if (targetWeather === 'rain') {
      skyColorHex = 0x475569;
      fogNear = 1200;
      fogFar = 9500;
      hemiSky = 0x64748b;
      hemiGround = 0x334155;
      hemiIntensity = 1.25;
      sunColorHex = 0x94a3b8;
      sunIntensity = 1.2;
      toneExp = 1.05;
    } else if (targetWeather === 'night-fog') {
      skyColorHex = 0x090e17;
      fogNear = 450;
      fogFar = 4200;
      hemiSky = 0x1e293b;
      hemiGround = 0x020617;
      hemiIntensity = 0.70;
      sunColorHex = 0x38bdf8;
      sunIntensity = 0.75;
      toneExp = 0.95;
      isMoon = true;
    } else if (targetWeather === 'thunderstorm') {
      skyColorHex = 0x050811;
      fogNear = 600;
      fogFar = 5500;
      hemiSky = 0x0f172a;
      hemiGround = 0x02040a;
      hemiIntensity = 0.45;
      sunColorHex = 0x1e293b;
      sunIntensity = 0.40;
      toneExp = 0.90;
    }

    // Update Background & Fog
    scene.background = new THREE.Color(skyColorHex);
    if (scene.fog) {
      scene.fog.color.setHex(skyColorHex);
      (scene.fog as THREE.Fog).near = fogNear;
      (scene.fog as THREE.Fog).far = fogFar;
    }

    // Update Lights
    if (ambientLightRef.current) {
      ambientLightRef.current.color.setHex(hemiSky);
      ambientLightRef.current.groundColor.setHex(hemiGround);
      ambientLightRef.current.intensity = hemiIntensity;
    }

    if (sunLightRef.current) {
      sunLightRef.current.color.setHex(sunColorHex);
      sunLightRef.current.intensity = sunIntensity;
      if (isMoon) {
        sunLightRef.current.position.set(-1800, 3200, -6000);
      } else {
        sunLightRef.current.position.set(2800, 4200, -7500);
      }
    }

    if (renderer) {
      renderer.toneMappingExposure = toneExp;
    }

    // Sun / Moon Disc
    if (sunDiscRef.current) {
      const sMat = sunDiscRef.current.material as THREE.MeshBasicMaterial;
      if (targetWeather === 'night-fog') {
        sMat.color.setHex(0xe0f2fe);
        sunDiscRef.current.position.set(-1800, 3200, -6000);
        sunDiscRef.current.scale.set(0.75, 0.75, 0.75);
        sunDiscRef.current.visible = true;
      } else if (targetWeather === 'sunny') {
        sMat.color.setHex(0xffffff);
        sunDiscRef.current.position.set(2800, 4200, -7500);
        sunDiscRef.current.scale.set(1.0, 1.0, 1.0);
        sunDiscRef.current.visible = true;
      } else if (targetWeather === 'rain') {
        sMat.color.setHex(0x94a3b8);
        sunDiscRef.current.position.set(2800, 4200, -7500);
        sunDiscRef.current.scale.set(0.6, 0.6, 0.6);
        sunDiscRef.current.visible = true;
      } else {
        sunDiscRef.current.visible = false;
      }
    }

    // Wet Road Reflectivity Sheen (multiplies roughnessMap)
    if (trailMatRef.current) {
      if (targetWeather === 'rain' || targetWeather === 'thunderstorm') {
        trailMatRef.current.roughness = 0.22;
        trailMatRef.current.metalness = 0.34;
      } else {
        trailMatRef.current.roughness = 0.78;
        trailMatRef.current.metalness = 0.08;
      }
      trailMatRef.current.needsUpdate = true;
    }

    // Rain Particles Visibility
    if (rainParticlesRef.current) {
      rainParticlesRef.current.visible = (targetWeather === 'rain' || targetWeather === 'thunderstorm');
      const rMat = rainParticlesRef.current.material as THREE.PointsMaterial;
      rMat.opacity = targetWeather === 'thunderstorm' ? 0.90 : 0.70;
    }

    // Trigger Arcade Notification
    const weatherInfo: Record<WeatherCondition, { title: string; sub: string; color: string }> = {
      'sunny': { title: '☀️ CUACA CERAH SIANG', sub: 'JARAK PANDANG OPTIMAL · LANGIT BIRU METROPOLIS', color: '#f59e0b' },
      'rain': { title: '🌧️ HUJAN METROPOLIS AKTIF', sub: 'ASPAL BASAH LICIN · HATI-HATI TRAKSI RODA!', color: '#38bdf8' },
      'night-fog': { title: '🌫️ KABUT MALAM KOTA', sub: 'LAMPU NEON SKYSCRAPER MENEMBUS KABUT TEBAL', color: '#818cf8' },
      'thunderstorm': { title: '⚡ BADAI PETIR DAHSIAT!', sub: 'KILATAN PETIR ELEKTRIK & HUJAN DERAS', color: '#ec4899' },
    };
    const info = weatherInfo[targetWeather];
    triggerArcadeBanner(info.title, info.sub, 1200, info.color);
  }, [onWeatherChange, triggerArcadeBanner]);

  // Synchronize when outer simulator panel updates weather condition
  useEffect(() => {
    if (initialWeather && initialWeather !== weatherRef.current) {
      applyWeatherConditions(initialWeather);
    }
  }, [initialWeather, applyWeatherConditions]);

  // Build a 3D Rider + Mountain Bike model
  const createCompleteBikeAndRider = (isPlayer: boolean, customColors?: {
    jersey: number;
    helmet: number;
    pants: number;
    bike: number;
    numberBib?: string;
  }) => {
    const root = new THREE.Group();

    // Standard materials
    const frameBrownMat = new THREE.MeshStandardMaterial({
      color: customColors ? customColors.bike : 0x6b3710,
      roughness: 0.35,
      metalness: 0.50,
    });
    const bikeBlackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45, metalness: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.95 });
    const spokeMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.05 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.30, metalness: 0.80 });
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.20, metalness: 0.90 });

    const jerseyColor = customColors ? customColors.jersey : 0xea580c; // Vibrant Orange for player (matching reference image)
    const jerseyOrangeMat = new THREE.MeshStandardMaterial({
      color: jerseyColor,
      roughness: 0.55,
      metalness: 0.05,
    });

    const helmetColor = customColors ? customColors.helmet : 0x1d4ed8; // Cobalt Blue for player (matching reference image)
    const helmetBlueMat = new THREE.MeshStandardMaterial({
      color: helmetColor,
      roughness: 0.30,
      metalness: 0.15,
    });

    const pantsColor = customColors ? customColors.pants : 0x0284c7; // Bright Azure Blue pants (matching reference image)
    const pantsBlueMat = new THREE.MeshStandardMaterial({
      color: pantsColor,
      roughness: 0.55,
      metalness: 0.05,
    });

    const shoeBlackMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a, // Solid Matte Black Shoes (matching reference image)
      roughness: 0.70,
      metalness: 0.10,
    });

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf5c29b, // Warm peach skin tone
      roughness: 0.65,
      metalness: 0.0,
    });

    const strapBlackMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.8 });

    // Wheels (Perfect mountain bike wheels oriented straight along the frame in YZ plane)
    const buildCircularWheel = (isFront: boolean) => {
      const wheelGroup = new THREE.Group();
      const wheelRotator = new THREE.Group();
      wheelGroup.add(wheelRotator);

      // Knobby Tire (Rotated into YZ plane so it rolls straight forward along Z)
      const tireGeo = new THREE.TorusGeometry(0.36, 0.048, 16, 48);
      tireGeo.rotateY(Math.PI / 2);
      const tireMesh = new THREE.Mesh(tireGeo, tireMat);
      wheelRotator.add(tireMesh);

      // Rim (Rotated into YZ plane)
      const rimGeo = new THREE.TorusGeometry(0.315, 0.016, 16, 48);
      rimGeo.rotateY(Math.PI / 2);
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      wheelRotator.add(rimMesh);

      // Disc Brake Rotor (Left side on axle)
      const rotorGeo = new THREE.RingGeometry(0.04, 0.105, 24);
      rotorGeo.rotateY(Math.PI / 2);
      const rotorMesh = new THREE.Mesh(rotorGeo, rotorMat);
      rotorMesh.position.set(-0.045, 0, 0);
      wheelRotator.add(rotorMesh);

      // Hub (Horizontal axle across X between fork/frame dropouts)
      const hubGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.13, 16);
      hubGeo.rotateZ(Math.PI / 2);
      const hubMesh = new THREE.Mesh(hubGeo, bikeBlackMat);
      wheelRotator.add(hubMesh);

      // Rear Cassette (Right side on rear axle)
      if (!isFront) {
        const cassetteGeo = new THREE.CylinderGeometry(0.088, 0.04, 0.038, 16);
        cassetteGeo.rotateZ(Math.PI / 2);
        const cassetteMesh = new THREE.Mesh(cassetteGeo, chromeMat);
        cassetteMesh.position.set(0.045, 0, 0);
        wheelRotator.add(cassetteMesh);
      }

      // 16 True Radial Spokes in YZ Plane
      const spokeGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.31, 6);
      for (let s = 0; s < 16; s++) {
        const angle = (s / 16) * Math.PI * 2;
        const spoke = new THREE.Mesh(spokeGeo, spokeMat);
        const xOffset = s % 2 === 0 ? 0.018 : -0.018;
        spoke.position.set(xOffset * 0.5, Math.sin(angle) * 0.155, Math.cos(angle) * 0.155);
        spoke.rotation.x = -angle;
        wheelRotator.add(spoke);
      }

      return { wheelGroup, wheelRotator };
    };

    const rearW = buildCircularWheel(false);
    rearW.wheelGroup.position.set(0, 0.36, -0.55);
    root.add(rearW.wheelGroup);

    const frontW = buildCircularWheel(true);
    frontW.wheelGroup.position.set(0, 0.36, 0.55);
    root.add(frontW.wheelGroup);

    if (isPlayer) {
      rearWheelRef.current = rearW.wheelRotator;
      frontWheelRef.current = frontW.wheelRotator;
    }

    // Bike Frame (Earthy brown wood / metallic matching reference image)
    const frameGroup = new THREE.Group();
    if (isPlayer) frameGroupRef.current = frameGroup;

    // Bottom Bracket Shell
    const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 16), bikeBlackMat);
    bb.rotation.z = Math.PI / 2;
    bb.position.set(0, 0.35, -0.05);
    frameGroup.add(bb);

    // Head Tube
    const headTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 16), frameBrownMat);
    headTube.position.set(0, 0.88, 0.40);
    headTube.rotation.x = -0.42;
    frameGroup.add(headTube);

    // Front Suspension Fork (Aligns front wheel straight with headtube)
    const forkGroup = new THREE.Group();
    const forkCrown = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), bikeBlackMat);
    forkCrown.position.set(0, 0.79, 0.44);
    forkCrown.rotation.x = -0.26;
    forkGroup.add(forkCrown);

    const forkLength = Math.hypot(0.79 - 0.36, 0.44 - 0.55);
    const forkAngle = -Math.atan2(0.55 - 0.44, 0.79 - 0.36);

    const forkUpperL = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, forkLength * 0.48, 16), chromeMat);
    forkUpperL.position.set(-0.075, (0.79 + 0.58) * 0.5, (0.44 + 0.49) * 0.5);
    forkUpperL.rotation.x = forkAngle;
    forkGroup.add(forkUpperL);

    const forkLowerL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, forkLength * 0.56, 16), frameBrownMat);
    forkLowerL.position.set(-0.075, (0.58 + 0.36) * 0.5, (0.49 + 0.55) * 0.5);
    forkLowerL.rotation.x = forkAngle;
    forkGroup.add(forkLowerL);

    const forkUpperR = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, forkLength * 0.48, 16), chromeMat);
    forkUpperR.position.set(0.075, (0.79 + 0.58) * 0.5, (0.44 + 0.49) * 0.5);
    forkUpperR.rotation.x = forkAngle;
    forkGroup.add(forkUpperR);

    const forkLowerR = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, forkLength * 0.56, 16), frameBrownMat);
    forkLowerR.position.set(0.075, (0.58 + 0.36) * 0.5, (0.49 + 0.55) * 0.5);
    forkLowerR.rotation.x = forkAngle;
    forkGroup.add(forkLowerR);

    const forkArch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.04), frameBrownMat);
    forkArch.position.set(0, 0.58, 0.49);
    forkArch.rotation.x = forkAngle;
    forkGroup.add(forkArch);

    frameGroup.add(forkGroup);

    // Down Tube
    const dtLength = Math.hypot(0.88 - 0.35, 0.40 - (-0.05));
    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.040, dtLength, 16), frameBrownMat);
    downTube.position.set(0, (0.88 + 0.35) * 0.5, (0.40 + (-0.05)) * 0.5);
    downTube.rotation.x = -Math.atan2(0.40 - (-0.05), 0.88 - 0.35);
    frameGroup.add(downTube);

    // Seat Tube
    const stLength = Math.hypot(0.72 - 0.35, -0.20 - (-0.05));
    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, stLength, 16), frameBrownMat);
    seatTube.position.set(0, (0.72 + 0.35) * 0.5, (-0.20 + (-0.05)) * 0.5);
    seatTube.rotation.x = -Math.atan2(-0.20 - (-0.05), 0.72 - 0.35);
    frameGroup.add(seatTube);

    // Top Tube
    const ttLength = Math.hypot(0.88 - 0.72, 0.40 - (-0.20));
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, ttLength, 16), frameBrownMat);
    topTube.position.set(0, (0.88 + 0.72) * 0.5, (0.40 + (-0.20)) * 0.5);
    topTube.rotation.x = -Math.atan2(0.40 - (-0.20), 0.88 - 0.72);
    frameGroup.add(topTube);

    // Chainstays (Connecting BB to rear axle)
    const csLength = Math.hypot(0.36 - 0.35, -0.55 - (-0.05));
    const csAngle = -Math.atan2(-0.55 - (-0.05), 0.36 - 0.35);
    const csL = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.032, csLength), frameBrownMat);
    csL.position.set(-0.065, (0.36 + 0.35) * 0.5, (-0.55 + (-0.05)) * 0.5);
    csL.rotation.x = csAngle;
    frameGroup.add(csL);

    const csR = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.032, csLength), frameBrownMat);
    csR.position.set(0.065, (0.36 + 0.35) * 0.5, (-0.55 + (-0.05)) * 0.5);
    csR.rotation.x = csAngle;
    frameGroup.add(csR);

    // Seatstays (Connecting seat tube cluster to rear axle)
    const ssLength = Math.hypot(0.72 - 0.36, -0.20 - (-0.55));
    const ssAngle = -Math.atan2(-0.20 - (-0.55), 0.72 - 0.36);
    const ssL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, ssLength, 12), frameBrownMat);
    ssL.position.set(-0.065, (0.72 + 0.36) * 0.5, (-0.20 + (-0.55)) * 0.5);
    ssL.rotation.x = ssAngle;
    frameGroup.add(ssL);

    const ssR = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, ssLength, 12), frameBrownMat);
    ssR.position.set(0.065, (0.72 + 0.36) * 0.5, (-0.20 + (-0.55)) * 0.5);
    ssR.rotation.x = ssAngle;
    frameGroup.add(ssR);

    // Crankset & Pedals
    const chainring = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 24), bikeBlackMat);
    chainring.rotation.z = Math.PI / 2;
    chainring.position.set(0.065, 0.35, -0.05);
    frameGroup.add(chainring);

    const crankL = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.15, 0.025), bikeBlackMat);
    crankL.position.set(-0.075, 0.275, -0.05);
    frameGroup.add(crankL);

    const pedalL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.09), bikeBlackMat);
    pedalL.position.set(-0.12, 0.20, -0.05);
    frameGroup.add(pedalL);

    const crankR = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.15, 0.025), bikeBlackMat);
    crankR.position.set(0.075, 0.425, -0.05);
    frameGroup.add(crankR);

    const pedalR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.09), bikeBlackMat);
    pedalR.position.set(0.12, 0.50, -0.05);
    frameGroup.add(pedalR);

    // Seatpost & Saddle
    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.20, 12), bikeBlackMat);
    seatPost.position.set(0, 0.80, -0.23);
    seatPost.rotation.x = 0.28;
    frameGroup.add(seatPost);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.24), bikeBlackMat);
    saddle.position.set(0, 0.88, -0.26);
    saddle.rotation.x = -0.08;
    frameGroup.add(saddle);

    // Handlebars Cockpit
    const cockpitGroup = new THREE.Group();
    cockpitGroup.position.set(0, 0.98, 0.38);

    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.06), bikeBlackMat);
    cockpitGroup.add(stem);

    const barMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.82, 16), bikeBlackMat);
    barMesh.rotation.z = Math.PI / 2;
    cockpitGroup.add(barMesh);

    const gripL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 16), bikeBlackMat);
    gripL.position.set(-0.34, 0, 0);
    gripL.rotation.z = Math.PI / 2;
    cockpitGroup.add(gripL);

    const gripR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 16), bikeBlackMat);
    gripR.position.set(0.34, 0, 0);
    gripR.rotation.z = Math.PI / 2;
    cockpitGroup.add(gripR);

    frameGroup.add(cockpitGroup);
    if (isPlayer) riderCockpitRef.current = cockpitGroup;

    root.add(frameGroup);

    // =========================================================================
    // RIDER CHARACTER: REALISTIC ANATOMICAL HUMAN MOUNTAIN BIKER
    // - Human proportions, contoured musculature, downhill attack stance
    // - Pro Full-Face MTB Helmet with aerodynamic visor, air vents & mirrored goggles
    // - Athletic tapered cycling jersey & technical ripstop riding pants
    // - Multi-segment arms with deltoids, elbows, forearms & gloved hands
    // - Multi-segment legs with quadriceps, molded MTB knee guards, calves & shoes
    // =========================================================================
    const riderGroup = new THREE.Group();

    // Protective Gear & Accessory Materials
    const gogglesFrameMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4 });
    const gogglesLensMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.95,
      roughness: 0.08,
    });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65 });
    const padArmorMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45, metalness: 0.2 });
    const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 });
    const jerseyTrimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

    // -----------------------------------------------------------------
    // ICONIC CLASSIC ROBLOX CHARACTER MODEL (HEAD, FACE, STUD, TORSO & LIMBS)
    // -----------------------------------------------------------------
    const robloxSkinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15, // Iconic classic Roblox Bright Yellow
      roughness: 0.40,
      metalness: 0.05,
    });

    const robloxPantsMat = new THREE.MeshStandardMaterial({
      color: pantsColor,
      roughness: 0.45,
      metalness: 0.05,
    });

    const robloxCapMat = new THREE.MeshStandardMaterial({
      color: helmetColor,
      roughness: 0.35,
      metalness: 0.15,
    });

    // 1. Generate Iconic Classic Roblox Face Canvas Texture
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 256;
    const fCtx = faceCanvas.getContext('2d')!;
    fCtx.fillStyle = '#facc15';
    fCtx.fillRect(0, 0, 256, 256);

    // Iconic Roblox cartoon eyes
    fCtx.fillStyle = '#0f172a';
    fCtx.beginPath();
    fCtx.ellipse(82, 102, 16, 24, 0, 0, Math.PI * 2);
    fCtx.fill();
    fCtx.beginPath();
    fCtx.ellipse(174, 102, 16, 24, 0, 0, Math.PI * 2);
    fCtx.fill();

    // Eye white specular highlights
    fCtx.fillStyle = '#ffffff';
    fCtx.beginPath();
    fCtx.arc(88, 96, 6, 0, Math.PI * 2);
    fCtx.fill();
    fCtx.beginPath();
    fCtx.arc(180, 96, 6, 0, Math.PI * 2);
    fCtx.fill();

    // Signature friendly curved Roblox smile :)
    fCtx.strokeStyle = '#0f172a';
    fCtx.lineWidth = 10;
    fCtx.lineCap = 'round';
    fCtx.beginPath();
    fCtx.arc(128, 142, 48, 0.22 * Math.PI, 0.78 * Math.PI, false);
    fCtx.stroke();
    const robloxFaceTex = new THREE.CanvasTexture(faceCanvas);

    const robloxFaceFrontMat = new THREE.MeshStandardMaterial({
      map: robloxFaceTex,
      roughness: 0.40,
      metalness: 0.05,
    });

    // 6-sided materials array for the iconic Roblox blocky head (Face on front +Z face)
    const robloxHeadMaterials = [
      robloxSkinMat, // +X right
      robloxSkinMat, // -X left
      robloxSkinMat, // +Y top
      robloxSkinMat, // -Y bottom
      robloxFaceFrontMat, // +Z front face (smile!)
      robloxSkinMat, // -Z back
    ];

    // 2. Generate Roblox Shirt / Torso Canvas Texture
    const shirtCanvas = document.createElement('canvas');
    shirtCanvas.width = 256;
    shirtCanvas.height = 256;
    const sCtx = shirtCanvas.getContext('2d')!;
    const shirtHex = '#' + jerseyColor.toString(16).padStart(6, '0');
    sCtx.fillStyle = shirtHex;
    sCtx.fillRect(0, 0, 256, 256);

    // Collar neckline
    sCtx.fillStyle = '#0f172a';
    sCtx.beginPath();
    sCtx.arc(128, 0, 42, 0, Math.PI);
    sCtx.fill();

    // Center chest graphic: racer bib or classic tilted Roblox R logo
    if (customColors?.numberBib) {
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(52, 60, 152, 136);
      sCtx.strokeStyle = '#0f172a';
      sCtx.lineWidth = 6;
      sCtx.strokeRect(52, 60, 152, 136);
      sCtx.fillStyle = '#0f172a';
      sCtx.font = '900 68px system-ui, sans-serif';
      sCtx.textAlign = 'center';
      sCtx.fillText(customColors.numberBib, 128, 155);
    } else {
      // Classic tilted Roblox 'R' square logo
      sCtx.save();
      sCtx.translate(128, 126);
      sCtx.rotate(-0.16);
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(-45, -45, 90, 90);
      sCtx.fillStyle = shirtHex;
      sCtx.fillRect(-18, -18, 36, 36);
      sCtx.restore();

      // Sponsor racing bands
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(16, 218, 224, 14);
    }
    const robloxShirtTex = new THREE.CanvasTexture(shirtCanvas);
    const robloxShirtMat = new THREE.MeshStandardMaterial({
      map: robloxShirtTex,
      roughness: 0.45,
      metalness: 0.05,
    });

    // 1. CLASSIC ROBLOX PELVIS / WAIST
    const pelvis = new THREE.Group();
    pelvis.position.set(0, 0.94, -0.20);

    const pelvisBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.12, 0.18),
      robloxPantsMat
    );
    pelvisBlock.castShadow = true;
    pelvis.add(pelvisBlock);
    riderGroup.add(pelvis);

    // 2. CLASSIC ROBLOX RECTANGULAR BLOCK TORSO
    const torso = new THREE.Group();
    torso.position.set(0, 1.02, -0.20);
    torso.rotation.x = -0.58; // Forward aggressive downhill lean

    // Main rectangular torso block (classic Roblox R6/R15 proportions)
    const torsoBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.42, 0.20),
      robloxShirtMat
    );
    torsoBlock.position.set(0, 0.21, 0);
    torsoBlock.castShadow = true;
    torso.add(torsoBlock);

    // Neck Stud (Connecting torso to head)
    const neckStud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16),
      robloxSkinMat
    );
    neckStud.position.set(0, 0.445, 0);
    torso.add(neckStud);

    // 3. CLASSIC ROBLOX BLOCKY HEAD WITH FACE & ICONIC TOP STUD
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.58, 0.02);
    headGroup.rotation.x = 0.54; // Head tilts up to look forward down the trail

    // Main Roblox Blocky Head (Box with friendly face on front +Z)
    const headBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.24),
      robloxHeadMaterials
    );
    headBlock.castShadow = true;
    headGroup.add(headBlock);

    // Signature Roblox Head Stud on top
    const headStud = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.035, 16),
      robloxSkinMat
    );
    headStud.position.set(0, 0.135, 0);
    headGroup.add(headStud);

    // Classic Roblox Downhill Racing Cap / Visor perched on head
    const capCrown = new THREE.Mesh(
      new THREE.BoxGeometry(0.255, 0.07, 0.255),
      robloxCapMat
    );
    capCrown.position.set(0, 0.10, 0);
    headGroup.add(capCrown);

    const capBrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.02, 0.12),
      robloxCapMat
    );
    capBrim.position.set(0, 0.075, 0.165);
    capBrim.rotation.x = -0.15;
    headGroup.add(capBrim);

    // Cool blocky downhill goggles band
    const goggleBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.258, 0.035, 0.258),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 })
    );
    goggleBand.position.set(0, 0.02, 0);
    headGroup.add(goggleBand);

    torso.add(headGroup);

    // 4. CLASSIC ROBLOX BLOCKY ARMS (Sleeve block + Yellow forearm & hand)
    // Left Arm
    const armL = new THREE.Group();
    armL.position.set(-0.25, 0.38, 0.02);

    const upperSleeveL = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.20, 0.14),
      robloxShirtMat
    );
    upperSleeveL.position.set(-0.02, -0.09, 0.05);
    upperSleeveL.rotation.set(0.60, 0.20, 0.35);
    armL.add(upperSleeveL);

    const lowerArmL = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.22, 0.13),
      robloxSkinMat
    );
    lowerArmL.position.set(-0.06, -0.26, 0.18);
    lowerArmL.rotation.set(1.05, -0.15, -0.10);
    armL.add(lowerArmL);

    // Blocky Hand Grip on left handlebar
    const handL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12),
      robloxSkinMat
    );
    handL.rotation.z = Math.PI / 2;
    handL.position.set(-0.06, -0.37, 0.28);
    armL.add(handL);

    torso.add(armL);

    // Right Arm
    const armR = new THREE.Group();
    armR.position.set(0.25, 0.38, 0.02);

    const upperSleeveR = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.20, 0.14),
      robloxShirtMat
    );
    upperSleeveR.position.set(0.02, -0.09, 0.05);
    upperSleeveR.rotation.set(0.60, -0.20, -0.35);
    armR.add(upperSleeveR);

    const lowerArmR = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.22, 0.13),
      robloxSkinMat
    );
    lowerArmR.position.set(0.06, -0.26, 0.18);
    lowerArmR.rotation.set(1.05, 0.15, 0.10);
    armR.add(lowerArmR);

    // Blocky Hand Grip on right handlebar
    const handR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12),
      robloxSkinMat
    );
    handR.rotation.z = Math.PI / 2;
    handR.position.set(0.06, -0.37, 0.28);
    armR.add(handR);

    torso.add(armR);

    riderGroup.add(torso);

    if (isPlayer) {
      riderTorsoRef.current = torso;
      riderArmLRef.current = armL;
      riderArmRRef.current = armR;
    }

    // 5. CLASSIC ROBLOX BLOCKY LEGS
    // Left Leg
    const legL = new THREE.Group();
    legL.position.set(-0.11, 0.90, -0.20);

    const legBlockL = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.44, 0.16),
      robloxPantsMat
    );
    legBlockL.position.set(0, -0.22, 0.07);
    legBlockL.rotation.set(0.48, 0.05, 0.08);
    legBlockL.castShadow = true;
    legL.add(legBlockL);

    // Blocky flat shoe on left pedal
    const footBlockL = new THREE.Mesh(
      new THREE.BoxGeometry(0.165, 0.08, 0.22),
      shoeBlackMat
    );
    footBlockL.position.set(0, -0.44, 0.12);
    legL.add(footBlockL);

    riderGroup.add(legL);

    // Right Leg
    const legR = new THREE.Group();
    legR.position.set(0.11, 0.90, -0.20);

    const legBlockR = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.44, 0.16),
      robloxPantsMat
    );
    legBlockR.position.set(0, -0.22, 0.05);
    legBlockR.rotation.set(0.20, -0.05, -0.08);
    legBlockR.castShadow = true;
    legR.add(legBlockR);

    // Blocky flat shoe on right pedal
    const footBlockR = new THREE.Mesh(
      new THREE.BoxGeometry(0.165, 0.08, 0.22),
      shoeBlackMat
    );
    footBlockR.position.set(0, -0.44, 0.08);
    legR.add(footBlockR);

    riderGroup.add(legR);

    if (isPlayer) {
      riderLegLRef.current = legL;
      riderLegRRef.current = legR;
    }

    root.add(riderGroup);
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return { root, frontWheel: frontW.wheelRotator, rearWheel: rearW.wheelRotator, torso };
  };

  // Helper to create a clean wedge ramp geometry that rests 100% on top of the road surface
  const createKickerRampGeometry = (width: number, length: number, startHeight: number, endHeight: number): THREE.BufferGeometry => {
    const halfW = width * 0.5;
    const halfL = length * 0.5;

    // 8 vertices in local coordinates:
    // Local Y is perpendicular to the road surface (Y=0 is asphalt surface).
    // Local Z is forward along the downhill road direction.
    // Approach is at -halfL (startHeight flush on road), Lip is at +halfL (endHeight in air).
    const positions = [
      // Bottom vertices: flat on top of asphalt surface (y = 0.015 for zero z-fighting)
      -halfW, 0.015, -halfL, // 0: bottom back-left (entry)
       halfW, 0.015, -halfL, // 1: bottom back-right (entry)
       halfW, 0.015,  halfL, // 2: bottom front-right (under lip)
      -halfW, 0.015,  halfL, // 3: bottom front-left (under lip)

      // Top riding deck vertices (rises smoothly from entry to takeoff lip)
      -halfW, startHeight, -halfL, // 4: top back-left
       halfW, startHeight, -halfL, // 5: top back-right
       halfW, endHeight,    halfL, // 6: top front-right (takeoff lip)
      -halfW, endHeight,    halfL, // 7: top front-left (takeoff lip)
    ];

    const indices = [
      // Top riding surface (deck)
      4, 5, 6,
      4, 6, 7,

      // Vertical takeoff front face (under the jump lip)
      3, 7, 6,
      3, 6, 2,

      // Left wooden side panel
      0, 4, 7,
      0, 7, 3,

      // Right wooden side panel
      1, 2, 6,
      1, 6, 5,

      // Back approach lip transition
      0, 1, 5,
      0, 5, 4,

      // Bottom face (sitting flat on road)
      0, 3, 2,
      0, 2, 1,
    ];

    const uvs = [
      0, 0,  1, 0,  1, 1,  0, 1,
      0, 0,  1, 0,  1, 1,  0, 1,
    ];

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  // Build Stunt Launch Ramps that rest completely on top of the road surface
  const createStuntRamps = (scene: THREE.Scene, track: THREE.CatmullRomCurve3) => {
    const rampLocations = [0.16, 0.35, 0.55, 0.75];

    // Rich mountain oak wood material for the kicker deck
    const rampWoodMat = new THREE.MeshStandardMaterial({
      color: 0xa16207, // Warm golden oak wood
      roughness: 0.65,
      metalness: 0.08,
    });

    const sidePanelMat = new THREE.MeshStandardMaterial({
      color: 0x78350f, // Darker timber side struts
      roughness: 0.75,
      metalness: 0.05,
    });

    // Create Red-and-White Hazard Chevron Stripe Texture
    const stripeCanvas = document.createElement('canvas');
    stripeCanvas.width = 256;
    stripeCanvas.height = 64;
    const sCtx = stripeCanvas.getContext('2d')!;
    sCtx.fillStyle = '#f8fafc';
    sCtx.fillRect(0, 0, 256, 64);
    sCtx.fillStyle = '#dc2626'; // Vivid red hazard stripes
    for (let i = -64; i < 256; i += 32) {
      sCtx.beginPath();
      sCtx.moveTo(i, 0);
      sCtx.lineTo(i + 20, 0);
      sCtx.lineTo(i + 4, 64);
      sCtx.lineTo(i - 16, 64);
      sCtx.fill();
    }
    const chevronTex = new THREE.CanvasTexture(stripeCanvas);
    const chevronMat = new THREE.MeshStandardMaterial({ map: chevronTex, roughness: 0.4 });

    const rampWidth = 3.6;
    const rampLength = 4.2;
    const startHeight = 0.025; // Flush with asphalt at approach
    const endHeight = 0.65;   // 65cm kicker launch lip

    const kickerGeo = createKickerRampGeometry(rampWidth, rampLength, startHeight, endHeight);

    rampLocations.forEach((prog) => {
      const pt = track.getPointAt(prog);
      const tangent = track.getTangentAt(prog).normalize();

      // Compute exact 3D orthonormal basis of the road surface at this point
      // forward: downhill along the track tangent
      // right: across the asphalt road
      // up: perpendicular normal pointing UP from the road surface
      const forward = tangent.clone().normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();
      const up = new THREE.Vector3().crossVectors(forward, right).normalize();

      const rampGroup = new THREE.Group();
      rampGroup.position.copy(pt);

      const basisMat = new THREE.Matrix4().makeBasis(right, up, forward);
      rampGroup.quaternion.setFromRotationMatrix(basisMat);

      // 1. Kicker Ramp (100% on top of the road surface, zero penetration)
      const rampMesh = new THREE.Mesh(kickerGeo, rampWoodMat);
      rampMesh.receiveShadow = true;
      rampMesh.castShadow = true;
      rampGroup.add(rampMesh);

      // 2. Red-and-White Hazard Warning Stripe across the takeoff lip
      const stripeMesh = new THREE.Mesh(
        new THREE.BoxGeometry(rampWidth, 0.02, 0.45),
        chevronMat
      );
      // Place right at the takeoff lip deck
      const deckAngle = Math.atan2(endHeight - startHeight, rampLength);
      stripeMesh.position.set(0, endHeight - 0.02, (rampLength * 0.5) - 0.22);
      stripeMesh.rotation.x = -deckAngle;
      rampGroup.add(stripeMesh);

      // 3. Side curb safety beams on left and right edges
      const curbGeo = new THREE.BoxGeometry(0.08, 0.08, rampLength);
      const curbL = new THREE.Mesh(curbGeo, sidePanelMat);
      curbL.position.set(-(rampWidth * 0.5) - 0.04, (startHeight + endHeight) * 0.5, 0);
      curbL.rotation.x = -deckAngle;
      rampGroup.add(curbL);

      const curbR = new THREE.Mesh(curbGeo, sidePanelMat);
      curbR.position.set((rampWidth * 0.5) + 0.04, (startHeight + endHeight) * 0.5, 0);
      curbR.rotation.x = -deckAngle;
      rampGroup.add(curbR);

      scene.add(rampGroup);
    });
  };

  // 6.5. START & FINISH ARCH GANTRIES & TRACK MARKINGS (DOWNHILL DOMINATION)
  const createStartAndFinishGates = (scene: THREE.Scene, track: THREE.CatmullRomCurve3) => {
    // Shared Materials
    const trussMat = new THREE.MeshStandardMaterial({
      color: 0x334155, // Dark slate industrial structural steel
      roughness: 0.35,
      metalness: 0.85,
    });

    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.70,
      metalness: 0.15,
    });

    const hazardYellowMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.4,
    });

    // 1. START LINE ROAD ASPHALT TEXTURE
    const startLineCanvas = document.createElement('canvas');
    startLineCanvas.width = 512;
    startLineCanvas.height = 256;
    const sCtx = startLineCanvas.getContext('2d')!;
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(0, 0, 512, 256);
    // Green starting border lines
    sCtx.fillStyle = '#22c55e';
    sCtx.fillRect(0, 16, 512, 10);
    sCtx.fillRect(0, 230, 512, 10);
    // Checkered starting grid
    const sqSize = 32;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 16; col++) {
        const isWhite = (row + col) % 2 === 0;
        sCtx.fillStyle = isWhite ? '#f8fafc' : '#0f172a';
        sCtx.fillRect(col * sqSize, 36 + row * sqSize, sqSize, sqSize);
      }
    }
    // Bold START text
    sCtx.fillStyle = '#ffffff';
    sCtx.font = '900 48px system-ui, -apple-system, sans-serif';
    sCtx.textAlign = 'center';
    sCtx.fillText('★  S T A R T  ★', 256, 155);
    // Grid boxes
    sCtx.fillStyle = '#4ade80';
    sCtx.font = '700 22px monospace';
    sCtx.fillText('[P1]  [P2]  [P3]  [P4]  [P5]  [P6]', 256, 202);
    const startLineTex = new THREE.CanvasTexture(startLineCanvas);

    // 2. FINISH LINE ROAD ASPHALT TEXTURE
    const finishLineCanvas = document.createElement('canvas');
    finishLineCanvas.width = 512;
    finishLineCanvas.height = 256;
    const fCtx = finishLineCanvas.getContext('2d')!;
    fCtx.fillStyle = '#0f172a';
    fCtx.fillRect(0, 0, 512, 256);
    // Golden border stripes
    fCtx.fillStyle = '#f59e0b';
    fCtx.fillRect(0, 10, 512, 10);
    fCtx.fillRect(0, 236, 512, 10);
    // 4 rows of classic racing checkered flag
    const fSq = 32;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 16; c++) {
        const isWhite = (r + c) % 2 === 0;
        fCtx.fillStyle = isWhite ? '#ffffff' : '#09090b';
        fCtx.fillRect(c * fSq, 28 + r * fSq, fSq, fSq);
      }
    }
    // Bold FINISH text
    fCtx.fillStyle = '#fbbf24';
    fCtx.font = '900 52px system-ui, -apple-system, sans-serif';
    fCtx.textAlign = 'center';
    fCtx.fillText('🏆  F I N I S H  🏆', 256, 195);
    fCtx.fillStyle = '#38bdf8';
    fCtx.font = '800 20px monospace';
    fCtx.fillText('METROPOLIS URBAN DOWNHILL · PODIUM ARENA', 256, 224);
    const finishLineTex = new THREE.CanvasTexture(finishLineCanvas);

    // 3. OVERHEAD START BANNER TEXTURE
    const startBannerCanvas = document.createElement('canvas');
    startBannerCanvas.width = 1024;
    startBannerCanvas.height = 256;
    const sbCtx = startBannerCanvas.getContext('2d')!;
    sbCtx.fillStyle = '#090d16';
    sbCtx.fillRect(0, 0, 1024, 256);
    // Neon green frame
    sbCtx.strokeStyle = '#22c55e';
    sbCtx.lineWidth = 10;
    sbCtx.strokeRect(8, 8, 1008, 240);
    // Red-Amber-Green racing countdown lights on left & right
    const drawLights = (cx: number) => {
      sbCtx.fillStyle = '#1e293b';
      sbCtx.fillRect(cx - 32, 28, 64, 200);
      sbCtx.fillStyle = '#ef4444';
      sbCtx.beginPath();
      sbCtx.arc(cx, 60, 22, 0, Math.PI * 2);
      sbCtx.fill();
      sbCtx.fillStyle = '#f59e0b';
      sbCtx.beginPath();
      sbCtx.arc(cx, 128, 22, 0, Math.PI * 2);
      sbCtx.fill();
      sbCtx.fillStyle = '#22c55e';
      sbCtx.beginPath();
      sbCtx.arc(cx, 196, 22, 0, Math.PI * 2);
      sbCtx.fill();
    };
    drawLights(80);
    drawLights(944);
    // Banner typography
    sbCtx.fillStyle = '#38bdf8';
    sbCtx.font = '800 26px system-ui, sans-serif';
    sbCtx.textAlign = 'center';
    sbCtx.fillText('🏙️ METROPOLIS URBAN DOWNHILL CUP 2026 🏙️', 512, 54);
    sbCtx.fillStyle = '#4ade80';
    sbCtx.font = '900 76px system-ui, sans-serif';
    sbCtx.fillText('START LINE', 512, 134);
    sbCtx.fillStyle = '#f8fafc';
    sbCtx.font = '700 24px monospace';
    sbCtx.fillText('SKYLINE FREEWAY VIADUCT · READY SET GO!', 512, 185);
    const startBannerTex = new THREE.CanvasTexture(startBannerCanvas);

    // 4. OVERHEAD FINISH BANNER TEXTURE
    const finishBannerCanvas = document.createElement('canvas');
    finishBannerCanvas.width = 1024;
    finishBannerCanvas.height = 256;
    const fbCtx = finishBannerCanvas.getContext('2d')!;
    fbCtx.fillStyle = '#0f172a';
    fbCtx.fillRect(0, 0, 1024, 256);
    // Gold frame
    fbCtx.strokeStyle = '#f59e0b';
    fbCtx.lineWidth = 12;
    fbCtx.strokeRect(6, 6, 1012, 244);
    // Checkered border stripes on top and bottom
    for (let c = 0; c < 32; c++) {
      fbCtx.fillStyle = c % 2 === 0 ? '#ffffff' : '#000000';
      fbCtx.fillRect(16 + c * 31, 14, 31, 18);
      fbCtx.fillRect(16 + c * 31, 224, 31, 18);
    }
    // Finish banner typography
    fbCtx.fillStyle = '#e2e8f0';
    fbCtx.font = '800 26px system-ui, sans-serif';
    fbCtx.textAlign = 'center';
    fbCtx.fillText('METROPOLIS WORLD DOWNHILL CUP', 512, 64);
    fbCtx.fillStyle = '#facc15';
    fbCtx.font = '900 80px system-ui, sans-serif';
    fbCtx.fillText('🏆 FINISH LINE 🏆', 512, 146);
    fbCtx.fillStyle = '#38bdf8';
    fbCtx.font = '800 26px monospace';
    fbCtx.fillText('GARIS FINISH · PODIUM JUARA METROPOLIS ARENA', 512, 196);
    const finishBannerTex = new THREE.CanvasTexture(finishBannerCanvas);

    // BUILD SINGLE GANTRY GATE FUNCTION
    const buildGantry = (prog: number, isFinish: boolean) => {
      const pt = track.getPointAt(prog);
      const tangent = track.getTangentAt(prog).normalize();

      const forward = tangent.clone().normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();
      const up = new THREE.Vector3().crossVectors(forward, right).normalize();

      const gantryGroup = new THREE.Group();
      gantryGroup.position.copy(pt);
      const basisMat = new THREE.Matrix4().makeBasis(right, up, forward);
      gantryGroup.quaternion.setFromRotationMatrix(basisMat);

      // A. Road Asphalt Checkered Patch (sitting flat on top of the asphalt road)
      const roadLineMat = new THREE.MeshStandardMaterial({
        map: isFinish ? finishLineTex : startLineTex,
        roughness: 0.45,
        metalness: 0.05,
      });
      const roadPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.2), roadLineMat);
      roadPlane.rotation.x = -Math.PI / 2;
      roadPlane.position.set(0, 0.046, 0); // Flush on road surface
      gantryGroup.add(roadPlane);

      // B. Structural Truss Towers (Left and Right)
      const towerSpan = 3.9;
      [-towerSpan, towerSpan].forEach((colX) => {
        // Concrete foundation block
        const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), pedestalMat);
        pedestal.position.set(colX, 0.32, 0);
        pedestal.castShadow = true;
        gantryGroup.add(pedestal);

        // Hazard base trim
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.15, 0.89), hazardYellowMat);
        trim.position.set(colX, 0.62, 0);
        gantryGroup.add(trim);

        // Dual tubular upright posts
        [-0.26, 0.26].forEach((zOff) => {
          const colLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.2, 10), trussMat);
          colLeg.position.set(colX, 3.2, zOff);
          colLeg.castShadow = true;
          gantryGroup.add(colLeg);
        });

        // Horizontal cross-struts on the tower
        for (let y = 1.2; y <= 5.2; y += 0.8) {
          const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), trussMat);
          strut.rotation.x = Math.PI / 2;
          strut.position.set(colX, y, 0);
          gantryGroup.add(strut);
        }

        // Top Flagpole & Pennant Flag
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 8), trussMat);
        pole.position.set(colX, 6.4, 0);
        gantryGroup.add(pole);

        const flagMat = new THREE.MeshStandardMaterial({
          color: isFinish ? 0xfacc15 : 0x22c55e,
          roughness: 0.5,
          side: THREE.DoubleSide,
        });
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.65), flagMat);
        flag.position.set(colX + (colX > 0 ? 0.55 : -0.55), 6.8, 0);
        gantryGroup.add(flag);
      });

      // C. Overhead Horizontal Crossbeam (Spanning across above the road at 5.4m height)
      [-0.26, 0.26].forEach((zOff) => {
        const crossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 8.4, 12), trussMat);
        crossBeam.rotation.z = Math.PI / 2;
        crossBeam.position.set(0, 5.4, zOff);
        crossBeam.castShadow = true;
        gantryGroup.add(crossBeam);
      });

      // Crossbeam internal diagonal braces
      for (let x = -3.2; x <= 3.2; x += 0.8) {
        const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), trussMat);
        brace.rotation.x = Math.PI / 2;
        brace.position.set(x, 5.4, 0);
        gantryGroup.add(brace);
      }

      // D. Large Overhead Signboard Billboard
      const bannerMat = new THREE.MeshStandardMaterial({
        map: isFinish ? finishBannerTex : startBannerTex,
        roughness: 0.35,
        metalness: 0.1,
      });
      const bannerMesh = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.45, 0.14), bannerMat);
      bannerMesh.position.set(0, 4.95, 0);
      bannerMesh.castShadow = true;
      gantryGroup.add(bannerMesh);

      // E. Side Crowd Barriers (Pagar Barikade Penonton) flanking the gate
      const barrierMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.3,
        metalness: 0.8,
      });
      const panelMat = new THREE.MeshStandardMaterial({
        color: isFinish ? 0xdc2626 : 0x0284c7, // Red for finish stadium, blue for start
        roughness: 0.5,
      });

      [-3.4, 3.4].forEach((sideX) => {
        [-5.0, -1.8, 1.8, 5.0].forEach((barZ) => {
          const fenceGroup = new THREE.Group();
          fenceGroup.position.set(sideX, 0.45, barZ);

          const fencePanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 2.6), panelMat);
          fenceGroup.add(fencePanel);

          const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.7, 8), barrierMat);
          topRail.rotation.x = Math.PI / 2;
          topRail.position.set(0, 0.45, 0);
          fenceGroup.add(topRail);

          gantryGroup.add(fenceGroup);
        });
      });

      scene.add(gantryGroup);
    };

    // 1. Build Start Gantry at progress = 0.02 (Mountain Summit)
    buildGantry(0.02, false);

    // 2. Build Finish Gantry at progress = 0.94 (Valley Podium Arena)
    buildGantry(0.94, true);

    // 3. Helper to build sprint distance markers along the finish straightaway
    const buildSprintMarker = (prog: number, title: string, subtitle: string, colorHex: string) => {
      const pt = track.getPointAt(prog);
      const tangent = track.getTangentAt(prog).normalize();
      const forward = tangent.clone().normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();
      const up = new THREE.Vector3().crossVectors(forward, right).normalize();

      const markerGroup = new THREE.Group();
      markerGroup.position.copy(pt);
      const basisMat = new THREE.Matrix4().makeBasis(right, up, forward);
      markerGroup.quaternion.setFromRotationMatrix(basisMat);

      const mCanvas = document.createElement('canvas');
      mCanvas.width = 512;
      mCanvas.height = 128;
      const mCtx = mCanvas.getContext('2d')!;
      mCtx.fillStyle = '#0f172a';
      mCtx.fillRect(0, 0, 512, 128);
      mCtx.strokeStyle = colorHex;
      mCtx.lineWidth = 8;
      mCtx.strokeRect(4, 4, 504, 120);
      mCtx.fillStyle = colorHex;
      mCtx.font = '900 40px system-ui, sans-serif';
      mCtx.textAlign = 'center';
      mCtx.fillText(title, 256, 56);
      mCtx.fillStyle = '#f8fafc';
      mCtx.font = '700 20px monospace';
      mCtx.fillText(subtitle, 256, 96);
      const mTex = new THREE.CanvasTexture(mCanvas);

      [-3.9, 3.9].forEach((sideX) => {
        const boardMesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 0.65, 0.08),
          new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.4 })
        );
        boardMesh.position.set(sideX, 1.2, 0);
        markerGroup.add(boardMesh);

        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8),
          trussMat
        );
        leg.position.set(sideX, 0.6, 0);
        markerGroup.add(leg);
      });

      scene.add(markerGroup);
    };

    buildSprintMarker(0.88, '⚡ 200M METROPOLIS ARENA', 'FINAL SPRINT · PERCEPAT LAJU!', '#f59e0b');
    buildSprintMarker(0.91, '🏁 100M DOWNTOWN PODIUM SPRINT', 'PODIUM SPRINT · GAS POLL!', '#38bdf8');
    buildSprintMarker(0.925, '🔥 50M GARIS FINISH METROPOLIS', 'FINAL STRETCH · TAHAN POSISI!', '#ef4444');

    // 4. Extended Finish Stadium Corridor (Continuous Barriers & Spectator Canopies)
    const corridorRailMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.8 });
    const finishFencePanelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const tentWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const tentRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });

    for (let p = 0.88; p <= 0.97; p += 0.007) {
      const pt = track.getPointAt(p);
      const tangent = track.getTangentAt(p).normalize();
      const forward = tangent.clone().normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();
      const up = new THREE.Vector3().crossVectors(forward, right).normalize();

      const segGroup = new THREE.Group();
      segGroup.position.copy(pt);
      const basisMat = new THREE.Matrix4().makeBasis(right, up, forward);
      segGroup.quaternion.setFromRotationMatrix(basisMat);

      [-3.5, 3.5].forEach((sideX) => {
        const fencePanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 2.8), finishFencePanelMat);
        fencePanel.position.set(sideX, 0.45, 0);
        segGroup.add(fencePanel);

        const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.9, 8), corridorRailMat);
        topRail.rotation.x = Math.PI / 2;
        topRail.position.set(sideX, 0.9, 0);
        segGroup.add(topRail);
      });

      // Spectator Canopy Tents flanking the finish sprint
      if (Math.round(p * 1000) % 2 === 0) {
        [-6.8, 6.8].forEach((tentX) => {
          const tentGroup = new THREE.Group();
          tentGroup.position.set(tentX, 0, 0);

          const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.4, 4), tentWhiteMat);
          roof.rotation.y = Math.PI / 4;
          roof.position.set(0, 3.0, 0);
          tentGroup.add(roof);

          const fringe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 3.4), tentRedMat);
          fringe.position.set(0, 2.3, 0);
          tentGroup.add(fringe);

          [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(([px, pz]) => {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 8), corridorRailMat);
            pole.position.set(px, 1.15, pz);
            tentGroup.add(pole);
          });

          segGroup.add(tentGroup);
        });
      }

      scene.add(segGroup);
    }

    // 5. Celebratory Confetti Particle System over the Finish Line
    const confettiCount = 200;
    const confettiGeo = new THREE.BufferGeometry();
    const confettiPos = new Float32Array(confettiCount * 3);
    const confettiColors = new Float32Array(confettiCount * 3);

    const finishPt = track.getPointAt(0.94);
    const colorPalette = [
      [0.98, 0.75, 0.08], // Gold
      [0.94, 0.23, 0.23], // Red
      [0.06, 0.71, 0.83], // Cyan
      [0.13, 0.77, 0.36], // Emerald
      [0.93, 0.28, 0.60], // Pink/Magenta
      [0.98, 0.98, 0.98], // White
    ];

    for (let c = 0; c < confettiCount; c++) {
      confettiPos[c * 3] = finishPt.x + (Math.random() - 0.5) * 16;
      confettiPos[c * 3 + 1] = finishPt.y + 1.5 + Math.random() * 8.5;
      confettiPos[c * 3 + 2] = finishPt.z + (Math.random() - 0.5) * 16;

      const col = colorPalette[c % colorPalette.length];
      confettiColors[c * 3] = col[0];
      confettiColors[c * 3 + 1] = col[1];
      confettiColors[c * 3 + 2] = col[2];
    }

    confettiGeo.setAttribute('position', new THREE.BufferAttribute(confettiPos, 3));
    confettiGeo.setAttribute('color', new THREE.BufferAttribute(confettiColors, 3));

    const confettiMat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
    });

    const confettiMesh = new THREE.Points(confettiGeo, confettiMat);
    scene.add(confettiMesh);
    finishConfettiRef.current = confettiMesh;
  };

  // 6.7. 3D VISUAL ROCK GARDEN BOULDERS & SCREE OBSTACLES (MEDAN BERBATU)
  const createRockGardenDecorations = (scene: THREE.Scene, track: THREE.CatmullRomCurve3) => {
    const rockMatSlate = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, metalness: 0.05, flatShading: true });
    const rockMatGranite = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95, metalness: 0.08, flatShading: true });
    const rockMatLight = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.05, flatShading: true });
    const rockMaterials = [rockMatSlate, rockMatGranite, rockMatLight];

    const rockGroup = new THREE.Group();
    const colliders: { progress: number; laneOffset: number; radius: number }[] = [];
    const rampCheckpoints = [0.16, 0.35, 0.55, 0.75];

    const isNearRampOrGate = (p: number) => {
      if (p < 0.048 || p > 0.90) return true;
      return rampCheckpoints.some((rp) => Math.abs(p - rp) < 0.014);
    };

    ROCK_GARDEN_SECTORS.forEach((sector, secIdx) => {
      // Scatter clusters of 3D boulders along this rocky sector
      for (let p = sector.start; p <= sector.end; p += 0.0032) {
        const pt = track.getPointAt(p);
        const tangent = track.getTangentAt(p).normalize();
        const forward = tangent.clone().normalize();
        const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();

        // Flanking boulders along the edges of the rock garden
        const count = 3;
        for (let b = 0; b < count; b++) {
          const side = b === 0 ? -1 : b === 1 ? 1 : (Math.sin(p * 350) > 0 ? -1 : 1);
          const offset = side * (2.2 + Math.abs(Math.sin(p * 220 + b * 11)) * 3.1);
          const rockX = pt.x + right.x * offset;
          const rockZ = pt.z + right.z * offset;
          const baseRadius = 0.38 + ((secIdx * 7 + b * 11) % 5) * 0.16;
          const absOff = Math.abs(offset);
          const surfaceY =
            absOff <= 3.5
              ? pt.y + 0.03
              : absOff <= 4.6
              ? pt.y + 0.055
              : getTerrainElevation(rockX, rockZ, track);
          const rockY = surfaceY + baseRadius * 0.38;
          const rockGeo = new THREE.DodecahedronGeometry(baseRadius, 0);
          const pos = rockGeo.attributes.position;
          for (let v = 0; v < pos.count; v++) {
            const vx = pos.getX(v);
            const vy = pos.getY(v);
            const vz = pos.getZ(v);
            const noise = 1.0 + (Math.sin(vx * 7 + vy * 5 + vz * 9) * 0.22);
            pos.setXYZ(v, vx * noise, vy * (noise * 0.8), vz * noise);
          }
          rockGeo.computeVertexNormals();

          const rockMesh = new THREE.Mesh(rockGeo, rockMaterials[(b + secIdx) % rockMaterials.length]);
          rockMesh.position.set(rockX, rockY, rockZ);
          rockMesh.rotation.set(
            (p * 40 + b) % Math.PI,
            (p * 70 + b * 2) % Math.PI,
            (p * 30 + b * 3) % Math.PI
          );
          rockMesh.castShadow = true;
          rockMesh.receiveShadow = true;
          rockGroup.add(rockMesh);

          if (Math.abs(offset) <= 3.2 && !isNearRampOrGate(p)) {
            colliders.push({ progress: p, laneOffset: offset, radius: baseRadius });
          }
        }
      }
    });

    // Trail Hazard Boulders (Clearly visible obstacle rocks along the active riding lane)
    const hazardLanes = [-1.45, 1.35, 0.0, -1.75, 1.6, -0.7, 0.95];
    let hazardIdx = 0;
    for (let p = 0.055; p <= 0.89; p += 0.026) {
      if (isNearRampOrGate(p)) continue;
      const pt = track.getPointAt(p);
      const forward = track.getTangentAt(p).normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();

      const lane = hazardLanes[hazardIdx % hazardLanes.length];
      hazardIdx++;

      const baseRadius = 0.44 + (hazardIdx % 3) * 0.08;
      const rockGeo = new THREE.DodecahedronGeometry(baseRadius, 0);
      const pos = rockGeo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const vx = pos.getX(v);
        const vy = pos.getY(v);
        const vz = pos.getZ(v);
        const noise = 1.0 + (Math.sin(vx * 8 + vy * 6 + vz * 10) * 0.20);
        pos.setXYZ(v, vx * noise, vy * (noise * 0.82), vz * noise);
      }
      rockGeo.computeVertexNormals();

      const rockX = pt.x + right.x * lane;
      const rockZ = pt.z + right.z * lane;
      // Sit solidly directly on top of the asphalt road ribbon with zero hover gap
      const rockY = pt.y + 0.03 + baseRadius * 0.40;

      const rockMesh = new THREE.Mesh(rockGeo, rockMaterials[hazardIdx % rockMaterials.length]);
      rockMesh.position.set(rockX, rockY, rockZ);
      rockMesh.rotation.set(
        (p * 33) % Math.PI,
        (p * 57) % Math.PI,
        (p * 21) % Math.PI
      );
      rockMesh.castShadow = true;
      rockMesh.receiveShadow = true;
      rockGroup.add(rockMesh);

      colliders.push({ progress: p, laneOffset: lane, radius: baseRadius });
    }

    rockCollidersRef.current = colliders;
    scene.add(rockGroup);
  };

  // Build Modern City Architecture (Skyscrapers, Neon Billboards, LED Streetlights, Highway Gantries)
  const createModernCity = (scene: THREE.Scene, track: THREE.CatmullRomCurve3) => {
    const cityGroup = new THREE.Group();

    // 1. Procedural Building Facade Textures
    // A. Glass Office Tower Curtain-Wall Texture (Cyan & azure tinted illuminated windows)
    const glassCanvas = document.createElement('canvas');
    glassCanvas.width = 512;
    glassCanvas.height = 512;
    const gCtx = glassCanvas.getContext('2d')!;
    gCtx.fillStyle = '#090e17';
    gCtx.fillRect(0, 0, 512, 512);
    const cols = 16;
    const rows = 32;
    const colW = 512 / cols;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isLit = (r * 17 + c * 31) % 7 !== 0;
        if (isLit) {
          const tone = (r + c) % 5;
          if (tone === 0) gCtx.fillStyle = '#38bdf8'; // Cyan
          else if (tone === 1) gCtx.fillStyle = '#7dd3fc'; // Sky blue
          else if (tone === 2) gCtx.fillStyle = '#f8fafc'; // Crisp white
          else if (tone === 3) gCtx.fillStyle = '#fde047'; // Warm golden office
          else gCtx.fillStyle = '#0284c7'; // Deep blue
        } else {
          gCtx.fillStyle = '#1e293b'; // Unlit dark pane
        }
        gCtx.fillRect(c * colW + 2, r * rowH + 2, colW - 4, rowH - 4);
      }
    }
    const glassTex = new THREE.CanvasTexture(glassCanvas);
    glassTex.wrapS = THREE.RepeatWrapping;
    glassTex.wrapT = THREE.RepeatWrapping;
    glassTex.repeat.set(1, 2);
    glassTex.colorSpace = THREE.SRGBColorSpace;

    // B. Steel / Titanium Architectural Facade
    const steelCanvas = document.createElement('canvas');
    steelCanvas.width = 256;
    steelCanvas.height = 256;
    const stCtx = steelCanvas.getContext('2d')!;
    stCtx.fillStyle = '#18181b';
    stCtx.fillRect(0, 0, 256, 256);
    stCtx.fillStyle = '#27272a';
    for (let x = 0; x < 256; x += 32) {
      stCtx.fillRect(x, 0, 16, 256);
    }
    stCtx.fillStyle = '#f8fafc';
    for (let y = 16; y < 256; y += 32) {
      for (let x = 4; x < 256; x += 32) {
        if ((x + y) % 3 !== 0) stCtx.fillRect(x, y, 8, 12);
      }
    }
    const steelTex = new THREE.CanvasTexture(steelCanvas);
    steelTex.wrapS = THREE.RepeatWrapping;
    steelTex.wrapT = THREE.RepeatWrapping;
    steelTex.repeat.set(1, 2);
    steelTex.colorSpace = THREE.SRGBColorSpace;

    // C. Digital LED Billboard Textures
    const makeBillboardTex = (headline: string, subline: string, borderCol: string, bgCol: string) => {
      const bbCanvas = document.createElement('canvas');
      bbCanvas.width = 512;
      bbCanvas.height = 256;
      const bCtx = bbCanvas.getContext('2d')!;
      bCtx.fillStyle = bgCol;
      bCtx.fillRect(0, 0, 512, 256);
      bCtx.strokeStyle = borderCol;
      bCtx.lineWidth = 10;
      bCtx.strokeRect(5, 5, 502, 246);
      bCtx.strokeStyle = '#ffffff';
      bCtx.lineWidth = 2;
      bCtx.strokeRect(12, 12, 488, 232);
      bCtx.fillStyle = '#ffffff';
      bCtx.font = '900 42px system-ui, sans-serif';
      bCtx.textAlign = 'center';
      bCtx.fillText(headline, 256, 115);
      bCtx.fillStyle = borderCol;
      bCtx.font = '700 22px monospace';
      bCtx.fillText(subline, 256, 175);
      const tex = new THREE.CanvasTexture(bbCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const bbTex1 = makeBillboardTex('🏙️ METROPOLIS 2026', 'URBAN DOWNHILL CHAMPIONSHIP', '#38bdf8', '#090d16');
    const bbTex2 = makeBillboardTex('⚡ NITRO SPEED', 'MAX VELOCITY 120 KM/H', '#f59e0b', '#180d05');
    const bbTex3 = makeBillboardTex('🎮 ROBLOX RACING', 'OFFICIAL DOWNHILL TOUR', '#ef4444', '#150606');
    const bbTex4 = makeBillboardTex('🚀 CYBER FREEWAY', 'DOWNTOWN PLAZA · NEXT EXIT', '#10b981', '#061610');
    const billboardTextures = [bbTex1, bbTex2, bbTex3, bbTex4];

    // D. Rooftop Helipad Texture
    const heliCanvas = document.createElement('canvas');
    heliCanvas.width = 256;
    heliCanvas.height = 256;
    const hCtx = heliCanvas.getContext('2d')!;
    hCtx.fillStyle = '#334155';
    hCtx.fillRect(0, 0, 256, 256);
    hCtx.strokeStyle = '#facc15';
    hCtx.lineWidth = 14;
    hCtx.beginPath();
    hCtx.arc(128, 128, 100, 0, Math.PI * 2);
    hCtx.stroke();
    hCtx.fillStyle = '#facc15';
    hCtx.font = '900 110px monospace';
    hCtx.textAlign = 'center';
    hCtx.textBaseline = 'middle';
    hCtx.fillText('H', 128, 128);
    const helipadTex = new THREE.CanvasTexture(heliCanvas);
    helipadTex.colorSpace = THREE.SRGBColorSpace;

    // Shared Building Materials
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.2 });
    const roofCrownMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.8 });
    const antennaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.9 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // Red aircraft warning light
    const streetLightPoleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.25, metalness: 0.85 });
    const streetLightLedMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc }); // Glowing cyan-white LED

    // 2. Generate Skyscrapers & Modern High-Rise Buildings flanking the track
    const totalBuildingSteps = 110;
    for (let s = 0; s < totalBuildingSteps; s++) {
      const prog = 0.012 + (s / totalBuildingSteps) * 0.838;
      const pt = track.getPointAt(prog);
      const tangent = track.getTangentAt(prog).normalize();
      const forward = tangent.clone().normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();

      [-1, 1].forEach((side) => {
        const numBld = (s % 2 === 0) ? 2 : 1;
        for (let b = 0; b < numBld; b++) {
          const offsetDist = b === 0 
            ? (22 + (s * 7 + b * 13) % 32)
            : (62 + (s * 11 + b * 29) % 120);

          const bldX = pt.x + right.x * (side * offsetDist);
          const bldZ = pt.z + right.z * (side * offsetDist);

          const groundY = getTerrainElevation(bldX, bldZ, track);

          const seed = s * 7 + b * 13 + (side > 0 ? 50 : 0);
          const isSkylineMega = b === 1 || offsetDist > 55;

          const bldWidth = isSkylineMega ? (26 + (seed % 18)) : (20 + (seed % 14));
          const bldDepth = isSkylineMega ? (26 + ((seed * 3) % 18)) : (18 + ((seed * 3) % 12));
          const bldHeight = isSkylineMega
            ? (85 + (seed % 110)) // 85m to 195m mega-towers
            : (35 + (seed % 45));  // 35m to 80m mid-rises

          const bldGroup = new THREE.Group();
          bldGroup.position.set(bldX, groundY, bldZ);
          bldGroup.rotation.y = Math.atan2(forward.x, forward.z) + ((seed % 4) * Math.PI * 0.5);

          // Foundation Plinth (anchors deep into terrain so never floats)
          const plinthH = 14.0;
          const plinthMesh = new THREE.Mesh(
            new THREE.BoxGeometry(bldWidth + 2.0, plinthH, bldDepth + 2.0),
            plinthMat
          );
          plinthMesh.position.set(0, plinthH * 0.5 - 10.0, 0);
          plinthMesh.receiveShadow = true;
          bldGroup.add(plinthMesh);

          // Main Tower Shaft
          const towerGeo = new THREE.BoxGeometry(bldWidth, bldHeight, bldDepth);
          const towerMat = new THREE.MeshStandardMaterial({
            map: (seed % 3 === 0) ? steelTex : glassTex,
            roughness: (seed % 3 === 0) ? 0.45 : 0.18,
            metalness: (seed % 3 === 0) ? 0.65 : 0.85,
          });
          const towerMesh = new THREE.Mesh(towerGeo, towerMat);
          towerMesh.position.set(0, bldHeight * 0.5, 0);
          towerMesh.castShadow = true;
          towerMesh.receiveShadow = true;
          bldGroup.add(towerMesh);

          // Digital Billboard (for street-facing towers)
          if (seed % 3 === 1) {
            const bbTex = billboardTextures[seed % billboardTextures.length];
            const bbMat = new THREE.MeshStandardMaterial({
              map: bbTex,
              roughness: 0.2,
              metalness: 0.5,
              emissive: 0xffffff,
              emissiveMap: bbTex,
              emissiveIntensity: 0.6,
            });
            const bbW = Math.min(bldWidth * 0.85, 26);
            const bbH = bbW * 0.5;
            const bbMesh = new THREE.Mesh(new THREE.PlaneGeometry(bbW, bbH), bbMat);
            bbMesh.position.set(0, bldHeight * 0.65, bldDepth * 0.5 + 0.15);
            bldGroup.add(bbMesh);
          }

          // Rooftop Features (Crown, Helipad, or Spire Antenna)
          if (isSkylineMega) {
            if (seed % 2 === 0) {
              // Rooftop Setback Penthouse + Helipad
              const crownW = bldWidth * 0.7;
              const crownD = bldDepth * 0.7;
              const crownH = 8.0;
              const crownMesh = new THREE.Mesh(new THREE.BoxGeometry(crownW, crownH, crownD), roofCrownMat);
              crownMesh.position.set(0, bldHeight + crownH * 0.5, 0);
              bldGroup.add(crownMesh);

              const helipadMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(crownW * 0.85, crownD * 0.85),
                new THREE.MeshStandardMaterial({ map: helipadTex, roughness: 0.6 })
              );
              helipadMesh.rotation.x = -Math.PI / 2;
              helipadMesh.position.set(0, bldHeight + crownH + 0.05, 0);
              bldGroup.add(helipadMesh);
            } else {
              // Tall Architectural Spire Antenna with Red Warning Beacon
              const spireH = 24.0 + (seed % 16);
              const spire = new THREE.Mesh(
                new THREE.CylinderGeometry(0.2, 1.2, spireH, 8),
                antennaMat
              );
              spire.position.set(0, bldHeight + spireH * 0.5, 0);
              bldGroup.add(spire);

              const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), beaconMat);
              beacon.position.set(0, bldHeight + spireH + 0.4, 0);
              bldGroup.add(beacon);
            }
          } else {
            // Roof HVAC utility blocks
            const hvac1 = new THREE.Mesh(new THREE.BoxGeometry(4, 2.5, 5), roofCrownMat);
            hvac1.position.set(bldWidth * 0.2, bldHeight + 1.25, bldDepth * 0.2);
            bldGroup.add(hvac1);

            const hvac2 = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 3), roofCrownMat);
            hvac2.position.set(-bldWidth * 0.2, bldHeight + 1.0, -bldDepth * 0.2);
            bldGroup.add(hvac2);
          }

          cityGroup.add(bldGroup);
        }
      });
    }

    // 3. Modern LED Highway Streetlights along the road
    for (let p = 0.015; p <= 0.87; p += 0.0055) {
      const pt = track.getPointAt(p);
      const tangent = track.getTangentAt(p).normalize();
      const forward = tangent.clone().normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();
      const up = new THREE.Vector3().crossVectors(forward, right).normalize();

      const lightGroup = new THREE.Group();
      lightGroup.position.copy(pt);
      const basisMat = new THREE.Matrix4().makeBasis(right, up, forward);
      lightGroup.quaternion.setFromRotationMatrix(basisMat);

      const isLeft = Math.round(p * 1000) % 2 === 0;
      const postX = isLeft ? -4.1 : 4.1;
      const armDir = isLeft ? 1 : -1;

      // Concrete anchor pedestal + vertical post seated on sidewalk curb
      const poleFooting = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.42), plinthMat);
      poleFooting.position.set(postX, -0.15, 0);
      poleFooting.receiveShadow = true;
      lightGroup.add(poleFooting);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.8, 8), streetLightPoleMat);
      pole.position.set(postX, 2.9, 0);
      pole.castShadow = true;
      lightGroup.add(pole);

      // Curved cantilever arm extending above the road
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.4, 8), streetLightPoleMat);
      arm.rotation.z = armDir * 0.55;
      arm.position.set(postX + armDir * 0.9, 5.8, 0);
      lightGroup.add(arm);

      // Glowing LED luminaire head
      const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.32), streetLightLedMat);
      lampHead.position.set(postX + armDir * 1.8, 6.2, 0);
      lightGroup.add(lampHead);

      cityGroup.add(lightGroup);
    }

    // 4. Overhead Electronic Highway Matrix Gantries
    const matrixGantryCheckpoints = [
      { p: 0.10, sign: '🏙️ METROPOLIS URBAN EXPRESSWAY', sub: 'SPEED LIMIT: 120 KM/H · STUNT RAMPS AHEAD' },
      { p: 0.28, sign: '⚠️ HIGHWAY FLYOVER VIADUCT', sub: 'KICKER LAUNCH RAMP 50M · AIR TRICKS ACTIVE' },
      { p: 0.48, sign: '⚡ NITRO ADRENALINE SPEED ZONE', sub: 'HOLD [W] TO PEDAL · DRAFT BEHIND RIVALS' },
      { p: 0.68, sign: '🌆 MIDTOWN COMMERCIAL DISTRICT', sub: 'DOWNTOWN PODIUM ARENA · NEXT 800M' },
      { p: 0.84, sign: '🏁 FINAL SPRINT TO GRAND PLAZA', sub: 'PODIUM STRAIGHTAWAY · GAS POLL!' },
    ];

    matrixGantryCheckpoints.forEach(({ p, sign, sub }) => {
      const pt = track.getPointAt(p);
      const tangent = track.getTangentAt(p).normalize();
      const forward = tangent.clone().normalize();
      const right = new THREE.Vector3().crossVectors(_worldUp, forward).normalize();
      const up = new THREE.Vector3().crossVectors(forward, right).normalize();

      const gantry = new THREE.Group();
      gantry.position.copy(pt);
      const basisMat = new THREE.Matrix4().makeBasis(right, up, forward);
      gantry.quaternion.setFromRotationMatrix(basisMat);

      [-4.0, 4.0].forEach((colX) => {
        const footing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), plinthMat);
        footing.position.set(colX, -0.15, 0);
        footing.receiveShadow = true;
        gantry.add(footing);

        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5.6, 8), streetLightPoleMat);
        col.position.set(colX, 2.8, 0);
        col.castShadow = true;
        gantry.add(col);
      });

      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.35, 0.45), streetLightPoleMat);
      beam.position.set(0, 5.4, 0);
      gantry.add(beam);

      const gCanvas = document.createElement('canvas');
      gCanvas.width = 512;
      gCanvas.height = 128;
      const gCtx = gCanvas.getContext('2d')!;
      gCtx.fillStyle = '#020617';
      gCtx.fillRect(0, 0, 512, 128);
      gCtx.strokeStyle = '#38bdf8';
      gCtx.lineWidth = 6;
      gCtx.strokeRect(4, 4, 504, 120);
      gCtx.fillStyle = '#facc15';
      gCtx.font = '900 30px system-ui, sans-serif';
      gCtx.textAlign = 'center';
      gCtx.fillText(sign, 256, 52);
      gCtx.fillStyle = '#38bdf8';
      gCtx.font = '700 17px monospace';
      gCtx.fillText(sub, 256, 92);
      const gTex = new THREE.CanvasTexture(gCanvas);
      gTex.colorSpace = THREE.SRGBColorSpace;

      const board = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 1.25, 0.16),
        new THREE.MeshStandardMaterial({
          map: gTex,
          roughness: 0.3,
          emissive: 0xffffff,
          emissiveMap: gTex,
          emissiveIntensity: 0.6,
        })
      );
      board.position.set(0, 5.0, 0);
      gantry.add(board);

      cityGroup.add(gantry);
    });

    scene.add(cityGroup);
  };

  // Initialize Three.js Scene
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    const aspect = width / height;

    const scene = new THREE.Scene();
    const skyColor = isSunnySky ? 0x38bdf8 : terrain.fogColor;
    scene.background = new THREE.Color(skyColor);

    const fogNear = isSunnySky ? 6000 : 2500;
    const fogFar = isSunnySky ? 40000 : 18000;
    scene.fog = new THREE.Fog(skyColor, fogNear, fogFar);
    sceneRef.current = scene;

    const mainCam = new THREE.PerspectiveCamera(74, aspect, 0.08, 45000);
    cameraRef.current = mainCam;

    const leftCam = new THREE.PerspectiveCamera(74, aspect * 0.5, 0.08, 45000);
    const rightCam = new THREE.PerspectiveCamera(74, aspect * 0.5, 0.08, 45000);
    leftEyeCameraRef.current = leftCam;
    rightEyeCameraRef.current = rightCam;

    const aerialCam = new THREE.PerspectiveCamera(65, aspect, 1, 45000);
    aerialCam.position.set(0, 720, -500);
    aerialCam.lookAt(0, 80, -1800);
    aerialCameraRef.current = aerialCam;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        stencil: false,
        alpha: true,
      });
    } catch (err) {
      console.error('WebGL initialization failed:', err);
      setWebglError('Browser atau perangkat ini belum mengaktifkan WebGL 3D.');
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isSunnySky ? 1.24 : 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // RoomEnvironment Studio/Outdoor IBL for crisp metallic & carbon PBR reflections
    const disposeEnv = applyRoomEnvironmentIBL(renderer, scene);
    const maxAnisotropy = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();

    // 1. SKY DOME
    const skyGeo = new THREE.SphereGeometry(32000, 32, 24);
    const skyMat = new THREE.MeshBasicMaterial({
      map: createSkyTexture(weatherRef.current),
      side: THREE.BackSide,
      depthWrite: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);
    skyDomeRef.current = skyDome;

    // 2. SUN DISC
    const sunDiscGeo = new THREE.CircleGeometry(420, 32);
    const sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const sunDisc = new THREE.Mesh(sunDiscGeo, sunDiscMat);
    sunDisc.position.set(2800, 4200, -7500);
    sunDisc.lookAt(0, 0, 0);
    scene.add(sunDisc);
    sunDiscRef.current = sunDisc;

    // Lighting with tight bike-following DirectionalLight shadow frustum
    const hemiLight = new THREE.HemisphereLight(
      isSunnySky ? 0xdbeafe : terrain.ambientLightColor,
      0x475569,
      isSunnySky ? 1.45 : 1.05
    );
    scene.add(hemiLight);
    ambientLightRef.current = hemiLight;

    const dirLight = new THREE.DirectionalLight(
      isSunnySky ? 0xfffaed : terrain.sunColor,
      isSunnySky ? 3.0 : 2.2
    );
    dirLight.position.set(42, 64, -55);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 220;
    const shadowBound = 42;
    dirLight.shadow.camera.left = -shadowBound;
    dirLight.shadow.camera.right = shadowBound;
    dirLight.shadow.camera.top = shadowBound;
    dirLight.shadow.camera.bottom = -shadowBound;
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.normalBias = 0.025;
    scene.add(dirLight.target);
    scene.add(dirLight);
    sunLightRef.current = dirLight;

    // 3. TRACK SPLINE
    const track = generateTrackSpline();
    trackCurveRef.current = track;

    // 4. TERRAIN MESH (Higher-density Urban Concrete Plaza Ground)
    const terrainResolution = 200;
    const terrainGeo = new THREE.PlaneGeometry(3600, 4800, terrainResolution, terrainResolution);
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(0, 0, -1500);

    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = getTerrainElevation(vx, vz, track);
      posAttr.setY(i, vy);
    }
    terrainGeo.computeVertexNormals();

    const urbanConcreteMaps = createUrbanConcretePbrMaps(maxAnisotropy, 56, 56);
    const terrainMat = new THREE.MeshStandardMaterial({
      map: urbanConcreteMaps.map,
      roughnessMap: urbanConcreteMaps.roughnessMap,
      normalMap: urbanConcreteMaps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.88,
      metalness: 0.06,
      flatShading: false,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
    terrainMeshRef.current = terrainMesh;

    // 5. ROADWAY (WATERTIGHT 6-VERTEX PBR SMOOTH ASPHALT + RAISED CONCRETE CURB SIDEWALKS)
    const trackPoints = track.getPoints(580);
    const ribbonGeo = new THREE.BufferGeometry();
    const ribbonVertices: number[] = [];
    const ribbonIndices: number[] = [];
    const ribbonUVs: number[] = [];

    // 6-vertex cross-section per step matching UV layout in createAsphaltRoadPbrMaps:
    // v0: Left outer concrete apron buried in terrain (-6.2m, y - 0.40m), u = 0.00
    // v1: Left concrete sidewalk curb top (-4.6m, y + 0.055m), u = 0.16
    // v2: Left asphalt road gutter (-3.5m, y + 0.03m), u = 0.19
    // v3: Right asphalt road gutter (+3.5m, y + 0.03m), u = 0.81
    // v4: Right concrete sidewalk curb top (+4.6m, y + 0.055m), u = 0.84
    // v5: Right outer concrete apron buried in terrain (+6.2m, y - 0.40m), u = 1.00
    for (let i = 0; i < trackPoints.length; i++) {
      const p = trackPoints[i];
      const tangent = track.getTangentAt(i / (trackPoints.length - 1)).normalize();
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const v0 = p.clone().add(normal.clone().multiplyScalar(-6.2));
      const v1 = p.clone().add(normal.clone().multiplyScalar(-4.6));
      const v2 = p.clone().add(normal.clone().multiplyScalar(-3.5));
      const v3 = p.clone().add(normal.clone().multiplyScalar(3.5));
      const v4 = p.clone().add(normal.clone().multiplyScalar(4.6));
      const v5 = p.clone().add(normal.clone().multiplyScalar(6.2));

      ribbonVertices.push(
        v0.x, v0.y - 0.40, v0.z,
        v1.x, v1.y + 0.055, v1.z,
        v2.x, v2.y + 0.03, v2.z,
        v3.x, v3.y + 0.03, v3.z,
        v4.x, v4.y + 0.055, v4.z,
        v5.x, v5.y - 0.40, v5.z
      );

      const vCoord = i / 6;
      ribbonUVs.push(
        0.00, vCoord,
        0.16, vCoord,
        0.19, vCoord,
        0.81, vCoord,
        0.84, vCoord,
        1.00, vCoord
      );

      if (i < trackPoints.length - 1) {
        const c = i * 6;
        const n = (i + 1) * 6;
        for (let strip = 0; strip < 5; strip++) {
          ribbonIndices.push(c + strip, n + strip, c + strip + 1);
          ribbonIndices.push(n + strip, n + strip + 1, c + strip + 1);
        }
      }
    }
    ribbonGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribbonVertices, 3));
    ribbonGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ribbonUVs, 2));
    ribbonGeo.setIndex(ribbonIndices);
    ribbonGeo.computeVertexNormals();

    const asphaltRoadPbr = createAsphaltRoadPbrMaps(maxAnisotropy, 44);
    const trailMat = new THREE.MeshStandardMaterial({
      map: asphaltRoadPbr.map,
      roughnessMap: asphaltRoadPbr.roughnessMap,
      normalMap: asphaltRoadPbr.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 0.78,
      metalness: 0.08,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    trailMatRef.current = trailMat;
    const trailMesh = new THREE.Mesh(ribbonGeo, trailMat);
    trailMesh.receiveShadow = true;
    scene.add(trailMesh);

    // 6. STUNT LAUNCH RAMPS (DOWNHILL DOMINATION)
    createStuntRamps(scene, track);

    // 6.5. START & FINISH ARCH GANTRIES & TRACK MARKINGS
    createStartAndFinishGates(scene, track);

    // 6.7. 3D VISUAL ROCK GARDEN BOULDERS & SCREE OBSTACLES (MEDAN BERBATU)
    createRockGardenDecorations(scene, track);

    // 7. MODERN METROPOLIS CITY & SKYSCRAPERS (REPLACING MOUNTAIN FORESTS)
    createModernCity(scene, track);

    // 8. DYNAMIC RAIN PARTICLE SYSTEM (FOR HUJAN & BADAI PETIR)
    const rainCount = 3600;
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 3);
    const rainVelocities = new Float32Array(rainCount);

    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3 + 0] = (Math.random() - 0.5) * 90;
      rainPositions[i * 3 + 1] = Math.random() * 60;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      rainVelocities[i] = 48 + Math.random() * 28;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    rainVelocitiesRef.current = rainVelocities;

    const rainCanvas = document.createElement('canvas');
    rainCanvas.width = 16;
    rainCanvas.height = 64;
    const rCtx = rainCanvas.getContext('2d')!;
    const rGrad = rCtx.createLinearGradient(0, 0, 0, 64);
    rGrad.addColorStop(0, 'rgba(255,255,255,0)');
    rGrad.addColorStop(0.3, 'rgba(186,230,253,0.3)');
    rGrad.addColorStop(1, 'rgba(240,249,255,0.95)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(6, 0, 4, 64);
    const rainTex = new THREE.CanvasTexture(rainCanvas);

    const rainMat = new THREE.PointsMaterial({
      map: rainTex,
      size: 1.3,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const rainParticles = new THREE.Points(rainGeo, rainMat);
    rainParticles.visible = (weatherRef.current === 'rain' || weatherRef.current === 'thunderstorm');
    scene.add(rainParticles);
    rainParticlesRef.current = rainParticles;

    // 8.5. LIGHTNING FLASH POINT LIGHT (FOR BADAI PETIR)
    const lightningLight = new THREE.PointLight(0xe0f2fe, 0, 350, 1.2);
    lightningLight.position.set(0, 80, 0);
    scene.add(lightningLight);
    lightningLightRef.current = lightningLight;

    // Initial Weather Conditions setup
    applyWeatherConditions(weatherRef.current);

    // Shared Contact Shadow resources for player bike & all 5 AI rivals
    const contactShadowTex = createRadialContactShadowTexture();
    const contactShadowGeo = new THREE.PlaneGeometry(1.15, 2.05);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const playerShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const playerContactShadow = new THREE.Mesh(contactShadowGeo, playerShadowMat);
    scene.add(playerContactShadow);
    playerContactShadowRef.current = playerContactShadow;

    // 9. ATTACH PLAYER BIKE & RIDER MODEL (MATCHING REFERENCE IMAGE)
    const playerModel = createCompleteBikeAndRider(true);
    scene.add(playerModel.root);
    bikeRootGroupRef.current = playerModel.root;

    // 10. ATTACH 5 DOWNHILL DOMINATION AI RIVALS + CONTACT SHADOWS
    const rivalShadowMats: THREE.MeshBasicMaterial[] = [];
    INITIAL_RIVALS.forEach((rival, idx) => {
      const rivalModel = createCompleteBikeAndRider(false, {
        jersey: rival.jerseyColor,
        helmet: rival.helmetColor,
        pants: rival.pantsColor,
        bike: rival.bikeColor,
        numberBib: `#${idx + 1}`,
      });
      scene.add(rivalModel.root);

      const rShadowMat = playerShadowMat.clone();
      rivalShadowMats.push(rShadowMat);
      const rShadowMesh = new THREE.Mesh(contactShadowGeo, rShadowMat);
      scene.add(rShadowMesh);

      rivalGroupsRef.current[rival.id] = {
        group: rivalModel.root,
        frontWheel: rivalModel.frontWheel,
        rearWheel: rivalModel.rearWheel,
        torso: rivalModel.torso,
        contactShadow: rShadowMesh,
      };
    });

    // 11. NITRO EMBER PARTICLES
    const particleCount = 60;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    for (let p = 0; p < particleCount * 3; p += 3) {
      particlePositions[p] = (Math.random() - 0.5) * 0.3;
      particlePositions[p + 1] = Math.random() * 0.2;
      particlePositions[p + 2] = -Math.random() * 1.5;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xf97316,
      size: 0.18,
      transparent: true,
      opacity: 0.9,
    });
    const nitroParticles = new THREE.Points(particleGeo, particleMat);
    nitroParticles.visible = false;
    scene.add(nitroParticles);
    nitroParticlesRef.current = nitroParticles;

    // 12. FLYING WATER BOTTLE PROJECTILE
    const bottleGroup = new THREE.Group();
    const bottleBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
    );
    const bottleCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444 })
    );
    bottleCap.position.y = 0.15;
    bottleGroup.add(bottleBody);
    bottleGroup.add(bottleCap);
    bottleGroup.visible = false;
    scene.add(bottleGroup);
    waterBottleMeshRef.current = bottleGroup;

    // 13. ROCK CRASH DEBRIS & SPARK PARTICLES
    const debrisCount = 48;
    const debrisGeo = new THREE.BufferGeometry();
    const debrisPositions = new Float32Array(debrisCount * 3);
    const debrisVels = new Float32Array(debrisCount * 3);
    debrisGeo.setAttribute('position', new THREE.BufferAttribute(debrisPositions, 3));
    const debrisMat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.24,
      transparent: true,
      opacity: 0.92,
    });
    const debrisParticles = new THREE.Points(debrisGeo, debrisMat);
    debrisParticles.visible = false;
    scene.add(debrisParticles);
    crashDustParticlesRef.current = debrisParticles;
    crashDustVelRef.current = debrisVels;

    // Pre-compile shaders on hardware GPU to avoid first-frame stutter
    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, mainCam);
      } catch (compileErr) {
        console.warn('WebGL shader pre-compile fallback:', compileErr);
      }
    }

    // Handle Window Resize
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      const asp = w / h;
      cameraRef.current.aspect = asp;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      disposeEnv();
      renderer.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      urbanConcreteMaps.dispose();
      ribbonGeo.dispose();
      trailMat.dispose();
      asphaltRoadPbr.dispose();
      contactShadowGeo.dispose();
      playerShadowMat.dispose();
      rivalShadowMats.forEach((m) => m.dispose());
      contactShadowTex.dispose();
      skyGeo.dispose();
      sunDiscGeo.dispose();
    };
  }, [terrain, generateTrackSpline, isSunnySky]);

  // Keyboard controls for Downhill Domination
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const sim = simStateRef.current;

      // Camera switch remains allowed anytime, movement locked while crashed
      if (sim.isCrashed && e.key !== 'c' && e.key !== 'C') {
        return;
      }

      // Accelerator & Steering
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        sim.targetSpeed = Math.min(sim.targetSpeed + 7, 98);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        sim.targetSpeed = Math.max(sim.targetSpeed - 10, 20);
        sim.isBraking = true;
        setIsBrakingState(true);
        soundSynth.playBrakeSqueal();
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        sim.targetLean = Math.max(sim.targetLean - 0.25, -0.42);
        sim.laneOffset = Math.max(sim.laneOffset - 0.15, -2.4);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        sim.targetLean = Math.min(sim.targetLean + 0.25, 0.42);
        sim.laneOffset = Math.min(sim.laneOffset + 0.15, 2.4);
      } 
      // Bunnyhop / Jump
      else if (e.key === ' ') {
        e.preventDefault();
        if (!sim.isAirborne) {
          triggerJump(1.2);
        }
      }
      // Nitro Boost
      else if (e.key === 'Shift') {
        activateNitroBoost();
      }
      // Combat Actions (Punch Left / Right / Bottle)
      else if (e.key === 'q' || e.key === 'Q') {
        triggerCombat('punch-left');
      } else if (e.key === 'e' || e.key === 'E') {
        triggerCombat('punch-right');
      } else if (e.key === 'r' || e.key === 'R') {
        triggerBottleThrow();
      }
      // Stunts in Air
      else if (e.key === '1' || e.key === 'j' || e.key === 'J') {
        triggerStunt('superman');
      } else if (e.key === '2' || e.key === 'k' || e.key === 'K') {
        triggerStunt('cancan');
      } else if (e.key === '3' || e.key === 'l' || e.key === 'L') {
        triggerStunt('barspin');
      } else if (e.key === '4' || e.key === 'i' || e.key === 'I') {
        triggerStunt('tailwhip');
      } else if (e.key === '5' || e.key === 'u' || e.key === 'U') {
        triggerStunt('backflip');
      }
      // Camera switch
      else if (e.key === 'c' || e.key === 'C') {
        cycleCamera();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const sim = simStateRef.current;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        sim.isBraking = false;
        setIsBrakingState(false);
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        sim.targetLean = 0;
      }
      if (e.key === 'Shift') {
        sim.isBoosting = false;
        setIsBoosting(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Jump trigger (Bunny hop / flat jump)
  const triggerJump = (airtime: number = 1.2) => {
    const sim = simStateRef.current;
    if (sim.isAirborne || sim.isCrashed) return;
    sim.isAirborne = true;
    sim.totalAirTime = airtime;
    sim.jumpAirTime = airtime;
    sim.jumpStartLipHeight = 0;
    sim.verticalVelocity = 4.5;
    setIsJumpingState(true);
    soundSynth.playJumpLand();
  };

  // Nitro Boost Trigger
  const activateNitroBoost = () => {
    const sim = simStateRef.current;
    if (sim.adrenaline > 10) {
      sim.isBoosting = true;
      setIsBoosting(true);
      soundSynth.playNitroBoost();
      triggerArcadeBanner('🔥 NITRO ADRENALINE BOOST!', 'SPEED SURGE EXTREME', 250, '#f97316');
    }
  };

  // Combat Execution
  const triggerCombat = (action: CombatAction) => {
    const sim = simStateRef.current;
    sim.combatAction = action;
    sim.combatTimer = 0.35;
    setActiveCombat(action);
    soundSynth.playPunchSwing();

    // Check hit against nearby rivals
    const rivals = rivalsStateRef.current;
    const track = trackCurveRef.current;
    if (!track) return;

    let hitRival: RivalRacerData | null = null;
    const playerProgress = sim.progress;
    const playerLane = sim.laneOffset;

    for (const r of rivals) {
      if (r.isKnockedDown) continue;
      const progressDiff = Math.abs(r.progress - playerProgress);
      // In range ~ 25m along track
      if (progressDiff < 0.007) {
        const laneDiff = r.laneOffset - playerLane;
        if (action === 'punch-left' && laneDiff < 0 && laneDiff > -2.2) {
          hitRival = r;
          break;
        } else if (action === 'punch-right' && laneDiff > 0 && laneDiff < 2.2) {
          hitRival = r;
          break;
        }
      }
    }

    if (hitRival) {
      hitRival.isKnockedDown = true;
      hitRival.knockdownTimer = 3.8;
      soundSynth.playPunchImpact();
      soundSynth.playKnockdown();

      sim.dominationScore += 1000;
      sim.knockoutsCount += 1;
      sim.adrenaline = Math.min(100, sim.adrenaline + 35);
      setDominationScore(sim.dominationScore);
      setRivalsKnockedCount(sim.knockoutsCount);
      setAdrenaline(sim.adrenaline);

      triggerArcadeBanner(
        `💥 KNOCKOUT! ${hitRival.name} WIPED OUT!`,
        `ATTACK IMPACT · ${hitRival.riderTitle}`,
        1000,
        '#ef4444'
      );
    }

    setTimeout(() => {
      setActiveCombat('none');
    }, 400);
  };

  // Water Bottle Throw Projectile
  const triggerBottleThrow = () => {
    const sim = simStateRef.current;
    if (sim.bottleActive) return;
    if (sim.adrenaline < 15) {
      triggerArcadeBanner('⚠️ BUTUH 15% ADRENALINE', 'Kumpulkan energi untuk melempar botol', 0, '#94a3b8');
      return;
    }

    sim.adrenaline -= 15;
    setAdrenaline(sim.adrenaline);
    soundSynth.playBottleThrow();

    // Target the closest rival ahead
    const aheadRivals = rivalsStateRef.current
      .filter(r => r.progress > sim.progress && !r.isKnockedDown)
      .sort((a, b) => a.progress - b.progress);

    const target = aheadRivals[0] || null;
    sim.bottleActive = true;
    sim.bottleProgress = sim.progress;
    sim.bottleTargetId = target ? target.id : null;

    triggerArcadeBanner('💧 WATER BOTTLE THROWN!', 'ARCADE DOMINATION PROJECTILE', 100, '#0284c7');
  };

  // Stunt Trigger in Air
  const triggerStunt = (stunt: StuntType) => {
    const sim = simStateRef.current;
    if (!sim.isAirborne) {
      triggerArcadeBanner('⚠️ BUTUH UDARA / AIR TIME', 'Lompat dari tanjakan untuk trik!', 0, '#94a3b8');
      return;
    }

    sim.stuntType = stunt;
    sim.stuntProgress = 0;
    setActiveStunt(stunt);
    soundSynth.playStuntChime();

    let points = 500;
    let label = 'SUPERMAN';
    if (stunt === 'cancan') { points = 600; label = 'CAN-CAN'; }
    else if (stunt === 'barspin') { points = 450; label = 'BARSPIN'; }
    else if (stunt === 'tailwhip') { points = 750; label = 'TAILWHIP'; }
    else if (stunt === 'backflip') { points = 1000; label = 'BACKFLIP 360'; }

    sim.combo += 1;
    setComboMultiplier(sim.combo);

    const totalStuntPoints = points * sim.combo;
    sim.dominationScore += totalStuntPoints;
    sim.stuntsCount += 1;
    sim.adrenaline = Math.min(100, sim.adrenaline + 20);

    setDominationScore(sim.dominationScore);
    setStuntsLandedCount(sim.stuntsCount);
    setAdrenaline(sim.adrenaline);

    triggerArcadeBanner(
      `🔥 ${label}! +${points} PTS`,
      `COMBO x${sim.combo} · ADRENALINE SURGE`,
      totalStuntPoints,
      '#eab308'
    );
  };

  // Cycle camera views
  const cycleCamera = () => {
    const modes: ViewMode[] = ['pov-cinematic', 'third-person', 'vr-stereoscopic', 'aerial-topography'];
    const idx = modes.indexOf(viewMode);
    const next = modes[(idx + 1) % modes.length];
    setViewMode(next);
  };

  // Audio Controls with Spatial Sound Manager
  const handleToggleSound = () => {
    spatialSoundManager.start();
    const muted = spatialSoundManager.toggleMute();
    setIsMuted(muted);
  };

  const handleVolumeChange = (newVol: number) => {
    setAudioVolume(newVol);
    spatialSoundManager.setMasterVolume(newVol / 100);
    if (isMuted && newVol > 0) {
      spatialSoundManager.setMuted(false);
      setIsMuted(false);
    }
  };

  // Reset Descent
  const handleResetDescent = () => {
    const sim = simStateRef.current;
    sim.progress = 0.02;
    sim.distanceTraveled = 0;
    sim.hasStartedRace = false;
    sim.hasCrossedFinish = false;
    sim.camInitialised = false;
    sim.dominationScore = 0;
    sim.stuntsCount = 0;
    sim.knockoutsCount = 0;
    sim.adrenaline = 50;
    sim.isCrashed = false;
    sim.crashTimer = 0;
    sim.crashInvulnTimer = 0;
    sim.startTime = performance.now();
    if (cameraRef.current) {
      cameraRef.current.up.set(0, 1, 0);
    }

    setDominationScore(0);
    setStuntsLandedCount(0);
    setRivalsKnockedCount(0);
    setAdrenaline(50);
    setIsCrashedState(false);
    setHasFinishedState(false);
    setShowScoreModal(false);
    setHasSavedScore(false);

    // Reset rivals
    rivalsStateRef.current = JSON.parse(JSON.stringify(INITIAL_RIVALS));
  };

  // Save Domination Score
  const handleSaveScore = () => {
    if (onSaveDominationScore) {
      onSaveDominationScore({
        score: dominationScore,
        position: playerRank,
        stuntsCount: stuntsLandedCount,
        knockoutsCount: rivalsKnockedCount,
        topSpeedKmh: Math.round(topSpeedAchieved),
        finishTimeSec: Math.round(raceElapsedSeconds),
      });
      setHasSavedScore(true);
    }
  };

  // 60FPS Physics, Animation, AI & Render Loop
  useEffect(() => {
    let animId: number;

    const animate = (currentTime: number) => {
      animId = requestAnimationFrame(animate);

      const sim = simStateRef.current;
      const dt = Math.min((currentTime - sim.lastTime) / 1000, 0.045);
      sim.lastTime = currentTime;

      // Track race time
      const elapsed = (currentTime - sim.startTime) / 1000;
      setRaceElapsedSeconds(elapsed);

      // Real-time FPS Calculation
      sim.frameCount++;
      if (currentTime - sim.lastFpsUpdate >= 500) {
        const computedFps = Math.round((sim.frameCount * 1000) / (currentTime - sim.lastFpsUpdate));
        setCurrentFps(Math.min(60, computedFps));
        sim.frameCount = 0;
        sim.lastFpsUpdate = currentTime;
      }

      if (!isPlaying) {
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
        return;
      }

      // Post-crash recovery / invulnerability countdown
      if (sim.crashInvulnTimer > 0) {
        sim.crashInvulnTimer = Math.max(0, sim.crashInvulnTimer - dt);
      }

      // Adrenaline / Nitro Boost logic
      let currentMaxSpeed = 82;
      if (sim.isBoosting && sim.adrenaline > 0 && !sim.isCrashed) {
        currentMaxSpeed = 120;
        sim.adrenaline = Math.max(0, sim.adrenaline - dt * 18);
        setAdrenaline(Math.round(sim.adrenaline));
        if (sim.adrenaline <= 0) {
          sim.isBoosting = false;
          setIsBoosting(false);
        }
      } else {
        // Slowly recharge adrenaline when riding at high speed
        if (sim.baseSpeed > 75 && !sim.isCrashed) {
          sim.adrenaline = Math.min(100, sim.adrenaline + dt * 2.5);
          setAdrenaline(Math.round(sim.adrenaline));
        }
      }

      // Smooth physics speed interpolation
      if (sim.isCrashed) {
        const crashT = Math.min(1, Math.max(0, 1 - sim.crashTimer / sim.crashDuration));
        if (crashT < 0.65) {
          sim.baseSpeed = THREE.MathUtils.lerp(sim.baseSpeed, 6, 1 - Math.exp(-3.8 * dt));
        } else {
          sim.baseSpeed = THREE.MathUtils.lerp(sim.baseSpeed, 44, 1 - Math.exp(-3.0 * dt));
        }
      } else {
        const speedDamp = 1 - Math.exp(-3.5 * dt);
        const targetSpeedWithBoost = sim.isBoosting ? currentMaxSpeed : sim.targetSpeed;
        sim.baseSpeed = THREE.MathUtils.lerp(sim.baseSpeed, targetSpeedWithBoost * speedMultiplier, speedDamp);
        sim.targetSpeed = THREE.MathUtils.lerp(sim.targetSpeed, 76, 1 - Math.exp(-0.15 * dt));
      }

      if (sim.baseSpeed > sim.topSpeed) {
        sim.topSpeed = sim.baseSpeed;
        setTopSpeedAchieved(Math.round(sim.topSpeed));
      }

      // Circular wheel rotation
      const speedMs = sim.baseSpeed / 3.6;
      const wheelAngularSpeed = speedMs / 0.36;
      sim.wheelAngle += wheelAngularSpeed * dt;

      // Track spline reference
      const track = trackCurveRef.current;
      if (track) {
        // Advance player along track
        if (sim.hasCrossedFinish) {
          // Coast to a stop smoothly in the victory paddock after crossing the finish line
          sim.baseSpeed = THREE.MathUtils.lerp(sim.baseSpeed, 0, 1 - Math.exp(-2.2 * dt));
          sim.targetSpeed = THREE.MathUtils.lerp(sim.targetSpeed, 0, 1 - Math.exp(-2.2 * dt));
          sim.progress += (sim.baseSpeed / 3.6 * dt) / 3700;
          sim.progress = Math.min(0.980, sim.progress);
        } else {
          sim.progress += (speedMs * dt) / 3700;
          sim.distanceTraveled += speedMs * dt;
        }

        // Start line crossing announcement (at progress = 0.02)
        if (sim.progress >= 0.023 && !sim.hasStartedRace) {
          sim.hasStartedRace = true;
          triggerArcadeBanner('🚦 GO! GO! GO! GARIS START DILAMPAUI!', 'METROPOLIS FREERIDE BERAKSI · GAS POLL!', 100, '#22c55e');
          soundSynth.playNitroBoost();
        }

        // Final sprint announcement approaching finish line (at progress = 0.88)
        if (sim.progress >= 0.88 && sim.progress < 0.884 && !sim.hasCrossedFinish) {
          triggerArcadeBanner('🏁 200M MENUJU METROPOLIS ARENA!', 'FINAL SPRINT · PERCEPAT LAJU SEKARANG!', 150, '#f59e0b');
        }

        // Finish line crossing (Championship finish line at ~0.94 progress)
        if (sim.progress >= 0.94 && !sim.hasCrossedFinish) {
          sim.hasCrossedFinish = true;
          setHasFinishedState(true);
          setShowScoreModal(true);
          soundSynth.playVictoryCheer();
          triggerArcadeBanner('🏆 METROPOLIS DOWNHILL CHAMPION!', 'GARIS FINISH ARENA BERHASIL DITEMBUS!', 5000, '#eab308');
        }

        // Kicker Ramp Dimensions & Spline Spans (matches createStuntRamps exactly)
        // Ramp length = 4.2m, entry startHeight = 0.025m, launch lip endHeight = 0.65m
        const rampCheckpoints = [0.16, 0.35, 0.55, 0.75];
        const rampLength = 4.2;
        const rampSpanT = rampLength / 3700; // ~0.001135
        const rampHalfSpanT = rampSpanT * 0.5;
        const rampStartH = 0.025;
        const rampEndH = 0.65;
        const rampDeckIncline = Math.atan2(rampEndH - rampStartH, rampLength); // ~0.148 rad incline

        // Suspension & Jump Air Dynamics
        if (sim.isAirborne) {
          sim.jumpAirTime -= dt;
          const totalAir = Math.max(0.1, sim.totalAirTime || 1.6);
          // Normalized jump phase: 0.0 at takeoff lip -> 1.0 at touchdown
          const jumpP = 1.0 - Math.min(1.0, Math.max(0, sim.jumpAirTime) / totalAir);

          // Continuous parabolic trajectory starting directly from the lip elevation (sim.jumpStartLipHeight)
          const baseSlope = THREE.MathUtils.lerp(sim.jumpStartLipHeight, 0, jumpP);
          const arcHeight = Math.sin(jumpP * Math.PI) * (sim.jumpStartLipHeight > 0.1 ? 2.8 : 1.3);
          sim.suspensionOffset = baseSlope + arcHeight;

          // In-flight pitch: nose-up right after takeoff lip, level at apex, landing prep
          if (jumpP < 0.22) {
            sim.rampPitch = THREE.MathUtils.lerp(sim.rampPitch, -rampDeckIncline * 0.9, 1 - Math.exp(-9 * dt));
          } else if (jumpP > 0.75) {
            sim.rampPitch = THREE.MathUtils.lerp(sim.rampPitch, 0.04, 1 - Math.exp(-9 * dt));
          } else {
            sim.rampPitch = THREE.MathUtils.lerp(sim.rampPitch, 0, 1 - Math.exp(-6 * dt));
          }

          if (sim.jumpAirTime <= 0) {
            sim.isAirborne = false;
            sim.jumpAirTime = 0;
            sim.jumpStartLipHeight = 0;
            sim.suspensionOffset = 0;
            sim.rampPitch = 0;
            setIsJumpingState(false);
            setActiveStunt('none');
            sim.stuntType = 'none';
            soundSynth.playJumpLand();
          }
        } else {
          let isOnRampDeck = false;

          // Only interact with kicker ramps if player is within the ramp lane width ([-1.82m, +1.82m])
          const isPlayerInRampLane = Math.abs(sim.laneOffset) <= 1.82;
          if (isPlayerInRampLane) {
            for (const rampP of rampCheckpoints) {
              const rStart = rampP - rampHalfSpanT;
              const rEnd = rampP + rampHalfSpanT;

              // 1. RIDING UP THE RAMP DECK:
              // The rider climbs smoothly up the wooden kicker from 0.025m up to 0.65m with wheels planted on wood
              if (sim.progress >= rStart && sim.progress < rEnd) {
                isOnRampDeck = true;
                const climbFrac = Math.min(1.0, Math.max(0.0, (sim.progress - rStart) / rampSpanT));
                sim.suspensionOffset = THREE.MathUtils.lerp(rampStartH, rampEndH, climbFrac);
                // Pitch nose up along the deck incline so wheels stay firmly planted on the ramp surface
                sim.rampPitch = -rampDeckIncline;
                break;
              }
              // 2. LAUNCHING OFF THE LIP AT THE END OF THE OBSTACLE:
              // Exactly when the bike clears the top takeoff lip of the ramp into the air!
              else if (sim.progress >= rEnd && sim.progress < rEnd + 0.0022) {
                sim.isAirborne = true;
                sim.totalAirTime = 1.7;
                sim.jumpAirTime = 1.7;
                sim.jumpStartLipHeight = rampEndH; // 0.65m takeoff lip height
                sim.rampPitch = -rampDeckIncline * 0.9;
                sim.suspensionOffset = rampEndH;
                setIsJumpingState(true);
                soundSynth.playJumpLand();
                triggerArcadeBanner('🚀 MEGA KICKER RAMP AIR!', 'LOMPAT DARI ATAS RINTANGAN · FREESTYLE STUNT!', 250, '#38bdf8');
                isOnRampDeck = true;
                break;
              }
            }
          }

          if (!isOnRampDeck) {
            const roughnessLevel = terrain.roughness || 0.45;
            const bounceAmplitude = 0.003 * roughnessLevel;
            const targetBounce = (Math.sin(currentTime * 0.028) * 0.65 + Math.cos(currentTime * 0.052) * 0.35) * bounceAmplitude;
            sim.suspensionOffset = THREE.MathUtils.lerp(sim.suspensionOffset, Math.max(0, targetBounce), 1 - Math.exp(-18 * dt));
            sim.rampPitch = THREE.MathUtils.lerp(sim.rampPitch, 0, 1 - Math.exp(-12 * dt));
          }
        }

        // Keep player safely within roadway boundaries [-3.4m, +3.4m]
        sim.laneOffset = Math.max(-3.4, Math.min(3.4, sim.laneOffset));

        // Sample 3D track spline
        track.getPointAt(sim.progress, _vecA);
        const lookAheadProgress = Math.min(sim.progress + 0.018, 0.999);
        track.getPointAt(lookAheadProgress, _vecB);
        track.getTangentAt(sim.progress, _forward);
        _forward.normalize();

        track.getTangentAt(lookAheadProgress, _vecC);
        const curveTurn = _forward.x - _vecC.x;
        const autoBank = curveTurn * 1.8;

        // Dynamic Metropolis District & Weather Status
        const curW = weatherRef.current;
        const wPrefix = curW === 'sunny' ? '☀️' : curW === 'rain' ? '🌧️' : curW === 'night-fog' ? '🌫️' : '⚡';
        const wName = curW === 'sunny' ? 'CERAH' : curW === 'rain' ? 'HUJAN' : curW === 'night-fog' ? 'KABUT MALAM' : 'BADAI PETIR';
        let districtName = 'DISTRIK SKYSCRAPER SUMMIT';
        if (sim.progress >= 0.94) {
          districtName = 'DOWNTOWN GRAND PODIUM';
        } else if (sim.progress >= 0.55) {
          districtName = 'MIDTOWN COMMERCIAL BOULEVARD';
        } else if (sim.progress >= 0.25) {
          districtName = 'HIGHWAY FREEWAY VIADUCT';
        } else if (sim.progress <= 0.04) {
          districtName = 'SKYLINE START LINE';
        }
        setCurrentBiome(`${wPrefix} ${districtName} · ${wName}`);

        // Rotate finish line confetti particles
        if (finishConfettiRef.current) {
          finishConfettiRef.current.rotation.y += dt * 0.35;
        }

        // Calculate lateral lane position on road
        const roadNormal = new THREE.Vector3(-_forward.z, 0, _forward.x).normalize();
        const playerWorldX = _vecA.x + roadNormal.x * sim.laneOffset;
        const playerWorldZ = _vecA.z + roadNormal.z * sim.laneOffset;

        // Compute exact road surface elevation at player's lateral lane (6-vertex asphalt + curb ribbon)
        let playerRoadY = _vecA.y + 0.03;
        const absPlayerLane = Math.abs(sim.laneOffset);
        if (absPlayerLane > 3.5 && absPlayerLane <= 4.6) {
          const t = Math.min(1.0, (absPlayerLane - 3.5) / 1.1);
          playerRoadY = THREE.MathUtils.lerp(_vecA.y + 0.03, _vecA.y + 0.055, t);
        } else if (absPlayerLane > 4.6) {
          const t = Math.min(1.0, (absPlayerLane - 4.6) / 1.6);
          playerRoadY = THREE.MathUtils.lerp(_vecA.y + 0.055, _vecA.y - 0.40, t);
        }

        // Zero-penetration ground contact:
        // Wheels have outer radius 0.408m with center at y=0.36m, placing bottom of tire at -0.048m.
        // Base Y = playerRoadY + 0.049 places tire rubber directly on road with 1mm clearance.
        const playerBikeBaseY = playerRoadY + 0.049;

        // =====================================================================
        // ROCK OBSTACLE COLLISION CHECK & FALL/CRASH STATE MACHINE
        // =====================================================================
        if (!sim.isCrashed && sim.crashInvulnTimer <= 0 && !sim.hasCrossedFinish) {
          const rockColliders = rockCollidersRef.current;
          for (let i = 0; i < rockColliders.length; i++) {
            const rock = rockColliders[i];
            const dsMeters = Math.abs(sim.progress - rock.progress) * 3700;
            if (dsMeters < rock.radius + 0.50) {
              const dlMeters = Math.abs(sim.laneOffset - rock.laneOffset);
              if (dlMeters < rock.radius + 0.36 && sim.suspensionOffset < rock.radius * 0.92) {
                // Player slammed into a rock boulder! Trigger wipeout fall animation
                sim.isCrashed = true;
                sim.crashDuration = 2.1;
                sim.crashTimer = 2.1;
                sim.crashSide = sim.laneOffset >= rock.laneOffset ? 1 : -1;
                sim.isAirborne = false;
                sim.isBoosting = false;
                sim.stuntType = 'none';
                sim.combo = 1;
                sim.baseSpeed = Math.max(24, sim.baseSpeed * 0.52);
                sim.targetSpeed = 12;
                setIsCrashedState(true);
                setIsBoosting(false);
                setIsJumpingState(false);
                setActiveStunt('none');
                soundSynth.playWipeoutCrash();
                triggerArcadeBanner(
                  '💥 NABRAK BATU! TERJATUH!',
                  'Benturan keras di lintasan · Bangkit kembali...',
                  0,
                  '#ef4444'
                );

                // Spawn impact debris sparks/dust burst
                if (crashDustParticlesRef.current && crashDustVelRef.current) {
                  const posAttr = crashDustParticlesRef.current.geometry.attributes.position as THREE.BufferAttribute;
                  const vels = crashDustVelRef.current;
                  for (let p = 0; p < posAttr.count; p++) {
                    posAttr.setXYZ(
                      p,
                      (Math.random() - 0.5) * 0.4,
                      0.25 + Math.random() * 0.25,
                      (Math.random() - 0.5) * 0.4
                    );
                    vels[p * 3 + 0] = (Math.random() - 0.5) * 6.5 + sim.crashSide * 2.2;
                    vels[p * 3 + 1] = 2.5 + Math.random() * 4.5;
                    vels[p * 3 + 2] = (Math.random() - 0.5) * 5.0;
                  }
                  posAttr.needsUpdate = true;
                  crashDustParticlesRef.current.visible = true;
                }
                break;
              }
            }
          }
        }

        let crashFallWeight = 0;
        let crashRollAngle = 0;
        let crashBounceY = 0;
        let crashYawAngle = 0;
        let crashPitchAngle = 0;

        if (sim.isCrashed) {
          sim.crashTimer -= dt;
          const crashT = Math.min(1, Math.max(0, 1 - sim.crashTimer / sim.crashDuration));
          if (crashT < 0.28) {
            crashFallWeight = Math.sin((crashT / 0.28) * (Math.PI / 2));
          } else if (crashT < 0.72) {
            crashFallWeight = 1;
          } else {
            crashFallWeight = 1 - THREE.MathUtils.smoothstep(crashT, 0.72, 1.0);
          }

          if (crashT < 0.34) {
            crashBounceY = Math.sin((crashT / 0.34) * Math.PI) * 0.52;
          }
          if (crashT < 0.45) {
            sim.laneOffset = Math.max(-3.35, Math.min(3.35, sim.laneOffset + sim.crashSide * dt * 0.9));
          }

          crashRollAngle = sim.crashSide * crashFallWeight * (Math.PI / 2.15);
          crashYawAngle = sim.crashSide * crashFallWeight * 0.42;
          crashPitchAngle = crashT < 0.38 ? -Math.sin((crashT / 0.38) * Math.PI) * 0.35 : crashFallWeight * 0.12;

          if (sim.crashTimer <= 0) {
            sim.isCrashed = false;
            sim.crashTimer = 0;
            sim.crashInvulnTimer = 1.8;
            sim.targetSpeed = 64;
            setIsCrashedState(false);
            if (crashDustParticlesRef.current) {
              crashDustParticlesRef.current.visible = false;
            }
          }
        }

        // Update player bike and rider
        const bike = bikeRootGroupRef.current;
        if (bike) {
          bike.position.set(
            playerWorldX,
            playerBikeBaseY + (sim.isCrashed ? crashBounceY + crashFallWeight * 0.14 : Math.max(0, sim.suspensionOffset)),
            playerWorldZ
          );

          _right.crossVectors(_worldUp, _forward).normalize();
          _orthoUp.crossVectors(_forward, _right).normalize();
          _tempMat.makeBasis(_right, _orthoUp, _forward);
          bike.quaternion.setFromRotationMatrix(_tempMat);

          if (sim.isCrashed) {
            // Apply skid yaw, tumble pitch, and sideways wipeout roll onto asphalt
            _tempYawQuat.setFromAxisAngle(_localY, crashYawAngle);
            bike.quaternion.multiply(_tempYawQuat);
            _tempPitchQuat.setFromAxisAngle(_localX, crashPitchAngle);
            bike.quaternion.multiply(_tempPitchQuat);
            _tempBankQuat.setFromAxisAngle(_forward, crashRollAngle);
            bike.quaternion.premultiply(_tempBankQuat);
          } else {
            // Apply ramp deck incline & aerial pitch in bike's local coordinate frame
            if (Math.abs(sim.rampPitch) > 0.0001) {
              _tempPitchQuat.setFromAxisAngle(_localX, sim.rampPitch);
              bike.quaternion.multiply(_tempPitchQuat);
            }

            // Apply banking lean
            _tempBankQuat.setFromAxisAngle(_forward, -(sim.leanAngle + autoBank));
            bike.quaternion.premultiply(_tempBankQuat);

            // Backflip stunt pitch rotation
            if (sim.stuntType === 'backflip' && sim.isAirborne) {
              _tempPitchQuat.setFromAxisAngle(_localX, currentTime * 0.012);
              bike.quaternion.multiply(_tempPitchQuat);
            }
          }

          // Wheel spin
          if (frontWheelRef.current) frontWheelRef.current.rotation.x = sim.wheelAngle;
          if (rearWheelRef.current) rearWheelRef.current.rotation.x = sim.wheelAngle;

          // Animate Rider Torso slump/ragdoll during rock crash vs normal lean
          if (riderTorsoRef.current) {
            if (sim.isCrashed) {
              riderTorsoRef.current.rotation.x = THREE.MathUtils.lerp(-0.58, 0.30, crashFallWeight);
              riderTorsoRef.current.rotation.z = sim.crashSide * crashFallWeight * 0.55;
            } else {
              riderTorsoRef.current.rotation.x = -0.58;
              riderTorsoRef.current.rotation.z = 0;
            }
          }

          // Animate Stunts & Crash Ragdoll on Player Limbs
          if (riderLegLRef.current && riderLegRRef.current) {
            if (sim.isCrashed) {
              riderLegLRef.current.rotation.x = 0.55 * crashFallWeight;
              riderLegRRef.current.rotation.x = -0.45 * crashFallWeight;
              riderLegLRef.current.rotation.z = -0.38 * crashFallWeight;
              riderLegRRef.current.rotation.z = 0.38 * crashFallWeight;
            } else if (sim.stuntType === 'superman') {
              // Legs kicked straight back
              riderLegLRef.current.rotation.x = -1.2;
              riderLegRRef.current.rotation.x = -1.2;
            } else if (sim.stuntType === 'cancan') {
              // Both legs kicked to the right side
              riderLegLRef.current.rotation.z = 1.1;
              riderLegRRef.current.rotation.z = 1.0;
            } else {
              // Normal pedaling posture
              riderLegLRef.current.rotation.x = Math.sin(sim.wheelAngle) * 0.35;
              riderLegRRef.current.rotation.x = -Math.sin(sim.wheelAngle) * 0.35;
              riderLegLRef.current.rotation.z = 0;
              riderLegRRef.current.rotation.z = 0;
            }
          }

          // Barspin stunt or twisted impact handlebars on rock crash
          if (riderCockpitRef.current) {
            if (sim.isCrashed) {
              riderCockpitRef.current.rotation.y = sim.crashSide * crashFallWeight * 0.68;
            } else if (sim.stuntType === 'barspin' && sim.isAirborne) {
              riderCockpitRef.current.rotation.y = currentTime * 0.02;
            } else {
              riderCockpitRef.current.rotation.y = 0;
            }
          }

          // Combat punch animation, crash flail, or victory celebration on arms
          if (riderArmLRef.current && riderArmRRef.current) {
            if (sim.isCrashed) {
              riderArmLRef.current.rotation.x = -1.65 * crashFallWeight;
              riderArmLRef.current.rotation.y = 0;
              riderArmLRef.current.rotation.z = -0.65 * crashFallWeight;
              riderArmRRef.current.rotation.x = -1.45 * crashFallWeight;
              riderArmRRef.current.rotation.y = 0;
              riderArmRRef.current.rotation.z = 0.65 * crashFallWeight;
            } else if (sim.hasCrossedFinish) {
              // Victory celebration: both arms raised triumphantly in the air!
              riderArmLRef.current.rotation.x = -2.2;
              riderArmLRef.current.rotation.y = -0.3;
              riderArmLRef.current.rotation.z = 0;
              riderArmRRef.current.rotation.x = -2.2;
              riderArmRRef.current.rotation.y = 0.3;
              riderArmRRef.current.rotation.z = 0;
            } else if (sim.combatAction === 'punch-left') {
              riderArmLRef.current.rotation.x = -1.3;
              riderArmLRef.current.rotation.y = -0.7;
              riderArmLRef.current.rotation.z = 0;
              riderArmRRef.current.rotation.x = 0;
              riderArmRRef.current.rotation.y = 0;
              riderArmRRef.current.rotation.z = 0;
            } else if (sim.combatAction === 'punch-right') {
              riderArmRRef.current.rotation.x = -1.3;
              riderArmRRef.current.rotation.y = 0.7;
              riderArmRRef.current.rotation.z = 0;
              riderArmLRef.current.rotation.x = 0;
              riderArmLRef.current.rotation.y = 0;
              riderArmLRef.current.rotation.z = 0;
            } else {
              riderArmLRef.current.rotation.x = 0;
              riderArmLRef.current.rotation.y = 0;
              riderArmLRef.current.rotation.z = 0;
              riderArmRRef.current.rotation.x = 0;
              riderArmRRef.current.rotation.y = 0;
              riderArmRRef.current.rotation.z = 0;
            }
          }

          // Crash Debris Burst Animation
          if (crashDustParticlesRef.current && crashDustParticlesRef.current.visible && crashDustVelRef.current) {
            crashDustParticlesRef.current.position.copy(bike.position);
            const posAttr = crashDustParticlesRef.current.geometry.attributes.position as THREE.BufferAttribute;
            const vels = crashDustVelRef.current;
            for (let p = 0; p < posAttr.count; p++) {
              vels[p * 3 + 1] -= 14.0 * dt; // Gravity on rock chips & dirt
              const nx = posAttr.getX(p) + vels[p * 3 + 0] * dt;
              const ny = Math.max(-0.1, posAttr.getY(p) + vels[p * 3 + 1] * dt);
              const nz = posAttr.getZ(p) + vels[p * 3 + 2] * dt;
              posAttr.setXYZ(p, nx, ny, nz);
            }
            posAttr.needsUpdate = true;
          }

          // Update player contact shadow directly beneath wheels on road surface
          if (playerContactShadowRef.current) {
            const pShadow = playerContactShadowRef.current;
            const airClearance = sim.isCrashed ? crashBounceY : Math.max(0, sim.suspensionOffset);
            pShadow.position.set(playerWorldX, playerRoadY + 0.015, playerWorldZ);
            _tempMat.makeBasis(_right, _orthoUp, _forward);
            pShadow.quaternion.setFromRotationMatrix(_tempMat);
            const shadowScale = 1.0 + Math.min(0.65, airClearance * 0.22);
            pShadow.scale.set(shadowScale, 1, shadowScale);
            (pShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
              0.12,
              0.62 - airClearance * 0.16
            );
          }

          // Update dynamic sun directional shadow camera to follow player bike across 6,000m track
          if (sunLightRef.current) {
            sunLightRef.current.target.position.copy(bike.position);
            sunLightRef.current.target.updateMatrixWorld();
            sunLightRef.current.position.set(
              bike.position.x + 36,
              bike.position.y + 58,
              bike.position.z - 46
            );
          }

          // Nitro thruster particles
          if (nitroParticlesRef.current) {
            nitroParticlesRef.current.visible = sim.isBoosting && !sim.isCrashed;
            if (sim.isBoosting && !sim.isCrashed) {
              nitroParticlesRef.current.position.copy(bike.position);
              nitroParticlesRef.current.quaternion.copy(bike.quaternion);
            }
          }
        }

        // =====================================================================
        // AI RIVALS UPDATE, SOLID COLLISION PHYSICS & LIVE POSITION
        // =====================================================================
        const rivals = rivalsStateRef.current;
        let racersAheadOfPlayer = 0;

        // 1. AI Rival Progress, Overtaking Behavior & Intelligent Avoidance
        rivals.forEach((rival) => {
          // AI Speed & Knockdown state
          if (rival.isKnockedDown) {
            rival.knockdownTimer -= dt;
            rival.speedKmh = THREE.MathUtils.lerp(rival.speedKmh, 0, 1 - Math.exp(-6 * dt));
            if (rival.knockdownTimer <= 0) {
              rival.isKnockedDown = false;
              rival.speedKmh = 68;
            }
          } else {
            // AI natural speed variation & drafting
            const targetAiSpeed = 74 + Math.sin(currentTime * 0.001 + rival.laneOffset) * 6;
            rival.speedKmh = THREE.MathUtils.lerp(rival.speedKmh, targetAiSpeed, 1 - Math.exp(-2 * dt));

            // Intelligent AI Collision Avoidance:
            // Check if player or another rival is directly in front along the lane
            const distToPlayer = (sim.progress - rival.progress) * 3700;
            if (distToPlayer > 0 && distToPlayer < 4.2 && Math.abs(rival.laneOffset - sim.laneOffset) < 1.05) {
              // Avoid clipping into player ahead by smoothly swerving into open space
              const avoidDir = rival.laneOffset >= sim.laneOffset ? 1 : -1;
              rival.laneOffset += avoidDir * dt * 1.6;
            }
          }

          // Advance rival progress along spline
          const rivalSpeedMs = rival.speedKmh / 3.6;
          if (sim.hasCrossedFinish && rival.progress >= 0.94) {
            rival.speedKmh = THREE.MathUtils.lerp(rival.speedKmh, 0, 1 - Math.exp(-2.2 * dt));
            rival.progress += (rival.speedKmh / 3.6 * dt) / 3700;
            rival.progress = Math.min(0.985, rival.progress);
          } else {
            rival.progress += (rivalSpeedMs * dt) / 3700;
          }

          if (rival.progress > sim.progress) racersAheadOfPlayer++;
        });

        // 2. Pairwise Mutual Collision Resolution Between All Rivals (Prevent NPC-NPC Phasing)
        for (let i = 0; i < rivals.length; i++) {
          for (let j = i + 1; j < rivals.length; j++) {
            const rA = rivals[i];
            const rB = rivals[j];
            const ds = (rA.progress - rB.progress) * 3700;
            const dl = rA.laneOffset - rB.laneOffset;
            if (Math.abs(ds) < 1.85 && Math.abs(dl) < 0.94) {
              const overlap = 0.94 - Math.abs(dl);
              const push = (dl >= 0 ? 1 : -1) * overlap * 0.52;
              rA.laneOffset = Math.max(-3.3, Math.min(3.3, rA.laneOffset + push));
              rB.laneOffset = Math.max(-3.3, Math.min(3.3, rB.laneOffset - push));
            }
          }
        }

        // 3. Mutual Solid Collision Resolution: Player vs. Each AI Rival
        rivals.forEach((rival) => {
          const dsPlayer = (sim.progress - rival.progress) * 3700;
          const dlPlayer = sim.laneOffset - rival.laneOffset;
          const colLength = rival.isKnockedDown ? 1.5 : 1.85;
          const colWidth = rival.isKnockedDown ? 1.25 : 0.96;

          if (Math.abs(dsPlayer) < colLength && Math.abs(dlPlayer) < colWidth) {
            // Solid physical collision contact! Apply mutual elastic push impulse
            const overlap = colWidth - Math.abs(dlPlayer);
            const pushDir = dlPlayer >= 0 ? 1 : -1;
            const playerPushRatio = rival.isKnockedDown ? 0.85 : 0.52;
            const rivalPushRatio = rival.isKnockedDown ? 0.15 : 0.52;

            sim.laneOffset = Math.max(-3.4, Math.min(3.4, sim.laneOffset + pushDir * overlap * playerPushRatio));
            rival.laneOffset = Math.max(-3.4, Math.min(3.4, rival.laneOffset - pushDir * overlap * rivalPushRatio));

            // Small speed impulse feedback from collision
            if (Math.abs(dsPlayer) < 1.3) {
              if (dsPlayer > 0) {
                // Rival bumped player from behind
                rival.speedKmh = Math.max(50, rival.speedKmh - 5);
              } else {
                // Player bumped rival from behind
                sim.baseSpeed = Math.max(48, sim.baseSpeed - 3);
              }
            }
          }
        });

        // 4. Render and Position Rivals with Exact Ground Contact & Ramp Deck Adherence
        rivals.forEach((rival) => {
          const rivalMeshObj = rivalGroupsRef.current[rival.id];
          if (!rivalMeshObj) return;

          // Clamp rival within safe asphalt track width
          rival.laneOffset = Math.max(-3.4, Math.min(3.4, rival.laneOffset));

          // Sample 3D track for rival
          track.getPointAt(rival.progress, _vecB);
          track.getTangentAt(rival.progress, _vecC).normalize();
          const rNormal = new THREE.Vector3(-_vecC.z, 0, _vecC.x).normalize();

          // Sinuous lane weaving (smoothly damped into a straight line on final sprint)
          const laneDamp = 1 - THREE.MathUtils.smoothstep(rival.progress, 0.88, 0.94);
          const dynamicLane = rival.laneOffset + Math.sin(currentTime * 0.0015 + rival.progress * 10) * 0.25 * laneDamp;
          const rX = _vecB.x + rNormal.x * dynamicLane;
          const rZ = _vecB.z + rNormal.z * dynamicLane;

          // Check if rival hits kicker ramp in center lane (only if within ramp width)
          let rivalElevationOffset = 0;
          let rivalPitch = 0;
          if (Math.abs(dynamicLane) <= 1.82) {
            for (const rampP of rampCheckpoints) {
              const rStart = rampP - rampHalfSpanT;
              const rEnd = rampP + rampHalfSpanT;
              if (rival.progress >= rStart && rival.progress < rEnd) {
                const climb = (rival.progress - rStart) / rampSpanT;
                rivalElevationOffset = THREE.MathUtils.lerp(rampStartH, rampEndH, climb);
                rivalPitch = -rampDeckIncline;
                break;
              } else if (rival.progress >= rEnd && rival.progress < rEnd + 0.012) {
                const airP = (rival.progress - rEnd) / 0.012;
                rivalElevationOffset = THREE.MathUtils.lerp(rampEndH, 0, airP) + Math.sin(airP * Math.PI) * 1.6;
                rivalPitch = -rampDeckIncline * (1 - airP);
                break;
              }
            }
          }

          // Calculate exact road surface elevation for rival (matching 6-vertex asphalt + curb ribbon)
          let rivalRoadY = _vecB.y + 0.03;
          const absRivalLane = Math.abs(dynamicLane);
          if (absRivalLane > 3.5 && absRivalLane <= 4.6) {
            const t = Math.min(1.0, (absRivalLane - 3.5) / 1.1);
            rivalRoadY = THREE.MathUtils.lerp(_vecB.y + 0.03, _vecB.y + 0.055, t);
          } else if (absRivalLane > 4.6) {
            const t = Math.min(1.0, (absRivalLane - 4.6) / 1.6);
            rivalRoadY = THREE.MathUtils.lerp(_vecB.y + 0.055, _vecB.y - 0.40, t);
          }

          // Set base Y above road surface with zero penetration
          const rivalBikeBaseY = rivalRoadY + 0.049;
          rivalMeshObj.group.position.set(rX, rivalBikeBaseY + Math.max(0, rivalElevationOffset), rZ);

          _right.crossVectors(_worldUp, _vecC).normalize();
          _orthoUp.crossVectors(_vecC, _right).normalize();
          _tempMat.makeBasis(_right, _orthoUp, _vecC);
          rivalMeshObj.group.quaternion.setFromRotationMatrix(_tempMat);

          if (Math.abs(rivalPitch) > 0.0001) {
            _tempPitchQuat.setFromAxisAngle(_localX, rivalPitch);
            rivalMeshObj.group.quaternion.multiply(_tempPitchQuat);
          }

          // Knockdown wipeout roll
          if (rival.isKnockedDown) {
            _tempBankQuat.setFromAxisAngle(_vecC, Math.PI / 2.2); // Tilted onto dirt
            rivalMeshObj.group.quaternion.multiply(_tempBankQuat);
            rivalMeshObj.torso.rotation.x = 0.8; // Ragdoll slump
          } else {
            rivalMeshObj.torso.rotation.x = -0.58;
          }

          // Rotate wheels
          const rivalSpeedMs = rival.speedKmh / 3.6;
          rivalMeshObj.frontWheel.rotation.x += (rivalSpeedMs / 0.36) * dt;
          rivalMeshObj.rearWheel.rotation.x += (rivalSpeedMs / 0.36) * dt;

          // Update rival adaptive contact shadow on road surface
          const rAir = Math.max(0, rivalElevationOffset);
          rivalMeshObj.contactShadow.position.set(rX, rivalRoadY + 0.015, rZ);
          _tempMat.makeBasis(_right, _orthoUp, _vecC);
          rivalMeshObj.contactShadow.quaternion.setFromRotationMatrix(_tempMat);
          const rShadowScale = 1.0 + Math.min(0.6, rAir * 0.2);
          rivalMeshObj.contactShadow.scale.set(rShadowScale, 1, rShadowScale);
          (rivalMeshObj.contactShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
            0.12,
            0.58 - rAir * 0.16
          );
        });

        // Player Rank: 1st through 6th
        setPlayerRank(racersAheadOfPlayer + 1);

        // Water Bottle Projectile flight
        if (sim.bottleActive && waterBottleMeshRef.current) {
          sim.bottleProgress += dt * 0.06;
          waterBottleMeshRef.current.visible = true;

          track.getPointAt(sim.bottleProgress, _vecA);
          waterBottleMeshRef.current.position.set(_vecA.x, _vecA.y + 0.8, _vecA.z);
          waterBottleMeshRef.current.rotation.x += dt * 15;
          waterBottleMeshRef.current.rotation.y += dt * 10;

          // Hit check on target rival
          if (sim.bottleTargetId) {
            const targetRival = rivals.find(r => r.id === sim.bottleTargetId);
            if (targetRival && Math.abs(sim.bottleProgress - targetRival.progress) < 0.003) {
              targetRival.isKnockedDown = true;
              targetRival.knockdownTimer = 4.2;
              soundSynth.playBottleShatter();
              soundSynth.playKnockdown();
              sim.dominationScore += 1200;
              sim.knockoutsCount += 1;
              setDominationScore(sim.dominationScore);
              setRivalsKnockedCount(sim.knockoutsCount);

              triggerArcadeBanner(`💧 SNIPER HIT! ${targetRival.name} WIPED OUT!`, 'DIRECT BOTTLE KNOCKOUT', 1200, '#0284c7');
              sim.bottleActive = false;
              waterBottleMeshRef.current.visible = false;
            }
          }

          if (sim.bottleProgress > sim.progress + 0.08) {
            sim.bottleActive = false;
            waterBottleMeshRef.current.visible = false;
          }
        }

        // =====================================================================
        // CAMERA POSITIONING (SMOOTH CINEMATIC & CHASE VIEW - NO CAMERA SHAKE)
        // =====================================================================
        const cam = cameraRef.current;
        if (cam && bike) {
          const bikeForward = new THREE.Vector3(0, 0, 1).applyQuaternion(bike.quaternion);
          const bikeUp = new THREE.Vector3(0, 1, 0).applyQuaternion(bike.quaternion);
          const bikeRight = new THREE.Vector3(1, 0, 0).applyQuaternion(bike.quaternion);

          // Recompute clean player-track upright basis so rivals loop cannot pollute camera orientation
          _right.crossVectors(_worldUp, _forward).normalize();
          _orthoUp.crossVectors(_forward, _right).normalize();

          if (viewMode === 'third-person' || viewMode === 'pov-cinematic' || viewMode === 'ar-passthrough') {
            const isPov = viewMode === 'pov-cinematic' || viewMode === 'ar-passthrough';
            const baseCamBack = isPov
              ? (sim.isBoosting ? 2.1 : 1.55) + crashFallWeight * 0.75
              : (sim.isBoosting ? 3.2 : 2.55) + crashFallWeight * 0.55;
            const baseCamUp = isPov
              ? THREE.MathUtils.lerp(1.36, 0.48, crashFallWeight)
              : THREE.MathUtils.lerp(1.55, 0.92, crashFallWeight);
            const baseCamSide = isPov ? 0.0 : -0.18;

            const refFwd = sim.isCrashed ? _forward : bikeForward;
            const refUp = sim.isCrashed ? _orthoUp : bikeUp;
            const refRight = sim.isCrashed ? _right : bikeRight;

            const targetCamPos = bike.position.clone()
              .sub(refFwd.clone().multiplyScalar(baseCamBack))
              .add(refUp.clone().multiplyScalar(baseCamUp))
              .add(refRight.clone().multiplyScalar(baseCamSide));

            const targetCamLook = bike.position.clone()
              .add(refFwd.clone().multiplyScalar(6.5))
              .add(refUp.clone().multiplyScalar(THREE.MathUtils.lerp(0.92, 0.35, crashFallWeight)))
              .add(refRight.clone().multiplyScalar(0.35));

            if (!sim.camInitialised) {
              sim.chaseSmoothPos.copy(targetCamPos);
              sim.chaseSmoothLook.copy(targetCamLook);
              sim.camInitialised = true;
            }

            const chaseDamp = 1 - Math.exp(-12.0 * dt);
            sim.chaseSmoothPos.lerp(targetCamPos, chaseDamp);
            sim.chaseSmoothLook.lerp(targetCamLook, chaseDamp);

            // Dynamic horizon tilt when tumbling off a rock, smooth upright otherwise
            if (sim.isCrashed && crashFallWeight > 0.01) {
              const tiltFrac = isPov ? 0.58 : 0.25;
              const tiltAngle = crashRollAngle * tiltFrac;
              cam.up.copy(_orthoUp).applyAxisAngle(_forward, tiltAngle).normalize();
            } else {
              cam.up.lerp(_worldUp, 1 - Math.exp(-12 * dt)).normalize();
            }

            // Smooth, stable camera pose without intensive camera shaking
            cam.position.copy(sim.chaseSmoothPos);
            cam.lookAt(sim.chaseSmoothLook);

            // Dynamic Nitro Speed FOV Surge
            const targetFov = sim.isBoosting ? 92 : 74;
            cam.fov = THREE.MathUtils.lerp(cam.fov, targetFov, 1 - Math.exp(-8 * dt));
            cam.updateProjectionMatrix();

          } else if (viewMode === 'aerial-topography') {
            if (aerialCameraRef.current) {
              aerialCameraRef.current.position.set(bike.position.x, bike.position.y + 450, bike.position.z + 180);
              aerialCameraRef.current.lookAt(bike.position.x, bike.position.y, bike.position.z - 200);
            }
          }
        }
      }

      // Update telemetry display
      setCurrentSpeed(Math.round(sim.baseSpeed));
      setCurrentAltitude(Math.round(sim.altitude));
      const totalDynG = parseFloat(sim.gForce.toFixed(2));
      setCurrentGForce(totalDynG);

      // Invoke parent telemetry callback if provided
      if (onTelemetryUpdate) {
        onTelemetryUpdate({
          speedKmh: Math.round(sim.baseSpeed),
          altitudeM: Math.round(sim.altitude),
          inclineGrade: Math.round(sim.rampPitch * 100),
          gForce: totalDynG,
          distanceTraveledM: Math.round(sim.distanceTraveled),
          heartRateBpm: Math.round(145 + (sim.baseSpeed / 120) * 45),
          gear: Math.min(12, Math.max(1, Math.round(sim.baseSpeed / 10))),
          isBraking: sim.isBraking,
          isAirborne: sim.isAirborne,
        });
      }

      // Dynamic Rain Particles (Updating positions around moving player bike)
      const activeWeather = weatherRef.current;
      if ((activeWeather === 'rain' || activeWeather === 'thunderstorm') && rainParticlesRef.current && rainVelocitiesRef.current) {
        const rPosAttr = rainParticlesRef.current.geometry.attributes.position;
        const velocities = rainVelocitiesRef.current;
        const bikeP = bikeRootGroupRef.current ? bikeRootGroupRef.current.position : _tempPos;
        const count = rPosAttr.count;

        for (let i = 0; i < count; i++) {
          let py = rPosAttr.getY(i) - velocities[i] * dt;
          let px = rPosAttr.getX(i);
          let pz = rPosAttr.getZ(i);

          if (py < bikeP.y - 1.5) {
            py = bikeP.y + 42 + Math.random() * 18;
            px = bikeP.x + (Math.random() - 0.5) * 90;
            pz = bikeP.z + (Math.random() - 0.5) * 90;
          }
          if (Math.abs(px - bikeP.x) > 45) {
            px = bikeP.x + (Math.random() - 0.5) * 85;
          }
          if (Math.abs(pz - bikeP.z) > 45) {
            pz = bikeP.z + (Math.random() - 0.5) * 85;
          }
          rPosAttr.setXYZ(i, px, py, pz);
        }
        rPosAttr.needsUpdate = true;
      }

      // Dynamic Lightning Flashes during Thunderstorm
      if (activeWeather === 'thunderstorm' && lightningLightRef.current) {
        lightningTimerRef.current -= dt;
        if (lightningTimerRef.current <= 0) {
          lightningFlashActiveRef.current = true;
          lightningFlashDurationRef.current = 0.22;
          lightningTimerRef.current = 4.0 + Math.random() * 5.0; // Next flash in 4-9s
          
          // Spatial 3D Positional Thunder Strike
          const bikeP = bikeRootGroupRef.current ? bikeRootGroupRef.current.position : _tempPos;
          const flashDist = 160 + Math.random() * 340;
          const flashSide = (Math.random() - 0.5) * 450;
          const flashX = bikeP.x + flashSide;
          const flashY = bikeP.y + 110 + Math.random() * 140;
          const flashZ = bikeP.z - flashDist;

          spatialSoundManager.triggerThunder({
            distance: flashDist,
            x: flashX,
            y: flashY,
            z: flashZ,
            intensity: 1.0,
          });
        }

        if (lightningFlashActiveRef.current) {
          lightningFlashDurationRef.current -= dt;
          if (lightningFlashDurationRef.current <= 0) {
            lightningFlashActiveRef.current = false;
            lightningLightRef.current.intensity = 0;
            setLightningFlashVisible(false);
          } else {
            const isFlicker = Math.sin(lightningFlashDurationRef.current * 48) > 0.15;
            const intensity = isFlicker ? 8.5 : 2.5;
            lightningLightRef.current.intensity = intensity;
            if (bikeRootGroupRef.current) {
              lightningLightRef.current.position.set(
                bikeRootGroupRef.current.position.x + 25,
                bikeRootGroupRef.current.position.y + 70,
                bikeRootGroupRef.current.position.z - 40
              );
            }
            setLightningFlashVisible(isFlicker);
          }
        } else {
          lightningLightRef.current.intensity = 0;
          if (lightningFlashVisible) setLightningFlashVisible(false);
        }
      } else if (lightningLightRef.current && lightningLightRef.current.intensity > 0) {
        lightningLightRef.current.intensity = 0;
        if (lightningFlashVisible) setLightningFlashVisible(false);
      }

      // Spatial Audio engine update with 3D camera spatial listener data
      let cameraAudioData: { position: { x: number; y: number; z: number }; forward: { x: number; y: number; z: number }; up: { x: number; y: number; z: number } } | undefined = undefined;
      if (cameraRef.current) {
        const cam = cameraRef.current;
        const camDir = new THREE.Vector3();
        cam.getWorldDirection(camDir);
        cameraAudioData = {
          position: { x: cam.position.x, y: cam.position.y, z: cam.position.z },
          forward: { x: camDir.x, y: camDir.y, z: camDir.z },
          up: { x: cam.up.x, y: cam.up.y, z: cam.up.z }
        };
      }
      spatialSoundManager.update(sim.baseSpeed, sim.isBraking, sim.isAirborne, true, dt, cameraAudioData, false);

      // Periodic audio telemetry sync for HUD
      if (currentTime - sim.lastFpsUpdate >= 250) {
        const aState = spatialSoundManager.getAudioState();
        setAudioTelemetry({
          windIntensity: Math.round(aState.windIntensity * 100),
          rainIntensity: Math.round(aState.rainIntensity * 100),
          isThunderActive: Date.now() - aState.lastThunderTime < 3400,
        });
      }

      // Real-time Course Minimap 2D Rendering
      if (minimapCanvasRef.current && trackCurveRef.current) {
        drawRealtimeMinimap(
          minimapCanvasRef.current,
          trackCurveRef.current,
          sim.progress,
          sim.laneOffset,
          rivalsStateRef.current,
          currentTime
        );
      }

      // Periodic Checkpoint HUD calculations along 6,000m descent
      if (currentTime - sim.lastFpsUpdate >= 200) {
        const p = sim.progress;
        let nextCp = COURSE_CHECKPOINTS.find((c) => c.progress > p);
        if (!nextCp) nextCp = COURSE_CHECKPOINTS[COURSE_CHECKPOINTS.length - 1];
        const distRemainingM = Math.max(0, Math.round((nextCp.progress - p) * 6000));
        setCheckpointHud({
          name: nextCp.name,
          shortName: nextCp.shortName,
          distRemainingM,
          percent: Math.min(100, Math.round(p * 100)),
        });
      }

      // Render Three.js Scene
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        if (viewMode === 'vr-stereoscopic') {
          // SBS Stereo render
          const w = containerRef.current?.clientWidth || 800;
          const h = containerRef.current?.clientHeight || 500;
          const halfW = w * 0.5;

          if (leftEyeCameraRef.current && rightEyeCameraRef.current && bikeRootGroupRef.current) {
            const bikePos = bikeRootGroupRef.current.position;
            const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(bikeRootGroupRef.current.quaternion);

            leftEyeCameraRef.current.position.set(bikePos.x - 0.032, bikePos.y + 1.25, bikePos.z + 0.15);
            leftEyeCameraRef.current.lookAt(bikePos.x - 0.032 + forward.x * 20, bikePos.y + 1.15 + forward.y * 20, bikePos.z + 0.15 + forward.z * 20);

            rightEyeCameraRef.current.position.set(bikePos.x + 0.032, bikePos.y + 1.25, bikePos.z + 0.15);
            rightEyeCameraRef.current.lookAt(bikePos.x + 0.032 + forward.x * 20, bikePos.y + 1.15 + forward.y * 20, bikePos.z + 0.15 + forward.z * 20);

            rendererRef.current.setScissorTest(true);
            rendererRef.current.setScissor(0, 0, halfW, h);
            rendererRef.current.setViewport(0, 0, halfW, h);
            rendererRef.current.render(sceneRef.current, leftEyeCameraRef.current);

            rendererRef.current.setScissor(halfW, 0, halfW, h);
            rendererRef.current.setViewport(halfW, 0, halfW, h);
            rendererRef.current.render(sceneRef.current, rightEyeCameraRef.current);
            rendererRef.current.setScissorTest(false);
          }
        } else if (viewMode === 'aerial-topography' && aerialCameraRef.current) {
          rendererRef.current.render(sceneRef.current, aerialCameraRef.current);
        } else {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
        }
      }
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, viewMode, speedMultiplier, triggerArcadeBanner]);

  return (
    <div 
      ref={containerRef} 
      className={`relative w-full ${
        isFullscreen 
          ? 'fixed inset-0 z-50 h-screen w-screen rounded-none' 
          : 'h-[490px] sm:h-[620px] lg:h-[720px] rounded-2xl'
      } bg-slate-950 overflow-hidden border border-slate-800 shadow-2xl select-none`}
    >
      {/* Real-World AR Camera Passthrough Stream & Overlay */}
      {viewMode === 'ar-passthrough' && (
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <video
            ref={arVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {!arCameraActive && (
            <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] flex flex-col items-center justify-center p-4">
              <div 
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage: `radial-gradient(circle, #38bdf8 1px, transparent 1px)`,
                  backgroundSize: '24px 24px',
                }}
              />
              <div className="bg-slate-900/95 border border-cyan-500/50 p-4 rounded-2xl max-w-sm text-center shadow-2xl space-y-2.5 pointer-events-auto z-10">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-[#00D4FF] flex items-center justify-center mx-auto border border-cyan-400/40">
                  <Smartphone className="w-5 h-5 animate-pulse" />
                </div>
                <h4 className="text-sm font-bold text-white uppercase tracking-wider font-display">
                  Mode AR Spasial Passthrough Aktif
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Stang sepeda .LGB dan HUD telemetri Cloud Firestore diproyeksikan ke lingkungan fisik dunia nyata Anda.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'environment' } })
                      .then((s) => {
                        if (arVideoRef.current) {
                          arVideoRef.current.srcObject = s;
                          arVideoRef.current.play().catch(() => {});
                        }
                        setArCameraActive(true);
                      })
                      .catch((e) => console.warn('Camera request note:', e));
                  }}
                  className="px-3.5 py-2 bg-gradient-to-r from-[#00D4FF] to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 font-black text-xs rounded-xl shadow cursor-pointer transition-all"
                >
                  Aktifkan Kamera HP untuk Passthrough Nyata
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3D WebGL Canvas */}
      <canvas 
        ref={canvasRef} 
        onPointerDown={() => spatialSoundManager.initContext()}
        className="w-full h-full block cursor-grab active:cursor-grabbing relative z-10" 
      />

      {webglError && (
        <div className="absolute inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-6 text-center">
          <div className="max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-amber-400">WebGL 3D Tidak Tersedia</h3>
            <p className="text-xs text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* Nitro Speed Lines / Tunnel Blur Overlay */}
      {isBoosting && (
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(249,115,22,0.18)_100%)] animate-pulse" />
      )}

      {/* Thunderstorm Lightning Illumination Flash Overlay */}
      {lightningFlashVisible && (
        <div className="pointer-events-none absolute inset-0 bg-white/25 z-20 transition-opacity duration-75" />
      )}

      {/* Rock Collision Wipeout Impact Vignette Overlay */}
      {isCrashedState && (
        <div className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(239,68,68,0.42)_100%)] border-4 border-red-500/40 animate-pulse" />
      )}

      {/* PAUSED / START GAME IN FULLSCREEN OVERLAY */}
      {!isPlaying && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-40 flex flex-col items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center space-y-4 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/25">
              <Play className="w-7 h-7 fill-current ml-0.5" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight uppercase">
                Metropolis Freeride
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Turunan 6.000m Virtual Reality 3D. Mulai balapan langsung dalam tampilan layar penuh untuk pengalaman HP terbaik.
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="w-full py-3.5 px-5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-xl text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-xl shadow-amber-500/30 cursor-pointer animate-pulse active:scale-95 transition-all"
              >
                <Maximize2 className="w-4 h-4" />
                <span>MULAI LAYAR PENUH (FULLSCREEN)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(true);
                  spatialSoundManager.initContext();
                  spatialSoundManager.start();
                }}
                className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold rounded-xl text-xs cursor-pointer border border-slate-700 active:scale-95 transition-all"
              >
                Main di Tampilan Standar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING TOP BAR: DOWNHILL DOMINATION ARCADE RACE HUD */}
      <div className="absolute top-2.5 sm:top-3.5 left-2.5 right-2.5 sm:left-4 sm:right-4 flex items-start justify-between pointer-events-auto gap-2 z-20">
        {/* Left Side: Game Mode, Biome & Control Toggles */}
        <div className="flex flex-col gap-1.5 sm:gap-2 min-w-0">
          {/* Downhill Domination Brand Card */}
          <div className="flex items-center gap-2 sm:gap-2.5 bg-slate-900/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl border border-slate-800 shadow-xl text-xs">
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 fill-amber-500 shrink-0 animate-pulse" />
            <div className="min-w-0">
              <div className="font-extrabold text-amber-400 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs tracking-wide truncate">
                <span>DOWNHILL DOMINATION</span>
                <span className="text-slate-600 hidden sm:inline">·</span>
                <span className="text-emerald-400 font-mono-nums font-bold hidden sm:inline">METROPOLIS FREERIDE</span>
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-300 font-mono-nums flex items-center gap-1.5 sm:gap-2 mt-0.5">
                <span className="text-amber-300 font-bold">SKOR: {dominationScore.toLocaleString()}</span>
                <span>·</span>
                <span className="text-sky-300">TRIK: {stuntsLandedCount}</span>
                <span className="hidden sm:inline">·</span>
                <span className="text-red-400 font-semibold hidden sm:inline">KO: {rivalsKnockedCount}</span>
                <span>·</span>
                <span className="text-emerald-400 font-semibold">{currentFps} FPS</span>
              </div>
            </div>
          </div>

          {/* Quick Toggles: Real-time Weather Controller & Audio */}
          <div className="flex items-center gap-1.5 flex-wrap">


            {/* Audio & Spatial Sound Panel Toggle */}
            <div className="relative">
              <div className="flex items-center bg-slate-900 rounded-lg border border-slate-800 shadow-lg overflow-hidden">
                <button
                  onClick={handleToggleSound}
                  title={isMuted ? 'Nyalakan Audio Spasial' : 'Mute Audio'}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    !isMuted 
                      ? 'bg-emerald-950/80 text-emerald-300' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  <span className="hidden sm:inline font-mono-nums">{isMuted ? 'MUTE' : 'AUDIO ON'}</span>
                </button>
                <button
                  onClick={() => setShowAudioHud(!showAudioHud)}
                  title="Panel Efek Suara Spasial & Volume"
                  className={`p-1.5 border-l border-slate-800 transition-colors cursor-pointer ${
                    showAudioHud ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Spatial Audio & Weather Acoustics Popover */}
              {showAudioHud && (
                <div className="absolute top-full right-0 sm:left-0 sm:right-auto mt-2 w-72 bg-slate-900/98 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 shadow-2xl z-30 space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-extrabold text-white flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-amber-400" />
                      <span>MANAJER AUDIO SPASIAL</span>
                    </span>
                    <span className="text-[10px] font-mono-nums text-slate-400 uppercase font-bold">
                      {isMuted ? '🔇 SENYAP' : '🔊 AKTIF'}
                    </span>
                  </div>

                  {/* Volume Slider */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-300 font-semibold">
                      <span>Volume Master</span>
                      <span className="font-mono-nums text-amber-400">{audioVolume}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={audioVolume}
                      onChange={(e) => handleVolumeChange(parseInt(e.target.value, 10))}
                      className="w-full accent-amber-500 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Dynamic Weather Audio Meters */}
                  <div className="space-y-2 pt-1 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Intensitas Akustik Cuaca Real-time
                    </div>

                    {/* Wind Layer */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1 text-sky-300">
                          <Wind className="w-3.5 h-3.5" />
                          <span>Deru Angin Spasial</span>
                        </span>
                        <span className="font-mono-nums text-slate-300 font-bold">{audioTelemetry.windIntensity}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-sky-500 to-indigo-400 transition-all duration-100" 
                          style={{ width: `${audioTelemetry.windIntensity}%` }}
                        />
                      </div>
                    </div>

                    {/* Rain Layer */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1 text-cyan-300">
                          <CloudRain className="w-3.5 h-3.5" />
                          <span>Gemuruh Hujan Spasial</span>
                        </span>
                        <span className="font-mono-nums text-slate-300 font-bold">{audioTelemetry.rainIntensity}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-100" 
                          style={{ width: `${audioTelemetry.rainIntensity}%` }}
                        />
                      </div>
                    </div>

                    {/* Thunder Layer */}
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="flex items-center gap-1 text-amber-300">
                        <CloudLightning className="w-3.5 h-3.5" />
                        <span>Dentuman Petir 3D</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono-nums transition-colors ${
                        audioTelemetry.isThunderActive
                          ? 'bg-amber-500 text-slate-950 animate-pulse font-black'
                          : weather === 'thunderstorm'
                          ? 'bg-rose-950/80 text-rose-300 border border-rose-800/60'
                          : 'bg-slate-950 text-slate-500'
                      }`}>
                        {audioTelemetry.isThunderActive ? '⚡ STRIKE!' : weather === 'thunderstorm' ? 'SIAGA BADAI' : 'NONAKTIF'}
                      </span>
                    </div>
                  </div>

                  {/* Soundscape Layer Quick Toggles */}
                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <span>Soundscape Spasial</span>
                      <span className="text-[9px] text-amber-400 font-mono">AKTIF/NONAKTIF</span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      {/* Gesekan Ban */}
                      <button
                        onClick={() => spatialSoundManager.setSoundscapeChannel('tireFriction', !soundscapeConfig.tireFriction)}
                        className={`px-2 py-1 rounded font-semibold transition-all flex items-center justify-between border cursor-pointer ${
                          soundscapeConfig.tireFriction 
                            ? 'bg-amber-950/60 text-amber-300 border-amber-600/60 shadow-sm' 
                            : 'bg-slate-950/80 text-slate-500 border-slate-800'
                        }`}
                        title="Aktifkan/nonaktifkan suara gesekan ban"
                      >
                        <span>🚴 Ban & Aspal</span>
                        <span className="font-mono-nums font-bold">{soundscapeConfig.tireFriction ? 'ON' : 'OFF'}</span>
                      </button>

                      {/* Desing Angin */}
                      <button
                        onClick={() => spatialSoundManager.setSoundscapeChannel('windHowl', !soundscapeConfig.windHowl)}
                        className={`px-2 py-1 rounded font-semibold transition-all flex items-center justify-between border cursor-pointer ${
                          soundscapeConfig.windHowl 
                            ? 'bg-sky-950/60 text-sky-300 border-sky-600/60 shadow-sm' 
                            : 'bg-slate-950/80 text-slate-500 border-slate-800'
                        }`}
                        title="Aktifkan/nonaktifkan desing angin kencang"
                      >
                        <span>💨 Desing Angin</span>
                        <span className="font-mono-nums font-bold">{soundscapeConfig.windHowl ? 'ON' : 'OFF'}</span>
                      </button>

                      {/* Burung Hutan */}
                      <button
                        onClick={() => spatialSoundManager.setSoundscapeChannel('forestBirds', !soundscapeConfig.forestBirds)}
                        className={`px-2 py-1 rounded font-semibold transition-all flex items-center justify-between border cursor-pointer ${
                          soundscapeConfig.forestBirds 
                            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-600/60 shadow-sm' 
                            : 'bg-slate-950/80 text-slate-500 border-slate-800'
                        }`}
                        title="Aktifkan/nonaktifkan kicauan burung hutan pinus"
                      >
                        <span>🌲 Burung Hutan</span>
                        <span className="font-mono-nums font-bold">{soundscapeConfig.forestBirds ? 'ON' : 'OFF'}</span>
                      </button>

                      {/* Rintik Hujan */}
                      <button
                        onClick={() => spatialSoundManager.setSoundscapeChannel('rainDroplets', !soundscapeConfig.rainDroplets)}
                        className={`px-2 py-1 rounded font-semibold transition-all flex items-center justify-between border cursor-pointer ${
                          soundscapeConfig.rainDroplets 
                            ? 'bg-cyan-950/60 text-cyan-300 border-cyan-600/60 shadow-sm' 
                            : 'bg-slate-950/80 text-slate-500 border-slate-800'
                        }`}
                        title="Aktifkan/nonaktifkan suara rintik hujan"
                      >
                        <span>🌧️ Rintik Hujan</span>
                        <span className="font-mono-nums font-bold">{soundscapeConfig.rainDroplets ? 'ON' : 'OFF'}</span>
                      </button>

                      {/* Gemuruh Petir */}
                      <button
                        onClick={() => spatialSoundManager.setSoundscapeChannel('thunderRumble', !soundscapeConfig.thunderRumble)}
                        className={`px-2 py-1 rounded font-semibold transition-all flex items-center justify-between border cursor-pointer ${
                          soundscapeConfig.thunderRumble 
                            ? 'bg-purple-950/60 text-purple-300 border-purple-600/60 shadow-sm' 
                            : 'bg-slate-950/80 text-slate-500 border-slate-800'
                        }`}
                        title="Aktifkan/nonaktifkan gemuruh petir 3D"
                      >
                        <span>⚡ Gemuruh Petir</span>
                        <span className="font-mono-nums font-bold">{soundscapeConfig.thunderRumble ? 'ON' : 'OFF'}</span>
                      </button>

                      {/* Dengung Kota */}
                      <button
                        onClick={() => spatialSoundManager.setSoundscapeChannel('cityDrone', !soundscapeConfig.cityDrone)}
                        className={`px-2 py-1 rounded font-semibold transition-all flex items-center justify-between border cursor-pointer ${
                          soundscapeConfig.cityDrone 
                            ? 'bg-indigo-950/60 text-indigo-300 border-indigo-600/60 shadow-sm' 
                            : 'bg-slate-950/80 text-slate-500 border-slate-800'
                        }`}
                        title="Aktifkan/nonaktifkan dengung atmosfer kota"
                      >
                        <span>🏙️ Dengung Kota</span>
                        <span className="font-mono-nums font-bold">{soundscapeConfig.cityDrone ? 'ON' : 'OFF'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-500 leading-tight pt-1">
                    *Audio disintesis secara prosedural via Web Audio API 3D Panner & AudioListener.
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleResetDescent}
              title="Mulai Ulang Turunan"
              className="flex items-center gap-1 px-2 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg border border-slate-800 text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">RESET</span>
            </button>
          </div>
        </div>

        {/* Center: Mountain Descent Mini-Profile with 6 Racers */}
        <div className="hidden xl:flex flex-col items-center bg-slate-900/95 px-4 py-2 rounded-xl border border-slate-800 shadow-xl">
          <div className="text-[10px] text-slate-400 font-semibold tracking-wider flex items-center gap-1 mb-1">
            <Building2 className="w-3 h-3 text-sky-400" />
            <span>PROFIL ELEVASI METROPOLIS & POSISI PEMBALAP</span>
          </div>
          <div className="relative w-48 h-3.5 bg-slate-850 rounded-full border border-slate-700/80 overflow-hidden">
            {/* Mountain descent slope bar */}
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/40 via-amber-500/30 to-red-500/40" />
            {/* Player indicator (Bright Orange) */}
            <div 
              className="absolute top-0 bottom-0 w-2.5 bg-amber-400 rounded-full shadow-[0_0_8px_#f59e0b] -translate-x-1/2 z-10"
              style={{ left: `${Math.min(100, Math.max(0, simStateRef.current.progress * 100))}%` }}
              title="Posisi Anda"
            />
            {/* 5 Rivals indicators */}
            {rivalsStateRef.current.map((r, i) => (
              <div
                key={r.id}
                className="absolute top-0.5 bottom-0.5 w-1.5 rounded-full -translate-x-1/2 opacity-80"
                style={{
                  left: `${Math.min(100, Math.max(0, r.progress * 100))}%`,
                  backgroundColor: r.id === 'rival-1' ? '#ef4444' : r.id === 'rival-2' ? '#a855f7' : r.id === 'rival-3' ? '#06b6d4' : '#eab308',
                }}
                title={r.name}
              />
            ))}
          </div>
          <div className="flex justify-between w-48 text-[9px] text-slate-400 font-mono-nums mt-0.5 font-bold">
            <span>START (SKYLINE)</span>
            <span>FINISH (ARENA)</span>
          </div>
        </div>

        {/* Right Side: Arcade Position Rank, View Mode, Fullscreen & Top-Right Radar 6.000M */}
        <div className="flex flex-col-reverse lg:flex-row items-end lg:items-start gap-1.5 shrink-0">
          <div className="flex items-center justify-end gap-1 sm:gap-1.5 flex-wrap">
            {/* Fullscreen Button - "mulai game nya saat full screen layar" */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-xl border font-black text-[10px] sm:text-xs flex items-center gap-1 shadow-xl transition-all cursor-pointer ${
                isFullscreen
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow-rose-900/40'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 border-amber-300 shadow-amber-500/30 animate-pulse'
              }`}
              title={isFullscreen ? 'Keluar dari Layar Penuh' : 'Mulai Game di Layar Penuh (Fullscreen)'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="font-extrabold">{isFullscreen ? 'KELUAR' : 'LAYAR PENUH'}</span>
            </button>

            {/* Touch Gamepad Visibility Toggle (Mobile) */}
            <button
              type="button"
              onClick={() => setShowTouchControls(!showTouchControls)}
              className={`p-1.5 sm:p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                showTouchControls 
                  ? 'bg-slate-800 text-amber-400 border-amber-500/50' 
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
              title={showTouchControls ? 'Sembunyikan Gamepad Sentuh HP' : 'Tampilkan Gamepad Sentuh HP'}
            >
              <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {/* PS2 Style Position Rank Badge */}
            <div className={`px-2 py-1 sm:px-3 sm:py-1.5 rounded-xl border font-black shadow-xl flex items-center gap-1.5 ${
              playerRank === 1 
                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-amber-500/20' 
                : playerRank === 2 
                ? 'bg-slate-200 text-slate-950 border-white' 
                : playerRank === 3 
                ? 'bg-amber-700 text-white border-amber-500' 
                : 'bg-slate-900 text-slate-200 border-slate-700'
            }`}>
              <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
              <div className="leading-tight text-center">
                <div className="text-[8px] sm:text-[9px] uppercase font-bold tracking-wider opacity-80">POSISI</div>
                <div className="text-xs sm:text-lg font-mono-nums font-black">{playerRank} / 6</div>
              </div>
            </div>

            {/* View Mode Toggle: POV / 3RD / AR PASSTHROUGH */}
            <div className="flex items-center bg-slate-900/95 p-0.5 sm:p-1 rounded-xl border border-slate-800 text-[10px] sm:text-xs">
              <button
                onClick={() => setViewMode('pov-cinematic')}
                className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  viewMode === 'pov-cinematic' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-300 hover:text-white'
                }`}
                title="Sudut Pandang Kamera Stang POV"
              >
                POV
              </button>
              <button
                onClick={() => setViewMode('third-person')}
                className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  viewMode === 'third-person' ? 'bg-amber-500 text-slate-950 font-black' : 'text-slate-300 hover:text-white'
                }`}
                title="Sudut Pandang Orang Ketiga"
              >
                3RD
              </button>
              <button
                onClick={() => setViewMode(viewMode === 'ar-passthrough' ? 'pov-cinematic' : 'ar-passthrough')}
                className={`px-2 py-1 rounded-lg font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  viewMode === 'ar-passthrough'
                    ? 'bg-[#00D4FF] text-slate-950 font-black shadow-md shadow-cyan-500/50 ring-1 ring-cyan-300 animate-pulse'
                    : 'text-[#00D4FF] hover:text-white hover:bg-slate-800'
                }`}
                title="Mode AR Spasial Passthrough Dunia Nyata (.LGB + Cloud Firestore)"
              >
                <Smartphone className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>AR</span>
              </button>
            </div>
          </div>

          {/* TOP-RIGHT CORNER: COMPACT RADAR 6.000M BUTTON & EXPANDABLE MINIMAP */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMinimapExpanded(!isMinimapExpanded)}
              title={isMinimapExpanded ? 'Kecilkan Minimap Radar 6.000M' : 'Perbesar Minimap Radar 6.000M'}
              className="bg-slate-900/95 hover:bg-slate-800/95 backdrop-blur-md rounded-xl border border-slate-700/80 shadow-xl px-2 py-1 sm:px-2.5 sm:py-1.5 flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
            >
              <Navigation className="w-3 h-3 text-amber-400 rotate-45 shrink-0" />
              <div className="text-left leading-none">
                <div className="flex items-center gap-1 font-extrabold text-white text-[9px] sm:text-[10px] tracking-tight">
                  <span>RADAR 6.000M</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                </div>
                <div className="text-[8px] sm:text-[9px] font-mono-nums text-emerald-400 font-bold mt-0.5">
                  {checkpointHud.distRemainingM > 0 ? `${checkpointHud.distRemainingM}m · ${checkpointHud.percent}%` : 'FINISH!'}
                </div>
              </div>
              {isMinimapExpanded ? (
                <Minimize2 className="w-3 h-3 text-slate-400 shrink-0 ml-0.5" />
              ) : (
                <Maximize2 className="w-3 h-3 text-slate-400 shrink-0 ml-0.5" />
              )}
            </button>

            {/* Minimap Canvas Dropdown View */}
            {isMinimapExpanded && (
              <div className="absolute top-full right-0 mt-1.5 w-40 sm:w-44 bg-slate-900/95 backdrop-blur-md rounded-2xl border border-slate-700/80 shadow-2xl p-2 z-40">
                <canvas
                  ref={minimapCanvasRef}
                  width={360}
                  height={400}
                  className="w-full h-[135px] sm:h-[160px] rounded-xl block bg-slate-950 border border-slate-800 shadow-inner"
                />

                {/* Checkpoint & Distance Hud Footer */}
                <div className="mt-1.5 bg-slate-950/85 rounded-lg p-1.5 border border-slate-800/80 space-y-1">
                  <div className="flex items-center justify-between text-[9px] sm:text-[10px]">
                    <span className="text-amber-400 font-bold truncate max-w-[95px]">
                      {checkpointHud.shortName}
                    </span>
                    <span className="font-mono text-emerald-400 font-bold">
                      {checkpointHud.distRemainingM > 0 ? `${checkpointHud.distRemainingM}m` : 'FINISH!'}
                    </span>
                  </div>
                  {/* Visual linear descent progress bar */}
                  <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 via-amber-400 to-emerald-400 transition-all duration-150"
                      style={{ width: `${checkpointHud.percent}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[8px] sm:text-[9px] text-slate-400 font-mono">
                    <span>0m</span>
                    <span className="text-amber-300 font-bold">{checkpointHud.percent}%</span>
                    <span>6.000m</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AR Passthrough Spatial HUD Badge */}
      {viewMode === 'ar-passthrough' && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-slate-900/90 border border-cyan-400/80 px-3.5 py-1.5 rounded-full shadow-[0_0_20px_rgba(0,212,255,0.35)] backdrop-blur-md flex items-center gap-2 text-xs">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
            <span className="font-mono font-bold text-cyan-300 tracking-wider text-[11px] sm:text-xs">
              AR SPASIAL PASSTHROUGH AKTIF
            </span>
            <span className="text-slate-500 hidden sm:inline">|</span>
            <span className="text-[10px] sm:text-[11px] font-mono text-slate-300 hidden sm:inline">
              LGB: <strong className="text-white">{activePlayerModelName || 'player_downhill_redbull_pro.lgb'}</strong>
            </span>
            <span className="text-slate-500 hidden sm:inline">|</span>
            <span className="text-[10px] sm:text-[11px] font-mono text-emerald-400 font-bold">
              FIRESTORE LIVE
            </span>
          </div>
        </div>
      )}

      {/* DYNAMIC FLOATING TRICK & COMBAT CALLOUT BANNER (CENTER) */}
      {arcadeBanner && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 pointer-events-none z-30 animate-bounce">
          <div 
            className="px-6 py-3 rounded-2xl border shadow-2xl backdrop-blur-md flex flex-col items-center justify-center text-center font-black"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              borderColor: arcadeBanner.color,
              boxShadow: `0 0 30px ${arcadeBanner.color}66`,
            }}
          >
            <div className="text-lg md:text-2xl font-display uppercase tracking-wider" style={{ color: arcadeBanner.color }}>
              {arcadeBanner.title}
            </div>
            <div className="text-xs text-slate-300 font-semibold tracking-wide mt-0.5">
              {arcadeBanner.subtext}
            </div>
            {arcadeBanner.score > 0 && (
              <div className="text-sm font-mono-nums font-bold text-amber-300 mt-1">
                +{arcadeBanner.score} POINTS
              </div>
            )}
          </div>
        </div>
      )}

      {/* CELEBRATORY FINISH ARCH BANNER */}
      {hasFinishedState && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 px-6 py-2.5 rounded-xl font-black shadow-2xl flex items-center gap-2 animate-pulse z-20 border border-amber-300 text-sm">
          <Flag className="w-5 h-5 fill-current" />
          <span>FINISH 6.000M! ANDA BERHASIL MENYELESAIKAN DESCENT DOWNHILL DOMINATION!</span>
        </div>
      )}





      {/* LOWER-RIGHT: RADIAL SPEEDOMETER & GEAR HUD (POSITIONED CLEANLY ABOVE THE JUMP BUTTON) */}
      <div className="absolute bottom-24 sm:bottom-28 right-3 sm:right-4 pointer-events-none z-10 scale-90 sm:scale-100 origin-bottom-right">
        <div className="bg-slate-900/95 backdrop-blur-md px-3.5 py-2 sm:px-5 sm:py-3 rounded-2xl border border-slate-800 shadow-2xl flex items-center gap-3 sm:gap-4">
          <div>
            <div className="text-[9px] sm:text-[10px] text-slate-400 tracking-wider font-semibold">SPEED</div>
            <div className="flex items-baseline gap-1">
              <span className={`font-display font-black text-2xl sm:text-4xl font-mono-nums ${
                isBoosting ? 'text-orange-400 animate-pulse' : 'text-amber-400'
              }`}>
                {currentSpeed}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 font-mono-nums">KM/H</span>
            </div>
          </div>

          <div className="h-8 sm:h-10 w-[1px] bg-slate-800" />

          <div>
            <div className="text-[9px] sm:text-[10px] text-slate-400 tracking-wider font-semibold">ELEVASI</div>
            <div className="flex items-baseline gap-1">
              <span className="font-display font-bold text-lg sm:text-2xl text-emerald-400 font-mono-nums">
                {currentAltitude}
              </span>
              <span className="text-[10px] sm:text-xs text-slate-400 font-mono-nums">M</span>
            </div>
          </div>

          <div className="h-8 sm:h-10 w-[1px] bg-slate-800" />

          <div>
            <div className="text-[9px] sm:text-[10px] text-slate-400 tracking-wider font-semibold">
              G-FORCE
            </div>
            <div className="flex items-baseline gap-1">
              <span className={`font-display font-bold text-lg sm:text-2xl font-mono-nums ${
                currentGForce > 2.0 ? 'text-rose-400 animate-pulse font-black' : currentGForce > 1.4 ? 'text-amber-400 font-black' : 'text-sky-400'
              }`}>
                {currentGForce}
              </span>
              <span className="text-[10px] sm:text-xs text-slate-400 font-mono-nums">G</span>
            </div>
          </div>
        </div>
      </div>

      {/* DUAL-THUMB MOBILE GAMEPAD (TOUCH & ERGONOMIC VIRTUAL CONTROLLER) */}
      {showTouchControls && (
        <>
          {/* LEFT THUMB ZONE: STEERING D-PAD & PEDAL CONTROLS */}
          <div className="absolute bottom-3 left-3 z-30 pointer-events-auto select-none touch-none flex flex-col items-center">
            {/* Accelerate Gas Button */}
            <button
              type="button"
              onMouseDown={startGas}
              onMouseUp={stopGas}
              onTouchStart={(e) => { e.preventDefault(); startGas(); }}
              onTouchEnd={(e) => { e.preventDefault(); stopGas(); }}
              className={`w-14 h-11 sm:w-16 sm:h-12 mb-1.5 rounded-xl border flex flex-col items-center justify-center font-black text-[10px] sm:text-xs tracking-wider transition-all cursor-pointer shadow-lg active:scale-95 ${
                activeTouchControl === 'gas'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-emerald-500/40'
                  : 'bg-slate-900/90 hover:bg-slate-850 text-emerald-400 border-emerald-500/40 backdrop-blur-md'
              }`}
            >
              <ArrowUp className="w-4 h-4" />
              <span>GAS</span>
            </button>

            {/* Steer Left and Right Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onMouseDown={startSteerLeft}
                onMouseUp={stopSteer}
                onTouchStart={(e) => { e.preventDefault(); startSteerLeft(); }}
                onTouchEnd={(e) => { e.preventDefault(); stopSteer(); }}
                className={`w-14 h-12 sm:w-16 sm:h-14 rounded-2xl border flex flex-col items-center justify-center font-black text-[10px] sm:text-xs transition-all cursor-pointer shadow-xl active:scale-90 ${
                  activeTouchControl === 'steer-left'
                    ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-amber-500/50 ring-2 ring-amber-400'
                    : 'bg-slate-900/90 hover:bg-slate-850 text-amber-400 border-amber-500/40 backdrop-blur-md'
                }`}
                aria-label="Belok Kiri"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>KIRI</span>
              </button>

              <button
                type="button"
                onMouseDown={startSteerRight}
                onMouseUp={stopSteer}
                onTouchStart={(e) => { e.preventDefault(); startSteerRight(); }}
                onTouchEnd={(e) => { e.preventDefault(); stopSteer(); }}
                className={`w-14 h-12 sm:w-16 sm:h-14 rounded-2xl border flex flex-col items-center justify-center font-black text-[10px] sm:text-xs transition-all cursor-pointer shadow-xl active:scale-90 ${
                  activeTouchControl === 'steer-right'
                    ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-amber-500/50 ring-2 ring-amber-400'
                    : 'bg-slate-900/90 hover:bg-slate-850 text-amber-400 border-amber-500/40 backdrop-blur-md'
                }`}
                aria-label="Belok Kanan"
              >
                <ArrowRight className="w-5 h-5" />
                <span>KANAN</span>
              </button>
            </div>

            {/* Brake / Rem Button */}
            <button
              type="button"
              onMouseDown={startBrake}
              onMouseUp={stopBrake}
              onTouchStart={(e) => { e.preventDefault(); startBrake(); }}
              onTouchEnd={(e) => { e.preventDefault(); stopBrake(); }}
              className={`w-14 h-11 sm:w-16 sm:h-12 mt-1.5 rounded-xl border flex flex-col items-center justify-center font-black text-[10px] sm:text-xs tracking-wider transition-all cursor-pointer shadow-lg active:scale-95 ${
                activeTouchControl === 'brake'
                  ? 'bg-rose-500 text-white border-rose-300 shadow-rose-500/50'
                  : 'bg-slate-900/90 hover:bg-slate-850 text-rose-400 border-rose-500/40 backdrop-blur-md'
              }`}
            >
              <ArrowDown className="w-4 h-4" />
              <span>REM</span>
            </button>
          </div>

          {/* RIGHT THUMB ZONE: SINGLE DEDICATED JUMP BUTTON AT BOTTOM RIGHT OF THE SCREEN */}
          <div className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 pointer-events-auto select-none touch-none">
            <button
              type="button"
              onClick={() => triggerJump(1.4)}
              className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 hover:from-emerald-500 hover:to-cyan-300 text-slate-950 font-black rounded-2xl border-2 border-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.5)] flex flex-col items-center justify-center gap-1 active:scale-90 transition-transform cursor-pointer"
              title="Lompat / Bunny Hop"
            >
              <ArrowUp className="w-6 h-6 sm:w-7 sm:h-7 stroke-[3]" />
              <span className="tracking-wider text-[11px] sm:text-xs uppercase font-extrabold">LOMPAT</span>
            </button>
          </div>
        </>
      )}

      {/* DESKTOP KEYBOARD CONTROLS HINT (HIDDEN ON SMALL SCREENS) */}
      <div className="hidden lg:flex absolute bottom-2 left-1/2 -translate-x-1/2 items-center gap-2 px-3 py-1 bg-slate-950/80 backdrop-blur-md rounded-lg border border-slate-800 text-[10px] text-slate-400 font-mono pointer-events-none z-10">
        <span>KONTROL: [A/D] KEMUDI</span>
        <span>·</span>
        <span>[W/S] GAS/REM</span>
        <span>·</span>
        <span>[SPASI] LOMPAT</span>
      </div>

      {/* DOWNHILL DOMINATION RESULTS / PODIUM MODAL */}
      {showScoreModal && (
        <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-40 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/50 rounded-2xl p-6 max-w-md w-full shadow-2xl text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400">
              <Trophy className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-2xl font-black text-white font-display">
                PODIUM DOWNHILL DOMINATION
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Descent 6.000 Meter Berhasil Ditembus
              </p>
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-2 gap-2.5 text-left text-xs bg-slate-950 p-4 rounded-xl border border-slate-800 font-mono-nums">
              <div>
                <span className="text-slate-400 block text-[10px]">POSISI FINISH</span>
                <span className="text-amber-400 font-black text-lg font-display">#{playerRank} DARI 6</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">TOTAL SKOR</span>
                <span className="text-white font-black text-lg">{dominationScore.toLocaleString()} PTS</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">TRIK FREESTYLE</span>
                <span className="text-emerald-400 font-bold text-base">{stuntsLandedCount} LANDED</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">RIVALS KNOCKED OUT</span>
                <span className="text-red-400 font-bold text-base">{rivalsKnockedCount} K.O.</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">KECEPATAN PUNCAK</span>
                <span className="text-amber-300 font-bold text-base">{Math.round(topSpeedAchieved)} KM/H</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">WAKTU TEMPUH</span>
                <span className="text-sky-300 font-bold text-base">{Math.round(raceElapsedSeconds)} DETIK</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2.5">
              <button
                onClick={handleResetDescent}
                className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Balap Lagi
              </button>
              {onSaveDominationScore && (
                <button
                  onClick={handleSaveScore}
                  disabled={hasSavedScore}
                  className={`flex-1 py-2.5 px-4 font-bold rounded-xl text-xs transition-colors cursor-pointer ${
                    hasSavedScore 
                      ? 'bg-emerald-600 text-white' 
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                  }`}
                >
                  {hasSavedScore ? '✓ Tersimpan di Cloud' : 'Simpan ke Cloud'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
