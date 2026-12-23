'use client';

import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Check,
  ClipboardList,
  Columns2,
  Download,
  Eye,
  FilePlus2,
  FileText,
  History,
  Image as ImageIcon,
  LayoutList,
  Loader2,
  Paperclip,
  PenTool,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
  UserCheck,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEFAULT_KWITANSI_CONFIG,
  DEFAULT_SIGNATURE_CONFIG,
  KWITANSI_TITLE_PRESETS,
  MAX_ATTACHMENTS_PER_REPORT,
  combineAccountCode,
  combineArkasCode,
  compressAttachmentImage,
  compressSignatureToDataUrl,
  computeLineItem,
  findMatchingSameMonthArchive,
  formatFileSize,
  formatRupiah,
  isUtilityAdminFeeActivity,
  normalizeKwitansiConfig,
  normalizeSignatureConfig,
  readPdfAttachment,
  splitAccountCode,
  stripFileExtension,
  terbilangIndonesia,
  writeStoredKwitansiDefaults,
} from '@/lib/formatters';
import {
  ArchivedSpjReport,
  KwitansiConfig,
  KwitansiDensity,
  KwitansiHeaderMode,
  KwitansiSignatureLayout,
  KwitansiStyle,
  MasterActivity,
  MasterRecipient,
  PrintFontOption,
  PrintPaperSize,
  PrintScope,
  ReportAttachment,
  ReportLineItem,
  SaveArchiveMode,
  SchoolProfile,
  SignatureTransform,
  SpjReportDraft,
} from '@/lib/types';
import DocumentPreview, { SignatureRole } from './DocumentPreview';

