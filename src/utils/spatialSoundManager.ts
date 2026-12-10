// Spatial Sound Effects Manager with Dynamic Weather Integration
// Pure Web Audio API synthesis - zero external audio asset dependencies.

import { WeatherCondition, SoundscapeConfig, SoundscapeVolumes } from '../types';

export const DEFAULT_SOUNDSCAPE_CONFIG: SoundscapeConfig = {
  tireFriction: true,
  windHowl: true,
  forestBirds: true,
  rainDroplets: true,
  thunderRumble: true,
  cityDrone: true,
  gameplayFx: true,
};

export const DEFAULT_SOUNDSCAPE_VOLUMES: SoundscapeVolumes = {
  tireFriction: 85,
  windHowl: 90,
  forestBirds: 80,
  rainDroplets: 85,
  thunderRumble: 95,
  cityDrone: 55,
  gameplayFx: 90,
};

export interface SpatialAudioState {
  isMuted: boolean;
  masterVolume: number;
  weather: WeatherCondition;
  windIntensity: number; // 0 - 1
  rainIntensity: number; // 0 - 1
  currentSpeedKmh: number;
  lastThunderTime: number;
  audioActive: boolean;
  soundscapeConfig: SoundscapeConfig;
  soundscapeVolumes: SoundscapeVolumes;
}

export interface ThunderOptions {
  distance?: number; // meters from listener (e.g. 100 - 1200)
  x?: number;        // 3D position X
  y?: number;        // 3D position Y
  z?: number;        // 3D position Z
  intensity?: number; // 0.0 - 1.0
}

