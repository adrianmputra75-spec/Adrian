import React, { useState } from 'react';
import { AppLogo } from './AppLogo';
import { 
  ShieldCheck, Lock, Eye, Database, Globe, UserCheck, 
  FileText, X, Check, Copy, AlertCircle, ArrowUpRight 
} from 'lucide-react';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAcceptConsent?: () => void;
  hasAccepted?: boolean;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  onClose,
  onAcceptConsent,
  hasAccepted = false,
}) => {
  const [activeSection, setActiveSection] = useState<'overview' | 'data' | 'age' | 'cookies' | 'rights'>('overview');
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleCopySummary = () => {
    const text = `Ringkasan Kebijakan Privasi DownhillVR Studio:
1. Tidak ada penjualan data pengguna atau pelacakan pihak ketiga/iklan.
2. Data akun Google dan UID hanya digunakan untuk autentikasi Firebase dan pencatatan skor leaderboard.
3. Batasan umur 13+ sesuai kepatuhan COPPA/GDPR dengan perlindungan khusus anak.
4. Data telemetri sepeda (kecepatan, ketinggian, g-force) dihitung secara lokal di perangkat Anda.
5. Pengguna memiliki hak penuh untuk meminta penghapusan riwayat balap kapan saja.`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] my-8 overflow-hidden">
        {/* Header Bar */}
        <div className="p-5 md:p-6 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AppLogo size="md" showAgeBadge={true} />
            <div className="hidden sm:block h-6 w-px bg-slate-800" />
            <div className="hidden sm:block">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 font-mono uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>KEBIJAKAN PRIVASI RESMI</span>
              </span>
              <span className="text-[11px] text-slate-400">Pembaruan Efektif: November 2026</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopySummary}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Salin Ringkasan Privasi"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden md:inline">{copied ? 'Tersalin' : 'Salin Ringkasan'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Tutup Kebijakan Privasi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-1 p-2 bg-slate-950/80 border-b border-slate-800 overflow-x-auto text-xs shrink-0">
          <button
            onClick={() => setActiveSection('overview')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeSection === 'overview'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            1. Ikhtisar & Komitmen
          </button>
          <button
            onClick={() => setActiveSection('data')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeSection === 'data'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            2. Data yang Dikumpulkan
          </button>
          <button
            onClick={() => setActiveSection('age')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeSection === 'age'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            3. Batasan Umur (13+)
          </button>
          <button
            onClick={() => setActiveSection('cookies')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeSection === 'cookies'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            4. Cookie & Penyimpanan
          </button>
          <button
            onClick={() => setActiveSection('rights')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeSection === 'rights'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            5. Hak & Penghapusan
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 md:p-6 overflow-y-auto space-y-5 text-xs text-slate-300 leading-relaxed">
          {activeSection === 'overview' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <span>1. Ikhtisar Kebijakan Privasi & Komitmen Kami</span>
              </div>
              <p>
                Selamat datang di <strong>DownhillVR Studio</strong> ("kami", "aplikasi", atau "layanan kami"). Kami berkomitmen untuk melindungi data pribadi dan hak privasi setiap pengguna, baik pengendara kasual maupun kreator skrip prompt kecerdasan buatan (AI).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <Check className="w-4 h-4" />
                    <span>Bebas Iklan & Pelacak Pihak Ketiga</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Aplikasi ini tidak menampilkan iklan spanduk komersial dan tidak menjual atau membagikan riwayat aktivitas kepada pialang data manapun.
                  </p>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
                  <div className="flex items-center gap-1.5 text-sky-400 font-bold">
                    <Lock className="w-4 h-4" />
                    <span>Enkripsi Cloud Firebase Resmi</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Data autentikasi dikelola langsung melalui infrastruktur Google Firebase terenkripsi berstandar industri dengan akses aman berbasis aturan Firestore.
                  </p>
                </div>
              </div>
              <p>
                Dengan menggunakan simulator 3D POV, menyalin skrip prompt, atau mendaftarkan skor di Cloud Leaderboard, Anda menyetujui praktik yang dijelaskan dalam kebijakan ini.
              </p>
            </div>
          )}

          {activeSection === 'data' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Database className="w-5 h-5 text-amber-400" />
                <span>2. Informasi yang Kami Kumpulkan & Cara Penggunaannya</span>
              </div>
              <p>
                Kami hanya mengumpulkan informasi yang esensial untuk mengoperasikan simulator dan papan rekor Downhill Domination:
              </p>
              <ul className="space-y-2.5 text-slate-300">
                <li className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                  <strong className="text-white block mb-0.5">a. Data Akun Google (Opsi Masuk):</strong>
                  Ketika Anda masuk dengan Google via Firebase Popup, kami menerima ID Pengguna unik (UID), nama tampilan publik (*Display Name*), alamat email untuk verifikasi, dan URL foto profil. Kami <strong>tidak pernah</strong> memiliki akses ke kata sandi Google Anda.
                </li>
                <li className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                  <strong className="text-white block mb-0.5">b. Data Telemetri & Skor Balap:</strong>
                  Kecepatan puncak (km/jam), jarak penurunan medan (m), gaya G-Force dinamis, poin Downhill Domination, jumlah knockouts, trik freestyle yang mendarat, serta waktu tempuh saat menyelesaikan lintasan 6.000m.
                </li>
                <li className="bg-slate-950/70 p-3 rounded-xl border border-slate-800">
                  <strong className="text-white block mb-0.5">c. Skrip Prompt yang Disimpan Pengguna:</strong>
                  Teks skrip kamera sinematik yang Anda buat di Prompt Script Studio yang disimpan secara sukarela ke koleksi Firestore cloud akun Anda.
                </li>
              </ul>
            </div>
          )}

          {activeSection === 'age' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <UserCheck className="w-5 h-5 text-amber-400" />
                <span>3. Batasan Umur & Perlindungan Privasi Anak (COPPA / GDPR)</span>
              </div>
              <p>
                Aplikasi ini diberi rating klasifikasi <strong>ESRB TEEN 13+ / PEGI 12</strong> karena menyajikan dinamika gerak cepat virtual reality dan elemen aksi arcade combat ringan (*mild cartoon action*).
              </p>
              <div className="bg-amber-500/10 border border-amber-500/30 p-3.5 rounded-xl space-y-1.5 text-amber-200">
                <strong className="text-amber-300 flex items-center gap-1.5 text-xs">
                  <AlertCircle className="w-4 h-4" />
                  <span>Kepatuhan Khusus Terhadap Anak di Bawah 13 Tahun:</span>
                </strong>
                <p className="text-[11px] leading-relaxed">
                  Kami tidak dengan sengaja mengumpulkan atau menyimpan data identitas pribadi dari anak-anak di bawah usia 13 tahun tanpa persetujuan terverifikasi dari orang tua atau wali sah. Jika pengguna berusia di bawah 13 tahun menggunakan aplikasi, nama tampilan akan dianonimkan secara otomatis dan mode balap santai diaktifkan.
                </p>
              </div>
              <p>
                Jika Anda adalah orang tua atau wali yang mengetahui bahwa anak Anda telah memberikan data pribadi kepada kami, Anda dapat menghubungi kami untuk menghapus data tersebut segera.
              </p>
            </div>
          )}

          {activeSection === 'cookies' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Globe className="w-5 h-5 text-amber-400" />
                <span>4. Cookie, Web Storage & Akses Perangkat Keras</span>
              </div>
              <p>
                Untuk memastikan simulator 3D berjalan dengan responsif pada 60 FPS tanpa jeda jaringan yang berulang:
              </p>
              <ul className="space-y-2 text-slate-300">
                <li>
                  <strong className="text-white">Local Storage & Session:</strong> Kami menyimpan preferensi lokal di browser Anda seperti setelan cuaca, volume audio spasial, model karakter .LGB aktif, dan status konfirmasi umur.
                </li>
                <li>
                  <strong className="text-white">Akselerasi GPU WebGL:</strong> Tampilan grafis 3D diproses langsung oleh kartu grafis lokal Anda melalui WebGL Canvas tanpa mengirim rekaman video ke server pihak ketiga.
                </li>
                <li>
                  <strong className="text-white">Web Audio API:</strong> Sintesis audio spasial (angin, hujan, petir, efek benturan) dihasilkan secara prosedural lokal di peramban pengguna.
                </li>
              </ul>
            </div>
          )}

          {activeSection === 'rights' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <FileText className="w-5 h-5 text-amber-400" />
                <span>5. Hak Pengguna, Transparansi & Permintaan Penghapusan Data</span>
              </div>
              <p>
                Sebagai pemilik data Anda, Anda memiliki hak penuh untuk:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-300 pl-1">
                <li>Melihat riwayat skor dan data telemetri yang terhubung dengan akun Anda di tab Leaderboard.</li>
                <li>Keluar (*Sign Out*) sewaktu-waktu untuk menghentikan sinkronisasi cloud.</li>
                <li>Meminta penghapusan permanen atas skor atau skrip prompt yang Anda unggah dari database Firestore.</li>
              </ul>
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1">
                <span className="font-semibold text-slate-200 block text-xs">Kontak Privasi & Dukungan:</span>
                <span className="text-[11px] text-slate-400 block font-mono">
                  Email Petugas Privasi: adrianmputra75@gmail.com
                </span>
                <span className="text-[11px] text-slate-400 block">
                  AI Studio Project ID: ai-studio-vrdownhillmtb3dt-781b5154-f49e-456e-9281-dfafa8c1de26
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 md:p-5 border-t border-slate-800 bg-slate-950/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Kepatuhan Regulasi Privasi Global (GDPR / COPPA / ITE 2026)</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {onAcceptConsent && (
              <button
                type="button"
                onClick={() => {
                  onAcceptConsent();
                  onClose();
                }}
                className="flex-1 sm:flex-initial px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/20"
              >
                <Check className="w-4 h-4" />
                <span>{hasAccepted ? 'Telah Disetujui' : 'Saya Menyetujui Ketentuan'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
