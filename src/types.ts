export interface PromptItem {
  id: string;
  title: string;
  titleId: string;
  category: 'vr-headset' | 'ai-video' | 'ue5-engine' | 'director-script' | 'project-showcase' | 'glb-asset' | 'branding-intro' | 'ui-loading-legal' | 'ar-spatial-lgb';
  targetPlatform: string;
  aspectRatio: string;
  cameraPerspective: string;
  speedRating: string;
  topographyType: string;
  promptTextEn: string;
  promptTextId: string;
  negativePrompt?: string;
  technicalParameters: {
    lens?: string;
    fps?: string;
    fov?: string;
    lighting?: string;
    motionSpeed?: string;
    audioDesign?: string;
    topographyFeatures?: string;
  };
  keyMoments?: {
    timestamp: string;
    title: string;
    visualAction: string;
    audioCue: string;
  }[];
}

export interface TerrainPreset {
  id: string;
  name: string;
  nameId: string;
  description: string;
  elevationDrop: number; // in meters
  steepnessGrade: number; // in %
  roughness: number;
  topographyColor: string;
  wireframeColor: string;
  fogColor: number;
  ambientLightColor: number;
  sunColor: number;
  skyColor: string;
}

export interface TelemetryData {
  speedKmh: number;
  altitudeM: number;
  inclineGrade: number;
  gForce: number;
  distanceTraveledM: number;
  heartRateBpm: number;
  gear: number;
  isBraking: boolean;
  isAirborne: boolean;
}

export type ViewMode = 'pov-cinematic' | 'vr-stereoscopic' | 'aerial-topography' | 'third-person' | 'ar-passthrough';

export type WeatherCondition = 'sunny' | 'rain' | 'night-fog' | 'thunderstorm';

export interface LgbModelAsset {
  id: string;
  name: string;
  type: 'player' | 'npc';
  sizeBytes: number;
  uploadedAt: string;
  status: 'active' | 'ready' | 'inactive';
  validationStatus: 'valid' | 'warning' | 'invalid';
  headerSignature: string;
  triangles: number;
  bonesCount: number;
  textureCount: number;
  isLoadedInGame: boolean;
  version: string;
  formatVersion?: string;
  notes?: string;
  userId?: string;
  storageUrl?: string;
  storagePath?: string;
  storageBucket?: string;
  storageProvider?: 'firebase_storage' | 'local_cache' | 'hybrid';
}

export type AdminSection = 'dashboard' | 'upload-player' | 'upload-npc' | 'file-list' | 'settings';

export type StuntType = 'superman' | 'cancan' | 'barspin' | 'tailwhip' | 'backflip' | 'tabletop' | 'nac-nac' | 'none';
export type CombatAction = 'punch-left' | 'punch-right' | 'kick-left' | 'kick-right' | 'bottle-throw' | 'none';

export interface RivalRacerData {
  id: string;
  name: string;
  riderTitle: string;
  bikeColor: number;
  jerseyColor: number;
  helmetColor: number;
  pantsColor: number;
  progress: number;
  speedKmh: number;
  laneOffset: number; // Lateral offset from road center (-2.2 to +2.2m)
  isKnockedDown: boolean;
  knockdownTimer: number;
  wipeoutRoll: number;
  aggression: number;
}

export interface StuntScoreEvent {
  id: string;
  name: string;
  points: number;
  multiplier: number;
  tier: 'RADICAL' | 'INSANE' | 'DOMINATION' | 'GODLIKE';
}

export interface DownhillDominationStats {
  score: number;
  adrenaline: number; // 0 to 100
  isBoosting: boolean;
  comboCount: number;
  rivalsKnockedOut: number;
  stuntsCompleted: number;
  racePosition: number;
  totalRacers: number;
  distanceRemainingM: number;
  topSpeedKmh: number;
  hasFinished: boolean;
  finishTimeSec: number;
}

export type AgeBracket = 'under13' | 'teen13to17' | 'adult18plus';

export interface UserAgeProfile {
  bracket: AgeBracket;
  verifiedAt: string;
  isConfirmed: boolean;
  ratingCode: 'ESRB-TEEN' | 'PEGI-12';
}

export interface PrivacyConsentState {
  hasAccepted: boolean;
  acceptedAt: string;
  version: string;
}

export interface SoundscapeConfig {
  tireFriction: boolean;   // Suara gesekan ban di aspal / jalan
  windHowl: boolean;       // Desing hembusan angin kencang
  forestBirds: boolean;    // Kicauan burung hutan pinus 3D
  rainDroplets: boolean;   // Suara rintik hujan & cipratan air
  thunderRumble: boolean;  // Gemuruh petir 3D & guntur
  cityDrone: boolean;      // Dengung atmosfer kota & frekuensi sub-bass
  gameplayFx: boolean;     // Efek suara gameplay (trik, nitro, knockout)
}

export interface SoundscapeVolumes {
  tireFriction: number;    // 0 - 100
  windHowl: number;        // 0 - 100
  forestBirds: number;     // 0 - 100
  rainDroplets: number;    // 0 - 100
  thunderRumble: number;   // 0 - 100
  cityDrone: number;       // 0 - 100
  gameplayFx: number;      // 0 - 100
}

export interface CloudSavedPrompt {
  id: string;
  userId: string;
  title: string;
  category: string;
  promptText: string;
  arMode?: 'spatial-passthrough' | 'tabletop' | 'street-anchor' | 'webxr-hit-test';
  lgbModelName?: string;
  terrainId?: string;
  createdAt: string;
}


