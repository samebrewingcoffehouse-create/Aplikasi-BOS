'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { MotionConfig, motion } from 'motion/react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Cloud,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_RECIPIENTS,
  DEFAULT_SCHOOL_PROFILE,
  createInitialReportDraft,
} from '@/lib/default-data';
import { auth } from '@/lib/firebase';
import {
  deleteActivityCloud,
  deleteArchiveCloud,
  deleteRecipientCloud,
  ensureUserAccountRecord,
  listArchiveAttachmentsCloud,
  listUserAccountsCloud,
  loadSharedSchoolData,
  saveArchiveCloud,
  saveSchoolProfileCloud,
  syncArchiveAttachmentsCloud,
  upsertActivityCloud,
  upsertRecipientCloud,
} from '@/lib/firestore-service';
import {
  computeLineItem,
  findMatchingSameMonthArchive,
  isUtilityAdminFeeActivity,
  splitAccountCode,
  terbilangIndonesia,
} from '@/lib/formatters';
import {
  ActiveTab,
  ArchivedSpjReport,
  MasterActivity,
  MasterRecipient,
  PrintPaperSize,
  ReportAttachment,
  ReportLineItem,
  SaveArchiveMode,
  SchoolProfile,
  SpjReportDraft,
  UserAccount,
} from '@/lib/types';
import AccountStatusGate from './AccountStatusGate';
import DocumentPreview from './DocumentPreview';
import ErrorBoundary from './ErrorBoundary';
import LoginPage from './LoginPage';
import TabDashboard from './TabDashboard';
import Tab1ReportBuilder from './Tab1ReportBuilder';
import Tab2MasterActivities from './Tab2MasterActivities';
import Tab3MasterRecipients from './Tab3MasterRecipients';
import Tab4SchoolProfile from './Tab4SchoolProfile';
import Tab5UserManagement from './Tab5UserManagement';

