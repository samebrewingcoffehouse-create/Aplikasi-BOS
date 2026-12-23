'use client';

import React, { useRef } from 'react';
import { Scissors } from 'lucide-react';
import {
  DEFAULT_LETTERHEAD_SIZES,
  combineAccountCode,
  combineArkasCode,
  computeLineItem,
  formatRupiah,
  getLetterheadPrintClass,
  isUtilityAdminFeeActivity,
  normalizeKwitansiConfig,
  normalizeSignatureConfig,
  terbilangIndonesia,
} from '@/lib/formatters';
import {
  MasterRecipient,
  PrintPaperSize,
  PrintScope,
  ReportAttachment,
  SchoolProfile,
  SignatureTransform,
  SpjReportDraft,
} from '@/lib/types';

export type SignatureRole = 'principal' | 'treasurer';

interface DocumentPreviewProps {
  profile: SchoolProfile;
  draft: SpjReportDraft;
  recipients?: MasterRecipient[];
  previewScale?: number;
  printScope?: PrintScope;
  paperSize?: PrintPaperSize;
  attachments?: ReportAttachment[];
  includeAttachmentsInPrint?: boolean;
  principalSignatureConfig?: SignatureTransform;
  treasurerSignatureConfig?: SignatureTransform;
  signatureEditMode?: boolean;
  activeSignatureRole?: SignatureRole;
  onSelectSignatureRole?: (role: SignatureRole) => void;
  onUpdateSignatureConfig?: (
    role: SignatureRole,
    next: SignatureTransform
  ) => void;
}

interface SignatureSlotProps {
  role: SignatureRole;
  label: string;
  src?: string;
  config: SignatureTransform;
  heightClass: string;
  maxWidthPx: number;
  previewScale: number;
  editMode: boolean;
  isSelected: boolean;
  onSelect?: () => void;
  onChange?: (next: SignatureTransform) => void;
}

function SignatureSlot({
  label,
  src,
  config,
  heightClass,
  maxWidthPx,
  previewScale,
  editMode,
  isSelected,
  onSelect,
  onChange,
}: SignatureSlotProps) {
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLImageElement>) => {
    if (!editMode || !onChange) return;
    e.preventDefault();
    onSelect?.();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: config.offsetX,
      originY: config.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLImageElement>) => {
    if (!dragStateRef.current || !onChange) return;
    const safeScale = previewScale > 0 ? previewScale : 1;
    const dx = (e.clientX - dragStateRef.current.startX) / safeScale;
    const dy = (e.clientY - dragStateRef.current.startY) / safeScale;
    const nextX = Math.max(
      -100,
      Math.min(100, Math.round(dragStateRef.current.originX + dx))
    );
    const nextY = Math.max(
      -80,
      Math.min(80, Math.round(dragStateRef.current.originY + dy))
    );
    onChange({
      ...config,
      offsetX: nextX,
      offsetY: nextY,
    });
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  return (
    <div
      className={`${heightClass} flex items-end justify-start py-0.5 relative overflow-visible`}
    >
      {src && config.visible ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={label}
          draggable={false}
          referrerPolicy="no-referrer"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onClick={() => {
            if (editMode) onSelect?.();
          }}
          style={{
            maxWidth: `${maxWidthPx}px`,
            transform: `translate(${config.offsetX}px, ${config.offsetY}px) scale(${config.scale})`,
            transformOrigin: 'left bottom',
          }}
          className={`max-h-full w-auto h-auto object-contain object-left-bottom mix-blend-multiply select-none ${
            editMode
              ? `cursor-move touch-none rounded-sm border border-dashed print:border-none ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/40 print:bg-transparent'
                    : 'border-slate-400/80 hover:border-blue-500'
                }`
              : ''
          }`}
        />
      ) : src && !config.visible && editMode ? (
        <button
          type="button"
          onClick={() => onSelect?.()}
          className={`no-print text-[10px] font-sans italic px-2 py-0.5 rounded border border-dashed ${
            isSelected
              ? 'border-blue-600 text-blue-700 bg-blue-50'
              : 'border-slate-300 text-slate-500 bg-slate-50'
          }`}
        >
          TTD disembunyikan
        </button>
      ) : null}
    </div>
  );
}