interface Tab1ReportBuilderProps {
  profile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
  draft: SpjReportDraft;
  onChangeDraft: (next: SpjReportDraft) => void;
  onSaveArchive: (options?: {
    mode?: SaveArchiveMode;
    targetReportId?: string;
  }) => Promise<void>;
  onLoadArchive: (report: ArchivedSpjReport) => void;
  onDeleteArchive: (reportId: string) => Promise<void>;
  onResetDraft: () => void;
  isSavingArchive: boolean;
  isCloudConnected: boolean;
  paperSize: PrintPaperSize;
  onChangePaperSize: (next: PrintPaperSize) => void;
  attachments: ReportAttachment[];
  onChangeAttachments: (next: ReportAttachment[]) => void;
  isLoadingAttachments?: boolean;
  onSaveProfile?: (next: SchoolProfile) => Promise<void>;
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
  attachments,
  onChangeAttachments,
  isLoadingAttachments = false,
  onSaveProfile,
}: Tab1ReportBuilderProps) {
  const [previewScale, setPreviewScale] = useState<number>(0.85);
  const [layoutMode, setLayoutMode] = useState<'split' | 'input' | 'preview'>(
    'split'
  );
  const [inputSection, setInputSection] = useState<
    'kegiatan' | 'penerima' | 'lampiran' | 'all'
  >('kegiatan');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveMode, setSaveMode] = useState<SaveArchiveMode>('update');
  const [printScope, setPrintScope] = useState<PrintScope>('both');
  const [includeAttachmentsInPrint, setIncludeAttachmentsInPrint] =
    useState<boolean>(true);
  const [isDraggingAttachment, setIsDraggingAttachment] = useState(false);
  const [isProcessingAttachment, setIsProcessingAttachment] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] =
    useState<ReportAttachment | null>(null);
  const attachmentInputRef = useRef<HTMLInputElement | null>(null);

  const [showSignaturePanel, setShowSignaturePanel] = useState(false);
  const [showKwitansiPanel, setShowKwitansiPanel] = useState(false);
  const [kwitansiDefaultSaved, setKwitansiDefaultSaved] = useState(false);
  const [activeSignatureRole, setActiveSignatureRole] =
    useState<SignatureRole>('principal');
  const [signatureDrafts, setSignatureDrafts] = useState<
    Partial<Record<SignatureRole, SignatureTransform>>
  >({});
  const [isSavingSignature, setIsSavingSignature] = useState(false);
  const [signaturePanelError, setSignaturePanelError] = useState<string | null>(
    null
  );
  const sigFileInputRef = useRef<HTMLInputElement | null>(null);

  const kwitansiConfig = normalizeKwitansiConfig(draft.kwitansiConfig);
  const handleUpdateKwitansi = (patch: Partial<KwitansiConfig>) => {
    onChangeDraft({
      ...draft,
      kwitansiConfig: normalizeKwitansiConfig({
        ...kwitansiConfig,
        ...patch,
      }),
    });
  };
  const handleSaveKwitansiDefaults = () => {
    writeStoredKwitansiDefaults(kwitansiConfig);
    setKwitansiDefaultSaved(true);
    window.setTimeout(() => setKwitansiDefaultSaved(false), 2000);
  };
  const handleResetKwitansi = () => {
    onChangeDraft({
      ...draft,
      kwitansiConfig: { ...DEFAULT_KWITANSI_CONFIG },
    });
  };

  const effectivePrincipalSigConfig = normalizeSignatureConfig(
    signatureDrafts.principal ?? profile.principalSignatureConfig
  );
  const effectiveTreasurerSigConfig = normalizeSignatureConfig(
    signatureDrafts.treasurer ?? profile.treasurerSignatureConfig
  );
  const activeSigConfig =
    activeSignatureRole === 'principal'
      ? effectivePrincipalSigConfig
      : effectiveTreasurerSigConfig;
  const activeSigSrc =
    activeSignatureRole === 'principal'
      ? profile.principalSignatureDataUrl
      : profile.treasurerSignatureDataUrl;
  const hasUnsavedSigChanges =
    signatureDrafts.principal !== undefined ||
    signatureDrafts.treasurer !== undefined;

  const handleUpdateSignatureConfig = (
    role: SignatureRole,
    next: SignatureTransform
  ) => {
    setSignatureDrafts((prev) => ({
      ...prev,
      [role]: normalizeSignatureConfig(next),
    }));
  };

  const handleSaveSignatureConfigs = async () => {
    if (!onSaveProfile) return;
    setSignaturePanelError(null);
    setIsSavingSignature(true);
    try {
      await onSaveProfile({
        ...profile,
        principalSignatureConfig: effectivePrincipalSigConfig,
        treasurerSignatureConfig: effectiveTreasurerSigConfig,
      });
      setSignatureDrafts({});
    } catch (err) {
      setSignaturePanelError(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan TTD.'
      );
    } finally {
      setIsSavingSignature(false);
    }
  };

  const handleQuickSignatureUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !onSaveProfile) return;
    setSignaturePanelError(null);
    setIsSavingSignature(true);
    try {
      const dataUrl = await compressSignatureToDataUrl(file, 360);
      await onSaveProfile({
        ...profile,
        principalSignatureConfig: effectivePrincipalSigConfig,
        treasurerSignatureConfig: effectiveTreasurerSigConfig,
        ...(activeSignatureRole === 'principal'
          ? { principalSignatureDataUrl: dataUrl }
          : { treasurerSignatureDataUrl: dataUrl }),
      });
      setSignatureDrafts({});
    } catch (err) {
      setSignaturePanelError(
        err instanceof Error
          ? err.message
          : 'Gagal memproses gambar tanda tangan.'
      );
    } finally {
      setIsSavingSignature(false);
    }
  };

  const handleQuickSignatureRemove = async () => {
    if (!onSaveProfile) return;
    setSignaturePanelError(null);
    setIsSavingSignature(true);
    try {
      await onSaveProfile({
        ...profile,
        principalSignatureConfig: effectivePrincipalSigConfig,
        treasurerSignatureConfig: effectiveTreasurerSigConfig,
        ...(activeSignatureRole === 'principal'
          ? { principalSignatureDataUrl: '' }
          : { treasurerSignatureDataUrl: '' }),
      });
      setSignatureDrafts({});
    } catch (err) {
      setSignaturePanelError(
        err instanceof Error ? err.message : 'Gagal menghapus tanda tangan.'
      );
    } finally {
      setIsSavingSignature(false);
    }
  };

  const imageAttachmentsCount = attachments.filter((a) =>
    a.mimeType.startsWith('image/')
  ).length;

  const matchingSameMonthArchive = findMatchingSameMonthArchive(draft, archives);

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

  const handleClickSave = async () => {
    if (matchingSameMonthArchive) {
      setSaveMode('update');
      setShowSaveModal(true);
      return;
    }
    await onSaveArchive({ mode: 'new' });
  };

  const handleConfirmSave = async () => {
    const selectedMode = saveMode;
    const targetId = matchingSameMonthArchive?.id;
    setShowSaveModal(false);
    await onSaveArchive({
      mode: selectedMode,
      targetReportId: selectedMode === 'update' ? targetId : undefined,
    });
  };

  const handleConfirmPrint = () => {
    setShowPrintModal(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  const handleProcessAttachmentFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setAttachmentError(null);
    setAttachmentNotice(null);

    const remainingSlots = MAX_ATTACHMENTS_PER_REPORT - attachments.length;
    if (remainingSlots <= 0) {
      setAttachmentError(
        `Maksimal ${MAX_ATTACHMENTS_PER_REPORT} berkas lampiran per laporan.`
      );
      if (attachmentInputRef.current) attachmentInputRef.current.value = '';
      return;
    }

    const incomingFiles = Array.from(fileList).slice(0, remainingSlots);
    const skippedForLimit = fileList.length - incomingFiles.length;

    setIsProcessingAttachment(true);
    const added: ReportAttachment[] = [];
    const errors: string[] = [];
    let compressedImageCount = 0;
    let totalOriginalImageBytes = 0;
    let totalCompressedImageBytes = 0;

    for (const file of incomingFiles) {
      const lowerName = file.name.toLowerCase();
      const isPdf =
        file.type === 'application/pdf' || lowerName.endsWith('.pdf');
      const isImage =
        file.type === 'image/jpeg' ||
        file.type === 'image/png' ||
        file.type === 'image/webp' ||
        /\.(jpe?g|png|webp)$/i.test(lowerName);

      if (!isPdf && !isImage) {
        errors.push(
          `"${file.name}" tidak didukung. Gunakan foto JPG, PNG, WebP, atau PDF.`
        );
        continue;
      }

      try {
        const attachmentId = `att-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 7)}`;
        if (isPdf) {
          const result = await readPdfAttachment(file);
          added.push({
            id: attachmentId,
            fileName: file.name.slice(0, 200),
            caption: stripFileExtension(file.name).slice(0, 250),
            mimeType: 'application/pdf',
            sizeBytes: result.sizeBytes,
            dataUrl: result.dataUrl,
            uploadedAt: new Date().toISOString(),
          });
        } else {
          const result = await compressAttachmentImage(file);
          compressedImageCount += 1;
          totalOriginalImageBytes += result.originalSizeBytes;
          totalCompressedImageBytes += result.sizeBytes;
          added.push({
            id: attachmentId,
            fileName: file.name.slice(0, 200),
            caption: stripFileExtension(file.name).slice(0, 250),
            mimeType: result.mimeType,
            sizeBytes: result.sizeBytes,
            dataUrl: result.dataUrl,
            uploadedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        errors.push(
          err instanceof Error
            ? err.message
            : `Gagal memproses "${file.name}".`
        );
      }
    }

    if (added.length > 0) {
      onChangeAttachments([...attachments, ...added]);
    }
    if (compressedImageCount > 0) {
      const savedBytes = totalOriginalImageBytes - totalCompressedImageBytes;
      if (savedBytes > 0 && totalOriginalImageBytes > 0) {
        const savedPct = Math.round(
          (savedBytes / totalOriginalImageBytes) * 100
        );
        setAttachmentNotice(
          `${compressedImageCount} foto dikompresi otomatis (${formatFileSize(totalOriginalImageBytes)} → ${formatFileSize(totalCompressedImageBytes)}, hemat ${savedPct}%).`
        );
      } else {
        setAttachmentNotice(
          `${compressedImageCount} foto dioptimalkan otomatis (${formatFileSize(totalCompressedImageBytes)}).`
        );
      }
    }
    if (skippedForLimit > 0) {
      errors.push(
        `${skippedForLimit} berkas tidak ditambahkan karena batas maksimal ${MAX_ATTACHMENTS_PER_REPORT} lampiran.`
      );
    }
    if (errors.length > 0) {
      setAttachmentError(errors[0]);
    }

    setIsProcessingAttachment(false);
    if (attachmentInputRef.current) attachmentInputRef.current.value = '';
  };

  const handleUpdateAttachmentCaption = (attId: string, caption: string) => {
    onChangeAttachments(
      attachments.map((att) =>
        att.id === attId ? { ...att, caption: caption.slice(0, 250) } : att
      )
    );
  };

  const handleRemoveAttachment = (attId: string) => {
    onChangeAttachments(attachments.filter((att) => att.id !== attId));
    if (previewAttachment?.id === attId) {
      setPreviewAttachment(null);
    }
  };

  return (
    <>
      {/* Toolbar Gabungan Fleksibel & Ringkas */}
      <div className="no-print mb-3 px-2.5 py-2 bg-white border border-slate-200/80 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div
            role="group"
            aria-label="Mode tampilan ruang kerja"
            className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200/80 rounded-lg"
          >
            {(
              [
                { id: 'split', label: 'Split', icon: Columns2 },
                { id: 'input', label: 'Input', icon: FileText },
                { id: 'preview', label: 'Pratinjau', icon: Eye },
              ] as const
            ).map((mode) => {
              const isActive = layoutMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setLayoutMode(mode.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  <mode.icon className="w-3.5 h-3.5 shrink-0" />
                  {mode.label}
                </button>
              );
            })}
          </div>

          <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
            <span>{draft.items.length} baris</span>
            <span aria-hidden="true">·</span>
            <strong className="font-mono text-slate-800">
              {formatRupiah(totalNet)}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Pilih ukuran kertas"
            className="inline-flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200/80"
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
                className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors ${
                  paperSize === opt.value
                    ? 'bg-white text-blue-700 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-md border border-slate-200/80">
            <button
              type="button"
              onClick={() =>
                setPreviewScale((s) =>
                  Math.max(0.5, Number((s - 0.1).toFixed(2)))
                )
              }
              aria-label="Perkecil pratinjau"
              className="p-1 text-slate-600 hover:text-slate-900 rounded hover:bg-white/70 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewScale(0.85)}
              title="Reset zoom ke 85%"
              className="px-1.5 py-0.5 text-[11px] font-mono tabular-nums text-slate-700 hover:text-blue-700 rounded transition-colors"
            >
              {Math.round(previewScale * 100)}%
            </button>
            <button
              type="button"
              onClick={() =>
                setPreviewScale((s) =>
                  Math.min(1.2, Number((s + 0.1).toFixed(2)))
                )
              }
              aria-label="Perbesar pratinjau"
              className="p-1 text-slate-600 hover:text-slate-900 rounded hover:bg-white/70 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (layoutMode === 'input') setLayoutMode('preview');
              setShowKwitansiPanel((open) => !open);
              setShowSignaturePanel(false);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showKwitansiPanel
                ? 'text-blue-700 bg-blue-50 border-blue-300'
                : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Atur Kwitansi
          </button>

          <button
            type="button"
            onClick={() => {
              if (layoutMode === 'input') setLayoutMode('preview');
              setShowSignaturePanel((open) => !open);
              setShowKwitansiPanel(false);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showSignaturePanel
                ? 'text-blue-700 bg-blue-50 border-blue-300'
                : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            Atur TTD
          </button>

          <button
            type="button"
            onClick={handleOpenPrintOptions}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak PDF
          </button>
        </div>
      </div>

      <div
        className={
          layoutMode === 'split'
            ? 'grid grid-cols-1 xl:grid-cols-[380px_minmax(0,1fr)] 2xl:grid-cols-[430px_minmax(0,1fr)] gap-3.5 items-start print:block'
            : 'block'
        }
      >
        {/* Kolom Kiri: Panel Input Laporan (Ringkas & Bertab) */}
        <section
          className={`no-print bg-white border border-slate-200/80 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col overflow-hidden ${
            layoutMode === 'preview'
              ? 'hidden'
              : layoutMode === 'input'
                ? 'max-w-4xl mx-auto'
                : 'xl:max-h-[calc(100vh-118px)]'
          }`}
        >
          {/* Header Panel Input */}
          <div className="px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0 bg-white">
            <h1 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5 truncate">
              <FileText className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="truncate">Input Laporan SPJ</span>
            </h1>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                title="Lihat laporan yang pernah disimpan"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <History className="w-3 h-3 text-slate-500" />
                Riwayat ({archives.length})
              </button>
              <button
                type="button"
                onClick={onResetDraft}
                title="Buat draft laporan baru"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3 text-slate-500" />
                Reset
              </button>
            </div>
          </div>

          {/* Sub-Tab Ringkas Input */}
          <div className="px-3 py-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-1 shrink-0">
            <div className="flex-1 grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'kegiatan', label: 'Kegiatan' },
                  { id: 'penerima', label: `Penerima (${draft.items.length})` },
                  {
                    id: 'lampiran',
                    label: `Lampiran (${attachments.length})`,
                  },
                ] as const
              ).map((tab) => {
                const isActive = inputSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setInputSection(tab.id)}
                    className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors truncate ${
                      isActive
                        ? 'bg-white text-blue-700 border border-blue-200 shadow-xs'
                        : 'text-slate-600 border border-transparent hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() =>
                setInputSection((prev) =>
                  prev === 'all' ? 'kegiatan' : 'all'
                )
              }
              title={
                inputSection === 'all'
                  ? 'Kembali ke tampilan bertab'
                  : 'Tampilkan semua bagian sekaligus'
              }
              aria-label="Tampilkan semua bagian formulir"
              className={`p-1.5 rounded-md border transition-colors shrink-0 ${
                inputSection === 'all'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Body Panel Input (Scroll Mandiri) */}
          <div className="flex-1 overflow-y-auto modern-scroll p-3.5 space-y-4">
            {/* Bagian A: Kegiatan ARKAS & Metadata Laporan */}
            <div
              className={
                inputSection === 'kegiatan' || inputSection === 'all'
                  ? 'space-y-3'
                  : 'hidden'
              }
            >
              <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                <ClipboardList className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                Data Kegiatan &amp; Anggaran
              </h2>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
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
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
                <Type className="w-3.5 h-3.5 text-slate-500" />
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
          <div
            className={
              inputSection === 'penerima' || inputSection === 'all'
                ? `${inputSection === 'all' ? 'pt-3.5 border-t border-slate-200 ' : ''}space-y-2.5`
                : 'hidden'
            }
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  Daftar Penerima Transaksi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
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
              <div className="space-y-2.5">
                {computedItems.map((item, idx) => (
                  <div
                    key={item.id}
                    className="border border-slate-200/90 rounded-lg p-3 bg-slate-50/70 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 tabular-nums">
                        <UserCheck className="w-3.5 h-3.5 text-blue-700" />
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

          {/* Bagian C: Upload Lampiran Bukti Pendukung */}
          <div
            className={
              inputSection === 'lampiran' || inputSection === 'all'
                ? `${inputSection === 'all' ? 'pt-3.5 border-t border-slate-200 ' : ''}space-y-2.5`
                : 'hidden'
            }
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  Upload Lampiran Bukti
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {attachments.length}/{MAX_ATTACHMENTS_PER_REPORT} berkas · Foto nota, transfer, daftar hadir, atau PDF ringkas.
                </p>
              </div>
              <button
                type="button"
                disabled={
                  isProcessingAttachment ||
                  attachments.length >= MAX_ATTACHMENTS_PER_REPORT
                }
                onClick={() => attachmentInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                {isProcessingAttachment ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Pilih File
              </button>
              <input
                ref={attachmentInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => {
                  void handleProcessAttachmentFiles(e.target.files);
                }}
                className="hidden"
              />
            </div>

            {/* Area Drag & Drop Upload */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingAttachment(true);
              }}
              onDragLeave={() => setIsDraggingAttachment(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingAttachment(false);
                void handleProcessAttachmentFiles(e.dataTransfer.files);
              }}
              onClick={() => {
                if (
                  !isProcessingAttachment &&
                  attachments.length < MAX_ATTACHMENTS_PER_REPORT
                ) {
                  attachmentInputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  attachmentInputRef.current?.click();
                }
              }}
              className={`border border-dashed rounded-lg px-3 py-3 text-center cursor-pointer transition-colors ${
                isDraggingAttachment
                  ? 'border-blue-600 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-blue-400 hover:bg-blue-50/30'
              }`}
            >
              {isProcessingAttachment ? (
                <div className="flex items-center justify-center gap-2 text-xs text-blue-700 font-medium">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses &amp; mengompresi berkas lampiran...</span>
                </div>
              ) : (
                <div className="space-y-1">
                  <Upload className="w-5 h-5 text-slate-400 mx-auto" />
                  <div className="text-xs font-medium text-slate-700">
                    Klik atau tarik berkas lampiran ke sini
                  </div>
                  <div className="text-[11px] text-slate-500">
                    JPG, PNG, WebP (dikompresi otomatis hemat ruang, target ~160 KB) · PDF maks. 350 KB
                  </div>
                </div>
              )}
            </div>

            {attachmentNotice && (
              <div className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{attachmentNotice}</span>
              </div>
            )}

            {attachmentError && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{attachmentError}</span>
              </div>
            )}

            {isLoadingAttachments ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700" />
                <span>Memuat lampiran tersimpan dari Cloud...</span>
              </div>
            ) : attachments.length > 0 ? (
              <div className="space-y-2.5">
                {attachments.map((att) => {
                  const isPdf = att.mimeType === 'application/pdf';
                  return (
                    <div
                      key={att.id}
                      className="flex items-start gap-3 p-2.5 bg-slate-50/80 border border-slate-200/90 rounded-md"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewAttachment(att)}
                        title="Lihat lampiran"
                        className="w-12 h-12 rounded border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0 hover:border-blue-400 transition-colors"
                      >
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
                      </button>

                      <div className="flex-1 min-w-0 space-y-1">
                        <input
                          type="text"
                          value={att.caption}
                          onChange={(e) =>
                            handleUpdateAttachmentCaption(att.id, e.target.value)
                          }
                          placeholder="Judul / keterangan lampiran..."
                          className="w-full px-2 py-1 text-xs font-medium bg-white border border-slate-200 rounded text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 truncate">
                          {isPdf ? (
                            <FileText className="w-3 h-3 text-red-500 shrink-0" />
                          ) : (
                            <ImageIcon className="w-3 h-3 text-blue-600 shrink-0" />
                          )}
                          <span className="truncate">{att.fileName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums shrink-0">
                            {formatFileSize(att.sizeBytes)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewAttachment(att)}
                          aria-label={`Lihat ${att.fileName}`}
                          title="Lihat lampiran"
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={att.dataUrl}
                          download={att.fileName}
                          aria-label={`Unduh ${att.fileName}`}
                          title="Unduh berkas"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(att.id)}
                          aria-label={`Hapus ${att.fileName}`}
                          title="Hapus lampiran"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                <p className="text-[11px] text-slate-500">
                  Lampiran tersimpan bersama laporan saat Anda menekan tombol &ldquo;Simpan Laporan&rdquo;.
                </p>
              </div>
            ) : null}
          </div>

          {/* Ringkasan Kalkulasi Otomatis & Terbilang */}
          <div className="pt-3 border-t border-slate-200 space-y-1.5 text-xs">
            <h2 className="font-display text-[11px] font-semibold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-blue-700" />
              Ringkasan Kalkulasi
            </h2>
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
            <div className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-[11px] text-slate-700">
              <span className="font-medium text-slate-500">Terbilang: </span>
              <span className="italic font-semibold text-slate-900">
                {terbilangText}
              </span>
            </div>
          </div>
          </div>

          {/* Footer Tetap Panel Input */}
          <div className="shrink-0 px-3.5 py-2.5 border-t border-slate-200/80 bg-slate-50/90 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600">
                Total Diterima
              </span>
              <span className="font-mono tabular-nums text-sm font-bold text-blue-700">
                {formatRupiah(totalNet)}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isSavingArchive || draft.items.length === 0}
                onClick={handleClickSave}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                {isSavingArchive
                  ? 'Menyimpan...'
                  : matchingSameMonthArchive
                    ? 'Perbarui'
                    : isCloudConnected
                      ? 'Simpan Cloud'
                      : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={handleOpenPrintOptions}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak PDF
              </button>
            </div>
          </div>
        </section>

        {/* Kolom Kanan: Pratinjau 2 Dokumen */}
        <section
          className={`min-w-0 ${
            layoutMode === 'input'
              ? 'hidden print:block'
              : 'block xl:max-h-[calc(100vh-118px)] xl:overflow-y-auto modern-scroll print:max-h-none print:overflow-visible print:block'
          }`}
        >
          {/* Panel Pengaturan Fleksibel Kwitansi Pengeluaran */}
          {showKwitansiPanel && (
            <div className="no-print mb-2.5 bg-white border border-blue-200 rounded-xl p-3 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <SlidersHorizontal className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Pengaturan Fleksibel Kwitansi Pengeluaran</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKwitansiPanel(false)}
                  aria-label="Tutup panel atur kwitansi"
                  className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Baris 1: Gaya, Kop, Spasi */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1.5">
                  <div className="font-medium text-slate-700">Gaya Kwitansi</div>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    {(
                      [
                        { value: 'standard', label: 'Standar' },
                        { value: 'framed', label: 'Berbingkai' },
                        { value: 'compact', label: '½ Hal.' },
                      ] as { value: KwitansiStyle; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          handleUpdateKwitansi({
                            style: opt.value,
                            showCutLine:
                              opt.value === 'compact'
                                ? true
                                : kwitansiConfig.style === 'compact'
                                  ? false
                                  : kwitansiConfig.showCutLine,
                          })
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                          kwitansiConfig.style === opt.value
                            ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-medium text-slate-700">Header / Kop</div>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    {(
                      [
                        { value: 'school_only', label: 'Nama Sekolah' },
                        { value: 'letterhead', label: 'Kop + Logo' },
                      ] as { value: KwitansiHeaderMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          handleUpdateKwitansi({ headerMode: opt.value })
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                          kwitansiConfig.headerMode === opt.value
                            ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-medium text-slate-700">Spasi &amp; Ukuran</div>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    {(
                      [
                        { value: 'compact', label: 'Kompak' },
                        { value: 'normal', label: 'Normal' },
                        { value: 'spacious', label: 'Lega' },
                      ] as { value: KwitansiDensity; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          handleUpdateKwitansi({ density: opt.value })
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                          kwitansiConfig.density === opt.value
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

              {/* Baris 2: Judul, Nomor Bukti, Sudah Terima Dari */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1.5">
                  <label className="block font-medium text-slate-700">
                    Judul Kwitansi
                  </label>
                  <input
                    type="text"
                    value={kwitansiConfig.title}
                    maxLength={100}
                    onChange={(e) =>
                      handleUpdateKwitansi({ title: e.target.value })
                    }
                    placeholder="KWITANSI PENGELUARAN"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <div className="flex flex-wrap gap-1">
                    {KWITANSI_TITLE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleUpdateKwitansi({ title: preset })}
                        className="px-2 py-0.5 text-[10px] font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-medium text-slate-700">
                    Nomor Bukti / BKU (Opsional)
                  </label>
                  <input
                    type="text"
                    value={kwitansiConfig.receiptNumber}
                    maxLength={80}
                    onChange={(e) =>
                      handleUpdateKwitansi({ receiptNumber: e.target.value })
                    }
                    placeholder="Contoh: 001/BOSP/XII/2026"
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <label className="block font-medium text-slate-700 pt-1">
                    Sudah Terima Dari (Kosong = Otomatis Bendahara)
                  </label>
                  <input
                    type="text"
                    value={kwitansiConfig.customReceivedFrom}
                    maxLength={200}
                    onChange={(e) =>
                      handleUpdateKwitansi({
                        customReceivedFrom: e.target.value,
                      })
                    }
                    placeholder={`Bendahara BOSP ${profile.schoolName}`}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* Baris 3: Susunan Tanda Tangan */}
              <div className="space-y-2.5 pt-2.5 border-t border-slate-100 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-slate-700">
                    Susunan Tanda Tangan Kwitansi
                  </span>
                  <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                    {(
                      [
                        {
                          value: 'kepsek_bendahara',
                          label: 'Kepsek & Bendahara',
                        },
                        {
                          value: 'three_columns',
                          label: '3 Kolom (+ Penerima)',
                        },
                        {
                          value: 'kepsek_penerima',
                          label: 'Kepsek & Penerima',
                        },
                      ] as { value: KwitansiSignatureLayout; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          handleUpdateKwitansi({ signatureLayout: opt.value })
                        }
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                          kwitansiConfig.signatureLayout === opt.value
                            ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Label Atas Kepsek
                    </label>
                    <input
                      type="text"
                      value={kwitansiConfig.principalHeading}
                      maxLength={80}
                      onChange={(e) =>
                        handleUpdateKwitansi({
                          principalHeading: e.target.value,
                        })
                      }
                      placeholder="Mengetahui,"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  {kwitansiConfig.signatureLayout !== 'kepsek_penerima' && (
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Label Atas Bendahara
                      </label>
                      <input
                        type="text"
                        value={kwitansiConfig.treasurerHeading}
                        maxLength={80}
                        onChange={(e) =>
                          handleUpdateKwitansi({
                            treasurerHeading: e.target.value,
                          })
                        }
                        placeholder="Lunas Dibayar, (opsional)"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}
                  {kwitansiConfig.signatureLayout !== 'kepsek_bendahara' && (
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Label Jabatan Penerima
                      </label>
                      <input
                        type="text"
                        value={kwitansiConfig.recipientHeading}
                        maxLength={80}
                        onChange={(e) =>
                          handleUpdateKwitansi({
                            recipientHeading: e.target.value,
                          })
                        }
                        placeholder="Yang Menerima,"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  )}
                </div>

                {kwitansiConfig.signatureLayout !== 'kepsek_bendahara' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        Nama Penerima (Kosong = Otomatis Penerima #1)
                      </label>
                      <input
                        type="text"
                        value={kwitansiConfig.customRecipientName}
                        maxLength={150}
                        onChange={(e) =>
                          handleUpdateKwitansi({
                            customRecipientName: e.target.value,
                          })
                        }
                        placeholder={
                          draft.items[0]?.recipientName ||
                          'Otomatis dari penerima pertama'
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1">
                        NIP / NUPTK Penerima (Opsional)
                      </label>
                      <input
                        type="text"
                        value={kwitansiConfig.customRecipientNip}
                        maxLength={80}
                        onChange={(e) =>
                          handleUpdateKwitansi({
                            customRecipientNip: e.target.value,
                          })
                        }
                        placeholder={draft.items[0]?.recipientNip || '-'}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Baris 4: Tampilkan / Sembunyikan Elemen */}
              <div className="pt-2.5 border-t border-slate-100">
                <div className="text-xs font-medium text-slate-700 mb-2">
                  Elemen yang Ditampilkan
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {(
                    [
                      { key: 'showArkasCode', label: 'Kode Kegiatan ARKAS' },
                      { key: 'showAccountCode', label: 'Kode Rekening Belanja' },
                      { key: 'showFiscalMeta', label: 'TA & Sumber Dana' },
                      { key: 'showTaxBreakdown', label: 'Rincian Bruto & Pajak' },
                      { key: 'showMateraiBox', label: 'Kotak Materai Rp10.000' },
                      { key: 'showCutLine', label: 'Garis Potong Kertas' },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="inline-flex items-center gap-2 text-slate-700 cursor-pointer select-none px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={kwitansiConfig[item.key]}
                        onChange={(e) =>
                          handleUpdateKwitansi({ [item.key]: e.target.checked })
                        }
                        className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span className="text-[11px] font-medium truncate">
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleResetKwitansi}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Standar
                </button>
                <button
                  type="button"
                  onClick={handleSaveKwitansiDefaults}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap"
                >
                  {kwitansiDefaultSaved ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Tersimpan Sebagai Default
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      Jadikan Format Default
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Panel Pengaturan Tanda Tangan Langsung di Pratinjau */}
          {showSignaturePanel && (
            <div className="no-print mb-2.5 bg-white border border-blue-200 rounded-xl p-3 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <PenTool className="w-4 h-4 text-blue-700 shrink-0" />
                    Atur Tanda Tangan di Pratinjau
                  </div>
                  <div className="inline-flex items-center p-1 bg-slate-100 rounded-md border border-slate-200">
                    {(
                      [
                        { role: 'principal', label: 'Kepala Sekolah' },
                        { role: 'treasurer', label: 'Bendahara BOSP' },
                      ] as { role: SignatureRole; label: string }[]
                    ).map((item) => (
                      <button
                        key={item.role}
                        type="button"
                        onClick={() => setActiveSignatureRole(item.role)}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          activeSignatureRole === item.role
                            ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSignaturePanel(false)}
                  aria-label="Tutup panel atur TTD"
                  className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {signaturePanelError && (
                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{signaturePanelError}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={activeSigConfig.visible}
                      onChange={(e) =>
                        handleUpdateSignatureConfig(activeSignatureRole, {
                          ...activeSigConfig,
                          visible: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                    />
                    Tampilkan TTD{' '}
                    {activeSignatureRole === 'principal'
                      ? 'Kepala Sekolah'
                      : 'Bendahara'}
                  </label>
                  <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {activeSigSrc
                      ? 'Anda juga dapat langsung menggeser (drag) gambar TTD pada kertas pratinjau.'
                      : 'Belum ada gambar TTD. Klik Upload TTD untuk menambahkan.'}
                  </span>
                </div>

                {onSaveProfile && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isSavingSignature}
                      onClick={() => sigFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 disabled:opacity-50 transition-colors whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {activeSigSrc ? 'Ganti TTD' : 'Upload TTD'}
                    </button>
                    <input
                      ref={sigFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleQuickSignatureUpload}
                      className="sr-only"
                    />
                    {activeSigSrc && (
                      <button
                        type="button"
                        disabled={isSavingSignature}
                        onClick={handleQuickSignatureRemove}
                        aria-label="Hapus tanda tangan terpilih"
                        title="Hapus tanda tangan"
                        className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-700 font-medium">
                    <span>Ukuran TTD</span>
                    <span className="font-mono tabular-nums text-blue-700">
                      {Math.round(activeSigConfig.scale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.5}
                    step={0.05}
                    value={activeSigConfig.scale}
                    onChange={(e) =>
                      handleUpdateSignatureConfig(activeSignatureRole, {
                        ...activeSigConfig,
                        scale: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-700 font-medium">
                    <span>Geser Kiri / Kanan</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {activeSigConfig.offsetX > 0
                        ? `+${activeSigConfig.offsetX}px`
                        : `${activeSigConfig.offsetX}px`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    step={1}
                    value={activeSigConfig.offsetX}
                    onChange={(e) =>
                      handleUpdateSignatureConfig(activeSignatureRole, {
                        ...activeSigConfig,
                        offsetX: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-700 font-medium">
                    <span>Geser Atas / Bawah</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {activeSigConfig.offsetY > 0
                        ? `+${activeSigConfig.offsetY}px`
                        : `${activeSigConfig.offsetY}px`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    step={1}
                    value={activeSigConfig.offsetY}
                    onChange={(e) =>
                      handleUpdateSignatureConfig(activeSignatureRole, {
                        ...activeSigConfig,
                        offsetY: Number(e.target.value),
                      })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() =>
                    handleUpdateSignatureConfig(activeSignatureRole, {
                      ...DEFAULT_SIGNATURE_CONFIG,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Posisi{' '}
                  {activeSignatureRole === 'principal' ? 'Kepsek' : 'Bendahara'}
                </button>

                <div className="flex items-center gap-2">
                  {hasUnsavedSigChanges && (
                    <button
                      type="button"
                      onClick={() => setSignatureDrafts({})}
                      className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Batal
                    </button>
                  )}
                  {onSaveProfile && (
                    <button
                      type="button"
                      disabled={isSavingSignature || !hasUnsavedSigChanges}
                      onClick={handleSaveSignatureConfigs}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      {isSavingSignature ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      {hasUnsavedSigChanges
                        ? 'Simpan Posisi TTD'
                        : 'TTD Tersimpan'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Kanvas Kertas Pratinjau */}
          <div className="bg-slate-200/60 border border-slate-200/90 rounded-xl p-3 sm:p-4 overflow-x-auto modern-scroll print:bg-transparent print:border-none print:p-0 print:overflow-visible">
            <DocumentPreview
              profile={profile}
              draft={draft}
              recipients={recipients}
              previewScale={previewScale}
              printScope={printScope}
              paperSize={paperSize}
              attachments={attachments}
              includeAttachmentsInPrint={includeAttachmentsInPrint}
              principalSignatureConfig={effectivePrincipalSigConfig}
              treasurerSignatureConfig={effectiveTreasurerSigConfig}
              signatureEditMode={showSignaturePanel}
              activeSignatureRole={activeSignatureRole}
              onSelectSignatureRole={setActiveSignatureRole}
              onUpdateSignatureConfig={handleUpdateSignatureConfig}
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
                <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-700" />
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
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
          className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full max-h-[calc(100vh-1.5rem)] flex flex-col overflow-hidden shadow-xl">
            <div className="shrink-0 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <h2
                  id="print-choice-title"
                  className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Pengaturan Cetak Dokumen</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  Pilih ukuran kertas dan dokumen untuk dicetak atau disimpan PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                aria-label="Tutup pilihan cetak"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto modern-scroll p-3.5 space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                  Ukuran Kertas
                </div>
                <div className="grid grid-cols-2 gap-2">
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
                        className={`px-3 py-2 rounded-lg border text-left transition-colors ${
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
                        <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-0.5">
                          {paper.dim}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Dokumen yang Dicetak
                </div>
                {(
                  [
                    {
                      value: 'both',
                      title: 'Cetak Keduanya (2 Dokumen)',
                      description:
                        'Hal. 1 Kwitansi & Hal. 2 Lembar Penerimaan.',
                    },
                    {
                      value: 'kwitansi',
                      title: 'Kwitansi Pengeluaran Saja',
                      description: 'Hanya Halaman 1 (Kwitansi BOSP).',
                    },
                    {
                      value: 'lampiran',
                      title: 'Lembar Penerimaan Honor Saja',
                      description: 'Hanya Halaman 2 (Daftar Penerimaan).',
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
                      className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2.5 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <FileText
                          className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                            selected ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold ${
                              selected ? 'text-blue-900' : 'text-slate-900'
                            }`}
                          >
                            {opt.title}
                          </div>
                          <div className="text-[11px] text-slate-500 leading-snug">
                            {opt.description}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-2.5 h-2.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {imageAttachmentsCount > 0 && (
                <label className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/80 cursor-pointer hover:bg-slate-50 transition-colors">
                  <input
                    type="checkbox"
                    checked={includeAttachmentsInPrint}
                    onChange={(e) =>
                      setIncludeAttachmentsInPrint(e.target.checked)
                    }
                    className="rounded border-slate-300 text-blue-700 focus:ring-blue-600 shrink-0"
                  />
                  <div className="text-[11px] min-w-0">
                    <div className="font-semibold text-slate-900">
                      Sertakan Lampiran Gambar ({imageAttachmentsCount} hal.)
                    </div>
                    <div className="text-slate-500 truncate">
                      Tambahkan foto bukti di halaman berikutnya.
                    </div>
                  </div>
                </label>
              )}
            </div>

            <div className="shrink-0 px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPrint}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Opsi Penyimpanan (Perbarui Kegiatan Bulan Sama vs Simpan Baru) */}
      {showSaveModal && matchingSameMonthArchive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-choice-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full max-h-[calc(100vh-1.5rem)] flex flex-col overflow-hidden shadow-xl">
            <div className="shrink-0 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <h2
                  id="save-choice-title"
                  className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Opsi Simpan Laporan Kegiatan</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  Kegiatan ini sudah tercatat di Riwayat bulan yang sama.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                aria-label="Tutup opsi simpan"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto modern-scroll p-3.5 space-y-3">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs space-y-0.5">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Data Sebelumnya di Bulan yang Sama
                </div>
                <div className="font-semibold text-slate-900">
                  {matchingSameMonthArchive.activityCode
                    ? `${matchingSameMonthArchive.activityCode} - ${matchingSameMonthArchive.activityName}`
                    : matchingSameMonthArchive.arkasCode}
                </div>
                <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-1.5">
                  <span>{matchingSameMonthArchive.periodStage}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-800">
                    {formatRupiah(matchingSameMonthArchive.totalNet)}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                {(
                  [
                    {
                      value: 'update',
                      title: 'Perbarui Kegiatan Sebelumnya',
                      description:
                        'Menimpa data kegiatan bulan yang sama agar riwayat tidak menumpuk.',
                      icon: RefreshCw,
                    },
                    {
                      value: 'new',
                      title: 'Simpan Sebagai Baru',
                      description:
                        'Menyimpan entri arsip terpisah di Riwayat tanpa menimpa data lama.',
                      icon: FilePlus2,
                    },
                  ] as {
                    value: SaveArchiveMode;
                    title: string;
                    description: string;
                    icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map((opt) => {
                  const selected = saveMode === opt.value;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSaveMode(opt.value)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2.5 ${
                        selected
                          ? 'border-blue-600 bg-blue-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <Icon
                          className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                            selected ? 'text-blue-700' : 'text-slate-400'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold ${
                              selected ? 'text-blue-900' : 'text-slate-900'
                            }`}
                          >
                            {opt.title}
                          </div>
                          <div className="text-[11px] text-slate-500 leading-snug">
                            {opt.description}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-blue-700 border-blue-700 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {selected && <Check className="w-2.5 h-2.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="shrink-0 px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSavingArchive}
                onClick={handleConfirmSave}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                {saveMode === 'update' ? 'Perbarui Kegiatan' : 'Simpan Baru'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Pratinjau Berkas Lampiran */}
      {previewAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-attachment-title"
          className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="preview-attachment-title"
                  className="font-display text-sm font-semibold text-slate-900 flex items-center gap-2 truncate"
                >
                  <Paperclip className="w-4 h-4 text-blue-700 shrink-0" />
                  <span className="truncate">
                    {previewAttachment.caption || previewAttachment.fileName}
                  </span>
                </h2>
                <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <span className="truncate">{previewAttachment.fileName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {formatFileSize(previewAttachment.sizeBytes)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewAttachment.dataUrl}
                  download={previewAttachment.fileName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  aria-label="Tutup pratinjau lampiran"
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center">
              {previewAttachment.mimeType === 'application/pdf' ? (
                <object
                  data={previewAttachment.dataUrl}
                  type="application/pdf"
                  className="w-full h-[70vh] rounded border border-slate-300 bg-white"
                >
                  <div className="p-8 text-center text-xs text-slate-600 space-y-3 bg-white rounded">
                    <p>
                      Pratinjau PDF tidak didukung langsung di browser ini. Silakan unduh berkas untuk membukanya.
                    </p>
                    <a
                      href={previewAttachment.dataUrl}
                      download={previewAttachment.fileName}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Unduh {previewAttachment.fileName}
                    </a>
                  </div>
                </object>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewAttachment.dataUrl}
                  alt={previewAttachment.caption || previewAttachment.fileName}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[75vh] object-contain rounded border border-slate-200 bg-white shadow-xs"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