function WorkspaceInner() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('report');

  // Auth & RBAC State
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(false);
  const [authRefreshTick, setAuthRefreshTick] = useState(0);

  // Shared School State
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile>(
    DEFAULT_SCHOOL_PROFILE
  );
  const [activities, setActivities] =
    useState<MasterActivity[]>(DEFAULT_ACTIVITIES);
  const [recipients, setRecipients] =
    useState<MasterRecipient[]>(DEFAULT_RECIPIENTS);
  const [archives, setArchives] = useState<ArchivedSpjReport[]>([]);
  const [managedUsers, setManagedUsers] = useState<UserAccount[]>([]);
  const [draft, setDraft] = useState<SpjReportDraft>(() =>
    createInitialReportDraft(DEFAULT_ACTIVITIES, DEFAULT_RECIPIENTS)
  );
  const [attachments, setAttachments] = useState<ReportAttachment[]>([]);
  const [isLoadingAttachments, setIsLoadingAttachments] = useState(false);

  const [isSavingArchive, setIsSavingArchive] = useState(false);
  const [paperSize, setPaperSize] = useState<PrintPaperSize>('a4');
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    const styleId = 'bosp-dynamic-page-size';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent =
      paperSize === 'f4'
        ? '@media print { @page { size: 215mm 330mm; margin: 0; } }'
        : '@media print { @page { size: 210mm 297mm; margin: 0; } }';

    return () => {
      styleEl?.remove();
    };
  }, [paperSize]);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Subscribe to Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Hydrate User Account RBAC + Shared School Data once verified & approved
  const uid = currentUser?.uid ?? null;
  const emailVerified = currentUser?.emailVerified ?? false;

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    async function hydrateSession() {
      if (!uid || !currentUser) {
        if (!cancelled) {
          setUserAccount(null);
          setManagedUsers([]);
          setIsWorkspaceLoading(false);
        }
        return;
      }

      if (!emailVerified) {
        if (!cancelled) {
          setUserAccount(null);
          setIsWorkspaceLoading(false);
        }
        return;
      }

      setIsWorkspaceLoading(true);
      try {
        const account = await ensureUserAccountRecord(currentUser);
        if (cancelled) return;
        setUserAccount(account);

        if (account.status !== 'active') {
          setIsWorkspaceLoading(false);
          return;
        }

        const [sharedData, usersList] = await Promise.all([
          loadSharedSchoolData(uid),
          account.role === 'admin'
            ? listUserAccountsCloud()
            : Promise.resolve([] as UserAccount[]),
        ]);

        if (cancelled) return;
        setSchoolProfile(sharedData.schoolProfile);
        setActivities(sharedData.activities);
        setRecipients(sharedData.recipients);
        setArchives(sharedData.archives);
        setManagedUsers(usersList);
        setDraft(
          createInitialReportDraft(sharedData.activities, sharedData.recipients)
        );
      } catch (err) {
        if (!cancelled) {
          showToast(
            'error',
            err instanceof Error
              ? `Gagal memuat data dari Cloud: ${err.message}`
              : 'Gagal memuat data dari Firebase Firestore.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsWorkspaceLoading(false);
        }
      }
    }

    hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, emailVerified, currentUser, authRefreshTick, showToast]);

  const handleRefreshAuthAndStatus = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setCurrentUser(auth.currentUser);
    }
    setAuthRefreshTick((t) => t + 1);
  };

  const handleRefreshManagedUsers = async () => {
    if (userAccount?.role !== 'admin') return;
    const list = await listUserAccountsCloud();
    setManagedUsers(list);
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveTab('report');
      setUserAccount(null);
      setManagedUsers([]);
      setAttachments([]);
      showToast('success', 'Anda telah logout dari portal.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal melakukan logout.'
      );
    }
  };

  const syncDraftWithActivities = (
    currentDraft: SpjReportDraft,
    previousList: MasterActivity[],
    nextList: MasterActivity[]
  ): SpjReportDraft => {
    const prevAct = previousList.find((a) => a.id === currentDraft.activityId);
    const exactMatch = nextList.find((a) => a.id === currentDraft.activityId);
    const codeMatch =
      !exactMatch && currentDraft.activityCode
        ? nextList.find(
            (a) =>
              a.activityCode.trim().toLowerCase() ===
              currentDraft.activityCode.trim().toLowerCase()
          )
        : undefined;
    const targetAct = exactMatch ?? codeMatch ?? (nextList.length > 0 ? nextList[0] : undefined);

    if (!targetAct) return currentDraft;

    // If user simply added/deleted a different activity and the currently selected activity is unchanged, preserve draft
    if (
      exactMatch &&
      prevAct &&
      prevAct.activityCode === exactMatch.activityCode &&
      prevAct.activityName === exactMatch.activityName &&
      prevAct.arkasCode === exactMatch.arkasCode &&
      prevAct.accountNumber === exactMatch.accountNumber &&
      prevAct.accountName === exactMatch.accountName &&
      prevAct.accountCode === exactMatch.accountCode &&
      prevAct.paymentDescription === exactMatch.paymentDescription
    ) {
      return currentDraft;
    }

    // If draft's activity wasn't in previousList (e.g. custom manual draft) and previousList wasn't empty, keep draft
    const wasSelectedPresentInPrev = Boolean(prevAct);
    const selectedWasRemoved = wasSelectedPresentInPrev && !exactMatch;
    if (!selectedWasRemoved && !exactMatch && !codeMatch && nextList.length > 0 && previousList.length > 0) {
      return currentDraft;
    }

    const oldAccountName =
      prevAct?.accountName ||
      currentDraft.accountName ||
      splitAccountCode(currentDraft.accountCode).accountName;
    const newAccountName =
      targetAct.accountName || splitAccountCode(targetAct.accountCode).accountName;

    const nextIsUtility = isUtilityAdminFeeActivity(targetAct);
    const oldPaymentDescription =
      prevAct?.paymentDescription ?? currentDraft.paymentDescription;
    const shouldSyncTitle =
      !currentDraft.attachmentTitle.trim() ||
      currentDraft.attachmentTitle === oldPaymentDescription ||
      currentDraft.attachmentTitle === currentDraft.paymentDescription;

    return {
      ...currentDraft,
      activityId: targetAct.id,
      activityCode: targetAct.activityCode,
      activityName: targetAct.activityName,
      arkasCode: targetAct.arkasCode,
      accountNumber: targetAct.accountNumber,
      accountName: targetAct.accountName,
      accountCode: targetAct.accountCode,
      paymentDescription: targetAct.paymentDescription,
      attachmentTitle: shouldSyncTitle
        ? targetAct.paymentDescription
        : currentDraft.attachmentTitle,
      items: currentDraft.items.map((item) => ({
        ...item,
        activityType:
          !item.activityType || item.activityType === oldAccountName
            ? newAccountName
            : item.activityType,
        adminFee: nextIsUtility ? Math.max(0, Number(item.adminFee) || 0) : 0,
      })),
    };
  };

  const syncDraftWithRecipients = (
    currentDraft: SpjReportDraft,
    previousList: MasterRecipient[],
    nextList: MasterRecipient[]
  ): SpjReportDraft => {
    const prevMap = new Map(previousList.map((r) => [r.id, r]));
    const nextMap = new Map(nextList.map((r) => [r.id, r]));
    const nextByName = new Map(
      nextList.map((r) => [r.fullName.trim().toLowerCase(), r])
    );

    const updatedItems: ReportLineItem[] = [];

    for (const item of currentDraft.items) {
      if (item.recipientId && nextMap.has(item.recipientId)) {
        const rec = nextMap.get(item.recipientId)!;
        updatedItems.push({
          ...item,
          recipientName: rec.fullName,
          recipientNip: rec.nipOrNuptk,
          recipientRoleStatus: rec.roleStatus,
          recipientBank: rec.bankAccount,
        });
      } else if (item.recipientId && !nextMap.has(item.recipientId)) {
        const relinked = nextByName.get(item.recipientName.trim().toLowerCase());
        if (relinked) {
          updatedItems.push({
            ...item,
            recipientId: relinked.id,
            recipientName: relinked.fullName,
            recipientNip: relinked.nipOrNuptk,
            recipientRoleStatus: relinked.roleStatus,
            recipientBank: relinked.bankAccount,
          });
        } else if (
          prevMap.has(item.recipientId) &&
          nextList.length > 0 &&
          currentDraft.items.length === 1
        ) {
          const fallbackRec = nextList[0];
          updatedItems.push({
            ...item,
            recipientId: fallbackRec.id,
            recipientName: fallbackRec.fullName,
            recipientNip: fallbackRec.nipOrNuptk,
            recipientRoleStatus: fallbackRec.roleStatus,
            recipientBank: fallbackRec.bankAccount,
          });
        } else if (!prevMap.has(item.recipientId)) {
          updatedItems.push(item);
        }
      } else if (!item.recipientId && !item.recipientName && nextList.length > 0) {
        const fallbackRec = nextList[0];
        updatedItems.push({
          ...item,
          recipientId: fallbackRec.id,
          recipientName: fallbackRec.fullName,
          recipientNip: fallbackRec.nipOrNuptk,
          recipientRoleStatus: fallbackRec.roleStatus,
          recipientBank: fallbackRec.bankAccount,
        });
      } else {
        updatedItems.push(item);
      }
    }

    if (
      updatedItems.length === 0 &&
      currentDraft.items.length > 0 &&
      nextList.length > 0
    ) {
      const fallbackRec = nextList[0];
      const baseItem = currentDraft.items[0];
      updatedItems.push({
        ...baseItem,
        recipientId: fallbackRec.id,
        recipientName: fallbackRec.fullName,
        recipientNip: fallbackRec.nipOrNuptk,
        recipientRoleStatus: fallbackRec.roleStatus,
        recipientBank: fallbackRec.bankAccount,
      });
    }

    return {
      ...currentDraft,
      items: updatedItems,
    };
  };

  // Automatic Firestore CRUD Handlers (Shared School Collections)
  const handleSaveActivities = async (next: MasterActivity[]) => {
    if (!uid) return;
    const previous = activities;
    const previousDraft = draft;
    const prevMap = new Map(previous.map((a) => [a.id, a]));
    const nextMap = new Map(next.map((a) => [a.id, a]));

    setActivities(next);
    setDraft((curr) => syncDraftWithActivities(curr, previous, next));

    try {
      const ops: Promise<void>[] = [];
      for (const item of next) {
        const prev = prevMap.get(item.id);
        if (!prev) {
          ops.push(upsertActivityCloud(uid, item, true));
        } else if (
          prev.activityCode !== item.activityCode ||
          prev.activityName !== item.activityName ||
          prev.arkasCode !== item.arkasCode ||
          prev.accountNumber !== item.accountNumber ||
          prev.accountName !== item.accountName ||
          prev.accountCode !== item.accountCode ||
          prev.paymentDescription !== item.paymentDescription
        ) {
          ops.push(upsertActivityCloud(uid, item, false));
        }
      }
      for (const prev of previous) {
        if (!nextMap.has(prev.id)) {
          ops.push(deleteActivityCloud(prev.id));
        }
      }
      await Promise.all(ops);
      showToast('success', 'Master Kegiatan otomatis tersimpan ke Firebase.');
    } catch (err) {
      setActivities(previous);
      setDraft(previousDraft);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan ke Firebase.'
      );
      throw err;
    }
  };

  const handleSaveRecipients = async (next: MasterRecipient[]) => {
    if (!uid) return;
    const previous = recipients;
    const previousDraft = draft;
    const prevMap = new Map(previous.map((r) => [r.id, r]));
    const nextMap = new Map(next.map((r) => [r.id, r]));

    setRecipients(next);
    setDraft((curr) => syncDraftWithRecipients(curr, previous, next));

    try {
      const ops: Promise<void>[] = [];
      for (const item of next) {
        const prev = prevMap.get(item.id);
        if (!prev) {
          ops.push(upsertRecipientCloud(uid, item, true));
        } else if (
          prev.fullName !== item.fullName ||
          prev.roleStatus !== item.roleStatus ||
          prev.nipOrNuptk !== item.nipOrNuptk ||
          prev.bankAccount !== item.bankAccount
        ) {
          ops.push(upsertRecipientCloud(uid, item, false));
        }
      }
      for (const prev of previous) {
        if (!nextMap.has(prev.id)) {
          ops.push(deleteRecipientCloud(prev.id));
        }
      }
      await Promise.all(ops);
      showToast('success', 'Master Penerima otomatis tersimpan ke Firebase.');
    } catch (err) {
      setRecipients(previous);
      setDraft(previousDraft);
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan ke Firebase.'
      );
      throw err;
    }
  };

  const handleSaveProfile = async (next: SchoolProfile) => {
    if (!uid) return;
    const withTime: SchoolProfile = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    setSchoolProfile(withTime);

    try {
      await saveSchoolProfileCloud(uid, withTime);
      showToast(
        'success',
        'Profil Sekolah & Logo otomatis tersimpan ke Firebase.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan ke Firebase.'
      );
    }
  };

  const handleSaveArchive = async (options?: {
    mode?: SaveArchiveMode;
    targetReportId?: string;
  }) => {
    if (!uid) return;
    setIsSavingArchive(true);
    try {
      const hasAdminFee =
        isUtilityAdminFeeActivity(draft) ||
        draft.items.some((item) => (Number(item.adminFee) || 0) > 0);
      const computed = draft.items.map((item) =>
        computeLineItem(item, hasAdminFee)
      );
      const totalGross = computed.reduce((sum, i) => sum + i.grossAmount, 0);
      const totalPph21 = computed.reduce((sum, i) => sum + i.pph21, 0);
      const totalNet = computed.reduce((sum, i) => sum + i.netAmount, 0);
      const terbilangText = terbilangIndonesia(totalNet);

      const sameMonthMatch = findMatchingSameMonthArchive(draft, archives);
      const requestedMode: SaveArchiveMode =
        options?.mode ?? (sameMonthMatch ? 'update' : 'new');

      const updateTarget =
        requestedMode === 'update'
          ? archives.find((a) => a.id === options?.targetReportId) ??
            sameMonthMatch
          : null;

      const isExisting = Boolean(updateTarget);
      let reportId: string;
      if (updateTarget) {
        reportId = updateTarget.id;
      } else {
        const candidateId = draft.id || `spj-${Date.now()}`;
        const idAlreadyTaken = archives.some((a) => a.id === candidateId);
        reportId = idAlreadyTaken
          ? `spj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
          : candidateId;
      }

      const archiveRecord: ArchivedSpjReport = {
        ...draft,
        id: reportId,
        totalGross,
        totalPph21,
        totalNet,
        terbilangText,
        savedAt: new Date().toISOString(),
        attachmentCount: attachments.length,
      };

      await saveArchiveCloud(uid, archiveRecord, isExisting);
      await syncArchiveAttachmentsCloud(uid, reportId, attachments);

      const nextArchives = [
        archiveRecord,
        ...archives.filter((a) => a.id !== archiveRecord.id),
      ];
      setArchives(nextArchives);
      setDraft((curr) => ({
        ...curr,
        id: reportId,
      }));

      showToast(
        'success',
        isExisting
          ? 'Kegiatan bulan yang sama & lampiran berhasil diperbarui.'
          : 'Laporan baru & lampiran berhasil disimpan ke Cloud Firebase.'
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan laporan.'
      );
    } finally {
      setIsSavingArchive(false);
    }
  };

  const handleLoadArchive = (report: ArchivedSpjReport) => {
    setDraft({
      id: report.id,
      activityId: report.activityId,
      activityCode: report.activityCode,
      activityName: report.activityName,
      arkasCode: report.arkasCode,
      accountNumber: report.accountNumber,
      accountName: report.accountName,
      accountCode: report.accountCode,
      paymentDescription: report.paymentDescription,
      fiscalYear: report.fiscalYear,
      fundingSource: report.fundingSource,
      periodStage: report.periodStage,
      placeAndDate: report.placeAndDate,
      attachmentTitle: report.attachmentTitle,
      printFont: report.printFont || 'times',
      items: report.items.map((item) => ({
        ...item,
        adminFee: Math.max(0, Number(item.adminFee) || 0),
      })),
    });
    setAttachments([]);
    showToast('success', 'Laporan dimuat ke Pratinjau. Siap dicetak atau diedit.');
    if ((report.attachmentCount ?? 0) > 0) {
      setIsLoadingAttachments(true);
      void listArchiveAttachmentsCloud(report.id)
        .then((loaded) => {
          setAttachments(loaded);
        })
        .catch((err) => {
          showToast(
            'error',
            err instanceof Error
              ? `Gagal memuat lampiran: ${err.message}`
              : 'Gagal memuat lampiran laporan.'
          );
        })
        .finally(() => {
          setIsLoadingAttachments(false);
        });
    }
  };

  const handleDeleteArchive = async (reportId: string) => {
    setArchives(archives.filter((a) => a.id !== reportId));
    try {
      await deleteArchiveCloud(reportId);
      showToast('success', 'Laporan dihapus dari Cloud Firebase.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Gagal menghapus dari Firebase.'
      );
    }
  };

  // Gate 1: Auth Initialization Loading
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-slate-200 rounded-lg px-8 py-7 max-w-sm w-full space-y-3">
          <Loader2 className="w-7 h-7 text-blue-700 animate-spin mx-auto" />
          <div className="font-display text-base font-semibold text-slate-900">
            Memeriksa sesi pengguna...
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Split 2-Column Login Page
  if (!currentUser) {
    return <LoginPage onAuthCompleted={handleRefreshAuthAndStatus} />;
  }

  // Gate 3: Loading Cloud Account & Data
  if (isWorkspaceLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-slate-200 rounded-lg px-8 py-7 max-w-sm w-full space-y-3">
          <Loader2 className="w-7 h-7 text-blue-700 animate-spin mx-auto" />
          <div className="font-display text-base font-semibold text-slate-900">
            Memuat data dari Cloud...
          </div>
          <p className="text-xs text-slate-500">
            Menyinkronkan data sekolah, master kegiatan, penerima, dan hak akses Anda.
          </p>
        </div>
      </div>
    );
  }

  // Gate 4: Email Verification & Admin Approval Check
  if (
    !currentUser.emailVerified ||
    !userAccount ||
    userAccount.status !== 'active'
  ) {
    return (
      <AccountStatusGate
        firebaseUser={currentUser}
        account={userAccount}
        onRefreshStatus={handleRefreshAuthAndStatus}
      />
    );
  }

  const isAdmin = userAccount.role === 'admin';
  const pendingUsersCount = managedUsers.filter(
    (u) => u.status === 'pending'
  ).length;

  const visibleTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'report', label: 'Input & Pratinjau', icon: FileSpreadsheet },
    { id: 'activities', label: 'Master Kegiatan', icon: FolderKanban },
    { id: 'recipients', label: 'Master Penerima', icon: Users },
    { id: 'profile', label: 'Profil & Logo', icon: Building2 },
    ...(isAdmin
      ? [
          {
            id: 'users' as ActiveTab,
            label:
              pendingUsersCount > 0
                ? `Manajemen User (${pendingUsersCount})`
                : 'Manajemen User',
            icon: UserCog,
          },
        ]
      : []),
  ];

  const currentTab: ActiveTab =
    activeTab === 'users' && !isAdmin ? 'report' : activeTab;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F4F6FA] text-[#0F172A] flex flex-col print:bg-white print:block">
        {/* Top Bar Contract (3 Zona Satu Baris) - Disembunyikan saat Cetak */}
        <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200/90">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
            {/* Zona 1: Judul Aplikasi Satu Baris */}
            <div className="font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 truncate min-w-0 xl:whitespace-nowrap xl:shrink-0">
              Sistem Laporan SPJ &amp; Kwitansi BOSP
            </div>

            {/* Zona 2: Nav Links dengan Icon di Tiap Menu (Desktop) */}
            <nav
              aria-label="Navigasi Utama"
              className="hidden xl:flex items-center gap-1 h-full"
            >
              {visibleTabs.map((tab) => {
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative h-full inline-flex items-center gap-1.5 px-2.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-inset ${
                      isActive
                        ? 'text-blue-700 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/80'
                    }`}
                  >
                    <tab.icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <span>{tab.label}</span>
                    {isActive && (
                      <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-blue-700 rounded-t-full" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zona 3: Aksi Utama Logout */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handleSignOut}
                title={`Logout (${userAccount.displayName})`}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50/90 border border-red-200 rounded-md hover:bg-red-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          </div>

          {/* Navigasi Responsif untuk Tablet/Mobile (< xl) dengan Icon */}
          <nav
            aria-label="Navigasi Responsif"
            className="xl:hidden border-t border-slate-200 bg-slate-50/90 px-4 overflow-x-auto"
          >
            <div className="flex items-center gap-2">
              {visibleTabs.map((tab) => {
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2.5 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                      isActive
                        ? 'border-blue-700 text-blue-700 font-semibold'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <tab.icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </header>

        {/* Konten Utama Workspace */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 print:max-w-none print:p-0 print:m-0">
          <div className="no-print mb-5 pb-3 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                <UserCheck className="w-3.5 h-3.5 text-blue-700" />
                {userAccount.displayName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{isAdmin ? 'Admin Utama' : 'Operator / Bendahara'}</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-700 font-medium">
                {schoolProfile.schoolName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                Cloud Firebase Tersinkron
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 tabular-nums text-slate-500">
              <span>{activities.length} Kegiatan</span>
              <span aria-hidden="true">·</span>
              <span>{recipients.length} Penerima</span>
              <span aria-hidden="true">·</span>
              <span>{archives.length} Arsip Laporan</span>
            </div>
          </div>

          <motion.div
            key={currentTab}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="print:transform-none print:opacity-100"
          >
            {currentTab === 'dashboard' && (
              <TabDashboard
                archives={archives}
                onLoadArchiveAndOpen={(report) => {
                  handleLoadArchive(report);
                  setActiveTab('report');
                }}
                onDeleteArchive={handleDeleteArchive}
                onCreateNewReport={() => {
                  setDraft(createInitialReportDraft(activities, recipients));
                  setAttachments([]);
                  setActiveTab('report');
                }}
              />
            )}

            {currentTab === 'report' && (
              <Tab1ReportBuilder
                profile={schoolProfile}
                activities={activities}
                recipients={recipients}
                archives={archives}
                draft={draft}
                onChangeDraft={setDraft}
                onSaveArchive={handleSaveArchive}
                onLoadArchive={handleLoadArchive}
                onDeleteArchive={handleDeleteArchive}
                onResetDraft={() => {
                  setDraft(createInitialReportDraft(activities, recipients));
                  setAttachments([]);
                }}
                isSavingArchive={isSavingArchive}
                isCloudConnected={true}
                paperSize={paperSize}
                onChangePaperSize={setPaperSize}
                attachments={attachments}
                onChangeAttachments={setAttachments}
                isLoadingAttachments={isLoadingAttachments}
                onSaveProfile={handleSaveProfile}
              />
            )}

            {currentTab === 'activities' && (
              <Tab2MasterActivities
                activities={activities}
                onSaveActivities={handleSaveActivities}
              />
            )}

            {currentTab === 'recipients' && (
              <Tab3MasterRecipients
                recipients={recipients}
                onSaveRecipients={handleSaveRecipients}
              />
            )}

            {currentTab === 'profile' && (
              <Tab4SchoolProfile
                key={schoolProfile.updatedAt || 'profile-default'}
                profile={schoolProfile}
                onSaveProfile={handleSaveProfile}
              />
            )}

            {currentTab === 'users' && isAdmin && (
              <Tab5UserManagement
                currentAdminUid={userAccount.uid}
                users={managedUsers}
                onUsersChanged={handleRefreshManagedUsers}
                onNotify={showToast}
              />
            )}
          </motion.div>
        </main>

        {/* Fallback Cetak jika user menekan Ctrl+P saat berada di Tab lain */}
        {currentTab !== 'report' && (
          <div className="hidden print:block">
            <DocumentPreview
              profile={schoolProfile}
              draft={draft}
              paperSize={paperSize}
              attachments={attachments}
              includeAttachmentsInPrint={true}
            />
          </div>
        )}

        {/* Toast Notifikasi Umpan Balik */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="no-print fixed bottom-5 right-5 z-50 max-w-sm bg-white border border-slate-200 shadow-lg rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span className="text-slate-800 font-medium">{toast.message}</span>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}

export default function BospWorkspace() {
  return (
    <ErrorBoundary>
      <WorkspaceInner />
    </ErrorBoundary>
  );
}
