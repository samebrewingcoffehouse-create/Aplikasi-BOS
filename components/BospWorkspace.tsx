'use client';

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { User, onAuthStateChanged, signOut } from 'firebase/auth';
import { MotionConfig, motion } from 'motion/react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Cloud,
  FileSpreadsheet,
  FolderKanban,
  IdCard,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  AUTO_LOGOUT_HOUR_OPTIONS,
  AutoLogoutHours,
  DEFAULT_AUTO_LOGOUT_HOURS,
  INACTIVITY_WARNING_MS,
  PRIMARY_WORKSPACE_ID,
  STORAGE_KEY_LAST_ACTIVITY,
  STORAGE_KEY_LOGOUT_SIGNAL,
  STORAGE_KEY_TIMEOUT_HOURS,
  UNASSIGNED_WORKSPACE_ID,
  broadcastLogoutSignal,
  clearLastActivityAt,
  formatNipDisplay,
  getStoredAutoLogoutHours,
  isSuperAdminEmail,
  isValidAutoLogoutHours,
  readLastActivityAt,
  setStoredAutoLogoutHours,
  writeLastActivityAt,
} from '@/lib/auth-constants';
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
  listWorkspacesCloud,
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
  normalizeKwitansiConfig,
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
  SessionLogoutNotice,
  SpjReportDraft,
  UserAccount,
  Workspace,
} from '@/lib/types';
import AccountStatusGate from './AccountStatusGate';
import DocumentPreview from './DocumentPreview';
import ErrorBoundary from './ErrorBoundary';
import InactivityWarningModal from './InactivityWarningModal';
import LoginPage from './LoginPage';
import TabDashboard from './TabDashboard';
import Tab1ReportBuilder from './Tab1ReportBuilder';
import Tab2MasterActivities from './Tab2MasterActivities';
import Tab3MasterRecipients from './Tab3MasterRecipients';
import Tab4SchoolProfile from './Tab4SchoolProfile';
import Tab5UserManagement from './Tab5UserManagement';

const timeoutListeners = new Set<() => void>();

