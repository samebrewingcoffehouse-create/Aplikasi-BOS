'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Clock,
  FileSpreadsheet,
  IdCard,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  AutoLogoutHours,
  BOOTSTRAP_ADMIN_EMAIL,
  BOOTSTRAP_ADMIN_NAME,
  BOOTSTRAP_ADMIN_NIP,
  formatNipDisplay,
  normalizeNip,
  normalizePersonName,
} from '@/lib/auth-constants';
import { SessionLogoutNotice, UserAccount } from '@/lib/types';

interface NipLoginGateProps {
  currentAccount: UserAccount;
  directoryUsers: UserAccount[];
  autoLogoutHours: AutoLogoutHours;
  logoutNotice: SessionLogoutNotice | null;
  onUnlock: (matchedUser: UserAccount) => void;
  onSwitchEmailAccount: () => Promise<void>;
}

export default function NipLoginGate({
  currentAccount,
  directoryUsers,
  autoLogoutHours,
  logoutNotice,
  onUnlock,
  onSwitchEmailAccount,
}: NipLoginGateProps) {
  const [nameInput, setNameInput] = useState('');
  const [nipInput, setNipInput] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);

  const isAdminAccount = currentAccount.role === 'admin';
  const candidateAccounts: UserAccount[] = isAdminAccount
    ? [
        currentAccount,
        ...directoryUsers.filter((u) => u.uid !== currentAccount.uid),
      ]
    : [currentAccount];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);

    const normalizedInputName = normalizePersonName(nameInput);
    const normalizedInputNip = normalizeNip(nipInput);

    if (!normalizedInputName) {
      setErrorText('Nama lengkap wajib diisi.');
      return;
    }
    if (!normalizedInputNip) {
      setErrorText('NIP wajib diisi menggunakan angka.');
      return;
    }

    const matched = candidateAccounts.find((acc) => {
      if (acc.status !== 'active') return false;
      const isBootstrap =
        acc.email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
      const effectiveNip = normalizeNip(
        acc.nip || (isBootstrap ? BOOTSTRAP_ADMIN_NIP : '')
      );
      if (!effectiveNip || effectiveNip !== normalizedInputNip) return false;

      const acceptedNames = new Set<string>([
        normalizePersonName(acc.displayName),
      ]);
      if (isBootstrap) {
        acceptedNames.add(normalizePersonName(BOOTSTRAP_ADMIN_NAME));
      }
      return acceptedNames.has(normalizedInputName);
    });

    if (!matched) {
      const hasAnyNipConfigured = candidateAccounts.some((acc) => {
        const isBootstrap =
          acc.email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
        return (
          acc.status === 'active' &&
          Boolean(normalizeNip(acc.nip || (isBootstrap ? BOOTSTRAP_ADMIN_NIP : '')))
        );
      });

      if (!hasAnyNipConfigured) {
        setErrorText(
          'NIP untuk akun ini belum diatur. Hubungi Admin sekolah untuk melengkapi Nama & NIP di menu Manajemen User.'
        );
        return;
      }

      setErrorText(
        'Nama atau NIP tidak sesuai dengan akun aktif yang terdaftar. Periksa kembali ejaan nama dan digit NIP Anda.'
      );
      return;
    }

    const isMatchedBootstrap =
      matched.email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
    const resolvedUser: UserAccount = {
      ...matched,
      displayName:
        isMatchedBootstrap && !matched.displayName.trim()
          ? BOOTSTRAP_ADMIN_NAME
          : matched.displayName,
      nip: matched.nip || (isMatchedBootstrap ? BOOTSTRAP_ADMIN_NIP : ''),
    };

    onUnlock(resolvedUser);
  };

  const handleSwitchAccount = async () => {
    setIsSwitching(true);
    try {
      await onSwitchEmailAccount();
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 items-stretch bg-[#F1F5F9]">
      {/* Kolom Kiri: Panel Identitas Kedinasan */}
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
              Verifikasi Nama &amp; NIP Sebelum Masuk Menu Utama
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Koneksi akun sekolah telah terverifikasi. Masukkan Nama Lengkap dan NIP pengguna aktif untuk membuka ruang kerja pelaporan BOSP.
            </p>
          </div>

          <div className="mt-10 max-w-lg space-y-5 pt-8 border-t border-slate-800">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Identitas Pengguna Tercatat
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                  Hanya Admin dan Operator berstatus aktif dengan pasangan Nama &amp; NIP yang sesuai di database sekolah yang dapat membuka menu utama.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Logout Otomatis ({autoLogoutHours} Jam Tidak Aktif)
                </h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
                  Demi keamanan arsip keuangan sekolah, akun akan keluar secara otomatis apabila tidak ada aktivitas selama {autoLogoutHours} jam.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Akun Cloud aktif:{' '}
            <span className="font-mono text-slate-200">
              {currentAccount.email}
            </span>
          </span>
          <span className="text-slate-300 font-medium">
            {isAdminAccount ? 'Admin Utama' : 'Operator'}
          </span>
        </div>
      </aside>

      {/* Kolom Kanan: Formulir Login Nama & NIP */}
      <main className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl shadow-[0_12px_36px_-16px_rgba(15,23,42,0.12)] p-7 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Masuk Menggunakan Nama &amp; NIP
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Lengkapi identitas berikut untuk melanjutkan ke menu utama laporan BOSP.
            </p>
          </div>

          {logoutNotice?.reason === 'inactivity' && !errorText && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 text-xs border rounded-md bg-amber-50 text-amber-900 border-amber-200"
            >
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Sesi sebelumnya berakhir otomatis karena tidak ada aktivitas selama{' '}
                <strong>{logoutNotice.hours} jam</strong>. Silakan masuk kembali.
              </span>
            </div>
          )}

          {errorText && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 text-xs border rounded-md bg-red-50 text-red-800 border-red-200"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorText}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="nip-login-name"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="nip-login-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Contoh: Gintar Tubagus"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="nip-login-number"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                NIP
              </label>
              <div className="relative">
                <IdCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="nip-login-number"
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="off"
                  value={nipInput}
                  onChange={(e) => setNipInput(e.target.value)}
                  placeholder="Masukkan 18 digit NIP"
                  className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Format boleh memakai spasi atau angka bersambung tanpa spasi.
              </p>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <LogIn className="w-4 h-4" />
              Masuk ke Menu Utama
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 truncate">
              {currentAccount.nip
                ? `NIP tersimpan: ${formatNipDisplay(currentAccount.nip)}`
                : 'Masuk sebagai akun sekolah'}
            </span>
            <button
              type="button"
              disabled={isSwitching}
              onClick={handleSwitchAccount}
              className="inline-flex items-center gap-1.5 font-semibold text-red-700 hover:text-red-800 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              Ganti Akun Email
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
