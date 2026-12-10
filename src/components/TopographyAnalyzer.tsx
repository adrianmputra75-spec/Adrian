import React from 'react';
import { TerrainPreset, TelemetryData } from '../types';
import { Mountain, Layers, Eye, Compass, TrendingDown, Gauge, Cpu, CheckCircle } from 'lucide-react';
import topoMeshImg from '../assets/images/mtb_3d_topography_mesh_1791435504062.jpg';
import downhillPovImg from '../assets/images/mtb_downhill_pov_hero_1791435487997.jpg';
import vrSpatialImg from '../assets/images/mtb_vr_spatial_preview_1791435517620.jpg';

interface TopographyAnalyzerProps {
  currentTerrain: TerrainPreset;
  telemetry?: TelemetryData;
  onSelectTerrain: (id: string) => void;
  terrainPresets: TerrainPreset[];
}

export const TopographyAnalyzer: React.FC<TopographyAnalyzerProps> = ({
  currentTerrain,
  telemetry,
  onSelectTerrain,
  terrainPresets,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-xl md:text-2xl font-bold font-display text-white tracking-tight flex items-center gap-2">
            <Mountain className="w-5 h-5 text-sky-400" />
            <span>Analisis 3D Topografi & Spesifikasi Spasial VR</span>
          </h2>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Data elevasi digital (DEM), kurva kontur ketinggian lereng gunung, dan parameter rendering spasial Virtual Reality.
          </p>
        </div>

        {/* Selected Preset Badge */}
        <div className="flex items-center gap-2 bg-slate-900 px-3.5 py-2 rounded-xl border border-slate-800 text-xs">
          <span className="text-slate-400">Peta Aktif:</span>
          <span className="font-semibold text-sky-400">{currentTerrain.name}</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono-nums text-amber-400">{currentTerrain.elevationDrop}m Penurunan Vertikal</span>
        </div>
      </div>

      {/* Visual Asset Gallery: Hero POV, 3D Topography Mesh, VR Spatial Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: 3D Topography Mesh Card */}
        <div className="bg-slate-900/80 rounded-xl overflow-hidden border border-slate-800 flex flex-col group">
          <div className="relative h-44 overflow-hidden bg-slate-950">
            <img
              src={topoMeshImg}
              alt="Peta Relif Topografi 3D Garis Kontur Elevasi"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
            <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-mono-nums font-semibold bg-sky-500/90 text-slate-950">
              3D ELEVATION DEM
            </div>
          </div>
          <div className="p-3.5 space-y-1">
            <h4 className="text-sm font-semibold text-white">Topografi Digital & Garis Kontur</h4>
            <p className="text-xs text-slate-400 line-clamp-2">
              Model ketinggian digital (LiDAR DEM) dengan kalkulasi gradien kemiringan hingga 52% untuk dinamika gravitasi realistis.
            </p>
          </div>
        </div>

        {/* Card 2: Cinematic POV Descent Card */}
        <div className="bg-slate-900/80 rounded-xl overflow-hidden border border-slate-800 flex flex-col group">
          <div className="relative h-44 overflow-hidden bg-slate-950">
            <img
              src={downhillPovImg}
              alt="Perspektif Kamera POV Sepeda Downhill Meluncur Cepat"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
            <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-mono-nums font-semibold bg-amber-500/90 text-slate-950">
              POV CHEST CAM RIG
            </div>
          </div>
          <div className="p-3.5 space-y-1">
            <h4 className="text-sm font-semibold text-white">Perspektif POV Berkecepatan Ekstrem</h4>
            <p className="text-xs text-slate-400 line-clamp-2">
              Perspektif kamera dada dengan stang serat karbon di bagian bawah, efek motion blur tepi, dan semburan kerikil.
            </p>
          </div>
        </div>

        {/* Card 3: VR Spatial Dual-Eye Card */}
        <div className="bg-slate-900/80 rounded-xl overflow-hidden border border-slate-800 flex flex-col group">
          <div className="relative h-44 overflow-hidden bg-slate-950">
            <img
              src={vrSpatialImg}
              alt="Simulasi VR Headset Stereoskopis Dual Eye"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
            <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-mono-nums font-semibold bg-emerald-500/90 text-slate-950">
              STEREO SBS 64mm IPD
            </div>
          </div>
          <div className="p-3.5 space-y-1">
            <h4 className="text-sm font-semibold text-white">Rendering Virtual Reality Stereoskopis</h4>
            <p className="text-xs text-slate-400 line-clamp-2">
              Rendering mata kiri & kanan independen untuk persepsi kedalaman jurang tebing yang nyata di headset VR.
            </p>
          </div>
        </div>
      </div>

      {/* Topographic Elevation Profile & Slope Gradient Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Elevation Profile Visualization */}
        <div className="bg-slate-900/80 p-5 rounded-xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-amber-400" />
              <span>Profil Penurunan Elevasi Lereng (Vertical Drop)</span>
            </h3>
            <span className="text-xs font-mono-nums text-slate-400">Total Penurunan: -{currentTerrain.elevationDrop}m</span>
          </div>

          {/* SVG Downhill Profile Elevation Curve */}
          <div className="relative h-48 w-full bg-slate-950 rounded-lg p-3 border border-slate-800/80 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] font-mono-nums text-slate-400">
              <span className="text-amber-400 font-semibold">Puncak Alpen: 6.000 mdpl</span>
              <span className="text-emerald-400 font-semibold">Kanopi Hutan Pinus (4.000m - 1.000m)</span>
              <span className="text-sky-400 font-semibold">Gerbang Finish: 200 mdpl</span>
            </div>

            {/* SVG Path */}
            <svg viewBox="0 0 500 130" className="w-full h-28 overflow-visible">
              <defs>
                <linearGradient id="slopeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.4" />
                  <stop offset="45%" stopColor="#10b981" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.05" />
                </linearGradient>
              </defs>

              {/* Grid lines */}
              <line x1="0" y1="20" x2="500" y2="20" stroke="#334155" strokeDasharray="3 3" />
              <line x1="0" y1="60" x2="500" y2="60" stroke="#334155" strokeDasharray="3 3" />
              <line x1="0" y1="100" x2="500" y2="100" stroke="#334155" strokeDasharray="3 3" />

              {/* Shaded forest biome indicator band (from x=200 to x=470) */}
              <rect x="200" y="20" width="270" height="95" fill="#064e3b" fillOpacity="0.25" rx="4" />
              <text x="210" y="42" fill="#34d399" fontSize="10" fontFamily="sans-serif" fontWeight="bold">
                ZONA HUTAN PINUS LEBAT & AKAR BASAH
              </text>

              {/* Elevation filled area */}
              <path
                d="M 10 18 Q 120 25 200 60 T 360 98 L 475 115 L 475 125 L 10 125 Z"
                fill="url(#slopeGrad)"
              />

              {/* Slope Line */}
              <path
                d="M 10 18 Q 120 25 200 60 T 360 98 L 475 115"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.5"
                strokeLinecap="round"
              />

              {/* Key Feature Waypoints */}
              <circle cx="10" cy="18" r="4.5" fill="#fbbf24" />
              <circle cx="200" cy="60" r="4.5" fill="#34d399" />
              <circle cx="340" cy="94" r="4.5" fill="#10b981" />
              <circle cx="475" cy="115" r="5.5" fill="#f59e0b" />
            </svg>

            {/* Waypoint legend */}
            <div className="grid grid-cols-4 text-[10px] text-slate-400 font-mono-nums border-t border-slate-800/80 pt-1.5">
              <div><span className="text-amber-400">●</span> 0km Puncak 6.000m</div>
              <div><span className="text-emerald-400">●</span> 2.5km Masuk Hutan</div>
              <div><span className="text-green-400">●</span> 4.5km Terowongan Pinus</div>
              <div><span className="text-amber-400">🏁</span> 6.0km Finish Arch</div>
            </div>
          </div>
        </div>

        {/* Technical VR & Topography Parameters */}
        <div className="bg-slate-900/80 p-5 rounded-xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>Parameter Sistem VR & Topografi 3D</span>
            </h3>
            <span className="text-xs font-mono-nums text-slate-400">Standard Spatial OpenXR</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-slate-400">Proyeksi Kamera VR:</span>
              <span className="font-mono-nums text-white font-semibold">Stereoskopis SBS (Dual Eye, 64mm IPD)</span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-slate-400">Field of View (FOV) Dinamis:</span>
              <span className="font-mono-nums text-amber-400 font-semibold">85° (Santai) → 118° (Kecepatan 85+ km/jam)</span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-slate-400">Model Ketinggian Topografi:</span>
              <span className="font-mono-nums text-sky-400 font-semibold">Digital Elevation Model (DEM) Nanite 1m</span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-slate-400">Stabilisasi Kamera Aksi:</span>
              <span className="font-mono-nums text-emerald-400 font-semibold">Gyro-stabilized HyperSmooth + Micro-chatter</span>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-lg border border-slate-800">
              <span className="text-slate-400">Tata Suara Kinetik Spasial:</span>
              <span className="font-mono-nums text-slate-200 font-semibold">Binaural 3D Audio (Deru Angin & Ban Gesek)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Preset Terrain Selector Bar */}
      <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Pilih Lingkungan 3D Topografi:
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {terrainPresets.map((preset) => (
            <button
              key={preset.id}
              onClick={() => onSelectTerrain(preset.id)}
              className={`p-3 rounded-lg text-left border transition-all ${
                preset.id === currentTerrain.id
                  ? 'bg-slate-800 border-sky-400 text-white shadow-md'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              <div className="font-semibold text-xs text-slate-200">{preset.nameId}</div>
              <div className="text-[11px] text-slate-400 mt-1 line-clamp-1">{preset.name}</div>
              <div className="flex items-center gap-2 text-[10px] font-mono-nums text-sky-400 mt-2">
                <span>{preset.steepnessGrade}% Curam</span>
                <span>·</span>
                <span>-{preset.elevationDrop}m</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