function subscribeAutoLogoutHours(callback: () => void) {
  timeoutListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY_TIMEOUT_HOURS) {
      callback();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    timeoutListeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function emitAutoLogoutHoursChange() {
  timeoutListeners.forEach((cb) => cb());
}

function WorkspaceInner() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('report');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth & RBAC State
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [logoutNotice, setLogoutNotice] = useState<SessionLogoutNotice | null>(
    null
  );
  const [warningRemainingMs, setWarningRemainingMs] = useState<number | null>(
    null
  );
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(false);
  const [authRefreshTick, setAuthRefreshTick] = useState(0);

  const autoLogoutHours = useSyncExternalStore(
    subscribeAutoLogoutHours,
    getStoredAutoLogoutHours,
    () => DEFAULT_AUTO_LOGOUT_HOURS
  );

  const lastActivityRef = useRef<number>(0);
  const lastPersistedActivityRef = useRef<number>(0);
  const warningOpenRef = useRef<boolean>(false);
  const isLoggingOutRef = useRef<boolean>(false);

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
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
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

      // Cek sesi tidak aktif SEBELUM melakukan pembacaan ke Firestore agar signOut
      // tidak memotong request school_profile/main & user_accounts di tengah jalan.
      const configuredHours = getStoredAutoLogoutHours();
      const storedLastBeforeLoad = readLastActivityAt();
      if (
        storedLastBeforeLoad &&
        Date.now() - storedLastBeforeLoad >= configuredHours * 60 * 60 * 1000
      ) {
        clearLastActivityAt();
        if (!cancelled && !isLoggingOutRef.current) {
          isLoggingOutRef.current = true;
          try {
            await signOut(auth);
            broadcastLogoutSignal();
            setActiveTab('report');
            setUserAccount(null);
            setManagedUsers([]);
            setWorkspaces([]);
            setAttachments([]);
            setWarningRemainingMs(null);
            warningOpenRef.current = false;
            setLogoutNotice({
              reason: 'inactivity',
              hours: configuredHours,
            });
            showToast(
              'error',
              `Sesi berakhir otomatis karena tidak aktif selama ${configuredHours} jam.`
            );
          } finally {
            isLoggingOutRef.current = false;
            if (!cancelled) {
              setIsWorkspaceLoading(false);
            }
          }
        }
        return;
      }

      setIsWorkspaceLoading(true);
      try {
        if (cancelled || isLoggingOutRef.current || auth.currentUser?.uid !== uid) {
          return;
        }
        const account = await ensureUserAccountRecord(currentUser);
        if (cancelled || isLoggingOutRef.current || auth.currentUser?.uid !== uid) {
          return;
        }

        if (
          account.status !== 'active' ||
          account.workspaceId === UNASSIGNED_WORKSPACE_ID
        ) {
          setUserAccount(account);
          setIsWorkspaceLoading(false);
          return;
        }

        const callerIsSuperAdmin = isSuperAdminEmail(currentUser.email);
        const callerWorkspaceId = callerIsSuperAdmin
          ? PRIMARY_WORKSPACE_ID
          : account.workspaceId || PRIMARY_WORKSPACE_ID;

        const [sharedData, usersList, wsList] = await Promise.all([
          loadSharedSchoolData(uid, callerWorkspaceId, account.workspaceName),
          account.role === 'admin'
            ? listUserAccountsCloud({
                isSuperAdmin: callerIsSuperAdmin,
                workspaceId: callerWorkspaceId,
              })
            : Promise.resolve([] as UserAccount[]),
          callerIsSuperAdmin
            ? listWorkspacesCloud()
            : Promise.resolve([] as Workspace[]),
        ]);

        if (cancelled || isLoggingOutRef.current || auth.currentUser?.uid !== uid) {
          return;
        }
        setSchoolProfile(sharedData.schoolProfile);
        setActivities(sharedData.activities);
        setRecipients(sharedData.recipients);
        setArchives(sharedData.archives);
        setManagedUsers(usersList);
        setWorkspaces(wsList);
        setDraft(
          createInitialReportDraft(sharedData.activities, sharedData.recipients)
        );
        // Tetapkan userAccount setelah seluruh data awal selesai dimuat agar
        // pemantau auto-logout tidak aktif di tengah pembacaan Firestore.
        setUserAccount(account);
      } catch (err) {
        if (!cancelled && !isLoggingOutRef.current && auth.currentUser?.uid === uid) {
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

  const handleRefreshAuthAndStatus = async (options?: {
    resetActivity?: boolean;
  }) => {
    setLogoutNotice(null);
    if (options?.resetActivity) {
      const now = Date.now();
      lastActivityRef.current = now;
      lastPersistedActivityRef.current = now;
      writeLastActivityAt(now);
    }
    if (auth.currentUser) {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setCurrentUser(auth.currentUser);
    }
    setAuthRefreshTick((t) => t + 1);
  };

  const handleRefreshManagedUsers = async () => {
    if (userAccount?.role !== 'admin' || !auth.currentUser) return;
    const callerIsSuperAdmin = isSuperAdminEmail(auth.currentUser.email);
    const callerWorkspaceId = callerIsSuperAdmin
      ? PRIMARY_WORKSPACE_ID
      : userAccount.workspaceId || PRIMARY_WORKSPACE_ID;
    const [list, wsList] = await Promise.all([
      listUserAccountsCloud({
        isSuperAdmin: callerIsSuperAdmin,
        workspaceId: callerWorkspaceId,
      }),
      callerIsSuperAdmin
        ? listWorkspacesCloud()
        : Promise.resolve([] as Workspace[]),
    ]);
    setManagedUsers(list);
    setWorkspaces(wsList);
    setUserAccount((prev) =>
      prev ? list.find((u) => u.uid === prev.uid) ?? prev : prev
    );
  };

  const performSignOut = useCallback(
    async (
      notice: SessionLogoutNotice,
      options?: { broadcast?: boolean }
    ) => {
      if (isLoggingOutRef.current) return;
      isLoggingOutRef.current = true;
      clearLastActivityAt();
      try {
        await signOut(auth);
        if (options?.broadcast !== false) {
          broadcastLogoutSignal();
        }
        setActiveTab('report');
        setUserAccount(null);
        setManagedUsers([]);
        setWorkspaces([]);
        setAttachments([]);
        setWarningRemainingMs(null);
        warningOpenRef.current = false;
        setLogoutNotice(notice);
        if (notice.reason === 'inactivity') {
          showToast(
            'error',
            `Sesi berakhir otomatis karena tidak aktif selama ${notice.hours} jam.`
          );
        } else {
          showToast('success', 'Anda telah logout dari portal.');
        }
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'Gagal melakukan logout.'
        );
      } finally {
        isLoggingOutRef.current = false;
      }
    },
    [showToast]
  );

  const handleSignOut = useCallback(async () => {
    await performSignOut({ reason: 'manual' });
  }, [performSignOut]);

  const handleChangeAutoLogoutHours = (nextRaw: number) => {
    if (!isValidAutoLogoutHours(nextRaw)) return;
    setStoredAutoLogoutHours(nextRaw);
    emitAutoLogoutHoursChange();
    const now = Date.now();
    lastActivityRef.current = now;
    lastPersistedActivityRef.current = now;
    writeLastActivityAt(now);
    setWarningRemainingMs(null);
    warningOpenRef.current = false;
    showToast(
      'success',
      `Logout otomatis diatur ke ${nextRaw} jam tidak aktif.`
    );
  };

  const handleStaySignedIn = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    lastPersistedActivityRef.current = now;
    writeLastActivityAt(now);
    warningOpenRef.current = false;
    setWarningRemainingMs(null);
  }, []);

  // Auto-logout saat pengguna tidak aktif selama durasi yang ditentukan
  const isSessionMonitored = Boolean(
    authReady && uid && !isWorkspaceLoading && userAccount?.status === 'active'
  );
  const timeoutMs = autoLogoutHours * 60 * 60 * 1000;

  useEffect(() => {
    if (!isSessionMonitored) {
      warningOpenRef.current = false;
      return;
    }

    const now = Date.now();
    const storedLast = readLastActivityAt();

    // Cek segera apakah sesi sebelumnya sudah melewati batas tidak aktif
    if (storedLast && now - storedLast >= timeoutMs) {
      const expireTimer = window.setTimeout(() => {
        void performSignOut({ reason: 'inactivity', hours: autoLogoutHours });
      }, 0);
      return () => {
        window.clearTimeout(expireTimer);
      };
    }

    lastActivityRef.current = storedLast ?? now;
    lastPersistedActivityRef.current = storedLast ?? now;
    if (!storedLast) {
      writeLastActivityAt(now);
    }

    const recordActivity = () => {
      if (warningOpenRef.current) return;
      const current = Date.now();
      lastActivityRef.current = current;
      if (current - lastPersistedActivityRef.current >= 15_000) {
        lastPersistedActivityRef.current = current;
        writeLastActivityAt(current);
      }
    };

    const activityEvents: (keyof WindowEventMap)[] = [
      'mousedown',
      'mousemove',
      'keydown',
      'scroll',
      'touchstart',
      'click',
      'pointerdown',
    ];

    for (const evt of activityEvents) {
      window.addEventListener(evt, recordActivity, { passive: true });
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_LAST_ACTIVITY && e.newValue) {
        const synced = Number(e.newValue);
        if (Number.isFinite(synced) && synced > lastActivityRef.current) {
          lastActivityRef.current = synced;
          lastPersistedActivityRef.current = synced;
          if (warningOpenRef.current) {
            warningOpenRef.current = false;
            setWarningRemainingMs(null);
          }
        }
      }
      if (e.key === STORAGE_KEY_LOGOUT_SIGNAL && e.newValue) {
        void performSignOut({ reason: 'manual' }, { broadcast: false });
      }
    };
    window.addEventListener('storage', handleStorage);

    const checkInterval = window.setInterval(() => {
      const latestStored = readLastActivityAt();
      if (latestStored && latestStored > lastActivityRef.current) {
        lastActivityRef.current = latestStored;
      }
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = timeoutMs - elapsed;

      if (remaining <= 0) {
        window.clearInterval(checkInterval);
        void performSignOut({ reason: 'inactivity', hours: autoLogoutHours });
      } else if (remaining <= INACTIVITY_WARNING_MS) {
        warningOpenRef.current = true;
        setWarningRemainingMs(remaining);
      } else if (warningOpenRef.current) {
        warningOpenRef.current = false;
        setWarningRemainingMs(null);
      }
    }, 1000);

    return () => {
      for (const evt of activityEvents) {
        window.removeEventListener(evt, recordActivity);
      }
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(checkInterval);
    };
  }, [isSessionMonitored, timeoutMs, autoLogoutHours, performSignOut]);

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

  // Automatic Firestore CRUD Handlers (Global Activities + Isolated Workspace Collections)
  const activeWorkspaceId = isSuperAdminEmail(currentUser?.email)
    ? PRIMARY_WORKSPACE_ID
    : userAccount?.workspaceId || PRIMARY_WORKSPACE_ID;

  const handleSaveActivities = async (next: MasterActivity[]) => {
    if (!uid) return;
    if (!isSuperAdminEmail(currentUser?.email)) {
      showToast('error', 'Hanya Admin Utama (Admin 1) yang dapat mengubah Master Kegiatan.');
      return;
    }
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
      showToast('success', 'Master Kegiatan bersama tersimpan ke Firebase.');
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
          ops.push(upsertRecipientCloud(uid, item, true, activeWorkspaceId));
        } else if (
          prev.fullName !== item.fullName ||
          prev.roleStatus !== item.roleStatus ||
          prev.nipOrNuptk !== item.nipOrNuptk ||
          prev.bankAccount !== item.bankAccount ||
          (prev.signatureDataUrl || '') !== (item.signatureDataUrl || '')
        ) {
          ops.push(upsertRecipientCloud(uid, item, false, activeWorkspaceId));
        }
      }
      for (const prev of previous) {
        if (!nextMap.has(prev.id)) {
          ops.push(deleteRecipientCloud(prev.id, activeWorkspaceId));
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
      await saveSchoolProfileCloud(uid, withTime, activeWorkspaceId);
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

      await saveArchiveCloud(uid, archiveRecord, isExisting, activeWorkspaceId);
      await syncArchiveAttachmentsCloud(
        uid,
        reportId,
        attachments,
        activeWorkspaceId
      );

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
      kwitansiConfig: normalizeKwitansiConfig(report.kwitansiConfig),
      items: report.items.map((item) => ({
        ...item,
        adminFee: Math.max(0, Number(item.adminFee) || 0),
      })),
    });
    setAttachments([]);
    showToast('success', 'Laporan dimuat ke Pratinjau. Siap dicetak atau diedit.');
    if ((report.attachmentCount ?? 0) > 0) {
      setIsLoadingAttachments(true);
      void listArchiveAttachmentsCloud(report.id, activeWorkspaceId)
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
      await deleteArchiveCloud(reportId, activeWorkspaceId);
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

  // Gate 2: Split 2-Column Login Page (Firebase Cloud Auth)
  if (!currentUser) {
    return (
      <LoginPage
        onAuthCompleted={() =>
          void handleRefreshAuthAndStatus({ resetActivity: true })
        }
        logoutNotice={logoutNotice}
        autoLogoutHours={autoLogoutHours}
      />
    );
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

  // Gate 4: Email Verification, Workspace Assignment & Admin Approval Check
  if (
    !currentUser.emailVerified ||
    !userAccount ||
    userAccount.status !== 'active' ||
    userAccount.workspaceId === UNASSIGNED_WORKSPACE_ID
  ) {
    return (
      <AccountStatusGate
        firebaseUser={currentUser}
        account={userAccount}
        onRefreshStatus={handleRefreshAuthAndStatus}
      />
    );
  }

  const activeUserDisplay = userAccount;
  const isSuperAdmin = isSuperAdminEmail(currentUser.email);
  const isAdmin = userAccount.role === 'admin' || isSuperAdmin;
  const activeWorkspaceLabel =
    activeWorkspaceId === PRIMARY_WORKSPACE_ID
      ? schoolProfile.schoolName || 'Ruang Kerja Utama'
      : userAccount.workspaceName || schoolProfile.schoolName || 'Ruang Kerja Sekolah';
  const activeRoleLabel = isSuperAdmin
    ? 'Admin Utama'
    : userAccount.role === 'admin'
      ? 'Admin Ruang Kerja'
      : 'Operator / Bendahara';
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

  const activeTabMeta =
    visibleTabs.find((tab) => tab.id === currentTab) ?? visibleTabs[0];

  const userInitials = activeUserDisplay.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'U';

  const handleSelectTab = (tabId: ActiveTab) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F1F5F9] text-[#0F172A] flex print:bg-white print:block">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`no-print hidden lg:flex flex-col shrink-0 sticky top-0 h-screen bg-white border-r border-slate-200/80 transition-[width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] z-30 ${
            sidebarCollapsed ? 'w-[64px]' : 'w-[228px]'
          }`}
        >
          {/* Brand Header */}
          <div
            className={`h-12 border-b border-slate-200/70 flex items-center shrink-0 ${
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
            }`}
          >
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </div>
                <span className="font-display text-xs font-bold tracking-tight text-slate-900 truncate">
                  SPJ &amp; BOSP
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              title={
                sidebarCollapsed ? 'Perluas menu samping' : 'Ciutkan menu samping'
              }
              aria-label={
                sidebarCollapsed ? 'Perluas menu samping' : 'Ciutkan menu samping'
              }
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Menu Navigasi */}
          <nav
            aria-label="Navigasi Utama"
            className="flex-1 overflow-y-auto modern-scroll py-2.5 px-2 space-y-0.5"
          >
            {visibleTabs.map((tab) => {
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  title={sidebarCollapsed ? tab.label : undefined}
                  className={`relative w-full flex items-center rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    sidebarCollapsed
                      ? 'justify-center p-2'
                      : 'gap-2.5 px-2.5 py-2'
                  } ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <tab.icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate whitespace-nowrap flex-1 text-left">
                      {tab.label}
                    </span>
                  )}
                  {!sidebarCollapsed && tab.id === 'activities' && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {activities.length}
                    </span>
                  )}
                  {!sidebarCollapsed && tab.id === 'recipients' && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {recipients.length}
                    </span>
                  )}
                  {!sidebarCollapsed && tab.id === 'dashboard' && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {archives.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Identitas Pengguna & Logout di Bawah Sidebar */}
          <div className="border-t border-slate-200/70 p-2.5 space-y-2 shrink-0">
            <div
              className={`flex items-center ${
                sidebarCollapsed ? 'justify-center' : 'gap-2 px-1'
              }`}
              title={`${activeUserDisplay.displayName}${
                activeUserDisplay.nip
                  ? ` · NIP ${formatNipDisplay(activeUserDisplay.nip)}`
                  : ''
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-slate-900 text-white text-[11px] font-display font-bold flex items-center justify-center shrink-0">
                {userInitials}
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-slate-900 truncate">
                    {activeUserDisplay.displayName}
                  </div>
                  <div className="text-[10px] text-slate-500 truncate">
                    {activeRoleLabel}
                  </div>
                  {activeUserDisplay.nip && (
                    <div className="text-[10px] font-mono text-slate-400 truncate flex items-center gap-1">
                      <IdCard className="w-2.5 h-2.5 shrink-0" />
                      {formatNipDisplay(activeUserDisplay.nip)}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              title={`Logout (${activeUserDisplay.displayName})`}
              className={`w-full inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-red-700 bg-red-50/90 border border-red-200/80 rounded-lg hover:bg-red-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 ${
                sidebarCollapsed ? 'p-2' : 'px-2.5 py-1.5'
              }`}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              {!sidebarCollapsed && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Slide-Over Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="no-print lg:hidden fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-64 max-w-[82vw] h-full bg-white shadow-xl flex flex-col z-10">
              <div className="h-12 px-3.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-display text-xs font-bold text-slate-900">
                    SPJ &amp; BOSP
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu navigasi"
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav
                aria-label="Navigasi Mobile"
                className="flex-1 overflow-y-auto py-2.5 px-2.5 space-y-0.5"
              >
                {visibleTabs.map((tab) => {
                  const isActive = currentTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectTab(tab.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-blue-700 font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <tab.icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-blue-700' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="border-t border-slate-200 p-3 space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white text-[11px] font-display font-bold flex items-center justify-center shrink-0">
                    {userInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {activeUserDisplay.displayName}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {activeRoleLabel}
                      {activeUserDisplay.nip
                        ? ` · ${formatNipDisplay(activeUserDisplay.nip)}`
                        : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Area Konten Utama + Sticky Header Kontekstual Ringkas */}
        <div className="flex-1 min-w-0 flex flex-col print:block">
          <header className="no-print sticky top-0 z-20 h-12 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="lg:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 min-w-0 text-xs sm:text-[13px]">
                <activeTabMeta.icon className="w-4 h-4 text-blue-700 shrink-0 hidden sm:block" />
                <span className="font-display font-bold text-slate-900 truncate whitespace-nowrap">
                  {activeTabMeta.label}
                </span>
                <span
                  aria-hidden="true"
                  className="hidden md:inline text-slate-300"
                >
                  /
                </span>
                <span className="hidden md:inline text-[11px] font-medium text-slate-500 truncate max-w-[260px]">
                  {activeWorkspaceLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 whitespace-nowrap">
                <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="hidden xl:inline">Cloud Tersinkron</span>
                <span className="xl:hidden">Cloud</span>
              </span>

              <span
                aria-hidden="true"
                className="hidden sm:inline text-slate-200"
              >
                |
              </span>

              <label
                htmlFor="auto-logout-select"
                className="inline-flex items-center gap-1 text-[11px] text-slate-600 whitespace-nowrap"
                title="Batas waktu otomatis logout saat aplikasi tidak digunakan"
              >
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="hidden md:inline">Auto:</span>
                <select
                  id="auto-logout-select"
                  value={autoLogoutHours}
                  onChange={(e) =>
                    handleChangeAutoLogoutHours(
                      Number(e.target.value) as AutoLogoutHours
                    )
                  }
                  className="px-1.5 py-0.5 text-[11px] font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                >
                  {AUTO_LOGOUT_HOUR_OPTIONS.map((hrs) => (
                    <option key={hrs} value={hrs}>
                      {hrs} Jam
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={handleSignOut}
                title={`Logout (${activeUserDisplay.displayName})`}
                className="lg:hidden inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </header>

          {/* Konten Utama Workspace */}
          <main className="flex-1 w-full max-w-[1680px] mx-auto px-3 sm:px-4 lg:px-5 py-3 lg:py-3.5 print:max-w-none print:p-0 print:m-0">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="print:transform-none print:opacity-100"
            >
            {currentTab === 'dashboard' && (
              <TabDashboard
                workspaceId={activeWorkspaceId}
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
                canEdit={isSuperAdmin}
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
                currentWorkspaceId={activeWorkspaceId}
                currentWorkspaceName={activeWorkspaceLabel}
                isSuperAdmin={isSuperAdmin}
                workspaces={workspaces}
                users={managedUsers}
                onUsersChanged={handleRefreshManagedUsers}
                onNotify={showToast}
              />
            )}
          </motion.div>
        </main>
        </div>

        {/* Fallback Cetak jika user menekan Ctrl+P saat berada di Tab lain */}
        {currentTab !== 'report' && (
          <div className="hidden print:block">
            <DocumentPreview
              profile={schoolProfile}
              draft={draft}
              recipients={recipients}
              paperSize={paperSize}
              attachments={attachments}
              includeAttachmentsInPrint={true}
            />
          </div>
        )}

        {/* Dialog Peringatan Auto-Logout Tidak Aktif */}
        {warningRemainingMs !== null && (
          <InactivityWarningModal
            remainingMs={warningRemainingMs}
            autoLogoutHours={autoLogoutHours}
            onStaySignedIn={handleStaySignedIn}
            onLogoutNow={handleSignOut}
          />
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
