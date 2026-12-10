import React, { useState, useEffect } from 'react';
import { SoundscapeConfig, SoundscapeVolumes, WeatherCondition } from '../types';
import { spatialSoundManager, SpatialAudioState } from '../utils/spatialSoundManager';
import { 
  Volume2, VolumeX, Wind, CloudRain, CloudLightning, TreePine, 
  CircleDot, Building2, Flame, Sliders, Play, RotateCcw, Sparkles, 
  Headphones, CheckCircle2, ShieldCheck, Zap
} from 'lucide-react';

interface SoundscapeConfigPanelProps {
  currentWeather?: WeatherCondition;
  onWeatherChange?: (weather: WeatherCondition) => void;
}

export const SoundscapeConfigPanel: React.FC<SoundscapeConfigPanelProps> = ({
  currentWeather,
  onWeatherChange,
}) => {
  const [audioState, setAudioState] = useState<SpatialAudioState>(spatialSoundManager.getAudioState());
  const [previewingChannel, setPreviewingChannel] = useState<string | null>(null);

  // Subscribe to reactive audio state updates
  useEffect(() => {
    const unsubscribe = spatialSoundManager.subscribeState((newState) => {
      setAudioState(newState);
    });
    return () => unsubscribe();
  }, []);

  const { isMuted, masterVolume, soundscapeConfig, soundscapeVolumes } = audioState;

  const handleToggleChannel = (channel: keyof SoundscapeConfig) => {
    spatialSoundManager.setSoundscapeChannel(channel, !soundscapeConfig[channel]);
  };

  const handleVolumeChange = (channel: keyof SoundscapeVolumes, val: number) => {
    spatialSoundManager.setSoundscapeVolume(channel, val);
  };

  const handleMasterVolumeChange = (val: number) => {
    spatialSoundManager.setMasterVolume(val / 100);
  };

  const handleToggleMute = () => {
    spatialSoundManager.toggleMute();
  };

  const handlePreview = (channel: keyof SoundscapeConfig) => {
    setPreviewingChannel(channel);
    spatialSoundManager.previewSound(channel);
    setTimeout(() => {
      setPreviewingChannel((prev) => (prev === channel ? null : prev));
    }, 1200);
  };

  const handleSelectPreset = (preset: 'all-on' | 'nature-peaceful' | 'extreme-weather' | 'racing-pure' | 'asmr-tires') => {
    spatialSoundManager.setSoundscapePreset(preset);
  };

  const handleResetDefaults = () => {
    spatialSoundManager.resetSoundscapeToDefaults();
  };

  const soundChannels: Array<{
    id: keyof SoundscapeConfig;
    name: string;
    subName: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    badge: string;
  }> = [
    {
      id: 'tireFriction',
      name: 'Suara Gesekan Ban',
      subName: 'Tire Roadbed Friction & Grip',
      description: 'Decitan karet ban di atas aspal mulus, traksi menikung di tanggul berm, dan friksi putaran roda.',
      icon: <CircleDot className="w-5 h-5 text-amber-400" />,
      color: 'amber',
      badge: 'TRAKSI RODA',
    },
    {
      id: 'windHowl',
      name: 'Desing Angin Kencang',
      subName: 'Aerodynamic Wind Rush & Gusts',
      description: 'Hembusan angin laminar kecepatan tinggi (80-120 km/jam) yang bergeser frekuensi secara aerodinamis.',
      icon: <Wind className="w-5 h-5 text-sky-400" />,
      color: 'sky',
      badge: 'AERODINAMIKA',
    },
    {
      id: 'forestBirds',
      name: 'Suara Burung Hutan',
      subName: 'Pine Forest Songbirds (3D Binaural)',
      description: 'Kicauan burung alami 3D stereo spasial yang bersahutan saat melintasi terowongan kanopi pohon pinus.',
      icon: <TreePine className="w-5 h-5 text-emerald-400" />,
      color: 'emerald',
      badge: 'ALAM & HUTAN',
    },
    {
      id: 'rainDroplets',
      name: 'Rintik Hujan & Cipratan Air',
      subName: 'Rain Splatter & Visor Droplets',
      description: 'Tetesan air hujan yang membentur helm pelindung dan cipratan ban pada genangan aspal basah.',
      icon: <CloudRain className="w-5 h-5 text-cyan-400" />,
      color: 'cyan',
      badge: 'CUACA BASAH',
    },
    {
      id: 'thunderRumble',
      name: 'Gemuruh Petir 3D',
      subName: 'Sub-bass Thunder & Shockwave',
      description: 'Dentuman kilat bertegangan tinggi dengan gelombang kejut sub-bass dan gema pantulan gedung kota.',
      icon: <CloudLightning className="w-5 h-5 text-purple-400" />,
      color: 'purple',
      badge: 'KILATAN PETIR',
    },
    {
      id: 'cityDrone',
      name: 'Dengung Kota & Suasana Metropolis',
      subName: 'Urban Ambient Atmosphere Drone (55Hz)',
      description: 'Resonansi frekuensi rendah dari denyut kota metropolitan, sistem ventilasi, dan udara malam.',
      icon: <Building2 className="w-5 h-5 text-indigo-400" />,
      color: 'indigo',
      badge: 'ATMOSFER KOTA',
    },
    {
      id: 'gameplayFx',
      name: 'Efek Aksi & Trik Arcade',
      subName: 'Freestyle, Nitro Boost & Combat',
      description: 'Suara luncuran Nitro Adrenaline [Shift], lonceng trik Superman [1-5], ayunan tinju [Q/E], dan botol air [R].',
      icon: <Flame className="w-5 h-5 text-orange-400" />,
      color: 'orange',
      badge: 'GAMEPLAY SFX',
    },
  ];

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl space-y-6">
      {/* Header & Quick Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-400">
              <Sliders className="w-5 h-5" />
            </span>
            <h3 className="text-base md:text-lg font-bold font-display text-white tracking-tight flex items-center gap-2">
              <span>Panel Konfigurasi Soundscape</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                VR Audio Spasial 3D
              </span>
            </h3>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Kustomisasi setiap lapisan akustik secara independen: aktifkan atau nonaktifkan desing angin, gesekan ban, kicauan burung hutan pinus, hingga gemuruh petir untuk sensasi Virtual Reality yang imersif.
          </p>
        </div>

        {/* Master Controls & Headphones Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs text-slate-300">
            <Headphones className="w-4 h-4 text-sky-400 animate-pulse" />
            <span className="font-semibold text-slate-200">Binaural 3D Headphone</span>
          </div>

          {/* Master Mute Toggle */}
          <button
            onClick={handleToggleMute}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              !isMuted 
                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/80 shadow-md shadow-emerald-950/30' 
                : 'bg-rose-950/60 text-rose-300 border-rose-800/60'
            }`}
            title={isMuted ? 'Nyalakan Audio' : 'Senyap (Mute)'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{isMuted ? 'AUDIO BISU' : 'AUDIO AKTIF'}</span>
          </button>

          {/* Master Volume Slider */}
          <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 px-3 py-1 rounded-xl">
            <span className="text-[11px] font-bold text-slate-400">Master:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(masterVolume * 100)}
              onChange={(e) => handleMasterVolumeChange(parseInt(e.target.value, 10))}
              className="w-20 accent-amber-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
            />
            <span className="text-[11px] font-mono-nums font-bold text-amber-400 w-8 text-right">
              {Math.round(masterVolume * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Preset Soundscape Atmosphere Profiles */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Preset Profil Akustik Cepat:</span>
          </span>
          <button
            onClick={handleResetDefaults}
            className="text-[11px] text-slate-400 hover:text-amber-400 flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset ke Pengaturan Awal</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => handleSelectPreset('all-on')}
            className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition-all flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Semua Efek Aktif</span>
          </button>

          <button
            onClick={() => handleSelectPreset('nature-peaceful')}
            className="px-3 py-1.5 bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 rounded-lg text-xs font-semibold border border-emerald-800/50 transition-all flex items-center gap-1.5"
          >
            <TreePine className="w-3.5 h-3.5 text-emerald-400" />
            <span>Hutan Alami Damai (Burung & Angin)</span>
          </button>

          <button
            onClick={() => handleSelectPreset('asmr-tires')}
            className="px-3 py-1.5 bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 rounded-lg text-xs font-semibold border border-amber-800/50 transition-all flex items-center gap-1.5"
          >
            <CircleDot className="w-3.5 h-3.5 text-amber-400" />
            <span>ASMR Ban & Gesekan Roda</span>
          </button>

          <button
            onClick={() => handleSelectPreset('racing-pure')}
            className="px-3 py-1.5 bg-sky-950/40 hover:bg-sky-900/60 text-sky-300 rounded-lg text-xs font-semibold border border-sky-800/50 transition-all flex items-center gap-1.5"
          >
            <Wind className="w-3.5 h-3.5 text-sky-400" />
            <span>Balap Murni (Ban, Angin & Nitro)</span>
          </button>

          <button
            onClick={() => handleSelectPreset('extreme-weather')}
            className="px-3 py-1.5 bg-purple-950/40 hover:bg-purple-900/60 text-purple-300 rounded-lg text-xs font-semibold border border-purple-800/50 transition-all flex items-center gap-1.5"
          >
            <CloudLightning className="w-3.5 h-3.5 text-purple-400" />
            <span>Badai Ekstrem (Hujan & Petir)</span>
          </button>
        </div>
      </div>

      {/* Grid of 7 Soundscape Channels */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {soundChannels.map((channel) => {
          const isEnabled = soundscapeConfig[channel.id];
          const volume = soundscapeVolumes[channel.id];
          const isPreviewing = previewingChannel === channel.id;

          return (
            <div
              key={channel.id}
              className={`p-4 rounded-xl border transition-all duration-200 flex flex-col justify-between gap-3 ${
                isEnabled
                  ? 'bg-slate-950/90 border-slate-700/80 shadow-md'
                  : 'bg-slate-950/40 border-slate-800/60 opacity-60'
              }`}
            >
              {/* Card Top: Icon, Titles & Toggle Button */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className={`p-2 rounded-lg bg-slate-900 border border-slate-800 shrink-0 ${
                    isEnabled ? 'shadow-inner' : 'grayscale'
                  }`}>
                    {channel.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="text-sm font-bold text-white tracking-tight">
                        {channel.name}
                      </h4>
                      <span className="text-[9px] font-bold font-mono-nums px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {channel.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug line-clamp-2 mt-1">
                      {channel.description}
                    </p>
                  </div>
                </div>

                {/* Switch Toggle */}
                <button
                  onClick={() => handleToggleChannel(channel.id)}
                  role="switch"
                  aria-checked={isEnabled}
                  className={`w-11 h-6 shrink-0 rounded-full transition-colors relative focus:outline-none focus:ring-2 focus:ring-amber-500/50 cursor-pointer ${
                    isEnabled ? 'bg-amber-500' : 'bg-slate-800'
                  }`}
                  title={`${isEnabled ? 'Nonaktifkan' : 'Aktifkan'} ${channel.name}`}
                >
                  <span
                    className={`block w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                      isEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Card Bottom: Volume Slider & Sound Preview Button */}
              <div className="pt-2 border-t border-slate-900 flex items-center justify-between gap-3">
                {/* Volume Slider */}
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">VOL:</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    disabled={!isEnabled}
                    value={volume}
                    onChange={(e) => handleVolumeChange(channel.id, parseInt(e.target.value, 10))}
                    className={`w-full h-1.5 rounded-lg cursor-pointer ${
                      isEnabled ? 'accent-amber-500 bg-slate-800' : 'bg-slate-900 cursor-not-allowed opacity-40'
                    }`}
                  />
                  <span className="text-[10px] font-mono-nums font-semibold text-slate-300 w-7 text-right">
                    {isEnabled ? `${volume}%` : 'OFF'}
                  </span>
                </div>

                {/* Preview Sound Button */}
                <button
                  onClick={() => handlePreview(channel.id)}
                  disabled={!isEnabled}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all flex items-center gap-1 shrink-0 ${
                    !isEnabled
                      ? 'bg-slate-900 text-slate-600 cursor-not-allowed border border-slate-800/40'
                      : isPreviewing
                      ? 'bg-amber-500 text-slate-950 font-black scale-95 shadow-lg shadow-amber-500/20'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700'
                  }`}
                  title={`Uji coba sampel audio ${channel.name}`}
                >
                  <Play className={`w-3 h-3 ${isPreviewing ? 'fill-current animate-spin' : 'fill-current'}`} />
                  <span>{isPreviewing ? 'Memutar...' : 'Uji Coba'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Notes on Web Audio API zero-latency synthesis */}
      <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-[11px]">
            Pengaturan tersimpan otomatis di browser (<code className="text-amber-300 font-mono text-[10px]">localStorage</code>). Seluruh efek disintesis tanpa unduhan file eksternal (0 latency).
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Web Audio API AudioListener 3D</span>
        </div>
      </div>
    </div>
  );
};
