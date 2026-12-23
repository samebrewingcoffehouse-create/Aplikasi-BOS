'use client';

import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  BOOTSTRAP_ADMIN_NAME,
  BOOTSTRAP_ADMIN_NIP,
  PRIMARY_WORKSPACE_ID,
  UNASSIGNED_WORKSPACE_ID,
  isSuperAdminEmail,
  normalizeWorkspaceId,
  sanitizeNipForStorage,
} from './auth-constants';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_RECIPIENTS,
  DEFAULT_SCHOOL_PROFILE,
} from './default-data';
import {
  combineAccountCode,
  combineArkasCode,
  normalizeKwitansiConfig,
  normalizeLetterheadFontSize,
  normalizeSignatureConfig,
  splitAccountCode,
  splitArkasCode,
} from './formatters';
import { auth, db } from './firebase';
import {
  ArchivedSpjReport,
  MasterActivity,
  MasterRecipient,
  ReportAttachment,
  ReportAttachmentMimeType,
  SchoolProfile,
  UserAccount,
  UserRole,
  UserStatus,
  Workspace,
} from './types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function isPrimaryWorkspace(workspaceId?: string): boolean {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID;
}

function workspacePrefix(workspaceId?: string): string {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID ? '' : `workspaces/${ws}/`;
}

function schoolProfileDocRef(workspaceId?: string) {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID
    ? doc(db, 'school_profile', 'main')
    : doc(db, 'workspaces', ws, 'school_profile', 'main');
}

function recipientsColRef(workspaceId?: string) {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID
    ? collection(db, 'recipients')
    : collection(db, 'workspaces', ws, 'recipients');
}

function recipientDocRef(workspaceId: string | undefined, recipientId: string) {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID
    ? doc(db, 'recipients', recipientId)
    : doc(db, 'workspaces', ws, 'recipients', recipientId);
}

function archivesColRef(workspaceId?: string) {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID
    ? collection(db, 'archives')
    : collection(db, 'workspaces', ws, 'archives');
}

function archiveDocRef(workspaceId: string | undefined, reportId: string) {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID
    ? doc(db, 'archives', reportId)
    : doc(db, 'workspaces', ws, 'archives', reportId);
}

function attachmentsColRef(workspaceId: string | undefined, reportId: string) {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID
    ? collection(db, 'archives', reportId, 'attachments')
    : collection(db, 'workspaces', ws, 'archives', reportId, 'attachments');
}

function attachmentDocRef(
  workspaceId: string | undefined,
  reportId: string,
  attachmentId: string
) {
  const ws = normalizeWorkspaceId(workspaceId);
  return ws === PRIMARY_WORKSPACE_ID
    ? doc(db, 'archives', reportId, 'attachments', attachmentId)
    : doc(
        db,
        'workspaces',
        ws,
        'archives',
        reportId,
        'attachments',
        attachmentId
      );
}

function buildStarterWorkspaceProfile(workspaceName?: string): SchoolProfile {
  const label = (workspaceName || 'Sekolah Baru').trim().slice(0, 200);
  return {
    schoolName: label,
    addressRegion: 'Alamat Sekolah / Wilayah',
    principalName: '-',
    principalNip: '-',
    treasurerName: '-',
    treasurerNip: '-',
    letterheadLine1: 'PEMERINTAH KABUPATEN / KOTA',
    letterheadLine2: 'DINAS PENDIDIKAN',
    letterheadLine3: label.toUpperCase(),
    letterheadSize1: DEFAULT_SCHOOL_PROFILE.letterheadSize1,
    letterheadSize2: DEFAULT_SCHOOL_PROFILE.letterheadSize2,
    letterheadSize3: DEFAULT_SCHOOL_PROFILE.letterheadSize3,
    logoLeftDataUrl: '',
    logoRightDataUrl: '',
    principalSignatureDataUrl: '',
    treasurerSignatureDataUrl: '',
    principalSignatureConfig: normalizeSignatureConfig(undefined),
    treasurerSignatureConfig: normalizeSignatureConfig(undefined),
  };
}

