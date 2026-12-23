'use client';

import React, { useState } from 'react';
import { User, sendEmailVerification, signOut } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { auth } from '@/lib/firebase';
import { UserAccount } from '@/lib/types';

interface AccountStatusGateProps {
  firebaseUser: User;
  account: UserAccount | null;
  onRefreshStatus: () => Promise<void>;
}

export default function AccountStatusGate({
  firebaseUser,
  account,
  onRefreshStatus,
}: AccountStatusGateProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const needsEmailVerification = !firebaseUser.emailVerified;
  const isDisabled = account?.status === 'disabled';

  const handleResendVerification = async () => {
    setIsBusy(true);
    setFeedback(null);
    try {
      await sendEmailVerification(firebaseUser);
      setFeedback({
        type: 'success',
        text: `Email verifikasi baru telah dikirim ke ${firebaseUser.email}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengirim ulang email verifikasi.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCheckStatus = async () => {
    setIsBusy(true);
    setFeedback(null);
    try {
      await firebaseUser.reload();
      await onRefreshStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Gagal memeriksa status akun.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-7 space-y-5">
        <div className="flex items-start gap-3">
          {needsEmailVerification ? (
            <MailCheck className="w-6 h-6 text-blue-700 shrink-0 mt-0.5" />
          ) : isDisabled ? (
            <ShieldAlert className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <Clock className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div>
            <h1 className="font-display text-lg font-semibold text-slate-900">
              {needsEmailVerification
                ? 'Verifikasi Alamat Email Anda'
                : isDisabled
                  ? 'Akses Akun Dinonaktifkan'
                  : 'Menunggu Persetujuan Admin'}
            </h1>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {needsEmailVerification
                ? `Kami telah mengirimkan tautan verifikasi ke ${firebaseUser.email}. Buka email Anda dan klik tautan tersebut sebelum melanjutkan.`
                : isDisabled
                  ? `Akun ${account?.email || firebaseUser.email} saat ini berstatus nonaktif. Hubungi Admin sekolah untuk mengaktifkan kembali akses Anda.`
                  : account?.workspaceId === 'unassigned'
                    ? `Akun ${account?.email || firebaseUser.email} telah terverifikasi. Silakan tunggu Admin Utama menetapkan ruang kerja Anda (Admin ruang kerja baru atau Operator sekolah).`
                    : `Akun ${account?.email || firebaseUser.email} telah terverifikasi. Silakan tunggu persetujuan Admin sekolah di menu Manajemen User.`}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2 p-3 text-xs border rounded-md ${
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

        <div className="space-y-2.5 pt-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={handleCheckStatus}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {needsEmailVerification
              ? 'Saya Sudah Verifikasi (Cek Status)'
              : 'Periksa Status Persetujuan'}
          </button>

          {needsEmailVerification && (
            <button
              type="button"
              disabled={isBusy}
              onClick={handleResendVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors"
            >
              Kirim Ulang Email Verifikasi
            </button>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout (Kembali ke Halaman Login)
          </button>
        </div>
      </div>
    </div>
  );
}
