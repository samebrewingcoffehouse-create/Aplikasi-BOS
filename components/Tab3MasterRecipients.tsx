'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Filter,
  Loader2,
  PenTool,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { compressSignatureToDataUrl } from '@/lib/formatters';
import {
  DownloadScope,
  MasterFileFormat,
  ParsedUploadResult,
  UploadMergeMode,
  downloadRecipientsFile,
  parseRecipientsUploadFile,
} from '@/lib/master-io';
import { MasterRecipient } from '@/lib/types';

interface Tab3MasterRecipientsProps {
  recipients: MasterRecipient[];
  onSaveRecipients: (next: MasterRecipient[]) => Promise<void>;
}

const ROLE_OPTIONS = [
  'PNS',
  'PPPK',
  'Honorer',
  'Instruktur Luar',
  'Penyedia',
] as const;

export default function Tab3MasterRecipients({
  recipients,
  onSaveRecipients,
}: Tab3MasterRecipientsProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [roleStatus, setRoleStatus] = useState<string>('PNS');
  const [nipOrNuptk, setNipOrNuptk] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [signatureError, setSignatureError] = useState<string | null>(null);
  const [isProcessingFormSig, setIsProcessingFormSig] = useState(false);
  const [uploadingRowSigId, setUploadingRowSigId] = useState<string | null>(null);
  const formSigInputRef = useRef<HTMLInputElement | null>(null);
  const rowSigInputRef = useRef<HTMLInputElement | null>(null);
  const targetRowSigIdRef = useRef<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('Semua');
  const [isSaving, setIsSaving] = useState(false);

  // State Form Upload
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [uploadMergeMode, setUploadMergeMode] =
    useState<UploadMergeMode>('append');
  const [parsedUpload, setParsedUpload] =
    useState<ParsedUploadResult<MasterRecipient> | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // State Form Download
  const [downloadScope, setDownloadScope] = useState<DownloadScope>('data');
  const [downloadRoleFilter, setDownloadRoleFilter] = useState<string>('Semua');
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
    setFullName('');
    setRoleStatus('PNS');
    setNipOrNuptk('');
    setBankAccount('');
    setSignatureDataUrl('');
    setSignatureError(null);
    if (formSigInputRef.current) {
      formSigInputRef.current.value = '';
    }
  };

  const resetUploadForm = () => {
    setSelectedFileName('');
    setParsedUpload(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEdit = (rec: MasterRecipient) => {
    setEditingId(rec.id);
    setFullName(rec.fullName);
    setRoleStatus(rec.roleStatus);
    setNipOrNuptk(rec.nipOrNuptk);
    setBankAccount(rec.bankAccount);
    setSignatureDataUrl(rec.signatureDataUrl || '');
    setSignatureError(null);
    if (formSigInputRef.current) {
      formSigInputRef.current.value = '';
    }
  };

  const handleFormSignatureChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSignatureError('Pilih berkas gambar tanda tangan (PNG, JPG, atau WebP).');
      e.target.value = '';
      return;
    }
    setSignatureError(null);
    setIsProcessingFormSig(true);
    try {
      const compressed = await compressSignatureToDataUrl(file, 360);
      setSignatureDataUrl(compressed);
    } catch (err) {
      setSignatureError(
        err instanceof Error
          ? err.message
          : 'Gagal memproses gambar tanda tangan.'
      );
    } finally {
      setIsProcessingFormSig(false);
      e.target.value = '';
    }
  };

  const handleTriggerRowSignatureUpload = (recipientId: string) => {
    targetRowSigIdRef.current = recipientId;
    setSignatureError(null);
    if (rowSigInputRef.current) {
      rowSigInputRef.current.value = '';
      rowSigInputRef.current.click();
    }
  };

  const handleRowSignatureFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    const targetId = targetRowSigIdRef.current;
    e.target.value = '';
    if (!file || !targetId) return;
    if (!file.type.startsWith('image/')) {
      setSignatureError('Pilih berkas gambar tanda tangan (PNG, JPG, atau WebP).');
      return;
    }
    setSignatureError(null);
    setUploadingRowSigId(targetId);
    try {
      const compressed = await compressSignatureToDataUrl(file, 360);
      const next = recipients.map((item) =>
        item.id === targetId ? { ...item, signatureDataUrl: compressed } : item
      );
      await onSaveRecipients(next);
      if (editingId === targetId) {
        setSignatureDataUrl(compressed);
      }
    } catch (err) {
      setSignatureError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah tanda tangan penerima.'
      );
    } finally {
      setUploadingRowSigId(null);
      targetRowSigIdRef.current = null;
    }
  };

  const handleRemoveRowSignature = async (recipientId: string) => {
    setSignatureError(null);
    setUploadingRowSigId(recipientId);
    try {
      const next = recipients.map((item) =>
        item.id === recipientId ? { ...item, signatureDataUrl: '' } : item
      );
      await onSaveRecipients(next);
      if (editingId === recipientId) {
        setSignatureDataUrl('');
      }
    } catch {
      // Error feedback already displayed via workspace toast
    } finally {
      setUploadingRowSigId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    setIsSaving(true);
    try {
      let next: MasterRecipient[];
      const payload = {
        fullName: fullName.trim(),
        roleStatus: roleStatus.trim() || 'Honorer',
        nipOrNuptk: nipOrNuptk.trim() || '-',
        bankAccount: bankAccount.trim() || '-',
        signatureDataUrl,
      };

      if (editingId) {
        next = recipients.map((item) =>
          item.id === editingId ? { ...item, ...payload } : item
        );
      } else {
        const newRec: MasterRecipient = {
          id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...payload,
        };
        next = [...recipients, newRec];
      }

      await onSaveRecipients(next);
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
      const next = recipients.filter((item) => item.id !== id);
      await onSaveRecipients(next);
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
      const parsed = await parseRecipientsUploadFile(file);
      setParsedUpload(parsed);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca berkas Master Penerima.'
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
      let next: MasterRecipient[];
      let addedCount = parsedUpload.items.length;

      if (uploadMergeMode === 'replace') {
        const existingSigByKey = new Map<string, string>();
        for (const r of recipients) {
          if (r.signatureDataUrl) {
            const key = `${r.fullName.trim().toLowerCase()}||${r.nipOrNuptk.trim().toLowerCase()}`;
            existingSigByKey.set(key, r.signatureDataUrl);
          }
        }
        next = parsedUpload.items.map((item) => {
          const key = `${item.fullName.trim().toLowerCase()}||${item.nipOrNuptk.trim().toLowerCase()}`;
          const preservedSig = existingSigByKey.get(key);
          return preservedSig
            ? { ...item, signatureDataUrl: preservedSig }
            : item;
        });
      } else {
        const existingKeys = new Set(
          recipients.map(
            (r) =>
              `${r.fullName.trim().toLowerCase()}||${r.nipOrNuptk.trim().toLowerCase()}`
          )
        );
        const newItems = parsedUpload.items.filter((item) => {
          const key = `${item.fullName.trim().toLowerCase()}||${item.nipOrNuptk.trim().toLowerCase()}`;
          if (existingKeys.has(key)) return false;
          existingKeys.add(key);
          return true;
        });
        addedCount = newItems.length;
        next = [...recipients, ...newItems];
      }

      if (uploadMergeMode === 'append' && addedCount === 0) {
        setUploadSuccess(
          'Semua baris pada berkas sudah ada di daftar Master Penerima saat ini.'
        );
        resetUploadForm();
        return;
      }

      await onSaveRecipients(next);
      setUploadSuccess(
        uploadMergeMode === 'replace'
          ? `Berhasil mengganti daftar dengan ${addedCount} penerima baru ke Cloud.`
          : `Berhasil mengunggah ${addedCount} penerima baru ke Master Penerima.`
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

    const matchingCount = recipients.filter(
      (r) =>
        downloadRoleFilter === 'Semua' ||
        r.roleStatus.toLowerCase() === downloadRoleFilter.toLowerCase()
    ).length;

    if (downloadScope === 'data' && matchingCount === 0) {
      setDownloadFeedback({
        type: 'error',
        text: 'Tidak ada data Master Penerima sesuai filter tersebut. Pilih "Template Kosong Siap Isi" untuk mengunduh contoh format.',
      });
      return;
    }

    setIsDownloading(true);
    try {
      const count = await downloadRecipientsFile({
        recipients,
        scope: downloadScope,
        format: downloadFormat,
        roleFilter: downloadRoleFilter,
        customFileName: downloadFileName,
      });
      setDownloadFeedback({
        type: 'success',
        text:
          downloadScope === 'template'
            ? `Template Master Penerima (.${downloadFormat}) berhasil diunduh.`
            : `${count} data Master Penerima (.${downloadFormat}) berhasil diunduh.`,
      });
    } catch (err) {
      setDownloadFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengunduh berkas Master Penerima.',
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = recipients.filter((rec) => {
    const matchesRole =
      roleFilter === 'Semua' ||
      rec.roleStatus.toLowerCase() === roleFilter.toLowerCase();
    if (!matchesRole) return false;
    if (!normalizedQuery) return true;
    return (
      rec.fullName.toLowerCase().includes(normalizedQuery) ||
      rec.nipOrNuptk.toLowerCase().includes(normalizedQuery) ||
      rec.bankAccount.toLowerCase().includes(normalizedQuery) ||
      rec.roleStatus.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] gap-3.5 items-start">
      {/* Kolom Kiri: Form Tambah Satuan, Form Upload, dan Form Download */}
      <div className="space-y-3.5">
        {/* 1. Form CRUD Master Penerima */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 mb-3">
            <div>
              <h1 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
                {editingId ? (
                  <Pencil className="w-4 h-4 text-blue-700 shrink-0" />
                ) : (
                  <UserPlus className="w-4 h-4 text-blue-700 shrink-0" />
                )}
                {editingId ? 'Ubah Data Penerima' : 'Tambah Master Penerima'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Data guru, tenaga kependidikan, instruktur eksternal, atau penyedia.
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap &amp; Gelar
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Budiman"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Jabatan / Status
              </label>
              <select
                value={roleStatus}
                onChange={(e) => setRoleStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {!ROLE_OPTIONS.some((r) => r === roleStatus) && roleStatus && (
                  <option value={roleStatus}>{roleStatus}</option>
                )}
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP / NUPTK
              </label>
              <input
                type="text"
                value={nipOrNuptk}
                onChange={(e) => setNipOrNuptk(e.target.value)}
                placeholder="Isi '-' jika tidak memiliki NIP/NUPTK"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Rekening
              </label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                placeholder="Contoh: 001234567890 (BJB) atau '-'"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tanda Tangan Penerima (Opsional)
              </label>
              <input
                ref={formSigInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFormSignatureChange}
                className="hidden"
              />
              <div className="border border-dashed border-slate-300 rounded-md p-2.5 bg-slate-50/70 space-y-2">
                {signatureDataUrl ? (
                  <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded px-2.5 py-1.5">
                    <img
                      src={signatureDataUrl}
                      alt="Pratinjau tanda tangan penerima"
                      className="h-10 max-w-[140px] object-contain mix-blend-multiply"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={isProcessingFormSig}
                        onClick={() => formSigInputRef.current?.click()}
                        className="px-2 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors"
                      >
                        Ganti
                      </button>
                      <button
                        type="button"
                        onClick={() => setSignatureDataUrl('')}
                        aria-label="Hapus tanda tangan"
                        className="p-1 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isProcessingFormSig}
                    onClick={() => formSigInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 hover:text-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {isProcessingFormSig ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    {isProcessingFormSig
                      ? 'Mengompres...'
                      : 'Upload Tanda Tangan'}
                  </button>
                )}
                <p className="text-[10.5px] text-slate-500 leading-snug">
                  Otomatis terkompres dan tampil pada kolom Tanda Tangan di Lembar Lampiran Penerima.
                </p>
              </div>
              {signatureError && (
                <p className="text-[11px] text-red-600 mt-1">{signatureError}</p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                disabled={isSaving || isProcessingFormSig}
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
                    : 'Tambah Penerima'}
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

        {/* 2. Form Upload Master Penerima */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-700" />
              Form Upload Master Penerima
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah daftar guru atau instruktur dari berkas Excel (.xlsx) atau CSV (.csv).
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
                Kolom: Nama Lengkap &amp; Gelar, Jabatan / Status, NIP / NUPTK, Nomor Rekening.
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
                  Ganti seluruh daftar Master Penerima saat ini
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
                    {parsedUpload.skippedCount} baris dilewati karena Nama Lengkap kosong.
                  </div>
                )}
                <ul className="text-[11px] text-slate-700 space-y-0.5 pl-4 list-disc">
                  {parsedUpload.items.slice(0, 3).map((item) => (
                    <li key={item.id} className="truncate">
                      {item.fullName} ({item.roleStatus})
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

        {/* 3. Form Download Master Penerima */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="pb-3.5 border-b border-slate-200 mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-700" />
              Form Download Master Penerima
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unduh data penerima tersimpan atau template kosong siap isi.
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
                  Data Master Tersimpan ({recipients.length} penerima)
                </option>
                <option value="template">
                  Template Kosong Siap Isi (Contoh Format)
                </option>
              </select>
            </div>

            {downloadScope === 'data' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Filter Jabatan / Status
                </label>
                <select
                  value={downloadRoleFilter}
                  onChange={(e) => {
                    setDownloadRoleFilter(e.target.value);
                    setDownloadFeedback(null);
                  }}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="Semua">Semua Status</option>
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            )}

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
                    ? 'template-master-penerima'
                    : 'data-master-penerima'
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

      {/* Tabel Master Penerima */}
      <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-700 shrink-0" />
                Daftar Master Penerima (Guru / Instruktur)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {recipients.length} penerima tersimpan
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIP, rekening..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit border border-slate-200">
            <Filter className="w-3.5 h-3.5 text-slate-400 mx-1.5 shrink-0" />
            {['Semua', ...ROLE_OPTIONS].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  roleFilter === role
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {recipients.length === 0
              ? 'Belum ada data penerima. Tambahkan melalui formulir atau unggah berkas di sebelah kiri.'
              : 'Tidak ada penerima yang cocok dengan filter atau kata kunci pencarian.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <input
              ref={rowSigInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleRowSignatureFileChange}
              className="hidden"
            />
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-2 px-3 w-10 text-center">No</th>
                  <th className="py-2 px-3">Nama Lengkap &amp; Gelar</th>
                  <th className="py-2 px-3">Jabatan / Status</th>
                  <th className="py-2 px-3">NIP / NUPTK</th>
                  <th className="py-2 px-3">No. Rekening</th>
                  <th className="py-2 px-3 w-36 text-center">Tanda Tangan</th>
                  <th className="py-2 px-3 w-20 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((rec, idx) => {
                  const isRowUploading = uploadingRowSigId === rec.id;
                  return (
                  <tr
                    key={rec.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      editingId === rec.id ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <td className="py-2 px-3 text-center text-xs font-mono tabular-nums text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900">
                      {rec.fullName}
                    </td>
                    <td className="py-2 px-3 text-slate-600">{rec.roleStatus}</td>
                    <td className="py-2 px-3 text-xs font-mono tabular-nums text-slate-700">
                      {rec.nipOrNuptk}
                    </td>
                    <td className="py-2 px-3 text-xs font-mono tabular-nums text-slate-700">
                      {rec.bankAccount}
                    </td>
                    <td className="py-2 px-3 text-center">
                      {isRowUploading ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-blue-700">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Proses...
                        </span>
                      ) : rec.signatureDataUrl ? (
                        <div className="inline-flex items-center gap-1.5 justify-center">
                          <button
                            type="button"
                            onClick={() => handleTriggerRowSignatureUpload(rec.id)}
                            title={`Ganti tanda tangan ${rec.fullName}`}
                            className="bg-white border border-slate-200 rounded px-1.5 py-0.5 hover:border-blue-400 transition-colors"
                          >
                            <img
                              src={rec.signatureDataUrl}
                              alt={`TTD ${rec.fullName}`}
                              className="h-7 max-w-[72px] object-contain mix-blend-multiply"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveRowSignature(rec.id)}
                            aria-label={`Hapus tanda tangan ${rec.fullName}`}
                            title="Hapus tanda tangan"
                            className="p-1 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTriggerRowSignatureUpload(rec.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors whitespace-nowrap"
                        >
                          <PenTool className="w-3 h-3" />
                          Upload TTD
                        </button>
                      )}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEdit(rec)}
                        aria-label={`Ubah ${rec.fullName}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-blue-50 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleDelete(rec.id)}
                        aria-label={`Hapus ${rec.fullName}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-600 rounded hover:bg-red-50 transition-colors ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