function buildProfilePayload(profile: SchoolProfile) {
  return {
    schoolName:
      profile.schoolName.trim().slice(0, 200) || DEFAULT_SCHOOL_PROFILE.schoolName,
    addressRegion:
      profile.addressRegion.trim().slice(0, 300) ||
      DEFAULT_SCHOOL_PROFILE.addressRegion,
    principalName:
      profile.principalName.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.principalName,
    principalNip:
      profile.principalNip.trim().slice(0, 60) ||
      DEFAULT_SCHOOL_PROFILE.principalNip,
    treasurerName:
      profile.treasurerName.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.treasurerName,
    treasurerNip:
      profile.treasurerNip.trim().slice(0, 60) ||
      DEFAULT_SCHOOL_PROFILE.treasurerNip,
    letterheadLine1:
      profile.letterheadLine1.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.letterheadLine1,
    letterheadLine2:
      profile.letterheadLine2.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.letterheadLine2,
    letterheadLine3:
      profile.letterheadLine3.trim().slice(0, 200) ||
      DEFAULT_SCHOOL_PROFILE.letterheadLine3,
    letterheadSize1: normalizeLetterheadFontSize(
      profile.letterheadSize1,
      DEFAULT_SCHOOL_PROFILE.letterheadSize1
    ),
    letterheadSize2: normalizeLetterheadFontSize(
      profile.letterheadSize2,
      DEFAULT_SCHOOL_PROFILE.letterheadSize2
    ),
    letterheadSize3: normalizeLetterheadFontSize(
      profile.letterheadSize3,
      DEFAULT_SCHOOL_PROFILE.letterheadSize3
    ),
    logoLeftDataUrl: (profile.logoLeftDataUrl || '').slice(0, 300000),
    logoRightDataUrl: (profile.logoRightDataUrl || '').slice(0, 300000),
    principalSignatureDataUrl: (profile.principalSignatureDataUrl || '').slice(
      0,
      150000
    ),
    treasurerSignatureDataUrl: (profile.treasurerSignatureDataUrl || '').slice(
      0,
      150000
    ),
    principalSignatureConfig: normalizeSignatureConfig(
      profile.principalSignatureConfig
    ),
    treasurerSignatureConfig: normalizeSignatureConfig(
      profile.treasurerSignatureConfig
    ),
  };
}

/**
 * Ensures a verified Firebase user has a /user_accounts/{uid} document.
 * First-run user atomically claims /system/bootstrap + admin role.
 * Subsequent self-registered users default to role: 'operator', status: 'pending'.
 */
export async function ensureUserAccountRecord(user: User): Promise<UserAccount> {
  const accountPath = `user_accounts/${user.uid}`;
  const accountRef = doc(db, 'user_accounts', user.uid);

  let snap;
  try {
    snap = await getDoc(accountRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, accountPath);
  }

  if (snap.exists()) {
    const raw = snap.data();
    const rawEmail = String(raw.email || user.email || '');
    const isBootstrapAdmin =
      rawEmail.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
    const rawDisplayName = String(
      raw.displayName || user.displayName || rawEmail || 'Pengguna'
    ).trim();
    const rawNip = sanitizeNipForStorage(
      typeof raw.nip === 'string' ? raw.nip : ''
    );

    const shouldHydrateBootstrapNip = isBootstrapAdmin && !rawNip;
    const nextNip = shouldHydrateBootstrapNip ? BOOTSTRAP_ADMIN_NIP : rawNip;
    const nextDisplayName =
      shouldHydrateBootstrapNip &&
      (!rawDisplayName ||
        rawDisplayName.toLowerCase() === rawEmail.split('@')[0]?.toLowerCase() ||
        rawDisplayName.toLowerCase() === rawEmail.toLowerCase())
        ? BOOTSTRAP_ADMIN_NAME
        : rawDisplayName;

    if (shouldHydrateBootstrapNip) {
      try {
        await updateDoc(accountRef, {
          displayName: nextDisplayName.slice(0, 150),
          nip: nextNip,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Bootstrap admin NIP hydration skipped:', error);
      }
    }

    const rawWorkspaceId =
      typeof raw.workspaceId === 'string' && raw.workspaceId.trim()
        ? raw.workspaceId.trim()
        : PRIMARY_WORKSPACE_ID;
    const rawWorkspaceName =
      typeof raw.workspaceName === 'string' ? raw.workspaceName.trim() : '';

    return {
      uid: raw.uid || user.uid,
      email: rawEmail,
      displayName: nextDisplayName,
      nip: nextNip,
      role: raw.role === 'admin' ? 'admin' : 'operator',
      status:
        raw.status === 'active' || raw.status === 'disabled'
          ? raw.status
          : 'pending',
      workspaceId: isBootstrapAdmin ? PRIMARY_WORKSPACE_ID : rawWorkspaceId,
      workspaceName: rawWorkspaceName || undefined,
      createdAt: timestampToIso(raw.createdAt),
      updatedAt: timestampToIso(raw.updatedAt),
    };
  }

  const bootstrapRef = doc(db, 'system', 'bootstrap');
  let bootstrapExists = false;
  try {
    const bootstrapSnap = await getDoc(bootstrapRef);
    bootstrapExists = bootstrapSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'system/bootstrap');
  }

  const email = (user.email || '').trim().slice(0, 200);
  const isRuntimeAdminEmail = isSuperAdminEmail(email);
  const displayName = (
    isRuntimeAdminEmail
      ? user.displayName || BOOTSTRAP_ADMIN_NAME
      : user.displayName || email.split('@')[0] || 'Pengguna'
  )
    .trim()
    .slice(0, 150);
  const initialNip = isRuntimeAdminEmail ? BOOTSTRAP_ADMIN_NIP : '';

  if (!bootstrapExists) {
    // Atomic first-run admin claim
    const batch = writeBatch(db);
    batch.set(bootstrapRef, {
      adminUid: user.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(accountRef, {
      uid: user.uid,
      email,
      displayName,
      nip: initialNip,
      role: 'admin',
      status: 'active',
      workspaceId: PRIMARY_WORKSPACE_ID,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, accountPath);
    }
    return {
      uid: user.uid,
      email,
      displayName,
      nip: initialNip,
      role: 'admin',
      status: 'active',
      workspaceId: PRIMARY_WORKSPACE_ID,
    };
  }

  const assignedRole: UserRole = isRuntimeAdminEmail ? 'admin' : 'operator';
  const assignedStatus: UserStatus = isRuntimeAdminEmail ? 'active' : 'pending';
  const assignedWorkspaceId = isRuntimeAdminEmail
    ? PRIMARY_WORKSPACE_ID
    : UNASSIGNED_WORKSPACE_ID;

  try {
    await setDoc(accountRef, {
      uid: user.uid,
      email,
      displayName,
      nip: initialNip,
      role: assignedRole,
      status: assignedStatus,
      workspaceId: assignedWorkspaceId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, accountPath);
  }

  return {
    uid: user.uid,
    email,
    displayName,
    nip: initialNip,
    role: assignedRole,
    status: assignedStatus,
    workspaceId: assignedWorkspaceId,
  };
}

export async function listWorkspacesCloud(): Promise<Workspace[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'workspaces'), limit(200))
    );
    const list: Workspace[] = snap.docs.map((d) => {
      const raw = d.data();
      return {
        id: raw.id || d.id,
        name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : d.id,
        ownerUid: typeof raw.ownerUid === 'string' ? raw.ownerUid : '',
        createdAt: timestampToIso(raw.createdAt),
        updatedAt: timestampToIso(raw.updatedAt),
      };
    });
    list.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'workspaces');
  }
}

