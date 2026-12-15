'use client';

import React, { useState } from 'react';
import {
  Check,
  FileText,
  History,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  combineAccountCode,
  combineArkasCode,
  computeLineItem,
  formatRupiah,
  isUtilityAdminFeeActivity,
  splitAccountCode,
  terbilangIndonesia,
} from '@/lib/formatters';
import {
  ArchivedSpjReport,
  MasterActivity,
  MasterRecipient,
  PrintFontOption,
  PrintPaperSize,
  PrintScope,
  ReportLineItem,
  SchoolProfile,
  SpjReportDraft,
} from '@/lib/types';
import DocumentPreview from './DocumentPreview';

interface Tab1ReportBuilderProps {
  profile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
  draft: SpjReportDraft;
  onChangeDraft: (next: SpjReportDraft) => void;
  onSaveArchive: () => Promise<void>;
  onLoadArchive: (report: ArchivedSpjReport) => void;
  onDeleteArchive: (reportId: string) => Promise<void>;
  onResetDraft: () => void;
  isSavingArchive: boolean;
  isCloudConnected: boolean;
  paperSize: PrintPaperSize;
  onChangePaperSize: (next: PrintPaperSize) => void;
}

export default function Tab1ReportBuilder({
  profile,
  activities,
  recipients,
  archives,
  draft,
  onChangeDraft,
  onSaveArchive,
  onLoadArchive,
  onDeleteArchive,
  onResetDraft,
  isSavingArchive,
  isCloudConnected,
  paperSize,
  onChangePaperSize,
}: Tab1ReportBuilderProps) {
  const [previewScale, setPreviewScale] = useState<number>(0.85);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printScope, setPrintScope] = useState<PrintScope>('both');

  const isUtilityActivity = isUtilityAdminFeeActivity(draft);
  const hasExistingAdminFee = draft.items.some(
    (item) => (Number(item.adminFee) || 0) > 0
  );
  const showAdminFee = isUtilityActivity || hasExistingAdminFee;

  const computedItems = draft.items.map((item) =>
    computeLineItem(item, showAdminFee)
  );
  const totalGross = computedItems.reduce((sum, item) => sum + item.grossAmount, 0);
  const totalAdminFee = computedItems.reduce((sum, item) => sum + item.adminFee, 0);
  const totalPph21 = computedItems.reduce((sum, item) => sum + item.pph21, 0);
  const totalNet = computedItems.reduce((sum, item) => sum + item.netAmount, 0);
  const terbilangText = terbilangIndonesia(totalNet);

  const handleSelectActivity = (activityId: string) => {
    const found = activities.find((a) => a.id === activityId);
    if (!found) return;
    const autoActivityType =
      found.accountName || splitAccountCode(found.accountCode).accountName;
    const nextIsUtility = isUtilityAdminFeeActivity(found);
    onChangeDraft({
      ...draft,
      activityId: found.id,
      activityCode: found.activityCode,
      activityName: found.activityName,
      arkasCode: found.arkasCode,
      accountNumber: found.accountNumber,
      accountName: found.accountName,
      accountCode: found.accountCode,
      paymentDescription: found.paymentDescription,
      attachmentTitle: found.paymentDescription,
      items: draft.items.map((item) => ({
        ...item,
        activityType: autoActivityType,
        adminFee: nextIsUtility ? Math.max(0, Number(item.adminFee) || 0) : 0,
      })),
    });
  };

  const handleAddLineItem = () => {
    const firstRecipient = recipients[0];
    const defaultActivityLabel =
      draft.accountName || splitAccountCode(draft.accountCode).accountName;
    const newItem: ReportLineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recipientId: firstRecipient?.id ?? '',
      recipientName: firstRecipient?.fullName ?? '',
      recipientNip: firstRecipient?.nipOrNuptk ?? '-',
      recipientRoleStatus: firstRecipient?.roleStatus ?? '',
      recipientBank: firstRecipient?.bankAccount ?? '-',
      executionDates: '',
      activityType: defaultActivityLabel,
      volumeUnit: '1 Orang/hari',
      unitHonor: 70000,
      adminFee: 0,
      pph21: 0,
    };
    onChangeDraft({
      ...draft,
      items: [...draft.items, newItem],
    });
  };

  const handleSelectRecipientForRow = (rowId: string, recipientId: string) => {
    if (!recipientId) {
      onChangeDraft({
        ...draft,
        items: draft.items.map((item) =>
          item.id === rowId ? { ...item, recipientId: '' } : item
        ),
      });
      return;
    }
    const rec = recipients.find((r) => r.id === recipientId);
    if (!rec) return;
    onChangeDraft({
      ...draft,
      items: draft.items.map((item) =>
        item.id === rowId
          ? {
              ...item,
              recipientId: rec.id,
              recipientName: rec.fullName,
              recipientNip: rec.nipOrNuptk,
              recipientRoleStatus: rec.roleStatus,
              recipientBank: rec.bankAccount,
            }
          : item
      ),
    });
  };

  const handleUpdateLineItem = <K extends keyof ReportLineItem>(
    rowId: string,
    field: K,
    value: ReportLineItem[K]
  ) => {
    onChangeDraft({
      ...draft,
      items: draft.items.map((item) =>
        item.id === rowId ? { ...item, [field]: value } : item
      ),
    });
  };

  const handleRemoveLineItem = (rowId: string) => {
    onChangeDraft({
      ...draft,
      items: draft.items.filter((item) => item.id !== rowId),
    });
  };

  const handleOpenPrintOptions = () => {
    setShowPrintModal(true);
  };

  const handleConfirmPrint = () => {
    setShowPrintModal(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  return (
    <>
      <div className="grid grid-cols-1 xl:grid-cols-[460px_minmax(0,1fr)] gap-6 items-start">
        {/* Kolom Kiri: Panel Input Laporan */}
        <section className="no-print bg-white border border-slate-200 rounded-lg p-5 space-y-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900">
                Input Laporan SPJ BOSP
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih master kegiatan dan penerima untuk menyusun 2 dokumen siap cetak.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                title="Lihat laporan yang pernah disimpan"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <History className="w-3.5 h-3.5" />
                Riwayat ({archives.length})
              </button>
              <button
                type="button"
                onClick={onResetDraft}
                title="Buat draft laporan baru"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Bagian A: Kegiatan ARKAS & Metadata Laporan */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Pilih Kegiatan ARKAS (Master Data)
              </label>
              <select
                value={draft.activityId}
                onChange={(e) => handleSelectActivity(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                {activities.length === 0 ? (
                  <option value="">Belum ada Master Kegiatan</option>
                ) : (
                  <>
                    {!activities.some((a) => a.id === draft.activityId) && (
                      <option value={draft.activityId}>
                        {draft.activityCode
                          ? `${draft.activityCode} - ${draft.activityName}`
                          : draft.arkasCode || '-- Pilih Kegiatan ARKAS --'}
                      </option>
                    )}
                    {activities.map((act) => (
                      <option key={act.id} value={act.id}>
                        {act.activityCode
                          ? `${act.activityCode} - ${act.activityName}`
                          : act.arkasCode}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[140px_1fr] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Kegiatan
                </label>
                <input
                  type="text"
                  value={draft.activityCode}
                  onChange={(e) => {
                    const activityCode = e.target.value;
                    onChangeDraft({
                      ...draft,
                      activityCode,
                      arkasCode: combineArkasCode(
                        activityCode,
                        draft.activityName
                      ),
                    });
                  }}
                  placeholder="03.03.06"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Kegiatan ARKAS
                </label>
                <input
                  type="text"
                  value={draft.activityName}
                  onChange={(e) => {
                    const activityName = e.target.value;
                    onChangeDraft({
                      ...draft,
                      activityName,
                      arkasCode: combineArkasCode(
                        draft.activityCode,
                        activityName
                      ),
                    });
                  }}
                  placeholder="Pelaksanaan Ekstrakurikuler Kepramukaan"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kode Rekening
                </label>
                <input
                  type="text"
                  value={draft.accountNumber}
                  onChange={(e) => {
                    const accountNumber = e.target.value;
                    onChangeDraft({
                      ...draft,
                      accountNumber,
                      accountCode: combineAccountCode(
                        accountNumber,
                        draft.accountName
                      ),
                    });
                  }}
                  placeholder="5.1.02.02.01.0003"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Rekening Belanja
                </label>
                <input
                  type="text"
                  value={draft.accountName}
                  onChange={(e) => {
                    const accountName = e.target.value;
                    onChangeDraft({
                      ...draft,
                      accountName,
                      accountCode: combineAccountCode(
                        draft.accountNumber,
                        accountName
                      ),
                      items: draft.items.map((item) => ({
                        ...item,
                        activityType: accountName,
                      })),
                    });
                  }}
                  placeholder="Honorarium Instruktur dari Luar Pemda Subang"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Uraian Pembayaran (Untuk Pembayaran)
              </label>
              <textarea
                rows={2}
                value={draft.paymentDescription}
                onChange={(e) => {
                  const nextDescription = e.target.value;
                  const shouldSyncAttachmentTitle =
                    !draft.attachmentTitle.trim() ||
                    draft.attachmentTitle === draft.paymentDescription;
                  onChangeDraft({
                    ...draft,
                    paymentDescription: nextDescription,
                    attachmentTitle: shouldSyncAttachmentTitle
                      ? nextDescription
                      : draft.attachmentTitle,
                  });
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tahun Anggaran
                </label>
                <input
                  type="text"
                  value={draft.fiscalYear}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, fiscalYear: e.target.value })
                  }
                  placeholder="2026"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sumber Dana
                </label>
                <input
                  type="text"
                  value={draft.fundingSource}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, fundingSource: e.target.value })
                  }
                  placeholder="BOSP Reguler"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bulan / Tahap
                </label>
                <input
                  type="text"
                  value={draft.periodStage}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, periodStage: e.target.value })
                  }
                  placeholder="Desember / Tahap II Tahun 2026"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tempat &amp; Tanggal Dokumen
                </label>
                <input
                  type="text"
                  value={draft.placeAndDate}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, placeAndDate: e.target.value })
                  }
                  placeholder="Subang, 08 Desember 2026"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Judul Lampiran (Halaman 2)
              </label>
              <input
                type="text"
                value={draft.attachmentTitle}
                onChange={(e) =>
                  onChangeDraft({ ...draft, attachmentTitle: e.target.value })
                }
                placeholder={
                  draft.paymentDescription ||
                  'Otomatis terisi dari Uraian Pembayaran'
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis Huruf Dokumen Cetak
              </label>
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-md border border-slate-200">
                {(
                  [
                    { value: 'times', label: 'Times New Roman' },
                    { value: 'arial', label: 'Arial' },
                  ] as { value: PrintFontOption; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onChangeDraft({ ...draft, printFont: opt.value })
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                      draft.printFont === opt.value
                        ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bagian B: Daftar Penerima Transaksi */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Daftar Penerima Transaksi
                </h2>
                <p className="text-xs text-slate-500">
                  {draft.items.length} baris penerima · Total Bruto{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-700">
                    {formatRupiah(totalGross)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Penerima
              </button>
            </div>

            {draft.items.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-md p-6 text-center space-y-2">
                <p className="text-sm text-slate-600">
                  Belum ada penerima dalam transaksi laporan ini.
                </p>
                <button
                  type="button"
                  onClick={handleAddLineItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Penerima Pertama
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {computedItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-md p-3.5 bg-slate-50/60 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 tabular-nums">
                        Penerima #{idx + 1}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono tabular-nums text-slate-600">
                          Diterima:{' '}
                          <strong className="text-slate-900">
                            {formatRupiah(item.netAmount)}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLineItem(item.id)}
                          aria-label={`Hapus penerima ${idx + 1}`}
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Pilih dari Master Penerima
                      </label>
                      <select
                        value={item.recipientId}
                        onChange={(e) =>
                          handleSelectRecipientForRow(item.id, e.target.value)
                        }
                        className="w-full px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="">-- Pilih Penerima --</option>
                        {recipients.map((rec) => (
                          <option key={rec.id} value={rec.id}>
                            {rec.fullName} ({rec.roleStatus})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Tgl Pelaksanaan
                        </label>
                        <input
                          type="text"
                          value={item.executionDates}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'executionDates',
                              e.target.value
                            )
                          }
                          placeholder="5, 12, 19, 26 November 2026"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Jenis Kegiatan (Tabel Lampiran)
                        </label>
                        <input
                          type="text"
                          value={item.activityType}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'activityType',
                              e.target.value
                            )
                          }
                          placeholder={
                            draft.accountName ||
                            'Otomatis dari Nama Rekening Belanja'
                          }
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>

                    <div
                      className={`grid gap-2.5 ${
                        showAdminFee ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-3'
                      }`}
                    >
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Volume &amp; Satuan
                        </label>
                        <input
                          type="text"
                          value={item.volumeUnit}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'volumeUnit',
                              e.target.value
                            )
                          }
                          placeholder="4 Orang/hari"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          {showAdminFee
                            ? 'Nominal / Honor Satuan (Rp)'
                            : 'Honor Satuan (Rp)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={item.unitHonor}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'unitHonor',
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                      {showAdminFee && (
                        <div>
                          <label className="block text-[11px] font-medium text-blue-700 mb-1">
                            Biaya Admin (Rp)
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={item.adminFee ?? 0}
                            onChange={(e) =>
                              handleUpdateLineItem(
                                item.id,
                                'adminFee',
                                Math.max(0, Number(e.target.value) || 0)
                              )
                            }
                            placeholder="0"
                            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-blue-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 mb-1">
                          Potongan PPh 21
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={item.pph21}
                          onChange={(e) =>
                            handleUpdateLineItem(
                              item.id,
                              'pph21',
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ringkasan Kalkulasi Otomatis & Terbilang */}
          <div className="pt-4 border-t border-slate-200 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Jumlah Bruto</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatRupiah(totalGross)}
              </span>
            </div>
            {showAdminFee && (
              <div className="flex items-center justify-between text-slate-600">
                <span>Total Biaya Admin</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  +{formatRupiah(totalAdminFee)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-slate-600">
              <span>Total Potongan PPh 21</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatRupiah(totalPph21)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="font-semibold text-slate-900">
                Jumlah Total Diterima
              </span>
              <span className="font-mono tabular-nums text-base font-bold text-blue-700">
                {formatRupiah(totalNet)}
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-2.5 text-xs text-slate-700">
              <span className="font-medium text-slate-500">Terbilang: </span>
              <span className="italic font-semibold text-slate-900">
                {terbilangText}
              </span>
            </div>
          </div>

          {/* Tombol Aksi Utama */}
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={isSavingArchive || draft.items.length === 0}
              onClick={onSaveArchive}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              {isSavingArchive
                ? 'Menyimpan...'
                : isCloudConnected
                  ? 'Simpan Laporan ke Cloud'
                  : 'Simpan Laporan'}
            </button>
            <button
              type="button"
              onClick={handleOpenPrintOptions}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </section>

        {/* Kolom Kanan: Pratinjau 2 Dokumen */}
        <section className="min-w-0">
          {/* Toolbar Pratinjau (disembunyikan saat cetak) */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-3 px-4 py-2.5 bg-white border border-slate-200 rounded-lg">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">
                Pratinjau Kertas{' '}
                {paperSize === 'f4' ? 'F4 (215×330 mm)' : 'A4 (210×297 mm)'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Halaman 1: Kwitansi Pengeluaran</span>
              <span aria-hidden="true">·</span>
              <span>Halaman 2: Lampiran Penerima</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Pilih ukuran kertas"
                className="inline-flex items-center bg-slate-100 p-1 rounded-md border border-slate-200"
              >
                {(
                  [
                    { value: 'a4', label: 'A4' },
                    { value: 'f4', label: 'F4' },
                  ] as { value: PrintPaperSize; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangePaperSize(opt.value)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                      paperSize === opt.value
                        ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewScale((s) =>
                      Math.max(0.65, Number((s - 0.1).toFixed(2)))
                    )
                  }
                  aria-label="Perkecil pratinjau"
                  className="p-1 text-slate-600 hover:text-slate-900 rounded"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums text-slate-700">
                  {Math.round(previewScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewScale((s) =>
                      Math.min(1.1, Number((s + 0.1).toFixed(2)))
                    )
                  }
                  aria-label="Perbesar pratinjau"
                  className="p-1 text-slate-600 hover:text-slate-900 rounded"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleOpenPrintOptions}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak PDF
              </button>
            </div>
          </div>

          {/* Kanvas Kertas Pratinjau */}
          <div className="bg-slate-200/80 border border-slate-300 rounded-lg p-4 sm:p-6 overflow-x-auto print:bg-transparent print:border-none print:p-0 print:overflow-visible">
            <DocumentPreview
              profile={profile}
              draft={draft}
              previewScale={previewScale}
              printScope={printScope}
              paperSize={paperSize}
            />
          </div>
        </section>
      </div>

      {/* Modal Ringkas Riwayat Laporan Tersimpan (Pengganti Tab Terpisah) */}
      {showHistoryModal && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Riwayat Laporan Tersimpan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {archives.length} laporan tersimpan · Muat kembali ke pratinjau untuk dicetak ulang.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                aria-label="Tutup riwayat"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
              {archives.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  Belum ada laporan yang disimpan. Klik &ldquo;Simpan Laporan&rdquo; pada formulir untuk menyimpan transaksi.
                </div>
              ) : (
                archives.map((rep) => (
                  <div
                    key={rep.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {rep.activityCode
                          ? `${rep.activityCode} - ${rep.activityName}`
                          : rep.arkasCode}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                        <span>{rep.periodStage}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rep.placeAndDate}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-medium text-slate-800">
                          {formatRupiah(rep.totalNet)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadArchive(rep);
                          setShowHistoryModal(false);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap"
                      >
                        Muat ke Pratinjau
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteArchive(rep.id)}
                        aria-label="Hapus riwayat laporan"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Modal Pilih Dokumen yang Akan Dicetak */}
      {showPrintModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-choice-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2
                  id="print-choice-title"
                  className="font-display text-base font-semibold text-slate-900"
                >
                  Pengaturan Cetak Dokumen
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih ukuran kertas dan dokumen yang akan dicetak atau disimpan ke PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                aria-label="Tutup pilihan cetak"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Ukuran Kertas
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      {
                        value: 'a4',
                        label: 'Kertas A4',
                        dim: '210 × 297 mm',
                      },
                      {
                        value: 'f4',
                        label: 'Kertas F4 / Folio',
                        dim: '215 × 330 mm',
                      },
                    ] as {
                      value: PrintPaperSize;
                      label: string;
                      dim: string;
                    }[]
                  ).map((paper) => {
                    const active = paperSize === paper.value;
                    return (
                      <button
                        key={paper.value}
                        type="button"
                        onClick={() => onChangePaperSize(paper.value)}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50/70'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            active ? 'text-blue-900' : 'text-slate-900'
                          }`}
                        >
                          {paper.label}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                          {paper.dim}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">
                  Dokumen yang Dicetak
                </div>
                {(
                  [
                    {
                      value: 'both',
                      title: 'Cetak Keduanya (2 Dokumen)',
                      description:
                        'Halaman 1 Kwitansi Pengeluaran dan Halaman 2 Lembar Penerimaan Honor.',
                    },
                    {
                      value: 'kwitansi',
                      title: 'Kwitansi Pengeluaran Saja',
                      description:
                        'Hanya mencetak Halaman 1 (Kwitansi Pengeluaran BOSP).',
                    },
                    {
                      value: 'lampiran',
                      title: 'Lembar Penerimaan Honor Saja',
                      description:
                        'Hanya mencetak Halaman 2 (Daftar Penerimaan Honorarium).',
                    },
                  ] as {
                    value: PrintScope;
                    title: string;
                    description: string;
                  }[]
                ).map((opt) => {
                  const selected = printScope === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPrintScope(opt.value)}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors flex items-start justify-between gap-3 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <FileText
                          className={`w-4 h-4 mt-0.5 shrink-0 ${
                            selected ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <div>
                          <div
                            className={`text-sm font-semibold ${
                              selected ? 'text-blue-900' : 'text-slate-900'
                            }`}
                          >
                            {opt.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                            {opt.description}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