export default function DocumentPreview({
  profile,
  draft,
  recipients = [],
  previewScale = 1,
  printScope = 'both',
  paperSize = 'a4',
  attachments = [],
  includeAttachmentsInPrint = false,
  principalSignatureConfig,
  treasurerSignatureConfig,
  signatureEditMode = false,
  activeSignatureRole = 'principal',
  onSelectSignatureRole,
  onUpdateSignatureConfig,
}: DocumentPreviewProps) {
  const recipientById = new Map<string, MasterRecipient>();
  const recipientByName = new Map<string, MasterRecipient>();
  for (const rec of recipients) {
    if (rec.id) recipientById.set(rec.id, rec);
    const key = rec.fullName.trim().toLowerCase();
    if (key && !recipientByName.has(key)) recipientByName.set(key, rec);
  }
  const resolveRecipientSignature = (item: {
    recipientId: string;
    recipientName: string;
  }): string => {
    const matched =
      (item.recipientId ? recipientById.get(item.recipientId) : undefined) ??
      recipientByName.get(item.recipientName.trim().toLowerCase());
    return matched?.signatureDataUrl?.trim() || '';
  };
  const effectivePrincipalSigConfig = normalizeSignatureConfig(
    principalSignatureConfig ?? profile.principalSignatureConfig
  );
  const effectiveTreasurerSigConfig = normalizeSignatureConfig(
    treasurerSignatureConfig ?? profile.treasurerSignatureConfig
  );
  const imageAttachments = attachments.filter((att) =>
    att.mimeType.startsWith('image/')
  );
  const shouldRenderAttachments =
    includeAttachmentsInPrint && imageAttachments.length > 0;
  const hasAdminFee =
    isUtilityAdminFeeActivity(draft) ||
    draft.items.some((item) => (Number(item.adminFee) || 0) > 0);
  const computedItems = draft.items.map((item) =>
    computeLineItem(item, hasAdminFee)
  );
  const totalGross = computedItems.reduce((sum, item) => sum + item.grossAmount, 0);
  const totalAdminFee = computedItems.reduce((sum, item) => sum + item.adminFee, 0);
  const totalPph21 = computedItems.reduce((sum, item) => sum + item.pph21, 0);
  const totalNet = computedItems.reduce((sum, item) => sum + item.netAmount, 0);
  const terbilangText = terbilangIndonesia(totalNet);
  const fontClass = draft.printFont === 'arial' ? 'doc-font-arial' : 'doc-font-times';
  const displayArkas =
    combineArkasCode(draft.activityCode, draft.activityName) ||
    draft.arkasCode ||
    '-';
  const displayAccount =
    combineAccountCode(draft.accountNumber, draft.accountName) ||
    draft.accountCode ||
    '-';

  const kwitansi = normalizeKwitansiConfig(draft.kwitansiConfig);
  const isKwitansiCompact = kwitansi.style === 'compact';
  const isKwitansiFramed = kwitansi.style === 'framed';
  const receivedFromText =
    kwitansi.customReceivedFrom.trim() ||
    `Bendahara BOSP ${profile.schoolName || 'SD NEGERI TAMBAKAN I'}`;
  const firstRecipient = computedItems[0];
  const recipientDisplayName =
    kwitansi.customRecipientName.trim() || firstRecipient?.recipientName || '-';
  const recipientDisplayNip =
    kwitansi.customRecipientNip.trim() || firstRecipient?.recipientNip || '';

  const kwDensity =
    kwitansi.density === 'compact' || isKwitansiCompact
      ? {
          bodyText: 'text-[9.5pt]',
          titleText: 'text-[13pt]',
          titleMargin: 'mb-4',
          tableMargin: 'mb-4',
          cellPad: 'py-0.5',
          labelWidth: 'w-[155px]',
          nominalMargin: 'mb-5',
          nominalPad: 'px-4 py-1.5 text-[11.5pt]',
          sigMargin: 'mt-3',
          sigHeight: 'h-14',
          sigMaxWidth: 145,
          sigText: 'text-[9.5pt]',
          headerMargin: 'mb-4',
        }
      : kwitansi.density === 'spacious'
        ? {
            bodyText: 'text-[11.5pt]',
            titleText: 'text-[16pt]',
            titleMargin: 'mb-10',
            tableMargin: 'mb-10',
            cellPad: 'py-2',
            labelWidth: 'w-[195px]',
            nominalMargin: 'mb-14',
            nominalPad: 'px-7 py-2.5 text-[13.5pt]',
            sigMargin: paperSize === 'f4' ? 'mt-12' : 'mt-8',
            sigHeight: paperSize === 'f4' ? 'h-28' : 'h-24',
            sigMaxWidth: 205,
            sigText: 'text-[11.5pt]',
            headerMargin: 'mb-9',
          }
        : {
            bodyText: 'text-[11pt]',
            titleText: 'text-[15pt]',
            titleMargin: 'mb-7',
            tableMargin: 'mb-7',
            cellPad: 'py-1.5',
            labelWidth: 'w-[185px]',
            nominalMargin: 'mb-10',
            nominalPad: 'px-6 py-2 text-[13pt]',
            sigMargin: paperSize === 'f4' ? 'mt-8' : 'mt-4',
            sigHeight: paperSize === 'f4' ? 'h-24' : 'h-20',
            sigMaxWidth: 190,
            sigText: 'text-[11pt]',
            headerMargin: 'mb-7',
          };

  const paperClass = paperSize === 'f4' ? 'paper-f4' : '';

  const renderLetterhead = (compactMargin = false) => (
    <header
      className={`pb-2 ${compactMargin ? 'mb-3' : 'mb-4'} border-b-[3px] border-black relative`}
    >
      <div className="grid grid-cols-[72px_1fr_72px] items-center gap-3 pb-2">
        <div className="flex items-center justify-start h-[72px]">
          {profile.logoLeftDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.logoLeftDataUrl}
              alt="Logo Kiri Pemda"
              referrerPolicy="no-referrer"
              className="max-h-[72px] max-w-[72px] w-auto h-auto object-contain"
            />
          ) : null}
        </div>

        <div className="text-center leading-tight">
          <div
            className={`uppercase font-bold tracking-wide ${getLetterheadPrintClass(
              profile.letterheadSize1,
              DEFAULT_LETTERHEAD_SIZES.line1
            )}`}
          >
            {profile.letterheadLine1 || 'PEMERINTAH KABUPATEN SUBANG'}
          </div>
          <div
            className={`uppercase font-bold tracking-wide ${getLetterheadPrintClass(
              profile.letterheadSize2,
              DEFAULT_LETTERHEAD_SIZES.line2
            )}`}
          >
            {profile.letterheadLine2 || 'DINAS PENDIDIKAN DAN KEBUDAYAAN'}
          </div>
          <div
            className={`uppercase font-bold tracking-wider mt-0.5 ${getLetterheadPrintClass(
              profile.letterheadSize3,
              DEFAULT_LETTERHEAD_SIZES.line3
            )}`}
          >
            {profile.letterheadLine3 || 'SD NEGERI TAMBAKAN I'}
          </div>
          <div className="text-[9pt] font-normal mt-1 leading-snug">
            {profile.addressRegion || 'Kecamatan Jalancagak, Kabupaten Subang'}
          </div>
        </div>

        <div className="flex items-center justify-end h-[72px]">
          {profile.logoRightDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.logoRightDataUrl}
              alt="Logo Kanan Sekolah"
              referrerPolicy="no-referrer"
              className="max-h-[72px] max-w-[72px] w-auto h-auto object-contain"
            />
          ) : null}
        </div>
      </div>
      {/* Garis tipis kedua membentuk garis ganda tebal-tipis */}
      <div className="border-b border-black -mb-[6px]" />
    </header>
  );

  const renderMateraiBox = () => (
    <div className="inline-flex items-center justify-center border border-dashed border-slate-500 text-[7pt] text-slate-600 px-2 py-1 leading-tight text-center w-[62px] h-[38px] mr-2 shrink-0 select-none">
      <span>
        Materai
        <br />
        Rp10.000
      </span>
    </div>
  );

  const kwitansiBody = (
    <div>
      {/* Header Kwitansi: Kop Surat Lengkap atau Nama Sekolah Saja + Opsional No. Bukti */}
      {kwitansi.headerMode === 'letterhead' ? (
        <div className={isKwitansiCompact ? 'mb-3' : 'mb-5'}>
          {renderLetterhead(isKwitansiCompact)}
          {kwitansi.receiptNumber.trim() && (
            <div className="text-right text-[9.5pt] mt-1 tabular-nums">
              No. Bukti: <span className="font-semibold">{kwitansi.receiptNumber.trim()}</span>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`flex items-start justify-between gap-4 leading-snug ${kwDensity.headerMargin}`}
        >
          <div className="text-[11pt] font-bold uppercase tracking-wide">
            {profile.schoolName || 'SD NEGERI TAMBAKAN I'}
          </div>
          {kwitansi.receiptNumber.trim() && (
            <div className="text-right text-[9.5pt] shrink-0 tabular-nums border border-black/40 px-2.5 py-0.5">
              No. Bukti:{' '}
              <span className="font-bold">{kwitansi.receiptNumber.trim()}</span>
            </div>
          )}
        </div>
      )}

      {/* Judul Kwitansi */}
      <h2
        className={`text-center font-bold uppercase underline underline-offset-4 tracking-wider ${kwDensity.titleText} ${kwDensity.titleMargin}`}
      >
        {kwitansi.title.trim() || 'KWITANSI PENGELUARAN'}
      </h2>

      {/* Rincian Sejajar Titik Dua */}
      <table
        className={`w-full border-collapse leading-relaxed ${kwDensity.bodyText} ${kwDensity.tableMargin}`}
      >
        <tbody>
          {kwitansi.showArkasCode && (
            <tr>
              <td
                className={`${kwDensity.labelWidth} ${kwDensity.cellPad} align-top whitespace-nowrap`}
              >
                Kode Kegiatan ARKAS
              </td>
              <td className={`w-[18px] ${kwDensity.cellPad} align-top text-center`}>
                :
              </td>
              <td className={`${kwDensity.cellPad} align-top`}>{displayArkas}</td>
            </tr>
          )}
          {kwitansi.showAccountCode && (
            <tr>
              <td
                className={`${kwDensity.labelWidth} ${kwDensity.cellPad} align-top whitespace-nowrap`}
              >
                Kode Rekening Belanja
              </td>
              <td className={`w-[18px] ${kwDensity.cellPad} align-top text-center`}>
                :
              </td>
              <td className={`${kwDensity.cellPad} align-top`}>{displayAccount}</td>
            </tr>
          )}
          {kwitansi.showFiscalMeta && (
            <tr>
              <td
                className={`${kwDensity.labelWidth} ${kwDensity.cellPad} align-top whitespace-nowrap`}
              >
                TA / Sumber Dana
              </td>
              <td className={`w-[18px] ${kwDensity.cellPad} align-top text-center`}>
                :
              </td>
              <td className={`${kwDensity.cellPad} align-top`}>
                {[
                  draft.fiscalYear ? `Tahun Anggaran ${draft.fiscalYear}` : '',
                  draft.fundingSource || '',
                  draft.periodStage || '',
                ]
                  .filter(Boolean)
                  .join(' · ') || '-'}
              </td>
            </tr>
          )}
          <tr>
            <td
              className={`${kwDensity.labelWidth} ${kwDensity.cellPad} align-top whitespace-nowrap`}
            >
              Sudah Terima Dari
            </td>
            <td className={`w-[18px] ${kwDensity.cellPad} align-top text-center`}>
              :
            </td>
            <td className={`${kwDensity.cellPad} align-top`}>{receivedFromText}</td>
          </tr>
          <tr>
            <td
              className={`${kwDensity.labelWidth} ${kwDensity.cellPad} align-top whitespace-nowrap`}
            >
              Uang Sejumlah
            </td>
            <td className={`w-[18px] ${kwDensity.cellPad} align-top text-center`}>
              :
            </td>
            <td className={`${kwDensity.cellPad} align-top font-bold italic`}>
              # {terbilangText} #
            </td>
          </tr>
          <tr>
            <td
              className={`${kwDensity.labelWidth} ${kwDensity.cellPad} align-top whitespace-nowrap`}
            >
              Untuk Pembayaran
            </td>
            <td className={`w-[18px] ${kwDensity.cellPad} align-top text-center`}>
              :
            </td>
            <td className={`${kwDensity.cellPad} align-top`}>
              {draft.paymentDescription || '-'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Kotak Nominal + Opsional Rincian Pajak / Bruto */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 ${kwDensity.nominalMargin}`}
      >
        <div
          className={`inline-block border-2 border-black font-bold tabular-nums ${kwDensity.nominalPad}`}
        >
          {formatRupiah(totalNet, true)}
        </div>

        {kwitansi.showTaxBreakdown && (
          <table className="border-collapse text-[8.5pt] leading-tight border border-black/60 min-w-[210px]">
            <tbody>
              <tr>
                <td className="px-2 py-1 border-b border-black/30">Jumlah Bruto</td>
                <td className="px-2 py-1 border-b border-black/30 text-right tabular-nums">
                  {formatRupiah(totalGross, true)}
                </td>
              </tr>
              {hasAdminFee && totalAdminFee > 0 && (
                <tr>
                  <td className="px-2 py-1 border-b border-black/30">Biaya Admin</td>
                  <td className="px-2 py-1 border-b border-black/30 text-right tabular-nums">
                    +{formatRupiah(totalAdminFee, true)}
                  </td>
                </tr>
              )}
              <tr>
                <td className="px-2 py-1 border-b border-black/30">Potongan PPh 21</td>
                <td className="px-2 py-1 border-b border-black/30 text-right tabular-nums">
                  -{formatRupiah(totalPph21, true)}
                </td>
              </tr>
              <tr className="font-bold">
                <td className="px-2 py-1">Jumlah Dibayarkan</td>
                <td className="px-2 py-1 text-right tabular-nums">
                  {formatRupiah(totalNet, true)}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {/* Susunan Tanda Tangan Fleksibel */}
      {kwitansi.signatureLayout === 'three_columns' ? (
        <div
          className={`grid grid-cols-3 gap-4 leading-snug ${kwDensity.sigText} ${kwDensity.sigMargin}`}
        >
          {/* Kolom 1: Kepala Sekolah */}
          <div className="text-left">
            <div>{kwitansi.principalHeading || '\u00A0'}</div>
            <div>Kepala Sekolah</div>
            <SignatureSlot
              role="principal"
              label="Tanda Tangan Kepala Sekolah"
              src={profile.principalSignatureDataUrl}
              config={effectivePrincipalSigConfig}
              heightClass={kwDensity.sigHeight}
              maxWidthPx={135}
              previewScale={previewScale}
              editMode={signatureEditMode}
              isSelected={activeSignatureRole === 'principal'}
              onSelect={() => onSelectSignatureRole?.('principal')}
              onChange={(next) => onUpdateSignatureConfig?.('principal', next)}
            />
            <div className="font-bold underline underline-offset-2 leading-tight">
              {profile.principalName || '-'}
            </div>
            <div className="text-[0.9em]">NIP. {profile.principalNip || '-'}</div>
          </div>

          {/* Kolom 2: Bendahara BOSP */}
          <div className="text-left">
            <div>{kwitansi.treasurerHeading || '\u00A0'}</div>
            <div>Bendahara BOSP</div>
            <SignatureSlot
              role="treasurer"
              label="Tanda Tangan Bendahara BOSP"
              src={profile.treasurerSignatureDataUrl}
              config={effectiveTreasurerSigConfig}
              heightClass={kwDensity.sigHeight}
              maxWidthPx={135}
              previewScale={previewScale}
              editMode={signatureEditMode}
              isSelected={activeSignatureRole === 'treasurer'}
              onSelect={() => onSelectSignatureRole?.('treasurer')}
              onChange={(next) => onUpdateSignatureConfig?.('treasurer', next)}
            />
            <div className="font-bold underline underline-offset-2 leading-tight">
              {profile.treasurerName || '-'}
            </div>
            <div className="text-[0.9em]">NIP. {profile.treasurerNip || '-'}</div>
          </div>

          {/* Kolom 3: Penerima */}
          <div className="text-left">
            <div>{draft.placeAndDate || '-'}</div>
            <div>{kwitansi.recipientHeading || 'Yang Menerima,'}</div>
            <div
              className={`${kwDensity.sigHeight} flex items-end justify-start py-0.5`}
            >
              {kwitansi.showMateraiBox && renderMateraiBox()}
            </div>
            <div className="font-bold underline underline-offset-2 leading-tight">
              {recipientDisplayName}
            </div>
            {recipientDisplayNip && recipientDisplayNip !== '-' && (
              <div className="text-[0.9em]">NIP/NUPTK. {recipientDisplayNip}</div>
            )}
          </div>
        </div>
      ) : kwitansi.signatureLayout === 'kepsek_penerima' ? (
        <div
          className={`grid grid-cols-2 gap-10 leading-snug ${kwDensity.sigText} ${kwDensity.sigMargin}`}
        >
          <div className="text-left pl-2">
            <div>{kwitansi.principalHeading || '\u00A0'}</div>
            <div>Kepala Sekolah</div>
            <SignatureSlot
              role="principal"
              label="Tanda Tangan Kepala Sekolah"
              src={profile.principalSignatureDataUrl}
              config={effectivePrincipalSigConfig}
              heightClass={kwDensity.sigHeight}
              maxWidthPx={kwDensity.sigMaxWidth}
              previewScale={previewScale}
              editMode={signatureEditMode}
              isSelected={activeSignatureRole === 'principal'}
              onSelect={() => onSelectSignatureRole?.('principal')}
              onChange={(next) => onUpdateSignatureConfig?.('principal', next)}
            />
            <div className="font-bold underline underline-offset-2">
              {profile.principalName || '-'}
            </div>
            <div>NIP. {profile.principalNip || '-'}</div>
          </div>

          <div className="text-left pl-10">
            <div>{draft.placeAndDate || '-'}</div>
            <div>{kwitansi.recipientHeading || 'Yang Menerima,'}</div>
            <div
              className={`${kwDensity.sigHeight} flex items-end justify-start py-0.5`}
            >
              {kwitansi.showMateraiBox && renderMateraiBox()}
            </div>
            <div className="font-bold underline underline-offset-2">
              {recipientDisplayName}
            </div>
            {recipientDisplayNip && recipientDisplayNip !== '-' && (
              <div>NIP/NUPTK. {recipientDisplayNip}</div>
            )}
          </div>
        </div>
      ) : (
        <div
          className={`grid grid-cols-2 gap-10 leading-snug ${kwDensity.sigText} ${kwDensity.sigMargin}`}
        >
          {/* Kolom Kiri: Mengetahui, Kepala Sekolah */}
          <div className="text-left pl-2">
            <div>{kwitansi.principalHeading || '\u00A0'}</div>
            <div>Kepala Sekolah</div>
            <SignatureSlot
              role="principal"
              label="Tanda Tangan Kepala Sekolah"
              src={profile.principalSignatureDataUrl}
              config={effectivePrincipalSigConfig}
              heightClass={kwDensity.sigHeight}
              maxWidthPx={kwDensity.sigMaxWidth}
              previewScale={previewScale}
              editMode={signatureEditMode}
              isSelected={activeSignatureRole === 'principal'}
              onSelect={() => onSelectSignatureRole?.('principal')}
              onChange={(next) => onUpdateSignatureConfig?.('principal', next)}
            />
            <div className="font-bold underline underline-offset-2">
              {profile.principalName || '-'}
            </div>
            <div>NIP. {profile.principalNip || '-'}</div>
          </div>

          {/* Kolom Kanan: Tempat & Tanggal, Bendahara BOSP */}
          <div className="text-left pl-10">
            <div>{draft.placeAndDate || '-'}</div>
            <div>
              {kwitansi.treasurerHeading.trim()
                ? `${kwitansi.treasurerHeading.trim()} Bendahara BOSP`
                : 'Bendahara BOSP'}
            </div>
            <div className="flex items-end">
              {kwitansi.showMateraiBox && (
                <div className="pb-1">{renderMateraiBox()}</div>
              )}
              <div className="flex-1 min-w-0">
                <SignatureSlot
                  role="treasurer"
                  label="Tanda Tangan Bendahara BOSP"
                  src={profile.treasurerSignatureDataUrl}
                  config={effectiveTreasurerSigConfig}
                  heightClass={kwDensity.sigHeight}
                  maxWidthPx={kwDensity.sigMaxWidth}
                  previewScale={previewScale}
                  editMode={signatureEditMode}
                  isSelected={activeSignatureRole === 'treasurer'}
                  onSelect={() => onSelectSignatureRole?.('treasurer')}
                  onChange={(next) => onUpdateSignatureConfig?.('treasurer', next)}
                />
              </div>
            </div>
            <div className="font-bold underline underline-offset-2">
              {profile.treasurerName || '-'}
            </div>
            <div>NIP. {profile.treasurerNip || '-'}</div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      className="print-only-container flex flex-col items-center gap-6 print:block print:gap-0"
      style={
        previewScale !== 1
          ? ({ zoom: previewScale } as React.CSSProperties)
          : undefined
      }
    >
      {/* DOKUMEN 1: KWITANSI PENGELUARAN (HALAMAN 1) */}
      <article
        aria-label="Dokumen 1: Kwitansi Pengeluaran"
        className={`a4-sheet ${paperClass} ${
          isKwitansiCompact ? 'kwitansi-compact' : ''
        } ${
          printScope === 'both' ||
          (printScope === 'kwitansi' && shouldRenderAttachments)
            ? 'print-page-break'
            : ''
        } ${
          printScope === 'lampiran' ? 'no-print' : ''
        } flex flex-col justify-between text-black ${fontClass}`}
      >
        {isKwitansiFramed ? (
          <div className="border-2 border-black p-[3px]">
            <div className="border border-black p-6 sm:p-7">{kwitansiBody}</div>
          </div>
        ) : isKwitansiCompact ? (
          <div className="border border-black/80 px-6 py-5">{kwitansiBody}</div>
        ) : (
          kwitansiBody
        )}

        {kwitansi.showCutLine && (
          <div className="mt-6 flex items-center gap-2 text-[8pt] text-slate-500">
            <Scissors className="w-3.5 h-3.5 shrink-0" />
            <div className="flex-1 border-t border-dashed border-slate-500" />
            <span className="italic shrink-0">Potong di sini</span>
          </div>
        )}
      </article>

      {/* DOKUMEN 2: LAMPIRAN DAFTAR PENERIMA (HALAMAN 2 - PAGE BREAK) */}
      <article
        aria-label="Dokumen 2: Lampiran Daftar Penerima"
        className={`a4-sheet ${paperClass} ${
          shouldRenderAttachments ? 'print-page-break' : ''
        } ${
          printScope === 'kwitansi' ? 'no-print' : ''
        } flex flex-col justify-between text-black ${fontClass}`}
      >
        <div>
          {/* Kop Surat 3 Baris + Alamat + 2 Logo dengan Garis Bawah Ganda Tebal-Tipis */}
          {renderLetterhead(false)}

          {/* Judul Lampiran */}
          <h2 className="text-center text-[11pt] font-bold uppercase leading-snug mt-4 mb-4">
            {draft.attachmentTitle ||
              draft.paymentDescription ||
              'DAFTAR PENERIMAAN HONORARIUM KEGIATAN'}
          </h2>

          {/* Metadata Rata Kiri */}
          <table className="w-full border-collapse text-[9.5pt] leading-snug mb-3">
            <tbody>
              <tr>
                <td className="w-[125px] py-0.5 align-top">Bulan/Tahap</td>
                <td className="w-[14px] py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{draft.periodStage || '-'}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Kode/Kegiatan</td>
                <td className="py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{displayArkas}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Kode Rekening</td>
                <td className="py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{displayAccount}</td>
              </tr>
              <tr>
                <td className="py-0.5 align-top">Sumber Dana</td>
                <td className="py-0.5 align-top text-center">:</td>
                <td className="py-0.5 align-top">{draft.fundingSource || '-'}</td>
              </tr>
            </tbody>
          </table>

          {/* Tabel Formal Bergaris Hitam Penuh */}
          <table className="w-full border-collapse border border-black text-[8.5pt] leading-tight">
            <thead>
              <tr className="bg-white">
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[28px]">
                  No.
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold min-w-[115px]">
                  Nama Guru &amp; NIP/NUPTK
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold min-w-[85px]">
                  Tgl Pelaksanaan
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold min-w-[95px]">
                  Jenis Kegiatan
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[68px]">
                  Volume
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[64px]">
                  Honor Satuan (Rp)
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[68px]">
                  Jumlah Bruto (Rp)
                </th>
                {hasAdminFee && (
                  <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[60px]">
                    Biaya Admin (Rp)
                  </th>
                )}
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[68px]">
                  Jumlah Diterima (Rp)
                </th>
                <th className="border border-black px-1.5 py-1.5 text-center font-bold w-[115px]">
                  No. Rekening &amp; Tanda Tangan
                </th>
              </tr>
            </thead>
            <tbody>
              {computedItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={hasAdminFee ? 10 : 9}
                    className="border border-black px-3 py-6 text-center italic"
                  >
                    Belum ada baris penerima transaksi yang ditambahkan.
                  </td>
                </tr>
              ) : (
                computedItems.map((item, idx) => {
                  const rowNum = idx + 1;
                  const isOdd = rowNum % 2 === 1;
                  return (
                    <tr key={item.id}>
                      <td className="border border-black px-1.5 py-2 text-center align-top tabular-nums">
                        {rowNum}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-left align-top">
                        <div className="font-semibold">
                          {item.recipientName || '-'}
                        </div>
                        <div className="text-[7.5pt]">
                          NIP/NUPTK: {item.recipientNip || '-'}
                        </div>
                      </td>
                      <td className="border border-black px-1.5 py-2 text-left align-top">
                        {item.executionDates || '-'}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-left align-top">
                        {item.activityType || draft.accountName || '-'}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-center align-top">
                        {item.volumeUnit || '-'}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-right align-top tabular-nums">
                        {formatRupiah(item.unitHonor, false)}
                      </td>
                      <td className="border border-black px-1.5 py-2 text-right align-top tabular-nums">
                        {formatRupiah(item.grossAmount, false)}
                      </td>
                      {hasAdminFee && (
                        <td className="border border-black px-1.5 py-2 text-right align-top tabular-nums">
                          {formatRupiah(item.adminFee, false)}
                        </td>
                      )}
                      <td className="border border-black px-1.5 py-2 text-right align-top font-semibold tabular-nums">
                        {formatRupiah(item.netAmount, false)}
                      </td>
                      <td className="border border-black px-1.5 py-2 align-top">
                        <div className="text-[7pt] mb-1">
                          Rek: {item.recipientBank || '-'}
                        </div>
                        {(() => {
                          const recipientSigUrl = resolveRecipientSignature(item);
                          if (recipientSigUrl) {
                            return (
                              <div
                                className={`flex items-end gap-1 pt-0.5 min-h-[34px] ${
                                  isOdd ? 'justify-start' : 'justify-end'
                                }`}
                              >
                                <span className="text-[8pt] tabular-nums shrink-0 leading-none pb-0.5">
                                  {rowNum}.
                                </span>
                                <img
                                  src={recipientSigUrl}
                                  alt={`Tanda tangan ${item.recipientName || 'Penerima'}`}
                                  className="max-h-[36px] max-w-[82px] w-auto h-auto object-contain mix-blend-multiply"
                                />
                              </div>
                            );
                          }
                          return (
                            <div
                              className={`text-[8.5pt] tabular-nums pt-2 ${
                                isOdd ? 'text-left' : 'text-right'
                              }`}
                            >
                              {rowNum}. ............
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })
              )}

              {/* Baris JUMLAH TOTAL */}
              <tr>
                <td
                  colSpan={6}
                  className="border border-black px-2 py-1.5 text-center font-bold uppercase"
                >
                  JUMLAH TOTAL
                </td>
                <td className="border border-black px-1.5 py-1.5 text-right font-bold tabular-nums">
                  {formatRupiah(totalGross, false)}
                </td>
                {hasAdminFee && (
                  <td className="border border-black px-1.5 py-1.5 text-right font-bold tabular-nums">
                    {formatRupiah(totalAdminFee, false)}
                  </td>
                )}
                <td className="border border-black px-1.5 py-1.5 text-right font-bold tabular-nums">
                  {formatRupiah(totalNet, false)}
                </td>
                <td className="border border-black px-1.5 py-1.5" />
              </tr>
            </tbody>
          </table>

          {/* Baris Terbilang */}
          <div className="mt-2.5 text-[9.5pt]">
            <span>Terbilang: </span>
            <span className="font-bold italic">{terbilangText}</span>
          </div>

          {/* Susunan Tanda Tangan (Kepala Sekolah Kiri, Bendahara Kanan) */}
          <div
            className={`grid grid-cols-2 gap-10 text-[9.5pt] leading-snug ${
              paperSize === 'f4' ? 'mt-10' : 'mt-8'
            }`}
          >
            {/* Kolom Kiri: Mengetahui, Kepala Sekolah */}
            <div className="text-left pl-2">
              <div>Mengetahui,</div>
              <div>Kepala Sekolah</div>
              <SignatureSlot
                role="principal"
                label="Tanda Tangan Kepala Sekolah"
                src={profile.principalSignatureDataUrl}
                config={effectivePrincipalSigConfig}
                heightClass={paperSize === 'f4' ? 'h-20' : 'h-16'}
                maxWidthPx={165}
                previewScale={previewScale}
                editMode={signatureEditMode}
                isSelected={activeSignatureRole === 'principal'}
                onSelect={() => onSelectSignatureRole?.('principal')}
                onChange={(next) => onUpdateSignatureConfig?.('principal', next)}
              />
              <div className="font-bold underline underline-offset-2">
                {profile.principalName || '-'}
              </div>
              <div>NIP. {profile.principalNip || '-'}</div>
            </div>

            {/* Kolom Kanan: Tempat & Tanggal, Bendahara BOSP */}
            <div className="text-left pl-10">
              <div>{draft.placeAndDate || '-'}</div>
              <div>Bendahara BOSP</div>
              <SignatureSlot
                role="treasurer"
                label="Tanda Tangan Bendahara BOSP"
                src={profile.treasurerSignatureDataUrl}
                config={effectiveTreasurerSigConfig}
                heightClass={paperSize === 'f4' ? 'h-20' : 'h-16'}
                maxWidthPx={165}
                previewScale={previewScale}
                editMode={signatureEditMode}
                isSelected={activeSignatureRole === 'treasurer'}
                onSelect={() => onSelectSignatureRole?.('treasurer')}
                onChange={(next) => onUpdateSignatureConfig?.('treasurer', next)}
              />
              <div className="font-bold underline underline-offset-2">
                {profile.treasurerName || '-'}
              </div>
              <div>NIP. {profile.treasurerNip || '-'}</div>
            </div>
          </div>
        </div>
      </article>

      {/* DOKUMEN 3+: LAMPIRAN BUKTI PENDUKUNG (GAMBAR) */}
      {shouldRenderAttachments &&
        imageAttachments.map((att, idx) => {
          const isLast = idx === imageAttachments.length - 1;
          return (
            <article
              key={att.id}
              aria-label={`Lampiran Bukti ${idx + 1}: ${att.caption || att.fileName}`}
              className={`a4-sheet ${paperClass} ${
                !isLast ? 'print-page-break' : ''
              } flex flex-col justify-between text-black ${fontClass}`}
            >
              <div>
                <div className="border-b-2 border-black pb-2 mb-4 flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[9pt] font-bold uppercase tracking-wide">
                      {profile.schoolName || 'SD NEGERI TAMBAKAN I'}
                    </div>
                    <h2 className="text-[12pt] font-bold uppercase mt-0.5 leading-snug">
                      {att.caption || 'LAMPIRAN BUKTI PENDUKUNG'}
                    </h2>
                  </div>
                  <div className="text-right text-[8.5pt] shrink-0 tabular-nums">
                    <div>
                      Lampiran {idx + 1} / {imageAttachments.length}
                    </div>
                    <div>{draft.periodStage || '-'}</div>
                  </div>
                </div>

                <div className="text-[9pt] mb-4 leading-snug">
                  <div>
                    <span className="font-semibold">Kegiatan:</span> {displayArkas}
                  </div>
                  <div>
                    <span className="font-semibold">Uraian:</span>{' '}
                    {draft.paymentDescription || '-'}
                  </div>
                </div>

                <div className="border border-slate-300 p-2 flex items-center justify-center bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={att.dataUrl}
                    alt={att.caption || att.fileName}
                    referrerPolicy="no-referrer"
                    className={`w-full h-auto object-contain mx-auto ${
                      paperSize === 'f4' ? 'max-h-[245mm]' : 'max-h-[212mm]'
                    }`}
                  />
                </div>
              </div>

              <div className="pt-3 mt-4 border-t border-slate-300 text-[8pt] text-slate-600 flex items-center justify-between gap-4">
                <span className="truncate">{att.fileName}</span>
                <span className="shrink-0">{draft.placeAndDate || '-'}</span>
              </div>
            </article>
          );
        })}
    </div>
  );
}