export async function createWorkspaceMetaCloud(params: {
  id: string;
  name: string;
  ownerUid?: string;
  createdByUid: string;
}): Promise<void> {
  const path = `workspaces/${params.id}`;
  try {
    await setDoc(doc(db, 'workspaces', params.id), {
      id: params.id,
      name: params.name.trim().slice(0, 150) || 'Ruang Kerja Baru',
      ownerUid: (params.ownerUid || '').slice(0, 128),
      createdBy: params.createdByUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserAccountsCloud(options?: {
  isSuperAdmin: boolean;
  workspaceId: string;
}): Promise<UserAccount[]> {
  try {
    const q = options?.isSuperAdmin
      ? query(collection(db, 'user_accounts'), limit(300))
      : query(
          collection(db, 'user_accounts'),
          where('workspaceId', '==', normalizeWorkspaceId(options?.workspaceId)),
          limit(200)
        );
    const snap = await getDocs(q);
    const list: UserAccount[] = snap.docs.map((d) => {
      const raw = d.data();
      const rawWorkspaceId =
        typeof raw.workspaceId === 'string' && raw.workspaceId.trim()
          ? raw.workspaceId.trim()
          : PRIMARY_WORKSPACE_ID;
      return {
        uid: raw.uid || d.id,
        email: raw.email || '',
        displayName: raw.displayName || '',
        nip: sanitizeNipForStorage(typeof raw.nip === 'string' ? raw.nip : ''),
        role: (raw.role === 'admin' ? 'admin' : 'operator') as UserRole,
        status: (raw.status === 'active' || raw.status === 'disabled'
          ? raw.status
          : 'pending') as UserStatus,
        workspaceId: rawWorkspaceId,
        workspaceName:
          typeof raw.workspaceName === 'string' && raw.workspaceName.trim()
            ? raw.workspaceName.trim()
            : undefined,
        createdAt: timestampToIso(raw.createdAt),
        updatedAt: timestampToIso(raw.updatedAt),
      };
    });
    list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'user_accounts');
  }
}

export async function createUserAccountDocAsAdmin(params: {
  uid: string;
  email: string;
  displayName: string;
  nip?: string;
  role: UserRole;
  status: UserStatus;
  workspaceId: string;
  workspaceName?: string;
}): Promise<void> {
  const path = `user_accounts/${params.uid}`;
  try {
    const payload: Record<string, unknown> = {
      uid: params.uid,
      email: params.email.trim().slice(0, 200),
      displayName: params.displayName.trim().slice(0, 150),
      nip: sanitizeNipForStorage(params.nip || ''),
      role: params.role,
      status: params.status,
      workspaceId: normalizeWorkspaceId(params.workspaceId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.workspaceName?.trim()) {
      payload.workspaceName = params.workspaceName.trim().slice(0, 150);
    }
    await setDoc(doc(db, 'user_accounts', params.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserAccountAsAdmin(
  uid: string,
  updates: {
    displayName: string;
    nip?: string;
    role?: UserRole;
    status: UserStatus;
    workspaceId?: string;
    workspaceName?: string;
    isSuperAdminCaller?: boolean;
  }
): Promise<void> {
  const path = `user_accounts/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      displayName: updates.displayName.trim().slice(0, 150),
      status: updates.status,
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.nip === 'string') {
      payload.nip = sanitizeNipForStorage(updates.nip);
    }
    if (updates.isSuperAdminCaller) {
      if (updates.role) {
        payload.role = updates.role;
      }
      if (updates.workspaceId) {
        payload.workspaceId = normalizeWorkspaceId(updates.workspaceId);
      }
      if (typeof updates.workspaceName === 'string') {
        payload.workspaceName = updates.workspaceName.trim().slice(0, 150);
      }
    }
    await updateDoc(doc(db, 'user_accounts', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserAccountAsAdmin(uid: string): Promise<void> {
  const path = `user_accounts/${uid}`;
  try {
    await deleteDoc(doc(db, 'user_accounts', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Shared School Data Loader (Multi-Workspace Aware, Anti-Reset Rule):
 * - Activities are always loaded from the global /activities collection.
 * - School Profile, Recipients, Archives, and Attachments are loaded from the
 *   caller's isolated workspace (primary -> top-level; ws-... -> /workspaces/{wsId}/...).
 * - Never overwrites existing Firestore data with defaultData.
 */
export async function loadSharedSchoolData(
  uid: string,
  workspaceId?: string,
  workspaceName?: string
): Promise<{
  schoolProfile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
}> {
  const ws = normalizeWorkspaceId(workspaceId);
  const isPrimary = isPrimaryWorkspace(ws);
  const profilePath = `${workspacePrefix(ws)}school_profile/main`;
  const profileRef = schoolProfileDocRef(ws);
  let profileSnap;
  try {
    profileSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  let schoolProfile: SchoolProfile;
  let activities: MasterActivity[] = [];
  let recipients: MasterRecipient[] = [];
  let archives: ArchivedSpjReport[] = [];

  if (profileSnap.exists()) {
    const raw = profileSnap.data();
    schoolProfile = {
      schoolName:
        raw.schoolName ??
        (isPrimary ? DEFAULT_SCHOOL_PROFILE.schoolName : workspaceName || 'Sekolah Baru'),
      addressRegion:
        raw.addressRegion ??
        (isPrimary ? DEFAULT_SCHOOL_PROFILE.addressRegion : ''),
      principalName:
        raw.principalName ??
        (isPrimary ? DEFAULT_SCHOOL_PROFILE.principalName : '-'),
      principalNip:
        raw.principalNip ??
        (isPrimary ? DEFAULT_SCHOOL_PROFILE.principalNip : '-'),
      treasurerName:
        raw.treasurerName ??
        (isPrimary ? DEFAULT_SCHOOL_PROFILE.treasurerName : '-'),
      treasurerNip:
        raw.treasurerNip ??
        (isPrimary ? DEFAULT_SCHOOL_PROFILE.treasurerNip : '-'),
      letterheadLine1:
        raw.letterheadLine1 ??
        (isPrimary
          ? DEFAULT_SCHOOL_PROFILE.letterheadLine1
          : 'PEMERINTAH KABUPATEN / KOTA'),
      letterheadLine2:
        raw.letterheadLine2 ??
        (isPrimary ? DEFAULT_SCHOOL_PROFILE.letterheadLine2 : 'DINAS PENDIDIKAN'),
      letterheadLine3:
        raw.letterheadLine3 ??
        (isPrimary
          ? DEFAULT_SCHOOL_PROFILE.letterheadLine3
          : (workspaceName || 'SEKOLAH BARU').toUpperCase()),
      letterheadSize1: normalizeLetterheadFontSize(
        raw.letterheadSize1,
        DEFAULT_SCHOOL_PROFILE.letterheadSize1
      ),
      letterheadSize2: normalizeLetterheadFontSize(
        raw.letterheadSize2,
        DEFAULT_SCHOOL_PROFILE.letterheadSize2
      ),
      letterheadSize3: normalizeLetterheadFontSize(
        raw.letterheadSize3,
        DEFAULT_SCHOOL_PROFILE.letterheadSize3
      ),
      logoLeftDataUrl: raw.logoLeftDataUrl ?? '',
      logoRightDataUrl: raw.logoRightDataUrl ?? '',
      principalSignatureDataUrl: raw.principalSignatureDataUrl ?? '',
      treasurerSignatureDataUrl: raw.treasurerSignatureDataUrl ?? '',
      principalSignatureConfig: normalizeSignatureConfig(
        raw.principalSignatureConfig
      ),
      treasurerSignatureConfig: normalizeSignatureConfig(
        raw.treasurerSignatureConfig
      ),
      updatedAt: timestampToIso(raw.updatedAt),
    };

    try {
      const [actSnap, recSnap, arcSnap] = await Promise.all([
        getDocs(query(collection(db, 'activities'), limit(500))),
        getDocs(query(recipientsColRef(ws), limit(500))),
        getDocs(query(archivesColRef(ws), limit(200))),
      ]);

      activities = actSnap.docs.map((d) => {
        const data = d.data();
        const arkasFallback = splitArkasCode(data.arkasCode || '');
        const accountFallback = splitAccountCode(data.accountCode || '');
        const activityCode =
          typeof data.activityCode === 'string'
            ? data.activityCode
            : arkasFallback.activityCode;
        const activityName =
          typeof data.activityName === 'string'
            ? data.activityName
            : arkasFallback.activityName;
        const accountNumber =
          typeof data.accountNumber === 'string'
            ? data.accountNumber
            : accountFallback.accountNumber;
        const accountName =
          typeof data.accountName === 'string'
            ? data.accountName
            : accountFallback.accountName;
        return {
          id: data.id || d.id,
          activityCode,
          activityName,
          arkasCode:
            data.arkasCode || combineArkasCode(activityCode, activityName),
          accountNumber,
          accountName,
          accountCode:
            data.accountCode || combineAccountCode(accountNumber, accountName),
          paymentDescription: data.paymentDescription || '',
        };
      });

      recipients = recSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          fullName: data.fullName || '',
          roleStatus: data.roleStatus || 'Honorer',
          nipOrNuptk: data.nipOrNuptk || '-',
          bankAccount: data.bankAccount || '-',
          signatureDataUrl:
            typeof data.signatureDataUrl === 'string'
              ? data.signatureDataUrl
              : '',
        };
      });

      archives = arcSnap.docs.map((d) => {
        const data = d.data();
        const arkasFallback = splitArkasCode(data.arkasCode || '');
        const accountFallback = splitAccountCode(data.accountCode || '');
        const activityCode =
          typeof data.activityCode === 'string'
            ? data.activityCode
            : arkasFallback.activityCode;
        const activityName =
          typeof data.activityName === 'string'
            ? data.activityName
            : arkasFallback.activityName;
        const accountNumber =
          typeof data.accountNumber === 'string'
            ? data.accountNumber
            : accountFallback.accountNumber;
        const accountName =
          typeof data.accountName === 'string'
            ? data.accountName
            : accountFallback.accountName;
        return {
          id: data.id || d.id,
          activityId: data.activityId || '',
          activityCode,
          activityName,
          arkasCode:
            data.arkasCode || combineArkasCode(activityCode, activityName),
          accountNumber,
          accountName,
          accountCode:
            data.accountCode || combineAccountCode(accountNumber, accountName),
          paymentDescription: data.paymentDescription || '',
          fiscalYear: data.fiscalYear || '2026',
          fundingSource: data.fundingSource || 'BOSP Reguler',
          periodStage: data.periodStage || '',
          placeAndDate: data.placeAndDate || '',
          attachmentTitle: data.attachmentTitle || '',
          printFont: data.printFont === 'arial' ? 'arial' : 'times',
          kwitansiConfig: normalizeKwitansiConfig(data.kwitansiConfig),
          items: Array.isArray(data.items)
            ? data.items.map((item) => ({
                ...item,
                unitHonor: Math.max(0, Number(item?.unitHonor) || 0),
                adminFee: Math.max(0, Number(item?.adminFee) || 0),
                pph21: Math.max(0, Number(item?.pph21) || 0),
              }))
            : [],
          totalGross: Number(data.totalGross) || 0,
          totalPph21: Number(data.totalPph21) || 0,
          totalNet: Number(data.totalNet) || 0,
          terbilangText: data.terbilangText || '',
          savedAt: data.savedAt || timestampToIso(data.updatedAt),
          attachmentCount: Math.max(0, Number(data.attachmentCount) || 0),
        };
      });

      archives.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.LIST,
        'activities | recipients | archives'
      );
    }
  } else if (isPrimary) {
    // Seed initial primary workspace data ONLY when !profileSnap.exists()
    schoolProfile = {
      ...DEFAULT_SCHOOL_PROFILE,
      updatedAt: new Date().toISOString(),
    };
    activities = [...DEFAULT_ACTIVITIES];
    recipients = [...DEFAULT_RECIPIENTS];
    archives = [];

    try {
      await setDoc(profileRef, {
        ...buildProfilePayload(DEFAULT_SCHOOL_PROFILE),
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await Promise.all([
        ...DEFAULT_ACTIVITIES.map((act) =>
          setDoc(doc(db, 'activities', act.id), {
            id: act.id,
            activityCode: act.activityCode.slice(0, 100),
            activityName: act.activityName.slice(0, 250),
            arkasCode: act.arkasCode.slice(0, 300),
            accountNumber: act.accountNumber.slice(0, 100),
            accountName: act.accountName.slice(0, 250),
            accountCode: act.accountCode.slice(0, 300),
            paymentDescription: act.paymentDescription.slice(0, 500),
            createdBy: uid,
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
        ...DEFAULT_RECIPIENTS.map((rec) =>
          setDoc(recipientDocRef(ws, rec.id), {
            id: rec.id,
            fullName: rec.fullName.slice(0, 200),
            roleStatus: rec.roleStatus.slice(0, 100),
            nipOrNuptk: rec.nipOrNuptk.slice(0, 100),
            bankAccount: rec.bankAccount.slice(0, 100),
            createdBy: uid,
            updatedBy: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  } else {
    // New isolated workspace: initialize empty starter profile & load global activities only
    const starterProfile = buildStarterWorkspaceProfile(workspaceName);
    schoolProfile = {
      ...starterProfile,
      updatedAt: new Date().toISOString(),
    };
    recipients = [];
    archives = [];

    try {
      await setDoc(profileRef, {
        ...buildProfilePayload(starterProfile),
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const actSnap = await getDocs(
        query(collection(db, 'activities'), limit(500))
      );
      activities = actSnap.docs.map((d) => {
        const data = d.data();
        const arkasFallback = splitArkasCode(data.arkasCode || '');
        const accountFallback = splitAccountCode(data.accountCode || '');
        const activityCode =
          typeof data.activityCode === 'string'
            ? data.activityCode
            : arkasFallback.activityCode;
        const activityName =
          typeof data.activityName === 'string'
            ? data.activityName
            : arkasFallback.activityName;
        const accountNumber =
          typeof data.accountNumber === 'string'
            ? data.accountNumber
            : accountFallback.accountNumber;
        const accountName =
          typeof data.accountName === 'string'
            ? data.accountName
            : accountFallback.accountName;
        return {
          id: data.id || d.id,
          activityCode,
          activityName,
          arkasCode:
            data.arkasCode || combineArkasCode(activityCode, activityName),
          accountNumber,
          accountName,
          accountCode:
            data.accountCode || combineAccountCode(accountNumber, accountName),
          paymentDescription: data.paymentDescription || '',
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  }

  return { schoolProfile, activities, recipients, archives };
}

export async function saveSchoolProfileCloud(
  uid: string,
  profile: SchoolProfile,
  workspaceId?: string
): Promise<void> {
  const ws = normalizeWorkspaceId(workspaceId);
  const path = `${workspacePrefix(ws)}school_profile/main`;
  const ref = schoolProfileDocRef(ws);
  try {
    const snap = await getDoc(ref);
    const payload = buildProfilePayload(profile);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertActivityCloud(
  uid: string,
  activity: MasterActivity,
  isNew: boolean
): Promise<void> {
  const path = `activities/${activity.id}`;
  const ref = doc(db, 'activities', activity.id);
  const activityCode = activity.activityCode.trim().slice(0, 100);
  const activityName = activity.activityName.trim().slice(0, 250);
  const arkasCode = (
    combineArkasCode(activityCode, activityName) ||
    activity.arkasCode.trim() ||
    '-'
  ).slice(0, 300);
  const accountNumber = activity.accountNumber.trim().slice(0, 100);
  const accountName = activity.accountName.trim().slice(0, 250);
  const accountCode = (
    combineAccountCode(accountNumber, accountName) ||
    activity.accountCode.trim() ||
    '-'
  ).slice(0, 300);
  const paymentDescription = activity.paymentDescription.trim().slice(0, 500);

  try {
    if (isNew) {
      await setDoc(ref, {
        id: activity.id,
        activityCode,
        activityName,
        arkasCode,
        accountNumber,
        accountName,
        accountCode,
        paymentDescription,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        activityCode,
        activityName,
        arkasCode,
        accountNumber,
        accountName,
        accountCode,
        paymentDescription,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteActivityCloud(activityId: string): Promise<void> {
  const path = `activities/${activityId}`;
  try {
    await deleteDoc(doc(db, 'activities', activityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeSignatureDataUrl(raw?: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.length > 150_000) return '';
  return /^data:image\/(png|jpeg|webp);base64,/.test(trimmed) ? trimmed : '';
}

export async function upsertRecipientCloud(
  uid: string,
  recipient: MasterRecipient,
  isNew: boolean,
  workspaceId?: string
): Promise<void> {
  const ws = normalizeWorkspaceId(workspaceId);
  const path = `${workspacePrefix(ws)}recipients/${recipient.id}`;
  const ref = recipientDocRef(ws, recipient.id);
  const signatureDataUrl = sanitizeSignatureDataUrl(recipient.signatureDataUrl);
  try {
    if (isNew) {
      await setDoc(ref, {
        id: recipient.id,
        fullName: recipient.fullName.trim().slice(0, 200),
        roleStatus: (recipient.roleStatus.trim() || 'Honorer').slice(0, 100),
        nipOrNuptk: (recipient.nipOrNuptk.trim() || '-').slice(0, 100),
        bankAccount: (recipient.bankAccount.trim() || '-').slice(0, 100),
        signatureDataUrl,
        createdBy: uid,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: recipient.fullName.trim().slice(0, 200),
        roleStatus: (recipient.roleStatus.trim() || 'Honorer').slice(0, 100),
        nipOrNuptk: (recipient.nipOrNuptk.trim() || '-').slice(0, 100),
        bankAccount: (recipient.bankAccount.trim() || '-').slice(0, 100),
        signatureDataUrl,
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      path
    );
  }
}

export async function deleteRecipientCloud(
  recipientId: string,
  workspaceId?: string
): Promise<void> {
  const ws = normalizeWorkspaceId(workspaceId);
  const path = `${workspacePrefix(ws)}recipients/${recipientId}`;
  try {
    await deleteDoc(recipientDocRef(ws, recipientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveArchiveCloud(
  uid: string,
  report: ArchivedSpjReport,
  isExisting: boolean,
  workspaceId?: string
): Promise<void> {
  const ws = normalizeWorkspaceId(workspaceId);
  const path = `${workspacePrefix(ws)}archives/${report.id}`;
  const ref = archiveDocRef(ws, report.id);
  const activityCode = (report.activityCode || '').trim().slice(0, 100);
  const activityName = (report.activityName || '').trim().slice(0, 250);
  const arkasCode = (
    combineArkasCode(activityCode, activityName) ||
    report.arkasCode.trim() ||
    '-'
  ).slice(0, 300);
  const accountNumber = (report.accountNumber || '').trim().slice(0, 100);
  const accountName = (report.accountName || '').trim().slice(0, 250);
  const accountCode = (
    combineAccountCode(accountNumber, accountName) ||
    report.accountCode.trim() ||
    '-'
  ).slice(0, 300);

  const fields = {
    activityId: (report.activityId || '').slice(0, 128),
    activityCode,
    activityName,
    arkasCode,
    accountNumber,
    accountName,
    accountCode,
    paymentDescription: (report.paymentDescription.trim() || '-').slice(0, 500),
    fiscalYear: (report.fiscalYear.trim() || '2026').slice(0, 20),
    fundingSource: (report.fundingSource.trim() || 'BOSP Reguler').slice(0, 100),
    periodStage: (report.periodStage.trim() || '-').slice(0, 150),
    placeAndDate: (report.placeAndDate.trim() || '-').slice(0, 150),
    attachmentTitle: (report.attachmentTitle.trim() || 'DAFTAR PENERIMA').slice(
      0,
      300
    ),
    printFont: report.printFont === 'arial' ? 'arial' : 'times',
    kwitansiConfig: normalizeKwitansiConfig(report.kwitansiConfig),
    items: report.items.slice(0, 100).map((item) => ({
      ...item,
      unitHonor: Math.max(0, Number(item.unitHonor) || 0),
      adminFee: Math.max(0, Number(item.adminFee) || 0),
      pph21: Math.max(0, Number(item.pph21) || 0),
    })),
    totalGross: Math.max(0, Number(report.totalGross) || 0),
    totalPph21: Math.max(0, Number(report.totalPph21) || 0),
    totalNet: Math.max(0, Number(report.totalNet) || 0),
    terbilangText: (report.terbilangText || 'Nol Rupiah').slice(0, 500),
    savedAt: (report.savedAt || new Date().toISOString()).slice(0, 60),
    attachmentCount: Math.max(
      0,
      Math.min(50, Math.round(Number(report.attachmentCount) || 0))
    ),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExisting) {
      await updateDoc(ref, fields);
    } else {
      await setDoc(ref, {
        id: report.id,
        ...fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isExisting ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

function normalizeAttachmentMime(raw: unknown): ReportAttachmentMimeType {
  if (
    raw === 'image/jpeg' ||
    raw === 'image/png' ||
    raw === 'image/webp' ||
    raw === 'application/pdf'
  ) {
    return raw;
  }
  return 'image/jpeg';
}

export async function listArchiveAttachmentsCloud(
  reportId: string,
  workspaceId?: string
): Promise<ReportAttachment[]> {
  const ws = normalizeWorkspaceId(workspaceId);
  const path = `${workspacePrefix(ws)}archives/${reportId}/attachments`;
  try {
    const q = query(
      attachmentsColRef(ws, reportId),
      where('reportId', '==', reportId),
      limit(20)
    );
    const snap = await getDocs(q);
    const list: ReportAttachment[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: data.id || d.id,
        fileName: typeof data.fileName === 'string' ? data.fileName : 'lampiran',
        caption: typeof data.caption === 'string' ? data.caption : '',
        mimeType: normalizeAttachmentMime(data.mimeType),
        sizeBytes: Math.max(1, Number(data.sizeBytes) || 1),
        dataUrl: typeof data.dataUrl === 'string' ? data.dataUrl : '',
        uploadedAt: data.uploadedAt || timestampToIso(data.updatedAt),
      };
    });
    list.sort((a, b) => (a.uploadedAt || '').localeCompare(b.uploadedAt || ''));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function syncArchiveAttachmentsCloud(
  uid: string,
  reportId: string,
  attachments: ReportAttachment[],
  workspaceId?: string
): Promise<void> {
  const ws = normalizeWorkspaceId(workspaceId);
  const parentPath = `${workspacePrefix(ws)}archives/${reportId}/attachments`;
  const bounded = attachments.slice(0, 10);

  let existingDocs: { id: string; caption: string; fileName: string; dataUrl: string }[] = [];
  try {
    const q = query(
      attachmentsColRef(ws, reportId),
      where('reportId', '==', reportId),
      limit(50)
    );
    const snap = await getDocs(q);
    existingDocs = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        caption: typeof data.caption === 'string' ? data.caption : '',
        fileName: typeof data.fileName === 'string' ? data.fileName : '',
        dataUrl: typeof data.dataUrl === 'string' ? data.dataUrl : '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, parentPath);
  }

  const existingMap = new Map(existingDocs.map((d) => [d.id, d]));
  const nextIds = new Set(bounded.map((a) => a.id));

  const ops: Promise<void>[] = [];

  for (const att of bounded) {
    const attRef = attachmentDocRef(ws, reportId, att.id);
    const fileName = (att.fileName.trim() || 'lampiran').slice(0, 200);
    const caption = (att.caption || '').trim().slice(0, 250);
    const mimeType = normalizeAttachmentMime(att.mimeType);
    const dataUrl = (att.dataUrl || '').slice(0, 650000);
    const sizeBytes = Math.max(1, Math.min(650000, Math.round(att.sizeBytes || 1)));
    const uploadedAt = (att.uploadedAt || new Date().toISOString()).slice(0, 60);

    const existing = existingMap.get(att.id);
    if (!existing) {
      ops.push(
        setDoc(attRef, {
          id: att.id,
          reportId,
          fileName,
          caption,
          mimeType,
          sizeBytes,
          dataUrl,
          uploadedAt,
          createdBy: uid,
          updatedBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((error) =>
          handleFirestoreError(error, OperationType.CREATE, `${parentPath}/${att.id}`)
        )
      );
    } else if (
      existing.caption !== caption ||
      existing.fileName !== fileName ||
      existing.dataUrl !== dataUrl
    ) {
      ops.push(
        updateDoc(attRef, {
          fileName,
          caption,
          mimeType,
          sizeBytes,
          dataUrl,
          uploadedAt,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        }).catch((error) =>
          handleFirestoreError(error, OperationType.UPDATE, `${parentPath}/${att.id}`)
        )
      );
    }
  }

  for (const prev of existingDocs) {
    if (!nextIds.has(prev.id)) {
      ops.push(
        deleteDoc(attachmentDocRef(ws, reportId, prev.id)).catch(
          (error) =>
            handleFirestoreError(
              error,
              OperationType.DELETE,
              `${parentPath}/${prev.id}`
            )
        )
      );
    }
  }

  await Promise.all(ops);
}

export async function deleteArchiveCloud(
  reportId: string,
  workspaceId?: string
): Promise<void> {
  const ws = normalizeWorkspaceId(workspaceId);
  const path = `${workspacePrefix(ws)}archives/${reportId}`;
  try {
    // Delete subcollection attachments first while parent doc still exists for rules check
    const attQuery = query(
      attachmentsColRef(ws, reportId),
      where('reportId', '==', reportId),
      limit(50)
    );
    const attSnap = await getDocs(attQuery);
    if (!attSnap.empty) {
      await Promise.all(attSnap.docs.map((d) => deleteDoc(d.ref)));
    }
    await deleteDoc(archiveDocRef(ws, reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
