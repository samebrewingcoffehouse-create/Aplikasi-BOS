'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Banknote,
  Calculator,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FilePlus2,
  FileText,
  FolderKanban,
  History,
  LayoutDashboard,
  Loader2,
  Paperclip,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { listArchiveAttachmentsCloud } from '@/lib/firestore-service';
import {
  computeLineItem,
  extractReportMonthKey,
  formatFileSize,
  formatReportMonthLabel,
  formatRupiah,
  isUtilityAdminFeeActivity,
  terbilangIndonesia,
} from '@/lib/formatters';
import { ArchivedSpjReport, ReportAttachment } from '@/lib/types';

interface TabDashboardProps {
  archives: ArchivedSpjReport[];
  onLoadArchiveAndOpen: (report: ArchivedSpjReport) => void;
  onDeleteArchive: (reportId: string) => Promise<void>;
  onCreateNewReport: () => void;
}

type SortOption = 'newest' | 'net_desc' | 'net_asc' | 'code_asc';

function formatSavedTimestamp(iso?: string): string {
  if (!iso) return '-';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

function getArchiveAdminFeeTotal(report: ArchivedSpjReport): number {
  const hasAdmin =
    isUtilityAdminFeeActivity(report) ||
    report.items.some((item) => (Number(item.adminFee) || 0) > 0);
  return report.items.reduce(
    (sum, item) => sum + computeLineItem(item, hasAdmin).adminFee,
    0
  );
}

export default function TabDashboard({
  archives,
  onLoadArchiveAndOpen,
  onDeleteArchive,
  onCreateNewReport,
}: TabDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('all');
  const [selectedActivityKey, setSelectedActivityKey] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [detailReport, setDetailReport] = useState<ArchivedSpjReport | null>(null);
  const [detailAttachments, setDetailAttachments] = useState<ReportAttachment[]>([]);
  const [isLoadingDetailAttachments, setIsLoadingDetailAttachments] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ArchivedSpjReport | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleOpenDetail = (rep: ArchivedSpjReport) => {
    setDetailReport(rep);
    setDetailAttachments([]);
    if ((rep.attachmentCount ?? 0) > 0) {
      setIsLoadingDetailAttachments(true);
      void listArchiveAttachmentsCloud(rep.id)
        .then((list) => {
          setDetailAttachments(list);
        })
        .catch(() => {
          setDetailAttachments([]);
        })
        .finally(() => {
          setIsLoadingDetailAttachments(false);
        });
    } else {
      setIsLoadingDetailAttachments(false);
    }
  };

  const monthSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        count: number;
        totalNet: number;
      }
    >();

    for (const rep of archives) {
      const key = extractReportMonthKey(rep);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        existing.totalNet += rep.totalNet;
      } else {
        map.set(key, {
          key,
          label: formatReportMonthLabel(key),
          count: 1,
          totalNet: rep.totalNet,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  }, [archives]);

  const activityOptions = useMemo(() => {
    const map = new Map<string, { key: string; label: string }>();
    for (const rep of archives) {
      const key =
        rep.activityCode?.trim() ||
        rep.activityName?.trim() ||
        rep.arkasCode?.trim() ||
        rep.id;
      const label = rep.activityCode
        ? `${rep.activityCode} - ${rep.activityName}`
        : rep.arkasCode || rep.activityName || 'Kegiatan Tanpa Kode';
      if (!map.has(key)) {
        map.set(key, { key, label });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label, 'id-ID')
    );
  }, [archives]);

  const filteredArchives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = archives.filter((rep) => {
      if (
        selectedMonthKey !== 'all' &&
        extractReportMonthKey(rep) !== selectedMonthKey
      ) {
        return false;
      }

      if (selectedActivityKey !== 'all') {
        const repActKey =
          rep.activityCode?.trim() ||
          rep.activityName?.trim() ||
          rep.arkasCode?.trim() ||
          rep.id;
        if (repActKey !== selectedActivityKey) {
          return false;
        }
      }

      if (!q) return true;

      const recipientMatches = rep.items.some(
        (item) =>
          item.recipientName.toLowerCase().includes(q) ||
          item.recipientRoleStatus.toLowerCase().includes(q)
      );

      return (
        rep.activityCode.toLowerCase().includes(q) ||
        rep.activityName.toLowerCase().includes(q) ||
        rep.arkasCode.toLowerCase().includes(q) ||
        rep.accountCode.toLowerCase().includes(q) ||
        rep.paymentDescription.toLowerCase().includes(q) ||
        rep.periodStage.toLowerCase().includes(q) ||
        rep.placeAndDate.toLowerCase().includes(q) ||
        rep.fiscalYear.toLowerCase().includes(q) ||
        recipientMatches
      );
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'net_desc') return b.totalNet - a.totalNet;
      if (sortBy === 'net_asc') return a.totalNet - b.totalNet;
      if (sortBy === 'code_asc') {
        return (a.activityCode || a.activityName).localeCompare(
          b.activityCode || b.activityName,
          'id-ID'
        );
      }
      return (b.savedAt || '').localeCompare(a.savedAt || '');
    });
  }, [archives, searchQuery, selectedMonthKey, selectedActivityKey, sortBy]);

  const kpiTotals = useMemo(() => {
    let totalGross = 0;
    let totalAdminFee = 0;
    let totalPph21 = 0;
    let totalNet = 0;
    let totalRecipientRows = 0;

    for (const rep of filteredArchives) {
      totalGross += rep.totalGross;
      totalAdminFee += getArchiveAdminFeeTotal(rep);
      totalPph21 += rep.totalPph21;
      totalNet += rep.totalNet;
      totalRecipientRows += rep.items.length;
    }

    return {
      totalGross,
      totalAdminFee,
      totalPph21,
      totalNet,
      totalRecipientRows,
    };
  }, [filteredArchives]);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    selectedMonthKey !== 'all' ||
    selectedActivityKey !== 'all' ||
    sortBy !== 'newest';

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedMonthKey('all');
    setSelectedActivityKey('all');
    setSortBy('newest');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await onDeleteArchive(deleteTarget.id);
      if (detailReport?.id === deleteTarget.id) {
        setDetailReport(null);
      }
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const detailComputedItems = useMemo(() => {
    if (!detailReport) return [];
    const hasAdmin =
      isUtilityAdminFeeActivity(detailReport) ||
      detailReport.items.some((item) => (Number(item.adminFee) || 0) > 0);
    return detailReport.items.map((item) => computeLineItem(item, hasAdmin));
  }, [detailReport]);

  const detailHasAdminFee = useMemo(() => {
    if (!detailReport) return false;
    return (
      isUtilityAdminFeeActivity(detailReport) ||
      detailReport.items.some((item) => (Number(item.adminFee) || 0) > 0)
    );
  }, [detailReport]);

  return (
    <div className="space-y-5">
      {/* Header Halaman Dashboard */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2.5">
            <LayoutDashboard className="w-5 h-5 text-blue-700 shrink-0" />
            Dashboard Riwayat Kegiatan BOSP
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pantau seluruh laporan kegiatan SPJ &amp; Kwitansi yang sudah tersimpan di Cloud, tinjau rincian penerima, atau muat ulang untuk dicetak.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNewReport}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          Buat Laporan Baru
        </button>
      </div>

      {/* 4-Kolom Ringkasan KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Kegiatan Tersimpan</span>
            <History className="w-4 h-4 text-blue-700 shrink-0" />
          </div>
          <div className="mt-2.5 font-mono tabular-nums text-2xl font-bold text-slate-900">
            {filteredArchives.length}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {hasActiveFilter
              ? `Dari total ${archives.length} arsip · ${monthSummaries.length} periode bulan`
              : `${monthSummaries.length} periode bulan tercatat`}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Total Belanja Bruto</span>
            <Banknote className="w-4 h-4 text-slate-600 shrink-0" />
          </div>
          <div className="mt-2.5 font-mono tabular-nums text-2xl font-bold text-slate-900 truncate">
            {formatRupiah(kpiTotals.totalGross)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {kpiTotals.totalRecipientRows} baris transaksi penerima
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Biaya Admin &amp; PPh 21</span>
            <Calculator className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="mt-2.5 font-mono tabular-nums text-2xl font-bold text-slate-900 truncate">
            {formatRupiah(kpiTotals.totalAdminFee + kpiTotals.totalPph21)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums truncate">
            Admin {formatRupiah(kpiTotals.totalAdminFee)} · PPh {formatRupiah(kpiTotals.totalPph21)}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
            <span>Total Nilai Diterima</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="mt-2.5 font-mono tabular-nums text-2xl font-bold text-blue-700 truncate">
            {formatRupiah(kpiTotals.totalNet)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Akumulasi realisasi SPJ bersih
          </div>
        </div>
      </div>

      {/* Rekapitulasi Per Bulan & Toolbar Filter */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {monthSummaries.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-blue-700" />
              <span>Filter Cepat Per Bulan</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedMonthKey('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  selectedMonthKey === 'all'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                Semua Bulan ({archives.length})
              </button>
              {monthSummaries.map((m) => {
                const isActive = selectedMonthKey === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setSelectedMonthKey(m.key)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      isActive
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{m.label}</span>
                    <span className={isActive ? 'text-blue-100' : 'text-slate-400'}>
                      {' '}
                      · {m.count} ({formatRupiah(m.totalNet)})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[1fr_240px_200px_auto] gap-3 items-center pt-1 border-t border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kode, nama kegiatan, uraian, bulan, atau nama penerima..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="relative">
            <FolderKanban className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedActivityKey}
              onChange={(e) => setSelectedActivityKey(e.target.value)}
              aria-label="Filter berdasarkan jenis kegiatan"
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Semua Jenis Kegiatan</option>
              {activityOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan daftar kegiatan"
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="newest">Terbaru Disimpan</option>
              <option value="net_desc">Nominal Terbesar</option>
              <option value="net_asc">Nominal Terkecil</option>
              <option value="code_asc">Kode Kegiatan (A-Z)</option>
            </select>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {/* Tabel Data Kegiatan Tersimpan */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-700 shrink-0" />
            Daftar Kegiatan Tersimpan di Riwayat ({filteredArchives.length})
          </h2>
          <span className="text-xs text-slate-500">
            Klik &ldquo;Muat &amp; Cetak&rdquo; untuk membuka dokumen ke Pratinjau A4/F4.
          </span>
        </div>

        {archives.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <History className="w-9 h-9 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">
                Belum ada data kegiatan yang disimpan di riwayat
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Susun laporan SPJ pada menu Input &amp; Pratinjau lalu klik tombol &ldquo;Simpan Laporan ke Cloud&rdquo; agar data tercatat di Dashboard ini.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateNewReport}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              Buat Laporan Pertama
            </button>
          </div>
        ) : filteredArchives.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Search className="w-8 h-8 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">
                Tidak ada kegiatan yang cocok dengan filter
              </p>
              <p className="text-xs text-slate-500">
                Ubah kata kunci pencarian atau reset pilihan bulan dan jenis kegiatan.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Tampilkan Semua Kegiatan
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto modern-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-12 text-center">No</th>
                  <th className="py-3 px-4 min-w-[260px]">Kegiatan &amp; Uraian</th>
                  <th className="py-3 px-4 min-w-[180px]">Periode &amp; Tanggal</th>
                  <th className="py-3 px-4 min-w-[180px]">Penerima</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Bruto</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Admin &amp; PPh</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Diterima</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredArchives.map((rep, index) => {
                  const adminFee = getArchiveAdminFeeTotal(rep);
                  const monthLabel = formatReportMonthLabel(
                    extractReportMonthKey(rep)
                  );
                  const recipientPreview = rep.items
                    .slice(0, 2)
                    .map((i) => i.recipientName)
                    .filter(Boolean)
                    .join(', ');
                  const remainingCount = Math.max(0, rep.items.length - 2);

                  return (
                    <tr
                      key={rep.id}
                      className="hover:bg-slate-50/90 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums text-slate-500">
                        {index + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {rep.activityCode
                            ? `${rep.activityCode} - ${rep.activityName}`
                            : rep.arkasCode}
                        </div>
                        <div className="text-slate-600 mt-0.5 line-clamp-2">
                          {rep.paymentDescription}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-1">
                          {rep.accountCode}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">
                          {monthLabel}
                        </div>
                        <div className="text-slate-600 mt-0.5">
                          {rep.periodStage || '-'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                          {rep.placeAndDate} · T.A. {rep.fiscalYear}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 font-medium text-slate-800 tabular-nums">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{rep.items.length} penerima</span>
                          {(rep.attachmentCount ?? 0) > 0 && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-1 text-blue-700 font-medium">
                                <Paperclip className="w-3 h-3 shrink-0" />
                                {rep.attachmentCount} lampiran
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                          {recipientPreview || '-'}
                          {remainingCount > 0 ? ` (+${remainingCount} lainnya)` : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          Disimpan: {formatSavedTimestamp(rep.savedAt)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatRupiah(rep.totalGross)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        <div>{formatRupiah(adminFee + rep.totalPph21)}</div>
                        {(adminFee > 0 || rep.totalPph21 > 0) && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {adminFee > 0 ? `+Adm ${formatRupiah(adminFee, false)}` : ''}
                            {adminFee > 0 && rep.totalPph21 > 0 ? ' · ' : ''}
                            {rep.totalPph21 > 0 ? `-PPh ${formatRupiah(rep.totalPph21, false)}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {formatRupiah(rep.totalNet)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(rep)}
                            title="Lihat rincian penerima dan metadata"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            Detail
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadArchiveAndOpen(rep)}
                            title="Muat kegiatan ini ke Input & Pratinjau untuk edit atau cetak"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Muat &amp; Cetak
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rep)}
                            aria-label={`Hapus ${rep.activityName}`}
                            title="Hapus kegiatan dari riwayat"
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-slate-200 text-xs font-semibold text-slate-800">
                  <td colSpan={4} className="py-3 px-4">
                    Total Keseluruhan ({filteredArchives.length} Kegiatan)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(kpiTotals.totalGross)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatRupiah(kpiTotals.totalAdminFee + kpiTotals.totalPph21)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-700 whitespace-nowrap">
                    {formatRupiah(kpiTotals.totalNet)}
                  </td>
                  <td className="py-3 px-4" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail Rincian Kegiatan Tersimpan */}
      {detailReport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-archive-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="detail-archive-title"
                  className="font-display text-base font-semibold text-slate-900 flex items-center gap-2"
                >
                  <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="truncate">
                    {detailReport.activityCode
                      ? `${detailReport.activityCode} - ${detailReport.activityName}`
                      : detailReport.arkasCode}
                  </span>
                </h2>
                <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                  <span>{detailReport.periodStage}</span>
                  <span aria-hidden="true">·</span>
                  <span>{detailReport.placeAndDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>Sumber Dana: {detailReport.fundingSource}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Disimpan {formatSavedTimestamp(detailReport.savedAt)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailReport(null)}
                aria-label="Tutup detail kegiatan"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-md p-3.5">
                <div>
                  <div className="text-slate-500 font-medium">Rekening Belanja</div>
                  <div className="text-slate-900 font-mono mt-0.5">
                    {detailReport.accountCode}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Tahun Anggaran</div>
                  <div className="text-slate-900 font-mono tabular-nums mt-0.5">
                    {detailReport.fiscalYear}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-slate-500 font-medium">Uraian Pembayaran</div>
                  <div className="text-slate-900 mt-0.5">
                    {detailReport.paymentDescription}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-slate-500 font-medium">
                    Judul Lampiran (Halaman 2)
                  </div>
                  <div className="text-slate-900 mt-0.5">
                    {detailReport.attachmentTitle || detailReport.paymentDescription}
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-md overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-blue-700" />
                  Rincian Penerima ({detailComputedItems.length} Orang / Transaksi)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                        <th className="py-2.5 px-3 text-center">No</th>
                        <th className="py-2.5 px-3">Nama Penerima</th>
                        <th className="py-2.5 px-3">Tgl Pelaksanaan</th>
                        <th className="py-2.5 px-3">Volume</th>
                        <th className="py-2.5 px-3 text-right">Bruto</th>
                        {detailHasAdminFee && (
                          <th className="py-2.5 px-3 text-right">Biaya Admin</th>
                        )}
                        <th className="py-2.5 px-3 text-right">PPh 21</th>
                        <th className="py-2.5 px-3 text-right">Diterima</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {detailComputedItems.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="py-2.5 px-3 text-center font-mono tabular-nums text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-900">
                              {item.recipientName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {item.recipientRoleStatus} · {item.recipientNip}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            {item.executionDates || '-'}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 tabular-nums">
                            {item.volumeUnit}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                            {formatRupiah(item.grossAmount)}
                          </td>
                          {detailHasAdminFee && (
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                              {formatRupiah(item.adminFee)}
                            </td>
                          )}
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                            {formatRupiah(item.pph21)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                            {formatRupiah(item.netAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="text-slate-600">
                  <span className="font-medium text-slate-500">Terbilang: </span>
                  <span className="italic font-semibold text-slate-900">
                    {detailReport.terbilangText ||
                      terbilangIndonesia(detailReport.totalNet)}
                  </span>
                </div>
                <div className="font-mono tabular-nums text-sm font-bold text-blue-700 shrink-0">
                  Total: {formatRupiah(detailReport.totalNet)}
                </div>
              </div>

              {(detailReport.attachmentCount ?? 0) > 0 && (
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-2">
                    <Paperclip className="w-3.5 h-3.5 text-blue-700" />
                    Lampiran Bukti Pendukung ({detailReport.attachmentCount} berkas)
                  </div>
                  <div className="p-3.5">
                    {isLoadingDetailAttachments ? (
                      <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                        <span>Memuat berkas lampiran dari Cloud...</span>
                      </div>
                    ) : detailAttachments.length === 0 ? (
                      <div className="text-xs text-slate-500">
                        Berkas lampiran tidak ditemukan.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {detailAttachments.map((att) => {
                          const isPdf = att.mimeType === 'application/pdf';
                          return (
                            <div
                              key={att.id}
                              className="flex items-center justify-between gap-3 p-2.5 border border-slate-200 rounded-md bg-white"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-10 h-10 rounded border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                                  {isPdf ? (
                                    <FileText className="w-5 h-5 text-red-600" />
                                  ) : (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={att.dataUrl}
                                      alt={att.caption || att.fileName}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-slate-900 truncate">
                                    {att.caption || att.fileName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate tabular-nums">
                                    {att.fileName} · {formatFileSize(att.sizeBytes)}
                                  </div>
                                </div>
                              </div>
                              <a
                                href={att.dataUrl}
                                download={att.fileName}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 transition-colors shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Unduh
                              </a>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDetailReport(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailReport;
                  setDetailReport(null);
                  onLoadArchiveAndOpen(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Muat ke Pratinjau &amp; Cetak
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Riwayat */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-archive-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <h2
                id="delete-archive-title"
                className="font-display text-base font-semibold text-slate-900 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
                Hapus Riwayat Kegiatan?
              </h2>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                aria-label="Batal hapus"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2 text-xs text-slate-600">
              <p>
                Data laporan berikut akan dihapus permanen dari riwayat Cloud:
              </p>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-1">
                <div className="font-semibold text-slate-900">
                  {deleteTarget.activityCode
                    ? `${deleteTarget.activityCode} - ${deleteTarget.activityName}`
                    : deleteTarget.arkasCode}
                </div>
                <div className="text-slate-600">
                  {deleteTarget.periodStage} · {deleteTarget.placeAndDate}
                </div>
                <div className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatRupiah(deleteTarget.totalNet)}
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {isDeleting ? 'Menghapus...' : 'Ya, Hapus Riwayat'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
