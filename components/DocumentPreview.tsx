'use client';

import React from 'react';
import {
  DEFAULT_LETTERHEAD_SIZES,
  combineAccountCode,
  combineArkasCode,
  computeLineItem,
  formatRupiah,
  getLetterheadPrintClass,
  isUtilityAdminFeeActivity,
  terbilangIndonesia,
} from '@/lib/formatters';
import {
  PrintPaperSize,
  PrintScope,
  SchoolProfile,
  SpjReportDraft,
} from '@/lib/types';

interface DocumentPreviewProps {
  profile: SchoolProfile;
  draft: SpjReportDraft;
  previewScale?: number;
  printScope?: PrintScope;
  paperSize?: PrintPaperSize;
}

export default function DocumentPreview({
  profile,
  draft,
  previewScale = 1,
  printScope = 'both',
  paperSize = 'a4',
}: DocumentPreviewProps) {
  const hasAdminFee =
    isUtilityAdminFeeActivity(draft) ||
    draft.items.some((item) => (Number(item.adminFee) || 0) > 0);
  const computedItems = draft.items.map((item) =>
    computeLineItem(item, hasAdminFee)
  );
  const totalGross = computedItems.reduce((sum, item) => sum + item.grossAmount, 0);
  const totalAdminFee = computedItems.reduce((sum, item) => sum + item.adminFee, 0);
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

  const paperClass = paperSize === 'f4' ? 'paper-f4' : '';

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
          printScope === 'both' ? 'print-page-break' : ''
        } ${
          printScope === 'lampiran' ? 'no-print' : ''
        } flex flex-col justify-between text-black ${fontClass}`}
      >
        <div>
          {/* Pojok Kiri Atas: Tanpa Kop Surat 3 Baris & Tanpa Logo (Hanya Nama Sekolah) */}
          <div className="text-left leading-snug mb-8">
            <div className="text-[11pt] font-bold uppercase tracking-wide">
              {profile.schoolName || 'SD NEGERI TAMBAKAN I'}
            </div>
          </div>

          {/* Judul Kwitansi */}
          <h2 className="text-center text-[15pt] font-bold uppercase underline underline-offset-4 tracking-wider mb-8">
            KWITANSI PENGELUARAN
          </h2>

          {/* Rincian Sejajar Titik Dua */}
          <table className="w-full border-collapse text-[11pt] leading-relaxed mb-8">
            <tbody>
              <tr>
                <td className="w-[185px] py-1.5 align-top whitespace-nowrap">
                  Kode Kegiatan ARKAS
                </td>
                <td className="w-[18px] py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">{displayArkas}</td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">
                  Kode Rekening Belanja
                </td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">{displayAccount}</td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">
                  Sudah Terima Dari
                </td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">
                  Bendahara BOSP {profile.schoolName || 'SD NEGERI TAMBAKAN I'}
                </td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">Uang Sejumlah</td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top font-bold italic">
                  # {terbilangText} #
                </td>
              </tr>
              <tr>
                <td className="py-1.5 align-top whitespace-nowrap">
                  Untuk Pembayaran
                </td>
                <td className="py-1.5 align-top text-center">:</td>
                <td className="py-1.5 align-top">
                  {draft.paymentDescription || '-'}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Kotak Nominal Berbingkai Hitam Tegas */}
          <div className="mb-12">
            <div className="inline-block border-2 border-black px-6 py-2 text-[13pt] font-bold tabular-nums">
              {formatRupiah(totalNet, true)}
            </div>
          </div>

          {/* Susunan Tanda Tangan (Kepala Sekolah Kiri, Bendahara Kanan) */}
          <div
            className={`grid grid-cols-2 gap-10 text-[11pt] leading-snug ${
              paperSize === 'f4' ? 'mt-8' : 'mt-4'
            }`}
          >
            {/* Kolom Kiri: Mengetahui, Kepala Sekolah */}
            <div className="text-left pl-2">
              <div>Mengetahui,</div>
              <div>Kepala Sekolah</div>
              <div className={paperSize === 'f4' ? 'h-24' : 'h-20'} />
              <div className="font-bold underline underline-offset-2">
                {profile.principalName || '-'}
              </div>
              <div>NIP. {profile.principalNip || '-'}</div>
            </div>

            {/* Kolom Kanan: Tempat & Tanggal, Bendahara BOSP */}
            <div className="text-left pl-10">
              <div>{draft.placeAndDate || '-'}</div>
              <div>Bendahara BOSP</div>
              <div className={paperSize === 'f4' ? 'h-24' : 'h-20'} />
              <div className="font-bold underline underline-offset-2">
                {profile.treasurerName || '-'}
              </div>
              <div>NIP. {profile.treasurerNip || '-'}</div>
            </div>
          </div>
        </div>
      </article>

      {/* DOKUMEN 2: LAMPIRAN DAFTAR PENERIMA (HALAMAN 2 - PAGE BREAK) */}
      <article
        aria-label="Dokumen 2: Lampiran Daftar Penerima"
        className={`a4-sheet ${paperClass} ${
          printScope === 'kwitansi' ? 'no-print' : ''
        } flex flex-col justify-between text-black ${fontClass}`}
      >
        <div>
          {/* Kop Surat 3 Baris + Alamat + 2 Logo dengan Garis Bawah Ganda Tebal-Tipis */}
          <header className="pb-2 mb-4 border-b-[3px] border-black relative">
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
                        <div className="text-[7pt] mb-2">
                          Rek: {item.recipientBank || '-'}
                        </div>
                        <div
                          className={`text-[8.5pt] tabular-nums pt-1 ${
                            isOdd ? 'text-left' : 'text-right'
                          }`}
                        >
                          {rowNum}. ............
                        </div>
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
              <div className={paperSize === 'f4' ? 'h-20' : 'h-16'} />
              <div className="font-bold underline underline-offset-2">
                {profile.principalName || '-'}
              </div>
              <div>NIP. {profile.principalNip || '-'}</div>
            </div>

            {/* Kolom Kanan: Tempat & Tanggal, Bendahara BOSP */}
            <div className="text-left pl-10">
              <div>{draft.placeAndDate || '-'}</div>
              <div>Bendahara BOSP</div>
              <div className={paperSize === 'f4' ? 'h-20' : 'h-16'} />
              <div className="font-bold underline underline-offset-2">
                {profile.treasurerName || '-'}
              </div>
              <div>NIP. {profile.treasurerNip || '-'}</div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
