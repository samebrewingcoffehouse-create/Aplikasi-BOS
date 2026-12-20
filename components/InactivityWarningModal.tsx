'use client';

import React from 'react';
import { Clock, LogOut, RefreshCw } from 'lucide-react';
import { formatCountdownMmSs } from '@/lib/auth-constants';

interface InactivityWarningModalProps {
  remainingMs: number;
  autoLogoutHours: number;
  onStaySignedIn: () => void;
  onLogoutNow: () => void;
}

export default function InactivityWarningModal({
  remainingMs,
  autoLogoutHours,
  onStaySignedIn,
  onLogoutNow,
}: InactivityWarningModalProps) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="inactivity-warning-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-md bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-amber-600" />
          </div>
          <div className="space-y-1">
            <h2
              id="inactivity-warning-title"
              className="font-display text-base font-bold text-slate-900"
            >
              Sesi Akan Berakhir Otomatis
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tidak ada aktivitas yang terdeteksi mendekati batas{' '}
              <strong>{autoLogoutHours} jam</strong>. Demi keamanan data sekolah,
              akun Anda akan otomatis logout dalam:
            </p>
          </div>
        </div>

        <div className="bg-amber-50/80 border border-amber-200 rounded-md py-3 text-center">
          <span className="font-mono tabular-nums text-3xl font-bold text-amber-800 tracking-wider">
            {formatCountdownMmSs(remainingMs)}
          </span>
          <p className="text-[11px] text-amber-700 mt-0.5">Menit : Detik</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onStaySignedIn}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Tetap Masuk
          </button>
          <button
            type="button"
            onClick={onLogoutNow}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout Sekarang
          </button>
        </div>
      </div>
    </div>
  );
}