export class SpatialSoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private isRunning: boolean = false;
  private masterGain: GainNode | null = null;
  private masterVolume: number = 0.85;

  // Soundscape Layer Configuration & Channel Volumes
  private soundscapeConfig: SoundscapeConfig = { ...DEFAULT_SOUNDSCAPE_CONFIG };
  private soundscapeVolumes: SoundscapeVolumes = { ...DEFAULT_SOUNDSCAPE_VOLUMES };

  // Forest Songbird Procedural Timer
  private birdTimer: number = 0;
  private nextBirdInterval: number = 3.5;

  // Active Weather State
  private currentWeather: WeatherCondition = 'sunny';
  private targetRainGain: number = 0;
  private targetWindGain: number = 0.05;
  private windTurbulenceBase: number = 0.15;
  private gustTimer: number = 0;
  private gustFactor: number = 1.0;

  // 1. Spatial Wind Engine
  private windNoiseNode: AudioBufferSourceNode | null = null;
  private windFilterBand: BiquadFilterNode | null = null;
  private windFilterLow: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private windPanner: StereoPannerNode | null = null;

  // 2. Spatial Rain Engine
  private rainNoiseNode: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainDropletFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private rainPannerLeft: StereoPannerNode | null = null;
  private rainPannerRight: StereoPannerNode | null = null;

  // 3. Ambient Urban / Atmosphere Drone
  private ambientToneGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientOsc: OscillatorNode | null = null;

  // 4. Tire Tread & Road Friction Channel
  private tireNoiseNode: AudioBufferSourceNode | null = null;
  private tireFilter: BiquadFilterNode | null = null;
  private tireGain: GainNode | null = null;

  // Listeners for UI state reactivity
  private stateListeners: Set<(state: SpatialAudioState) => void> = new Set();

  // Telemetry caching
  private lastSpeed: number = 76;
  private lastThunderTimestamp: number = 0;

  constructor() {
    // Restore persisted soundscape settings if available
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedConfig = localStorage.getItem('downhill_soundscape_config');
        if (savedConfig) {
          this.soundscapeConfig = { ...DEFAULT_SOUNDSCAPE_CONFIG, ...JSON.parse(savedConfig) };
        }
        const savedVols = localStorage.getItem('downhill_soundscape_volumes');
        if (savedVols) {
          this.soundscapeVolumes = { ...DEFAULT_SOUNDSCAPE_VOLUMES, ...JSON.parse(savedVols) };
        }
      }
    } catch (e) {
      console.warn('Could not read soundscape preferences:', e);
    }
  }

  /**
   * Initializes the Web Audio Context and audio graph
   */
  public initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;
      this.ctx = new AudioContextClass();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  /**
   * Start procedural audio nodes
   */
  public start() {
    if (this.isRunning) return;
    const ctx = this.initContext();
    if (!ctx) return;

    this.isRunning = true;

    // Master Output Bus
    this.masterGain = ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, ctx.currentTime);
    this.masterGain.connect(ctx.destination);

    // Generate Shared Noise Buffers (Brown & Pink textured noise)
    const bufferSize = ctx.sampleRate * 3; // 3 seconds looping noise
    const noiseBuffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
    const leftChannel = noiseBuffer.getChannelData(0);
    const rightChannel = noiseBuffer.getChannelData(1);

    let lastOutL = 0.0;
    let lastOutR = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const whiteL = Math.random() * 2 - 1;
      const whiteR = Math.random() * 2 - 1;

      // Brown/Pink integrated noise for aerodynamic air rushing
      lastOutL = (lastOutL + 0.025 * whiteL) / 1.025;
      lastOutR = (lastOutR + 0.025 * whiteR) / 1.025;

      leftChannel[i] = lastOutL * 3.6;
      rightChannel[i] = lastOutR * 3.6;
    }

    // High frequency droplet noise buffer
    const dropBufferSize = ctx.sampleRate * 2;
    const dropletBuffer = ctx.createBuffer(2, dropBufferSize, ctx.sampleRate);
    const dropL = dropletBuffer.getChannelData(0);
    const dropR = dropletBuffer.getChannelData(1);
    for (let i = 0; i < dropBufferSize; i++) {
      dropL[i] = (Math.random() * 2 - 1) * (Math.random() > 0.82 ? 1.0 : 0.25);
      dropR[i] = (Math.random() * 2 - 1) * (Math.random() > 0.82 ? 1.0 : 0.25);
    }

    // =========================================================================
    // 1. SPATIAL WIND ENGINE
    // =========================================================================
    this.windNoiseNode = ctx.createBufferSource();
    this.windNoiseNode.buffer = noiseBuffer;
    this.windNoiseNode.loop = true;

    this.windFilterBand = ctx.createBiquadFilter();
    this.windFilterBand.type = 'bandpass';
    this.windFilterBand.frequency.value = 420;
    this.windFilterBand.Q.value = 1.1;

    this.windFilterLow = ctx.createBiquadFilter();
    this.windFilterLow.type = 'lowpass';
    this.windFilterLow.frequency.value = 1400;

    this.windGain = ctx.createGain();
    this.windGain.gain.setValueAtTime(0.04, ctx.currentTime);

    if (ctx.createStereoPanner) {
      this.windPanner = ctx.createStereoPanner();
      this.windPanner.pan.value = 0.0;
      this.windNoiseNode.connect(this.windFilterBand);
      this.windFilterBand.connect(this.windFilterLow);
      this.windFilterLow.connect(this.windGain);
      this.windGain.connect(this.windPanner);
      this.windPanner.connect(this.masterGain);
    } else {
      this.windNoiseNode.connect(this.windFilterBand);
      this.windFilterBand.connect(this.windFilterLow);
      this.windFilterLow.connect(this.windGain);
      this.windGain.connect(this.masterGain);
    }
    this.windNoiseNode.start(0);

    // =========================================================================
    // 2. SPATIAL RAIN ENGINE (SPLITTER & DROPLETS)
    // =========================================================================
    this.rainNoiseNode = ctx.createBufferSource();
    this.rainNoiseNode.buffer = dropletBuffer;
    this.rainNoiseNode.loop = true;

    // Continuous downpour wash filter
    this.rainFilter = ctx.createBiquadFilter();
    this.rainFilter.type = 'highpass';
    this.rainFilter.frequency.value = 1100;

    // Resonant droplet splatter filter
    this.rainDropletFilter = ctx.createBiquadFilter();
    this.rainDropletFilter.type = 'peaking';
    this.rainDropletFilter.frequency.value = 3200;
    this.rainDropletFilter.Q.value = 1.8;
    this.rainDropletFilter.gain.value = 6.0;

    this.rainGain = ctx.createGain();
    // Start with current weather's initial rain level
    const initialRain = this.currentWeather === 'rain' ? 0.65 : this.currentWeather === 'thunderstorm' ? 0.95 : this.currentWeather === 'night-fog' ? 0.18 : 0.0;
    this.rainGain.gain.setValueAtTime(initialRain, ctx.currentTime);

    this.rainNoiseNode.connect(this.rainFilter);
    this.rainFilter.connect(this.rainDropletFilter);
    this.rainDropletFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    this.rainNoiseNode.start(0);

    // =========================================================================
    // 3. TIRE / GROUND ROAD FRICTION
    // =========================================================================
    this.tireNoiseNode = ctx.createBufferSource();
    this.tireNoiseNode.buffer = noiseBuffer;
    this.tireNoiseNode.loop = true;

    this.tireFilter = ctx.createBiquadFilter();
    this.tireFilter.type = 'lowpass';
    this.tireFilter.frequency.value = 850;

    this.tireGain = ctx.createGain();
    this.tireGain.gain.setValueAtTime(0.06, ctx.currentTime);

    this.tireNoiseNode.connect(this.tireFilter);
    this.tireFilter.connect(this.tireGain);
    this.tireGain.connect(this.masterGain);
    this.tireNoiseNode.start(0);

    // =========================================================================
    // 4. ATMOSPHERIC URBAN RESONANCE DRONE (NIGHT FOG / OVERCAST PRESSURE)
    // =========================================================================
    try {
      this.ambientOsc = ctx.createOscillator();
      this.ambientOsc.type = 'sine';
      this.ambientOsc.frequency.setValueAtTime(55, ctx.currentTime); // Deep 55Hz city hum

      this.ambientFilter = ctx.createBiquadFilter();
      this.ambientFilter.type = 'lowpass';
      this.ambientFilter.frequency.setValueAtTime(120, ctx.currentTime);

      this.ambientToneGain = ctx.createGain();
      const initialHum = this.currentWeather === 'night-fog' ? 0.12 : this.currentWeather === 'thunderstorm' ? 0.20 : 0.02;
      this.ambientToneGain.gain.setValueAtTime(initialHum, ctx.currentTime);

      this.ambientOsc.connect(this.ambientFilter);
      this.ambientFilter.connect(this.ambientToneGain);
      this.ambientToneGain.connect(this.masterGain);
      this.ambientOsc.start(0);
    } catch {
      // Ignored if oscillator fails
    }

    // Apply current weather configuration immediately
    this.applyWeatherParameters(this.currentWeather, true);
  }

  /**
   * Set Weather condition with smooth acoustic crossfade
   */
  public setWeather(condition: WeatherCondition) {
    this.currentWeather = condition;
    this.applyWeatherParameters(condition, false);
  }

  private applyWeatherParameters(condition: WeatherCondition, immediate: boolean = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const rampTime = immediate ? 0.05 : 1.2;

    switch (condition) {
      case 'sunny':
        // Crisp, laminar, minimal turbulence, zero rain, bright high-speed flow
        this.targetRainGain = 0.0;
        this.windTurbulenceBase = 0.12;
        if (this.rainGain) {
          this.rainGain.gain.setTargetAtTime(0.0, now, rampTime);
        }
        if (this.ambientToneGain) {
          this.ambientToneGain.gain.setTargetAtTime(0.01, now, rampTime);
        }
        if (this.windFilterBand) {
          this.windFilterBand.Q.setTargetAtTime(0.9, now, rampTime);
        }
        break;

      case 'rain':
        // Steady rainfall patter, damp pavement tire swish, moderate wind buffeting
        this.targetRainGain = 0.65;
        this.windTurbulenceBase = 0.40;
        if (this.rainGain) {
          this.rainGain.gain.setTargetAtTime(0.65, now, rampTime);
        }
        if (this.rainFilter) {
          this.rainFilter.frequency.setTargetAtTime(1000, now, rampTime);
        }
        if (this.ambientToneGain) {
          this.ambientToneGain.gain.setTargetAtTime(0.06, now, rampTime);
        }
        if (this.windFilterBand) {
          this.windFilterBand.Q.setTargetAtTime(1.3, now, rampTime);
        }
        break;

      case 'night-fog':
        // Eerie nocturnal calm, soft damp drizzle hum, resonant low-frequency breeze
        this.targetRainGain = 0.18;
        this.windTurbulenceBase = 0.25;
        if (this.rainGain) {
          this.rainGain.gain.setTargetAtTime(0.18, now, rampTime);
        }
        if (this.rainFilter) {
          this.rainFilter.frequency.setTargetAtTime(1400, now, rampTime); // Softer misty hiss
        }
        if (this.ambientToneGain) {
          this.ambientToneGain.gain.setTargetAtTime(0.14, now, rampTime); // City neon hum
        }
        if (this.windFilterBand) {
          this.windFilterBand.Q.setTargetAtTime(1.6, now, rampTime); // Whistling night wind
        }
        break;

      case 'thunderstorm':
        // Torrential downpour, aggressive tempest gusts, heavy barometric drone
        this.targetRainGain = 0.95;
        this.windTurbulenceBase = 0.85;
        if (this.rainGain) {
          this.rainGain.gain.setTargetAtTime(0.95, now, rampTime);
        }
        if (this.rainFilter) {
          this.rainFilter.frequency.setTargetAtTime(800, now, rampTime); // Heavy droplet impact
        }
        if (this.ambientToneGain) {
          this.ambientToneGain.gain.setTargetAtTime(0.24, now, rampTime); // Electric pre-storm rumble
        }
        if (this.windFilterBand) {
          this.windFilterBand.Q.setTargetAtTime(1.1, now, rampTime);
        }
        break;
    }
  }

  /**
   * Continuous dynamic update called in the 60 FPS animation loop
   */
  public update(
    speedKmh: number, 
    isBraking: boolean, 
    isAirborne: boolean, 
    isSmoothTrack: boolean = true, 
    dt: number = 0.016,
    cameraData?: {
      position: { x: number; y: number; z: number };
      forward: { x: number; y: number; z: number };
      up: { x: number; y: number; z: number };
    },
    isRockGarden: boolean = false
  ) {
    if (!this.isRunning || !this.ctx || this.isMuted) return;

    this.lastSpeed = speedKmh;
    const now = this.ctx.currentTime;
    const normalizedSpeed = Math.min(Math.max(speedKmh / 90, 0), 1.35); // 0 to 1.35 (120 km/h)

    // 1. Gust oscillation for weather-dependent organic wind variation
    this.gustTimer += dt * (this.currentWeather === 'thunderstorm' ? 2.5 : 1.2);
    const gustOscillation = (Math.sin(this.gustTimer) * 0.4 + Math.cos(this.gustTimer * 0.63) * 0.3);
    this.gustFactor = 1.0 + gustOscillation * this.windTurbulenceBase;

    // 2. Wind volume & pitch modulation based on speed and weather
    if (this.windGain && this.windFilterBand && this.windFilterLow) {
      if (!this.soundscapeConfig.windHowl) {
        this.windGain.gain.setTargetAtTime(0.0001, now, 0.05);
      } else {
        const speedPower = Math.pow(normalizedSpeed, 1.7);
        const baseGain = (0.03 + speedPower * 0.45) * this.gustFactor;
        // When thunderstorm is active, wind howls even louder
        const weatherMultiplier = this.currentWeather === 'thunderstorm' 
          ? 1.45 
          : this.currentWeather === 'rain' 
          ? 1.15 
          : this.currentWeather === 'night-fog' 
          ? 0.9 
          : 1.0;

        const channelVolumeScale = (this.soundscapeVolumes.windHowl / 100);
        const targetWindGain = Math.min(0.75, baseGain * weatherMultiplier * channelVolumeScale);
        this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.06);

        // Pitch response: high-speed aerodynamic rush (400Hz up to 1500Hz)
        const baseFreq = (isSmoothTrack && !isRockGarden) ? 440 : 340;
        const targetFreq = baseFreq + normalizedSpeed * 960 + (this.gustFactor - 1.0) * 180;
        this.windFilterBand.frequency.setTargetAtTime(Math.max(180, targetFreq), now, 0.06);

        // High-speed air cutoff opening
        this.windFilterLow.frequency.setTargetAtTime(1200 + normalizedSpeed * 2200, now, 0.08);

        // Dynamic subtle wind panning sway
        if (this.windPanner) {
          const panSway = Math.sin(this.gustTimer * 0.8) * 0.25;
          this.windPanner.pan.setTargetAtTime(panSway, now, 0.1);
        }
      }
    }

    // 3. Rain dynamic volume & velocity splash
    if (this.rainGain) {
      if (!this.soundscapeConfig.rainDroplets) {
        this.rainGain.gain.setTargetAtTime(0.0001, now, 0.05);
      } else {
        const channelVolumeScale = (this.soundscapeVolumes.rainDroplets / 100);
        const speedRainBoost = 1.0 + (normalizedSpeed * 0.35);
        const targetRain = this.targetRainGain * speedRainBoost * channelVolumeScale;
        this.rainGain.gain.setTargetAtTime(targetRain, now, 0.08);
      }
    }

    // 4. Tire road friction update (smooth asphalt vs wet slip vs violent rocky scree)
    if (this.tireGain && this.tireFilter) {
      if (!this.soundscapeConfig.tireFriction) {
        this.tireGain.gain.setTargetAtTime(0.0001, now, 0.05);
      } else {
        const isWet = this.currentWeather === 'rain' || this.currentWeather === 'thunderstorm';
        let targetTireGain = 0;

        if (isAirborne) {
          targetTireGain = 0.002;
        } else if (isRockGarden || !isSmoothTrack) {
          // High-intensity violent rock garden chatter & deep gravel crunching
          targetTireGain = 0.08 + normalizedSpeed * 0.44;
        } else if (isWet) {
          // Wet tires produce a distinct slick hiss + water spray sound
          targetTireGain = 0.03 + normalizedSpeed * 0.22;
        } else {
          // Velvety smooth tire purr on asphalt
          targetTireGain = 0.02 + normalizedSpeed * 0.18;
        }

        const channelVolumeScale = (this.soundscapeVolumes.tireFriction / 100);
        this.tireGain.gain.setTargetAtTime(targetTireGain * channelVolumeScale, now, 0.04);

        const targetTireFreq = isBraking
          ? 1650 // High braking friction
          : isRockGarden || !isSmoothTrack
          ? (900 + normalizedSpeed * 850) // Sharp jagged boulder impacts & gravel chatter
          : isWet
          ? (550 + normalizedSpeed * 650) // High spray splash
          : (380 + normalizedSpeed * 450);

        this.tireFilter.frequency.setTargetAtTime(targetTireFreq, now, 0.04);
      }
    }

    // 5. Ambient Urban City Atmosphere Drone (Sub-bass pressure)
    if (this.ambientToneGain) {
      if (!this.soundscapeConfig.cityDrone) {
        this.ambientToneGain.gain.setTargetAtTime(0.0001, now, 0.05);
      } else {
        const channelVolumeScale = (this.soundscapeVolumes.cityDrone / 100);
        const baseHum = this.currentWeather === 'night-fog' ? 0.14 : this.currentWeather === 'thunderstorm' ? 0.22 : 0.03;
        this.ambientToneGain.gain.setTargetAtTime(baseHum * channelVolumeScale, now, 0.1);
      }
    }

    // 6. Forest Songbirds Procedural Trigger (Active in pine forest canopy)
    if (this.soundscapeConfig.forestBirds && !this.isMuted) {
      this.birdTimer += dt;
      if (this.birdTimer >= this.nextBirdInterval) {
        this.birdTimer = 0;
        this.nextBirdInterval = 3.2 + Math.random() * 4.8; // Every 3.2 - 8.0s
        // Songbirds sing frequently in sunny weather and morning fog, rare in heavy storm
        const birdProbability = this.currentWeather === 'thunderstorm' 
          ? 0.15 
          : this.currentWeather === 'rain' 
          ? 0.35 
          : 0.88;
        if (Math.random() < birdProbability) {
          this.playBirdChirp();
        }
      }
    }

    // 5. Update Web Audio 3D Spatial Listener position & orientation
    if (cameraData && this.ctx.listener) {
      try {
        const { position, forward, up } = cameraData;
        const l = this.ctx.listener;
        if (l.positionX) {
          l.positionX.setTargetAtTime(position.x, now, 0.05);
          l.positionY.setTargetAtTime(position.y, now, 0.05);
          l.positionZ.setTargetAtTime(position.z, now, 0.05);
          l.forwardX.setTargetAtTime(forward.x, now, 0.05);
          l.forwardY.setTargetAtTime(forward.y, now, 0.05);
          l.forwardZ.setTargetAtTime(forward.z, now, 0.05);
          l.upX.setTargetAtTime(up.x, now, 0.05);
          l.upY.setTargetAtTime(up.y, now, 0.05);
          l.upZ.setTargetAtTime(up.z, now, 0.05);
        } else if ((l as unknown as { setPosition: Function }).setPosition) {
          // Fallback legacy Web Audio listener methods
          (l as unknown as { setPosition: Function }).setPosition(position.x, position.y, position.z);
          (l as unknown as { setOrientation: Function }).setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
        }
      } catch {
        // Ignore audio param listener sync error in some browser environments
      }
    }
  }

  /**
   * Procedural 3D Positional Thunderclap Generator
   * Generates a multi-stage acoustic event:
   * 1. Distance propagation delay (speed of sound = 343 m/s)
   * 2. High-voltage initial electrostatic crack (transient rip)
   * 3. Resonant lowpass rolling sub-bass thunder boom (40Hz-90Hz)
   * 4. Urban skyscraper reverberation echo reflections
   */
  public triggerThunder(options?: ThunderOptions) {
    if (!this.ctx || this.isMuted || !this.soundscapeConfig.thunderRumble) return;
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    this.lastThunderTimestamp = Date.now();

    const distance = options?.distance ?? (120 + Math.random() * 380); // 120m to 500m default
    const channelScale = (this.soundscapeVolumes.thunderRumble / 100);
    const rawIntensity = Math.min(Math.max(options?.intensity ?? 1.0, 0.2), 1.0);
    const intensity = rawIntensity * channelScale;
    const soundSpeed = 343; // meters/sec
    const propagationDelay = Math.min(distance / soundSpeed, 1.8); // 0.35s to 1.5s delay!

    const strikeTime = this.ctx.currentTime + propagationDelay;

    try {
      // 3D Spatial Panner Node for Positional Thunder
      let audioDestination: AudioNode = this.masterGain;
      if (this.ctx.createPanner) {
        const panner = this.ctx.createPanner();
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 80;
        panner.maxDistance = 2500;
        panner.rolloffFactor = 0.9;

        const posX = options?.x ?? (Math.random() > 0.5 ? 250 : -250);
        const posY = options?.y ?? (120 + Math.random() * 200);
        const posZ = options?.z ?? (-150 - Math.random() * 400);

        if (panner.positionX) {
          panner.positionX.setValueAtTime(posX, strikeTime);
          panner.positionY.setValueAtTime(posY, strikeTime);
          panner.positionZ.setValueAtTime(posZ, strikeTime);
        } else if ((panner as unknown as { setPosition: Function }).setPosition) {
          (panner as unknown as { setPosition: Function }).setPosition(posX, posY, posZ);
        }

        panner.connect(this.masterGain);
        audioDestination = panner;
      }

      // STAGE 1: Sharp High-Frequency Lightning Rip & Crack (0.12s burst)
      const crackDuration = 0.14;
      const crackBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * crackDuration), this.ctx.sampleRate);
      const cData = crackBuffer.getChannelData(0);
      for (let i = 0; i < cData.length; i++) {
        const decay = Math.exp(-i / (this.ctx.sampleRate * 0.035));
        cData[i] = (Math.random() * 2 - 1) * decay;
      }

      const crackSource = this.ctx.createBufferSource();
      crackSource.buffer = crackBuffer;

      const crackFilter = this.ctx.createBiquadFilter();
      crackFilter.type = 'highpass';
      crackFilter.frequency.setValueAtTime(650, strikeTime);

      const crackGain = this.ctx.createGain();
      const crackVol = 0.55 * intensity * Math.min(1.0, 200 / Math.max(distance, 50));
      crackGain.gain.setValueAtTime(crackVol, strikeTime);
      crackGain.gain.exponentialRampToValueAtTime(0.001, strikeTime + crackDuration);

      crackSource.connect(crackFilter);
      crackFilter.connect(crackGain);
      crackGain.connect(audioDestination);
      crackSource.start(strikeTime);

      // STAGE 2: Explosive Mid-Impact Blast (Dual Shockwave)
      const midDuration = 0.45;
      const midBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * midDuration), this.ctx.sampleRate);
      const mData = midBuffer.getChannelData(0);
      for (let i = 0; i < mData.length; i++) {
        const env = Math.sin((i / mData.length) * Math.PI) * Math.exp(-i / (this.ctx.sampleRate * 0.12));
        mData[i] = (Math.random() * 2 - 1) * env;
      }
      const midSource = this.ctx.createBufferSource();
      midSource.buffer = midBuffer;

      const midFilter = this.ctx.createBiquadFilter();
      midFilter.type = 'bandpass';
      midFilter.frequency.setValueAtTime(220, strikeTime + 0.02);
      midFilter.Q.setValueAtTime(2.0, strikeTime + 0.02);

      const midGain = this.ctx.createGain();
      midGain.gain.setValueAtTime(0.70 * intensity, strikeTime + 0.02);
      midGain.gain.exponentialRampToValueAtTime(0.001, strikeTime + midDuration);

      midSource.connect(midFilter);
      midFilter.connect(midGain);
      midGain.connect(audioDestination);
      midSource.start(strikeTime + 0.02);

      // STAGE 3: Massive Rolling Deep Sub-Bass Thunder Rumble (3.4 seconds rolling decay)
      const rumbleDuration = 3.4;
      const rumbleBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * rumbleDuration), this.ctx.sampleRate);
      const rData = rumbleBuffer.getChannelData(0);
      let lastVal = 0.0;
      for (let i = 0; i < rData.length; i++) {
        const white = Math.random() * 2 - 1;
        // Brownian low-frequency wave integration
        lastVal = (lastVal + 0.045 * white) / 1.045;
        // Multi-crest rumble envelope simulating shockwave reflection
        const t = i / this.ctx.sampleRate;
        const crest1 = Math.exp(-t / 0.8) * Math.sin(t * 7.0);
        const crest2 = (t > 0.4 ? Math.exp(-(t - 0.4) / 1.2) * 0.75 : 0);
        const envelope = Math.max(0, (crest1 * 0.6 + crest2 * 0.7) + 0.3) * Math.exp(-t / 1.8);
        rData[i] = lastVal * envelope * 5.2;
      }

      const rumbleSource = this.ctx.createBufferSource();
      rumbleSource.buffer = rumbleBuffer;

      const rumbleFilter = this.ctx.createBiquadFilter();
      rumbleFilter.type = 'lowpass';
      rumbleFilter.frequency.setValueAtTime(160, strikeTime + 0.04);
      rumbleFilter.frequency.exponentialRampToValueAtTime(42, strikeTime + rumbleDuration);

      const rumbleGain = this.ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.85 * intensity, strikeTime + 0.04);
      rumbleGain.gain.exponentialRampToValueAtTime(0.001, strikeTime + rumbleDuration);

      rumbleSource.connect(rumbleFilter);
      rumbleFilter.connect(rumbleGain);
      rumbleGain.connect(audioDestination);
      rumbleSource.start(strikeTime + 0.04);

      // STAGE 4: Metropolitan City Canyon Reflection Echo
      setTimeout(() => {
        if (!this.ctx || this.isMuted) return;
        try {
          const echoOsc = this.ctx.createOscillator();
          const echoGain = this.ctx.createGain();
          echoOsc.type = 'sine';
          echoOsc.frequency.setValueAtTime(58, this.ctx.currentTime);
          echoOsc.frequency.exponentialRampToValueAtTime(32, this.ctx.currentTime + 1.2);
          echoGain.gain.setValueAtTime(0.25 * intensity, this.ctx.currentTime);
          echoGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.2);

          echoOsc.connect(echoGain);
          echoGain.connect(audioDestination);
          echoOsc.start();
          echoOsc.stop(this.ctx.currentTime + 1.2);
        } catch {
          // ignore
        }
      }, propagationDelay * 1000 + 350);

    } catch (e) {
      console.warn('Thunder procedural audio error:', e);
    }
  }

  // ===========================================================================
  // DOWN-HILL DOMINATION GAMEPLAY SOUND EFFECTS PRESERVED
  // ===========================================================================

  public playBrakeSqueal() {
    if (!this.ctx || this.isMuted) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(2200, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1400, this.ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.04 * this.masterVolume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.35);
    } catch {}
  }

  public playJumpLand() {
    if (!this.ctx || this.isMuted) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.25);

      gain.gain.setValueAtTime(0.25 * this.masterVolume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
    } catch {}
  }

  public playTurboBoost() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(560, now + 0.45);

      gain.gain.setValueAtTime(0.22 * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } catch {}
  }

  public playPunchSwing() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);

      gain.gain.setValueAtTime(0.18 * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch {}
  }

  public playPunchImpact() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.22);

      gain.gain.setValueAtTime(0.35 * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {}
  }

  public playStuntChime() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const noteOsc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        noteOsc.type = 'sine';
        noteOsc.frequency.setValueAtTime(f, now + idx * 0.07);
        noteGain.gain.setValueAtTime(0.16 * this.masterVolume, now + idx * 0.07);
        noteGain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
        noteOsc.connect(noteGain);
        noteGain.connect(this.masterGain || this.ctx.destination);
        noteOsc.start(now + idx * 0.07);
        noteOsc.stop(now + idx * 0.07 + 0.25);
      });
    } catch {}
  }

  public playBottleThrow() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.18);
      gain.gain.setValueAtTime(0.25 * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {}
  }

  public playBottleShatter() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(950, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.3);
      gain.gain.setValueAtTime(0.35 * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {}
  }

  public playNitroBoost() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.6);

      gain.gain.setValueAtTime(0.32 * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
    } catch {}
  }

  public playWipeoutCrash() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.55);

      gain.gain.setValueAtTime(0.4 * this.masterVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc.connect(gain);
      gain.connect(this.masterGain || this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    } catch {}
  }

  public playKnockdown() {
    this.playWipeoutCrash();
  }

  public playVictoryCheer() {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.22 * this.masterVolume, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.45);
      });
    } catch {}
  }

  public playComboFanfare(comboCount: number) {
    if (!this.ctx || this.isMuted) return;
    try {
      const now = this.ctx.currentTime;
      const baseFreq = 440 * Math.pow(1.15, Math.min(comboCount, 6));
      const freqs = [baseFreq, baseFreq * 1.25, baseFreq * 1.5];
      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.05);
        gain.gain.setValueAtTime(0.18 * this.masterVolume, now + idx * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.2);
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.2);
      });
    } catch {}
  }

  // Legacy method compatibility with old audioSynthesizer.ts
  public updateTelemetry(speedKmh: number, isBraking: boolean, isAirborne: boolean, isSmoothTrack: boolean = true) {
    this.update(speedKmh, isBraking, isAirborne, isSmoothTrack);
  }

  public playThunder() {
    this.triggerThunder();
  }

  /**
   * Mute Toggle
   */
  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      const targetGain = this.isMuted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
    }
    return this.isMuted;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      const targetGain = this.isMuted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
    }
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  /**
   * Master Volume (0.0 to 1.0)
   */
  public setMasterVolume(vol: number) {
    this.masterVolume = Math.min(Math.max(vol, 0), 1.0);
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.05);
    }
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  /**
   * Procedural Forest Bird Chirp Generator (Stereo Binaural Spatial Audio)
   * Simulates chirping songbirds perching in the pine forest along the descent.
   */
  public playBirdChirp(options?: { pan?: number; volume?: number }) {
    if (!this.soundscapeConfig.forestBirds) return;
    this.initContext();
    if (!this.ctx || this.isMuted) return;

    try {
      const now = this.ctx.currentTime;
      const channelVol = (this.soundscapeVolumes.forestBirds / 100);
      const customVol = options?.volume ?? 1.0;
      const vol = Math.min(0.25, 0.16 * this.masterVolume * channelVol * customVol);
      if (vol <= 0.001) return;

      const panVal = options?.pan ?? (Math.random() * 1.6 - 0.8);
      let destination: AudioNode = this.masterGain || this.ctx.destination;

      if (this.ctx.createStereoPanner) {
        try {
          const panner = this.ctx.createStereoPanner();
          panner.pan.value = panVal;
          panner.connect(this.masterGain || this.ctx.destination);
          destination = panner;
        } catch {
          // fallback
        }
      }

      // Songbird syllable pattern (2 to 4 rapid chirps)
      const numChirps = Math.floor(Math.random() * 3) + 2;
      const baseFreq = 2800 + Math.random() * 1600; // 2.8kHz to 4.4kHz

      for (let i = 0; i < numChirps; i++) {
        const startTime = now + i * (0.07 + Math.random() * 0.04);
        const chirpDuration = 0.048 + Math.random() * 0.024;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = Math.random() > 0.35 ? 'sine' : 'triangle';

        // Bird pitch contour: sharp upward leap and rapid slide
        const fStart = baseFreq * (0.95 + Math.random() * 0.15);
        const fPeak = baseFreq * (1.35 + Math.random() * 0.35);
        const fEnd = baseFreq * (0.85 + Math.random() * 0.2);

        osc.frequency.setValueAtTime(fStart, startTime);
        osc.frequency.linearRampToValueAtTime(fPeak, startTime + chirpDuration * 0.35);
        osc.frequency.exponentialRampToValueAtTime(Math.max(1200, fEnd), startTime + chirpDuration);

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(vol, startTime + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + chirpDuration);

        osc.connect(gain);
        gain.connect(destination);

        osc.start(startTime);
        osc.stop(startTime + chirpDuration + 0.01);
      }
    } catch (e) {
      // ignore
    }
  }

  /**
   * Sound preview test for UI Soundscape configuration buttons
   */
  public previewSound(channel: keyof SoundscapeConfig) {
    this.initContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    switch (channel) {
      case 'forestBirds':
        this.playBirdChirp({ volume: 1.2 });
        break;

      case 'windHowl':
        try {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(1100, now + 0.5);
          osc.frequency.exponentialRampToValueAtTime(320, now + 1.2);

          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(550, now);
          filter.Q.setValueAtTime(1.8, now);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.24 * this.masterVolume, now + 0.3);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.masterGain || this.ctx.destination);
          osc.start(now);
          osc.stop(now + 1.2);
        } catch {}
        break;

      case 'tireFriction':
        try {
          // Play brake squeal + tire road slide sample
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(1800, now);
          osc.frequency.exponentialRampToValueAtTime(650, now + 0.5);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.12 * this.masterVolume, now + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

          osc.connect(gain);
          gain.connect(this.masterGain || this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.5);
        } catch {}
        break;

      case 'rainDroplets':
        try {
          // Burst of 6 fast droplets
          for (let i = 0; i < 6; i++) {
            const t = now + i * 0.08;
            const dropOsc = this.ctx.createOscillator();
            const dropGain = this.ctx.createGain();
            dropOsc.type = 'sine';
            const f = 2400 + Math.random() * 800;
            dropOsc.frequency.setValueAtTime(f, t);
            dropOsc.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.04);
            dropGain.gain.setValueAtTime(0.15 * this.masterVolume, t);
            dropGain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
            dropOsc.connect(dropGain);
            dropGain.connect(this.masterGain || this.ctx.destination);
            dropOsc.start(t);
            dropOsc.stop(t + 0.05);
          }
        } catch {}
        break;

      case 'thunderRumble':
        this.triggerThunder({ distance: 160, intensity: 0.95 });
        break;

      case 'cityDrone':
        try {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(55, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.28 * this.masterVolume, now + 0.3);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
          osc.connect(gain);
          gain.connect(this.masterGain || this.ctx.destination);
          osc.start(now);
          osc.stop(now + 1.2);
        } catch {}
        break;

      case 'gameplayFx':
        this.playStuntChime();
        break;
    }
  }

  // ===========================================================================
  // SOUNDSCAPE CONFIGURATION GETTERS & MUTATORS
  // ===========================================================================

  public getSoundscapeConfig(): SoundscapeConfig {
    return { ...this.soundscapeConfig };
  }

  public getSoundscapeVolumes(): SoundscapeVolumes {
    return { ...this.soundscapeVolumes };
  }

  public setSoundscapeChannel(channel: keyof SoundscapeConfig, enabled: boolean) {
    this.soundscapeConfig[channel] = enabled;
    this.persistSoundscapeSettings();
    this.notifyStateChange();

    // If turned on and it's forest birds, give immediate feedback!
    if (enabled && channel === 'forestBirds') {
      this.playBirdChirp();
    }
  }

  public setSoundscapeVolume(channel: keyof SoundscapeVolumes, volume: number) {
    this.soundscapeVolumes[channel] = Math.min(100, Math.max(0, Math.round(volume)));
    this.persistSoundscapeSettings();
    this.notifyStateChange();
  }

  public setAllSoundscapeConfig(config: Partial<SoundscapeConfig>, volumes?: Partial<SoundscapeVolumes>) {
    this.soundscapeConfig = { ...this.soundscapeConfig, ...config };
    if (volumes) {
      this.soundscapeVolumes = { ...this.soundscapeVolumes, ...volumes };
    }
    this.persistSoundscapeSettings();
    this.notifyStateChange();
  }

  public setSoundscapePreset(preset: 'all-on' | 'nature-peaceful' | 'extreme-weather' | 'racing-pure' | 'asmr-tires') {
    switch (preset) {
      case 'all-on':
        this.soundscapeConfig = {
          tireFriction: true,
          windHowl: true,
          forestBirds: true,
          rainDroplets: true,
          thunderRumble: true,
          cityDrone: true,
          gameplayFx: true,
        };
        break;
      case 'nature-peaceful':
        this.soundscapeConfig = {
          tireFriction: true,
          windHowl: true,
          forestBirds: true,
          rainDroplets: false,
          thunderRumble: false,
          cityDrone: false,
          gameplayFx: false,
        };
        break;
      case 'extreme-weather':
        this.soundscapeConfig = {
          tireFriction: true,
          windHowl: true,
          forestBirds: false,
          rainDroplets: true,
          thunderRumble: true,
          cityDrone: true,
          gameplayFx: true,
        };
        break;
      case 'racing-pure':
        this.soundscapeConfig = {
          tireFriction: true,
          windHowl: true,
          forestBirds: false,
          rainDroplets: false,
          thunderRumble: false,
          cityDrone: false,
          gameplayFx: true,
        };
        break;
      case 'asmr-tires':
        this.soundscapeConfig = {
          tireFriction: true,
          windHowl: false,
          forestBirds: true,
          rainDroplets: false,
          thunderRumble: false,
          cityDrone: false,
          gameplayFx: false,
        };
        break;
    }
    this.persistSoundscapeSettings();
    this.notifyStateChange();
  }

  public resetSoundscapeToDefaults() {
    this.soundscapeConfig = { ...DEFAULT_SOUNDSCAPE_CONFIG };
    this.soundscapeVolumes = { ...DEFAULT_SOUNDSCAPE_VOLUMES };
    this.persistSoundscapeSettings();
    this.notifyStateChange();
  }

  private persistSoundscapeSettings() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('downhill_soundscape_config', JSON.stringify(this.soundscapeConfig));
        localStorage.setItem('downhill_soundscape_volumes', JSON.stringify(this.soundscapeVolumes));
      }
    } catch (e) {
      console.warn('Could not save soundscape settings:', e);
    }
  }

  public subscribeState(listener: (state: SpatialAudioState) => void): () => void {
    this.stateListeners.add(listener);
    listener(this.getAudioState());
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  private notifyStateChange() {
    const currentState = this.getAudioState();
    this.stateListeners.forEach((listener) => {
      try {
        listener(currentState);
      } catch (e) {
        console.error(e);
      }
    });
  }

  /**
   * Current Audio Engine State for HUD visualization
   */
  public getAudioState(): SpatialAudioState {
    const isThunderActive = Date.now() - this.lastThunderTimestamp < 3500;
    return {
      isMuted: this.isMuted,
      masterVolume: this.masterVolume,
      weather: this.currentWeather,
      windIntensity: Math.min(1.0, (this.lastSpeed / 100) * this.gustFactor),
      rainIntensity: this.targetRainGain,
      currentSpeedKmh: Math.round(this.lastSpeed),
      lastThunderTime: this.lastThunderTimestamp,
      audioActive: this.isRunning && !this.isMuted,
      soundscapeConfig: { ...this.soundscapeConfig },
      soundscapeVolumes: { ...this.soundscapeVolumes },
    };
  }

  public stop() {
    this.isRunning = false;
    try {
      if (this.windNoiseNode) this.windNoiseNode.stop();
      if (this.rainNoiseNode) this.rainNoiseNode.stop();
      if (this.tireNoiseNode) this.tireNoiseNode.stop();
      if (this.ambientOsc) this.ambientOsc.stop();
    } catch {}
  }
}

export const spatialSoundManager = new SpatialSoundManager();
