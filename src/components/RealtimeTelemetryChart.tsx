import React, { useState, useEffect, useRef } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { TelemetryData } from '../types';
import {
  Activity,
  Gauge,
  Mountain,
  TrendingDown,
  Zap,
  Play,
  Pause,
  RotateCcw,
  Layers,
  ArrowUpRight,
  Sliders,
  CheckCircle2,
} from 'lucide-react';

interface RealtimeTelemetryChartProps {
  telemetry: TelemetryData | null;
  maxPoints?: number;
}

interface TelemetryPoint {
  id: number;
  timeStr: string;
  distance: number;
  speed: number;
  altitude: number;
  incline: number;
  gForce: number;
  gear: number;
  isAirborne: boolean;
  isBraking: boolean;
}

type ChartViewMode = 'combined' | 'speed-focus' | 'altitude-focus' | 'split';

export const RealtimeTelemetryChart: React.FC<RealtimeTelemetryChartProps> = ({
  telemetry,
  maxPoints = 40,
}) => {
  const [dataPoints, setDataPoints] = useState<TelemetryPoint[]>([
    {
      id: 0,
      timeStr: '0.0s',
      distance: 0,
      speed: 0,
      altitude: 620,
      incline: 18,
      gForce: 1.0,
      gear: 1,
      isAirborne: false,
      isBraking: false,
    },
  ]);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [viewMode, setChartViewMode] = useState<ChartViewMode>('combined');
  const [showGrid, setShowGrid] = useState<boolean>(true);

  // Running stats tracking
  const [maxRecordedSpeed, setMaxRecordedSpeed] = useState<number>(0);
  const [maxAltitude, setMaxAltitude] = useState<number>(0);
  const [minAltitude, setMinAltitude] = useState<number>(Infinity);

  const lastSampleTimeRef = useRef<number>(0);
  const pointCounterRef = useRef<number>(0);

  // Sample incoming telemetry at controlled interval (~160ms) to ensure smooth 60fps rendering without DOM choke
  useEffect(() => {
    if (!telemetry || isPaused) return;

    const now = performance.now();
    if (now - lastSampleTimeRef.current < 160) {
      return;
    }
    lastSampleTimeRef.current = now;
    pointCounterRef.current += 1;

    const currentSpeed = Math.round(telemetry.speedKmh);
    const currentAlt = Math.round(telemetry.altitudeM);
    const currentDist = Math.round(telemetry.distanceTraveledM);

    // Update running maximums
    if (currentSpeed > maxRecordedSpeed) setMaxRecordedSpeed(currentSpeed);
    if (currentAlt > maxAltitude) setMaxAltitude(currentAlt);
    if (currentAlt < minAltitude && currentAlt > 0) setMinAltitude(currentAlt);

    const seconds = (pointCounterRef.current * 0.16).toFixed(1);
    const newPoint: TelemetryPoint = {
      id: pointCounterRef.current,
      timeStr: `${seconds}s`,
      distance: currentDist,
      speed: currentSpeed,
      altitude: currentAlt,
      incline: telemetry.inclineGrade,
      gForce: telemetry.gForce,
      gear: telemetry.gear,
      isAirborne: telemetry.isAirborne,
      isBraking: telemetry.isBraking,
    };

    setDataPoints((prev) => {
      const next = [...prev, newPoint];
      if (next.length > maxPoints) {
        return next.slice(next.length - maxPoints);
      }
      return next;
    });
  }, [telemetry, isPaused, maxPoints, maxRecordedSpeed, maxAltitude, minAltitude]);

  const handleResetHistory = () => {
    setDataPoints([]);
    setMaxRecordedSpeed(telemetry ? Math.round(telemetry.speedKmh) : 0);
    setMaxAltitude(telemetry ? Math.round(telemetry.altitudeM) : 0);
    setMinAltitude(telemetry ? Math.round(telemetry.altitudeM) : Infinity);
    pointCounterRef.current = 0;
  };

  const currentSpeed = telemetry ? Math.round(telemetry.speedKmh) : 0;
  const currentAltitude = telemetry ? Math.round(telemetry.altitudeM) : 0;
  const avgSpeed =
    dataPoints.length > 0
      ? Math.round(dataPoints.reduce((acc, p) => acc + p.speed, 0) / dataPoints.length)
      : currentSpeed;

  // Custom tooltips
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data: TelemetryPoint = payload[0].payload;
      return (
        <div className="bg-slate-900/95 border border-slate-700/80 p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs min-w-[190px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
            <span className="text-[11px] font-semibold text-slate-400">Timestamp:</span>
            <span className="font-mono font-bold text-amber-400">{label} ({data.distance}m)</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-amber-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>Kecepatan:</span>
              </span>
              <span className="font-mono font-bold text-white text-sm">{data.speed} km/jam</span>
            </div>
            <div className="flex items-center justify-between text-cyan-400">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400" />
                <span>Ketinggian:</span>
              </span>
              <span className="font-mono font-bold text-white text-sm">{data.altitude} m</span>
            </div>
            <div className="flex items-center justify-between text-slate-400 text-[11px] pt-1 border-t border-slate-800/80">
              <span>G-Force: <strong className="text-slate-200">{data.gForce}G</strong></span>
              <span>Gear: <strong className="text-slate-200">#{data.gear}</strong></span>
              {data.isAirborne && <span className="text-orange-400 font-bold">AIRBORNE</span>}
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 md:p-5 space-y-4 shadow-xl">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm md:text-base font-bold font-display text-white">
                Telemetri Real-Time Downhill (Recharts)
              </h3>
              <span className="relative flex h-2 w-2">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isPaused ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    isPaused ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
              </span>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                {isPaused ? 'PAUSED' : 'LIVE 60FPS STREAM'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Grafik dinamis kecepatan gerak (km/jam) dan elevasi ketinggian (m) meluncur di lereng kota
            </p>
          </div>
        </div>

        {/* Action Controls & View Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Segmented Chart View Mode Buttons */}
          <div className="bg-slate-950/80 p-0.5 rounded-lg border border-slate-800 flex items-center gap-0.5 text-xs">
            <button
              onClick={() => setChartViewMode('combined')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'combined'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Grafik Terpadu (Dual Axis Kecepatan & Ketinggian)"
            >
              Dual Axis
            </button>
            <button
              onClick={() => setChartViewMode('speed-focus')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'speed-focus'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Fokus Kecepatan Saja"
            >
              Kecepatan
            </button>
            <button
              onClick={() => setChartViewMode('altitude-focus')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'altitude-focus'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Fokus Profil Elevasi Ketinggian"
            >
              Elevasi
            </button>
            <button
              onClick={() => setChartViewMode('split')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'split'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Dua Panel Terpisah (Speed & Altitude)"
            >
              Split View
            </button>
          </div>

          {/* Pause / Resume Button */}
          <button
            onClick={() => setIsPaused(!isPaused)}
            className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              isPaused
                ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-400 hover:bg-emerald-600/30'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-700'
            }`}
            title={isPaused ? 'Lanjutkan Streaming' : 'Jeda Streaming'}
          >
            {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          {/* Reset History Button */}
          <button
            onClick={handleResetHistory}
            className="p-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs transition-colors cursor-pointer"
            title="Reset Riwayat Grafik"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Metric Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-amber-400 flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5" />
              <span>KECEPATAN SEKARANG</span>
            </div>
            <div className="text-xl md:text-2xl font-black font-mono-nums text-white mt-0.5">
              {currentSpeed} <span className="text-xs font-medium text-slate-400">km/jam</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-500 block">TOP RECORD</span>
            <span className="text-xs font-mono font-bold text-amber-300">{maxRecordedSpeed} km/j</span>
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-cyan-400 flex items-center gap-1">
              <Mountain className="w-3.5 h-3.5" />
              <span>KETINGGIAN ELEVASI</span>
            </div>
            <div className="text-xl md:text-2xl font-black font-mono-nums text-white mt-0.5">
              {currentAltitude} <span className="text-xs font-medium text-slate-400">meter</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-500 block">MAX ELEVASI</span>
            <span className="text-xs font-mono font-bold text-cyan-300">{maxAltitude > 0 ? maxAltitude : currentAltitude}m</span>
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5" />
              <span>RATA-RATA LAJU</span>
            </div>
            <div className="text-xl md:text-2xl font-black font-mono-nums text-white mt-0.5">
              {avgSpeed} <span className="text-xs font-medium text-slate-400">km/jam</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-500 block">SAMPEL AKTIF</span>
            <span className="text-xs font-mono font-bold text-emerald-400">{dataPoints.length} Pts</span>
          </div>
        </div>

        <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-indigo-400 flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>JARAK DITEMPUH</span>
            </div>
            <div className="text-xl md:text-2xl font-black font-mono-nums text-white mt-0.5">
              {telemetry ? Math.round(telemetry.distanceTraveledM) : 0}{' '}
              <span className="text-xs font-medium text-slate-400">/ 3.700m</span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-500 block">G-FORCE</span>
            <span className="text-xs font-mono font-bold text-indigo-300">{telemetry?.gForce || 1.0}G</span>
          </div>
        </div>
      </div>

      {/* Main Charts Rendering Area */}
      {viewMode === 'combined' && (
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 pt-4">
          <div className="flex items-center justify-between mb-2 px-2 text-xs">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 font-semibold text-amber-400">
                <span className="w-3 h-1 bg-amber-400 rounded-full inline-block" />
                <span>Kecepatan (km/jam) - Sumbu Kiri</span>
              </span>
              <span className="flex items-center gap-1.5 font-semibold text-cyan-400">
                <span className="w-3 h-1 bg-cyan-400 rounded-full inline-block" />
                <span>Ketinggian (m) - Sumbu Kanan</span>
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Rolling window: {maxPoints} data points</span>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataPoints} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="altGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.7} />}
                <XAxis
                  dataKey="timeStr"
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  interval="preserveStartEnd"
                />
                {/* Left Y-Axis for Speed */}
                <YAxis
                  yAxisId="left"
                  orientation="left"
                  stroke="#f59e0b"
                  fontSize={10}
                  domain={[0, (dataMax: number) => Math.max(120, Math.ceil(dataMax + 10))]}
                  tickLine={false}
                  unit=" km/j"
                />
                {/* Right Y-Axis for Altitude */}
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  stroke="#06b6d4"
                  fontSize={10}
                  domain={['auto', 'auto']}
                  tickLine={false}
                  unit=" m"
                />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine yAxisId="left" y={80} stroke="#f97316" strokeDasharray="3 3" label={{ value: 'Cruising 80 km/h', fill: '#f97316', fontSize: 10, position: 'insideTopLeft' }} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="speed"
                  name="Kecepatan"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#speedGrad)"
                  isAnimationActive={false}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="altitude"
                  name="Ketinggian"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#altGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'speed-focus' && (
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 pt-4">
          <div className="flex items-center justify-between mb-2 px-2 text-xs">
            <span className="font-semibold text-amber-400 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              <span>Analisis Profil Kecepatan Laju Downhill (km/jam)</span>
            </span>
            <span className="text-[10px] text-amber-400/80 font-mono">Limit Max: 120 km/jam (Nitro Surge)</span>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataPoints} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="speedFocusGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.5} />
                    <stop offset="60%" stopColor="#eab308" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#ca8a04" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.7} />}
                <XAxis dataKey="timeStr" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#f59e0b"
                  fontSize={10}
                  domain={[0, 130]}
                  tickLine={false}
                  unit=" km/j"
                />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={100} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Nitro Zone 100+ km/h', fill: '#ef4444', fontSize: 10, position: 'insideTopRight' }} />
                <Area
                  type="monotone"
                  dataKey="speed"
                  name="Kecepatan"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#speedFocusGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'altitude-focus' && (
        <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 pt-4">
          <div className="flex items-center justify-between mb-2 px-2 text-xs">
            <span className="font-semibold text-cyan-400 flex items-center gap-1.5">
              <Mountain className="w-3.5 h-3.5" />
              <span>Profil Ketinggian Lereng Downhill Menuju Garis Finish Kota (m)</span>
            </span>
            <span className="text-[10px] text-cyan-400/80 font-mono">Penurunan Terus Menurun</span>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataPoints} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="altFocusGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.6} />
                    <stop offset="60%" stopColor="#0891b2" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#164e63" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.7} />}
                <XAxis dataKey="timeStr" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#06b6d4"
                  fontSize={10}
                  domain={['auto', 'auto']}
                  tickLine={false}
                  unit=" m"
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="altitude"
                  name="Ketinggian"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#altFocusGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {viewMode === 'split' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Split Chart 1: Speed */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 pt-3">
            <div className="flex items-center justify-between mb-1.5 text-xs text-amber-400 font-semibold px-1">
              <span className="flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5" />
                <span>Kecepatan (km/jam)</span>
              </span>
              <span className="font-mono text-white text-[11px]">{currentSpeed} km/j</span>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dataPoints} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="splitSpeedGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />}
                  <XAxis dataKey="timeStr" stroke="#64748b" fontSize={9} tickLine={false} />
                  <YAxis stroke="#f59e0b" fontSize={9} domain={[0, 120]} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="speed"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    fill="url(#splitSpeedGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Split Chart 2: Altitude */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 pt-3">
            <div className="flex items-center justify-between mb-1.5 text-xs text-cyan-400 font-semibold px-1">
              <span className="flex items-center gap-1">
                <Mountain className="w-3.5 h-3.5" />
                <span>Ketinggian Elevasi (m)</span>
              </span>
              <span className="font-mono text-white text-[11px]">{currentAltitude} m</span>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dataPoints} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="splitAltGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" opacity={0.6} />}
                  <XAxis dataKey="timeStr" stroke="#64748b" fontSize={9} tickLine={false} />
                  <YAxis stroke="#06b6d4" fontSize={9} domain={['auto', 'auto']} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="altitude"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fill="url(#splitAltGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Footer Info Tips */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-400 border-t border-slate-800/80">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-slate-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Streaming terhubung langsung dengan engine fisika 3D</span>
          </span>
          <span className="hidden sm:inline text-slate-600">·</span>
          <span className="hidden sm:inline">
            Arahkan kursor pada grafik untuk inspeksi titik telemetri
          </span>
        </div>
        <button
          onClick={() => setShowGrid(!showGrid)}
          className="text-slate-400 hover:text-white transition-colors cursor-pointer text-[10px] underline"
        >
          {showGrid ? 'Sembunyikan Garis Kisi' : 'Tampilkan Garis Kisi'}
        </button>
      </div>
    </div>
  );
};
