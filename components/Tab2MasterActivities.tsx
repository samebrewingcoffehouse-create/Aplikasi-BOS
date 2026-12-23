'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderKanban,
  FolderPlus,
  Lock,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { combineAccountCode, combineArkasCode } from '@/lib/formatters';
import {
  DownloadScope,
  MasterFileFormat,
  ParsedUploadResult,
  UploadMergeMode,
  downloadActivitiesFile,
  parseActivitiesUploadFile,
} from '@/lib/master-io';
import { MasterActivity } from '@/lib/types';

interface Tab2MasterActivitiesProps {
  activities: MasterActivity[];
  canEdit: boolean;
  onSaveActivities: (next: MasterActivity[]) => Promise<void>;
}

export default function Tab2MasterActivities({
  activities,
  canEdit,
  onSaveActivities,
}: Tab2MasterActivitiesProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activityCode, setActivityCode] = useState('');
  const [activityName, setActivityName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [paymentDescription, setPaymentDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // State Form Upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [uploadMergeMode, setUploadMergeMode] =
    useState<UploadMergeMode>('append');
  const [parsedUpload, setParsedUpload] =
    useState<ParsedUploadResult<MasterActivity> | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // State Form Download
  const [downloadScope, setDownloadScope] = useState<DownloadScope>('data');
  const [downloadFormat, setDownloadFormat] =
    useState<MasterFileFormat>('xlsx');
  const [downloadFileName, setDownloadFileName] = useState('');
  const [downloadFeedback, setDownloadFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setActivityCode('');
    setActivityName('');
    setAccountNumber('');
    setAccountName('');
    setPaymentDescription('');
  };

  const resetUploadForm = () => {
    setSelectedFileName('');
    setParsedUpload(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEdit = (act: MasterActivity) => {
    setEditingId(act.id);
    setActivityCode(act.activityCode);
    setActivityName(act.activityName);
    setAccountNumber(act.accountNumber);
    setAccountName(act.accountName);
    setPaymentDescription(act.paymentDescription);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !activityCode.trim() ||
      !activityName.trim() ||
      !accountNumber.trim() ||
      !accountName.trim() ||
      !paymentDescription.trim()
    ) {
      return;
    }

    const cleanActCode = activityCode.trim();
    const cleanActName = activityName.trim();
    const cleanAccNum = accountNumber.trim();
    const cleanAccName = accountName.trim();
    const cleanDesc = paymentDescription.trim();

    const payload = {
      activityCode: cleanActCode,
      activityName: cleanActName,
      arkasCode: combineArkasCode(cleanActCode, cleanActName),
      accountNumber: cleanAccNum,
      accountName: cleanAccName,
      accountCode: combineAccountCode(cleanAccNum, cleanAccName),
      paymentDescription: cleanDesc,
    };

    setIsSaving(true);
    try {
      let next: MasterActivity[];
      if (editingId) {
        next = activities.map((item) =>
          item.id === editingId ? { ...item, ...payload } : item
        );
      } else {
        const newAct: MasterActivity = {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...payload,
        };
        next = [...activities, newAct];
      }
      await onSaveActivities(next);
      resetForm();
    } catch {
      // Error feedback already displayed via workspace toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setIsSaving(true);
    try {
      const next = activities.filter((item) => item.id !== id);
      await onSaveActivities(next);
      if (editingId === id) {
        resetForm();
      }
    } catch {
      // Error feedback already displayed via workspace toast
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectUploadFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    setUploadSuccess(null);
    setParsedUpload(null);

    if (!file) {
      setSelectedFileName('');
      return;
    }

    setSelectedFileName(file.name);
    try {
      const parsed = await parseActivitiesUploadFile(file);
      setParsedUpload(parsed);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca berkas Master Kegiatan.'
      );
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedUpload || parsedUpload.items.length === 0) {
      setUploadError(
        'Pilih berkas Excel (.xlsx) atau CSV (.csv) yang valid terlebih dahulu.'
      );
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      let next: MasterActivity[];
      let addedCount = parsedUpload.items.length;

      if (uploadMergeMode === 'replace') {
        next = parsedUpload.items;
      } else {
        const existingKeys = new Set(
          activities.map(
            (a) =>
              `${a.arkasCode.trim().toLowerCase()}||${a.accountCode.trim().toLowerCase()}`
          )
        );
        const newItems = parsedUpload.items.filter((item) => {
          const key = `${item.arkasCode.trim().toLowerCase()}||${item.accountCode.trim().toLowerCase()}`;
          if (existingKeys.has(key)) return false;
          existingKeys.add(key);
          return true;
        });
        addedCount = newItems.length;
        next = [...activities, ...newItems];
      }

      if (uploadMergeMode === 'append' && addedCount === 0) {
        setUploadSuccess(
          'Semua baris pada berkas sudah ada di daftar Master Kegiatan saat ini.'
        );
        resetUploadForm();
        return;
      }

      await onSaveActivities(next);
      setUploadSuccess(
        uploadMergeMode === 'replace'
          ? `Berhasil mengganti daftar dengan ${addedCount} kegiatan baru ke Cloud.`
          : `Berhasil mengunggah ${addedCount} kegiatan baru ke Master Kegiatan.`
      );
      resetUploadForm();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal menyimpan hasil upload.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDownloadFeedback(null);

    if (downloadScope === 'data' && activities.length === 0) {
      setDownloadFeedback({
        type: 'error',
        text: 'Belum ada data Master Kegiatan untuk diunduh. Pilih "Template Kosong Siap Isi" untuk mengunduh contoh format.',
      });
      return;
    }

    setIsDownloading(true);
    try {
      const count = await downloadActivitiesFile({
        activities,
        scope: downloadScope,
        format: downloadFormat,
        customFileName: downloadFileName,
      });
      setDownloadFeedback({
        type: 'success',
        text:
          downloadScope === 'template'
            ? `Template Master Kegiatan (.${downloadFormat}) berhasil diunduh.`
            : `${count} data Master Kegiatan (.${downloadFormat}) berhasil diunduh.`,
      });
    } catch (err) {
      setDownloadFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengunduh berkas Master Kegiatan.',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = activities.filter((act) => {
    if (!normalizedQuery) return true;
    return (
      act.activityCode.toLowerCase().includes(normalizedQuery) ||
      act.activityName.toLowerCase().includes(normalizedQuery) ||
      act.arkasCode.toLowerCase().includes(normalizedQuery) ||
      act.accountNumber.toLowerCase().includes(normalizedQuery) ||
      act.accountName.toLowerCase().includes(normalizedQuery) ||
      act.accountCode.toLowerCase().includes(normalizedQuery) ||
      act.paymentDescription.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] gap-3.5 items-start">
      {/* Kolom Kiri: Form Tambah Satuan, Form Upload, dan Form Download */}
      <div className="space-y-3.5">
        {!canEdit && (
          <section className="bg-blue-50/80 border border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h1 className="font-display text-sm font-semibold text-blue-950">
                  Master Kegiatan Bersama (Hanya Baca)
                </h1>
                <p className="text-xs text-blue-900/80 leading-relaxed">
                  Daftar kode kegiatan ARKAS ini dipakai bersama oleh seluruh ruang kerja dan dikelola terpusat oleh Admin Utama (Admin 1). Anda tetap dapat mencari, menggunakan di laporan, serta mengunduhnya.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 1. Form CRUD Kegiatan ARKAS */}
        {canEdit && (
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 mb-3">
            <div>
              <h1 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
                {editingId ? (
                  <Pencil className="w-4 h-4 text-blue-700 shrink-0" />
                ) : (
                  <FolderPlus className="w-4 h-4 text-blue-700 shrink-0" />
                )}
                {editingId ? 'Ubah Master Kegiatan' : 'Tambah Kegiatan ARKAS'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Kode dan nama kegiatan serta rekening belanja terpisah untuk referensi Tab 1.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
                aria-label="Batal ubah"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-3 pb-3 border-b border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Kegiatan ARKAS
                </label>
                <input
                  type="text"
                  required
                  value={activityCode}
                  onChange={(e) => setActivityCode(e.target.value)}
                  placeholder="03.03.06"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Kegiatan ARKAS
                </label>
                <input
                  type="text"
                  required
                  value={activityName}
                  onChange={(e) => setActivityName(e.target.value)}
                  placeholder="Pelaksanaan Ekstrakurikuler Kepramukaan"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="space-y-3 pb-3 border-b border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Rekening Belanja
                </label>
                <input
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="5.1.02.02.01.0003"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Rekening Belanja
                </label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Honorarium Instruktur dari Luar Pemda Subang"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Uraian Pembayaran Default
              </label>
              <textarea
                rows={3}
                required
                value={paymentDescription}
                onChange={(e) => setPaymentDescription(e.target.value)}
                placeholder="Honorarium Instruktur-Honorarium Instruktur dari Luar Pemda Subang/Vertikal"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {editingId ? (
                  <Save className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {isSaving
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan'
                    : 'Tambah Kegiatan'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  Batal
                </button>
              )}
            </div>
          </form>
        </section>
        )}

        {/* 2. Form Upload Master Kegiatan */}
        {canEdit && (
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-700" />
              Form Upload Master Kegiatan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah daftar kegiatan ARKAS dari berkas Excel (.xlsx) atau CSV (.csv).
            </p>
          </div>

          <form onSubmit={handleUploadSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pilih Berkas (.xlsx / .csv)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={handleSelectUploadFile}
                className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100 cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Kolom: Kode Kegiatan, Nama Kegiatan, Kode Rekening Belanja, Nama Rekening Belanja, Uraian Pembayaran Default.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mode Impor Data
              </label>
              <select
                value={uploadMergeMode}
                onChange={(e) =>
                  setUploadMergeMode(
                    e.target.value === 'replace' ? 'replace' : 'append'
                  )
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="append">
                  Tambahkan ke daftar saat ini (lewati duplikat)
                </option>
                <option value="replace">
                  Ganti seluruh daftar Master Kegiatan saat ini
                </option>
              </select>
            </div>

            {parsedUpload && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-xs space-y-1.5">
                <div className="font-semibold text-blue-900 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-700" />
                  {selectedFileName}: {parsedUpload.items.length} baris siap diunggah
                </div>
                {parsedUpload.skippedCount > 0 && (
                  <div className="text-amber-800">
                    {parsedUpload.skippedCount} baris dilewati karena kolom wajib kosong.
                  </div>
                )}
                <ul className="text-[11px] text-slate-700 space-y-0.5 pl-4 list-disc">
                  {parsedUpload.items.slice(0, 3).map((item) => (
                    <li key={item.id} className="truncate">
                      {item.activityCode ? `${item.activityCode} · ` : ''}
                      {item.activityName}
                    </li>
                  ))}
                  {parsedUpload.items.length > 3 && (
                    <li className="text-slate-500">
                      +{parsedUpload.items.length - 3} baris lainnya...
                    </li>
                  )}
                </ul>
              </div>
            )}

            {uploadError && (
              <div className="flex items-start gap-2 p-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="flex items-start gap-2 p-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={isUploading || !parsedUpload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                {isUploading ? 'Mengunggah...' : 'Upload & Simpan ke Cloud'}
              </button>
              {selectedFileName && (
                <button
                  type="button"
                  onClick={resetUploadForm}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </section>
        )}

        {/* 3. Form Download Master Kegiatan */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-700" />
              Form Download Master Kegiatan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unduh data tersimpan atau template kosong untuk pengisian massal.
            </p>
          </div>

          <form onSubmit={handleDownloadSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jenis Berkas Unduhan
              </label>
              <select
                value={downloadScope}
                onChange={(e) => {
                  setDownloadScope(
                    e.target.value === 'template' ? 'template' : 'data'
                  );
                  setDownloadFeedback(null);
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="data">
                  Data Master Tersimpan ({activities.length} kegiatan)
                </option>
                <option value="template">
                  Template Kosong Siap Isi (Contoh Format)
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Format Berkas
              </label>
              <select
                value={downloadFormat}
                onChange={(e) =>
                  setDownloadFormat(e.target.value === 'csv' ? 'csv' : 'xlsx')
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV (.csv)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Berkas (Opsional)
              </label>
              <input
                type="text"
                value={downloadFileName}
                onChange={(e) => setDownloadFileName(e.target.value)}
                placeholder={
                  downloadScope === 'template'
                    ? 'template-master-kegiatan-arkas'
                    : 'data-master-kegiatan-arkas'
                }
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {downloadFeedback && (
              <div
                className={`flex items-start gap-2 p-2.5 text-xs border rounded-md ${
                  downloadFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-800 border-red-200'
                }`}
              >
                {downloadFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <span>{downloadFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isDownloading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isDownloading ? 'Menyiapkan Berkas...' : 'Download Berkas'}
            </button>
          </form>
        </section>
      </div>

      {/* Tabel Master Kegiatan ARKAS */}
      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-blue-700 shrink-0" />
              Daftar Master Kegiatan ARKAS
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {activities.length} kegiatan tersimpan
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode atau nama..."
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {activities.length === 0
              ? 'Belum ada data kegiatan ARKAS. Tambahkan melalui formulir atau unggah berkas di sebelah kiri.'
              : 'Tidak ada kegiatan yang cocok dengan kata kunci pencarian.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2 px-2.5 w-10 text-center">No</th>
                  <th className="py-2 px-2.5 whitespace-nowrap">Kode Kegiatan</th>
                  <th className="py-2 px-2.5">Nama Kegiatan</th>
                  <th className="py-2 px-2.5 whitespace-nowrap">Kode Rekening</th>
                  <th className="py-2 px-2.5">Nama Rekening Belanja</th>
                  <th className="py-2 px-2.5">Uraian Pembayaran Default</th>
                  {canEdit && (
                    <th className="py-2 px-2.5 w-20 text-right">Aksi</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((act, idx) => (
                  <tr
                    key={act.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      editingId === act.id ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <td className="py-2 px-2.5 text-center text-xs font-mono tabular-nums text-slate-500 align-top">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-2.5 text-xs font-mono font-semibold text-blue-800 align-top whitespace-nowrap">
                      {act.activityCode || '-'}
                    </td>
                    <td className="py-2 px-2.5 font-medium text-slate-900 align-top">
                      {act.activityName || act.arkasCode}
                    </td>
                    <td className="py-2 px-2.5 text-xs font-mono text-slate-700 align-top whitespace-nowrap">
                      {act.accountNumber || '-'}
                    </td>
                    <td className="py-2 px-2.5 text-slate-700 align-top">
                      {act.accountName || act.accountCode}
                    </td>
                    <td className="py-2 px-2.5 text-slate-600 align-top">
                      {act.paymentDescription}
                    </td>
                    {canEdit && (
                      <td className="py-2 px-2.5 text-right align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEdit(act)}
                          aria-label={`Ubah ${act.arkasCode}`}
                          className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-blue-50 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleDelete(act.id)}
                          aria-label={`Hapus ${act.arkasCode}`}
                          className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 transition-colors ml-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
