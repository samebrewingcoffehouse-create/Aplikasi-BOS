'use client';

import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  User,
  UserPlus,
} from 'lucide-react';
import {
  clearLastActivityAt,
  writeLastActivityAt,
} from '@/lib/auth-constants';
import { auth } from '@/lib/firebase';
import { SessionLogoutNotice } from '@/lib/types';

type AuthMode = 'login' | 'register' | 'reset';

interface LoginPageProps {
  onAuthCompleted: () => void;
  logoutNotice?: SessionLogoutNotice | null;
  autoLogoutHours?: number;
}

function translateAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return 'Email atau kata sandi yang Anda masukkan tidak sesuai.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'Email tersebut sudah terdaftar. Silakan masuk melalui tab Masuk atau klik "Lupa Kata Sandi?" untuk mengatur kata sandi baru.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Kata sandi minimal terdiri dari 6 karakter.';
  }
  if (raw.includes('auth/invalid-email')) {
    return 'Format alamat email tidak valid.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Terlalu banyak percobaan. Silakan tunggu beberapa menit lalu coba lagi.';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Penyedia login Email/Password belum diaktifkan di Firebase Console (Authentication -> Sign-in method).';
  }
  return raw || 'Terjadi kendala saat memproses autentikasi.';
}

export default function LoginPage({
  onAuthCompleted,
  logoutNotice = null,
  autoLogoutHours = 2,
}: LoginPageProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        writeLastActivityAt(Date.now());
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onAuthCompleted();
      } else if (mode === 'register') {
        if (!displayName.trim()) {
          setFeedback({
            type: 'error',
            text: 'Nama lengkap wajib diisi untuk pendaftaran akun.',
          });
          return;
        }
        writeLastActivityAt(Date.now());
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await updateProfile(credential.user, {
          displayName: displayName.trim(),
        });
        await sendEmailVerification(credential.user);
        onAuthCompleted();
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setFeedback({
          type: 'success',
          text: `Tautan pengaturan ulang kata sandi telah dikirim ke ${email.trim()}. Periksa kotak masuk atau folder spam Anda.`,
        });
      }
    } catch (err) {
      if (mode === 'login' || mode === 'register') {
        clearLastActivityAt();
      }
      setFeedback({
        type: 'error',
        text: translateAuthError(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 items-stretch bg-[#F1F5F9]">
      {/* Kolom Kiri: Panel Info Kedinasan */}
      <aside className="bg-gradient-to-br from-[#0B1221] via-[#0F172A] to-[#172554] text-white px-8 py-12 sm:px-14 lg:px-16 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800/80">
        <div>
          <div className="inline-flex items-center gap-2.5 text-sm font-display font-semibold text-blue-200 tracking-wide">
            <div className="w-8 h-8 rounded-lg bg-blue-600/25 border border-blue-400/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4 text-blue-300" />
            </div>
            <span>Sistem Laporan SPJ &amp; Kwitansi BOSP</span>
          </div>

          <div className="mt-10 max-w-lg space-y-5">
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white [text-wrap:balance]">
              Portal Pelaporan Administrasi BOSP Terpadu
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Susun Kwitansi Pengeluaran dan Lampiran Daftar Penerima siap cetak A4 dari satu basis data sekolah yang dikelola bersama oleh Admin dan Bendahara.
            </p>
          </div>

          <div className="mt-10 max-w-lg space-y-5 pt-8 border-t border-slate-800">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                01. Dokumen Cetak A4 Presisi
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                Menghasilkan Kwitansi Pengeluaran dan Lampiran Daftar Penerima dengan perhitungan bruto, PPh 21, dan Terbilang otomatis.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                02. Master Data Sekolah Bersama
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                Kode kegiatan ARKAS, daftar penerima honorarium, profil pejabat, dan dua logo kop surat tersinkronisasi untuk seluruh tim aktif.
              </p>
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                03. Kendali Akses Admin &amp; Operator
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                Pendaftaran pengguna baru melalui verifikasi email dan persetujuan Admin guna menjaga keutuhan arsip keuangan sekolah.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 text-xs text-slate-400">
          Seluruh data tersimpan di Cloud Firebase Firestore dengan fitur verifikasi Nama &amp; NIP serta logout otomatis setelah {autoLogoutHours} jam tidak aktif.
        </div>
      </aside>

      {/* Kolom Kanan: Kartu Formulir Login */}
      <main className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl shadow-[0_12px_36px_-16px_rgba(15,23,42,0.12)] p-7 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {mode === 'login'
                ? 'Masuk ke Ruang Kerja'
                : mode === 'register'
                  ? 'Daftar Akun Baru'
                  : 'Atur Ulang Kata Sandi'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              {mode === 'login'
                ? 'Gunakan email dan kata sandi yang terdaftar pada portal sekolah.'
                : mode === 'register'
                  ? 'Daftarkan akun baru dengan email aktif untuk menerima verifikasi.'
                  : 'Masukkan email terdaftar untuk menerima tautan pemulihan kata sandi.'}
            </p>
          </div>

          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-md border border-slate-200">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                Masuk
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`py-2 inline-flex items-center justify-center gap-1.5 text-xs font-semibold rounded transition-colors ${
                  mode === 'register'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Daftar Akun
              </button>
            </div>
          )}

          {logoutNotice?.reason === 'inactivity' && !feedback && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 text-xs border rounded-md bg-amber-50 text-amber-900 border-amber-200"
            >
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Anda telah otomatis logout karena tidak ada aktivitas selama{' '}
                <strong>{logoutNotice.hours} jam</strong>. Silakan masuk kembali.
              </span>
            </div>
          )}

          {feedback && (
            <div
              role="alert"
              className={`flex items-start gap-2.5 p-3 text-xs border rounded-md ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-red-50 text-red-800 border-red-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nama Lengkap &amp; Gelar
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Dian Novitasari, S.S."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sekolah.sch.id"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">
                    Kata Sandi
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs font-medium text-blue-700 hover:underline"
                    >
                      Lupa Kata Sandi?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={
                      mode === 'login' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full pl-9 pr-10 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              {mode === 'login' ? (
                <LogIn className="w-4 h-4" />
              ) : mode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <KeyRound className="w-4 h-4" />
              )}
              {isSubmitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk ke Portal BOSP'
                  : mode === 'register'
                    ? 'Daftar & Kirim Verifikasi'
                    : 'Kirim Tautan Reset Sandi'}
            </button>
          </form>

          {mode === 'login' && (
            <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-200">
              Belum punya akun Admin? Buka tab{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-blue-700 hover:underline"
              >
                Daftar Akun
              </button>{' '}
              (akun terverifikasi pertama otomatis menjadi Admin Utama), atau gunakan{' '}
              <button
                type="button"
                onClick={() => switchMode('reset')}
                className="font-semibold text-blue-700 hover:underline"
              >
                Lupa Kata Sandi?
              </button>{' '}
              jika email Anda sudah terdaftar sebelumnya.
            </p>
          )}

          {mode === 'register' && (
            <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-200">
              Akun pertama yang terdaftar otomatis menjadi Admin Utama. Pendaftar berikutnya akan berstatus Menunggu Persetujuan hingga diaktifkan oleh Admin.
            </p>
          )}

          {mode === 'reset' && (
            <div className="pt-2 border-t border-slate-200 text-center">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Kembali ke Halaman Masuk
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
