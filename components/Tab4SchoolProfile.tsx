'use client';

import React, { useState } from 'react';
import {
  Building2,
  Eye,
  Image as ImageIcon,
  PenTool,
  Save,
  Trash2,
  Type,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  DEFAULT_LETTERHEAD_SIZES,
  LETTERHEAD_FONT_SIZES,
  compressImageToDataUrl,
  compressSignatureToDataUrl,
  getLetterheadMiniClass,
} from '@/lib/formatters';
import { SchoolProfile } from '@/lib/types';

interface Tab4SchoolProfileProps {
  profile: SchoolProfile;
  onSaveProfile: (next: SchoolProfile) => Promise<void>;
}

export default function Tab4SchoolProfile({
  profile,
  onSaveProfile,
}: Tab4SchoolProfileProps) {
  const [formState, setFormState] = useState<SchoolProfile>(profile);
  const [isSaving, setIsSaving] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [signatureError, setSignatureError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSaveProfile(formState);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (
    side: 'left' | 'right',
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setLogoError(null);
    setIsSaving(true);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 200);
      const updated: SchoolProfile = {
        ...formState,
        ...(side === 'left'
          ? { logoLeftDataUrl: compressedDataUrl }
          : { logoRightDataUrl: compressedDataUrl }),
      };
      setFormState(updated);
      await onSaveProfile(updated);
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : 'Gagal memproses gambar logo.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveLogo = async (side: 'left' | 'right') => {
    setIsSaving(true);
    try {
      const updated: SchoolProfile = {
        ...formState,
        ...(side === 'left' ? { logoLeftDataUrl: '' } : { logoRightDataUrl: '' }),
      };
      setFormState(updated);
      await onSaveProfile(updated);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignatureUpload = async (
    role: 'principal' | 'treasurer',
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setSignatureError(null);
    setIsSaving(true);
    try {
      const compressedDataUrl = await compressSignatureToDataUrl(file, 360);
      const updated: SchoolProfile = {
        ...formState,
        ...(role === 'principal'
          ? { principalSignatureDataUrl: compressedDataUrl }
          : { treasurerSignatureDataUrl: compressedDataUrl }),
      };
      setFormState(updated);
      await onSaveProfile(updated);
    } catch (err) {
      setSignatureError(
        err instanceof Error
          ? err.message
          : 'Gagal memproses gambar tanda tangan.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveSignature = async (role: 'principal' | 'treasurer') => {
    setIsSaving(true);
    try {
      const updated: SchoolProfile = {
        ...formState,
        ...(role === 'principal'
          ? { principalSignatureDataUrl: '' }
          : { treasurerSignatureDataUrl: '' }),
      };
      setFormState(updated);
      await onSaveProfile(updated);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-3.5 items-start">
      {/* Formulir Identitas Sekolah & Kop Surat */}
      <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="pb-3 border-b border-slate-200 mb-3.5">
          <h1 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-700 shrink-0" />
            Profil Sekolah, Pejabat Penandatangan &amp; Kop Surat
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Perubahan data langsung disimpan ke database dan diterapkan pada kedua dokumen cetak.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Sekolah
              </label>
              <input
                type="text"
                required
                value={formState.schoolName}
                onChange={(e) =>
                  setFormState({ ...formState, schoolName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Sekolah (Kop Surat Lampiran)
              </label>
              <input
                type="text"
                required
                value={formState.addressRegion}
                onChange={(e) =>
                  setFormState({ ...formState, addressRegion: e.target.value })
                }
                placeholder="Jl. Raya Tambakan, Kec. Jalancagak, Kab. Subang"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-blue-700 shrink-0" />
              Pejabat Penandatangan Dokumen
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={formState.principalName}
                onChange={(e) =>
                  setFormState({ ...formState, principalName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Kepala Sekolah
              </label>
              <input
                type="text"
                required
                value={formState.principalNip}
                onChange={(e) =>
                  setFormState({ ...formState, principalNip: e.target.value })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Bendahara BOSP
              </label>
              <input
                type="text"
                required
                value={formState.treasurerName}
                onChange={(e) =>
                  setFormState({ ...formState, treasurerName: e.target.value })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP Bendahara BOSP
              </label>
              <input
                type="text"
                required
                value={formState.treasurerNip}
                onChange={(e) =>
                  setFormState({ ...formState, treasurerNip: e.target.value })
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Type className="w-4 h-4 text-blue-700 shrink-0" />
              Kop Surat 3 Baris (Halaman 2 Lampiran)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kop Surat Baris 1
                </label>
                <input
                  type="text"
                  required
                  value={formState.letterheadLine1}
                  onChange={(e) =>
                    setFormState({ ...formState, letterheadLine1: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ukuran Font
                </label>
                <select
                  aria-label="Ukuran Font Kop Surat Baris 1"
                  value={
                    formState.letterheadSize1 ?? DEFAULT_LETTERHEAD_SIZES.line1
                  }
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      letterheadSize1: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {LETTERHEAD_FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kop Surat Baris 2
                </label>
                <input
                  type="text"
                  required
                  value={formState.letterheadLine2}
                  onChange={(e) =>
                    setFormState({ ...formState, letterheadLine2: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ukuran Font
                </label>
                <select
                  aria-label="Ukuran Font Kop Surat Baris 2"
                  value={
                    formState.letterheadSize2 ?? DEFAULT_LETTERHEAD_SIZES.line2
                  }
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      letterheadSize2: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {LETTERHEAD_FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kop Surat Baris 3
                </label>
                <input
                  type="text"
                  required
                  value={formState.letterheadLine3}
                  onChange={(e) =>
                    setFormState({ ...formState, letterheadLine3: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ukuran Font
                </label>
                <select
                  aria-label="Ukuran Font Kop Surat Baris 3"
                  value={
                    formState.letterheadSize3 ?? DEFAULT_LETTERHEAD_SIZES.line3
                  }
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      letterheadSize3: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {LETTERHEAD_FONT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Menyimpan...' : 'Simpan Profil Sekolah'}
            </button>
          </div>
        </form>
      </section>

      {/* Panel Upload 2 Logo & Pratinjau Kop Surat */}
      <section className="space-y-3.5">
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-blue-700 shrink-0" />
              Unggah 2 Logo Kop Surat
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Gambar otomatis diperkecil (maksimal 200px) agar ringan dan langsung tersimpan ke Cloud.
            </p>
          </div>

          {logoError && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              {logoError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Logo Kiri */}
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50 flex flex-col items-center text-center space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Logo Kiri (Pemda / Kabupaten)
              </div>
              <div className="w-24 h-24 border border-dashed border-slate-300 bg-white rounded-md flex items-center justify-center overflow-hidden p-2">
                {formState.logoLeftDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formState.logoLeftDataUrl}
                    alt="Logo Kiri"
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-slate-300" />
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih Logo Kiri
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleLogoUpload('left', e)}
                    className="sr-only"
                  />
                </label>
                {formState.logoLeftDataUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleRemoveLogo('left')}
                    className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                    aria-label="Hapus Logo Kiri"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Logo Kanan */}
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50 flex flex-col items-center text-center space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Logo Kanan (Dinas / Sekolah)
              </div>
              <div className="w-24 h-24 border border-dashed border-slate-300 bg-white rounded-md flex items-center justify-center overflow-hidden p-2">
                {formState.logoRightDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formState.logoRightDataUrl}
                    alt="Logo Kanan"
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <ImageIcon className="w-8 h-8 text-slate-300" />
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih Logo Kanan
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleLogoUpload('right', e)}
                    className="sr-only"
                  />
                </label>
                {formState.logoRightDataUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleRemoveLogo('right')}
                    className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                    aria-label="Hapus Logo Kanan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Unggah Tanda Tangan Kepala Sekolah & Bendahara */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 space-y-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
              <PenTool className="w-4 h-4 text-blue-700 shrink-0" />
              Unggah Tanda Tangan Pejabat
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tanda tangan otomatis tampil pada Kwitansi &amp; Lembar Penerimaan Honor. Gunakan gambar PNG transparan atau foto rapi di kertas putih.
            </p>
          </div>

          {signatureError && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              {signatureError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* TTD Kepala Sekolah */}
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50 flex flex-col items-center text-center space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Tanda Tangan Kepala Sekolah
              </div>
              <div className="w-full h-24 border border-dashed border-slate-300 bg-white rounded-md flex items-center justify-center overflow-hidden p-2">
                {formState.principalSignatureDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formState.principalSignatureDataUrl}
                    alt="Tanda Tangan Kepala Sekolah"
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain mix-blend-multiply"
                  />
                ) : (
                  <PenTool className="w-6 h-6 text-slate-300" />
                )}
              </div>
              <div className="text-[11px] text-slate-500 truncate max-w-full">
                {formState.principalName || 'Kepala Sekolah'}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih TTD Kepsek
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleSignatureUpload('principal', e)}
                    className="sr-only"
                  />
                </label>
                {formState.principalSignatureDataUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleRemoveSignature('principal')}
                    className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                    aria-label="Hapus Tanda Tangan Kepala Sekolah"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* TTD Bendahara */}
            <div className="border border-slate-200 rounded-md p-4 bg-slate-50/50 flex flex-col items-center text-center space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                Tanda Tangan Bendahara BOSP
              </div>
              <div className="w-full h-24 border border-dashed border-slate-300 bg-white rounded-md flex items-center justify-center overflow-hidden p-2">
                {formState.treasurerSignatureDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formState.treasurerSignatureDataUrl}
                    alt="Tanda Tangan Bendahara BOSP"
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain mix-blend-multiply"
                  />
                ) : (
                  <PenTool className="w-6 h-6 text-slate-300" />
                )}
              </div>
              <div className="text-[11px] text-slate-500 truncate max-w-full">
                {formState.treasurerName || 'Bendahara BOSP'}
              </div>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  Pilih TTD Bendahara
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleSignatureUpload('treasurer', e)}
                    className="sr-only"
                  />
                </label>
                {formState.treasurerSignatureDataUrl && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleRemoveSignature('treasurer')}
                    className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                    aria-label="Hapus Tanda Tangan Bendahara"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Pratinjau Mini Kop Surat */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="text-xs font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-blue-700 shrink-0" />
            Pratinjau Kop Surat Lampiran
          </div>
          <div className="border border-slate-200 bg-white p-4 doc-font-times text-black">
            <div className="pb-2 border-b-[3px] border-black relative">
              <div className="grid grid-cols-[48px_1fr_48px] items-center gap-2 pb-1.5">
                <div className="flex items-center justify-start h-12">
                  {formState.logoLeftDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formState.logoLeftDataUrl}
                      alt="Pratinjau Logo Kiri"
                      referrerPolicy="no-referrer"
                      className="max-h-12 max-w-12 object-contain"
                    />
                  ) : null}
                </div>
                <div className="text-center leading-tight">
                  <div
                    className={`font-bold uppercase ${getLetterheadMiniClass(
                      formState.letterheadSize1,
                      DEFAULT_LETTERHEAD_SIZES.line1
                    )}`}
                  >
                    {formState.letterheadLine1}
                  </div>
                  <div
                    className={`font-bold uppercase ${getLetterheadMiniClass(
                      formState.letterheadSize2,
                      DEFAULT_LETTERHEAD_SIZES.line2
                    )}`}
                  >
                    {formState.letterheadLine2}
                  </div>
                  <div
                    className={`font-bold uppercase mt-0.5 ${getLetterheadMiniClass(
                      formState.letterheadSize3,
                      DEFAULT_LETTERHEAD_SIZES.line3
                    )}`}
                  >
                    {formState.letterheadLine3}
                  </div>
                  <div className="text-[8.5px] font-normal mt-0.5">
                    {formState.addressRegion}
                  </div>
                </div>
                <div className="flex items-center justify-end h-12">
                  {formState.logoRightDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formState.logoRightDataUrl}
                      alt="Pratinjau Logo Kanan"
                      referrerPolicy="no-referrer"
                      className="max-h-12 max-w-12 object-contain"
                    />
                  ) : null}
                </div>
              </div>
              <div className="border-b border-black -mb-[5px]" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
