export type PrintFontOption = 'times' | 'arial';
export type PrintScope = 'both' | 'kwitansi' | 'lampiran';
export type PrintPaperSize = 'a4' | 'f4';
export type SaveArchiveMode = 'update' | 'new';

export type UserRole = 'admin' | 'operator';
export type UserStatus = 'pending' | 'active' | 'disabled';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SignatureTransform {
  visible: boolean;
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface SchoolProfile {
  schoolName: string;
  addressRegion: string;
  principalName: string;
  principalNip: string;
  treasurerName: string;
  treasurerNip: string;
  letterheadLine1: string;
  letterheadLine2: string;
  letterheadLine3: string;
  letterheadSize1: number;
  letterheadSize2: number;
  letterheadSize3: number;
  logoLeftDataUrl: string;
  logoRightDataUrl: string;
  principalSignatureDataUrl?: string;
  treasurerSignatureDataUrl?: string;
  principalSignatureConfig?: SignatureTransform;
  treasurerSignatureConfig?: SignatureTransform;
  updatedAt?: string;
}

export interface MasterActivity {
  id: string;
  activityCode: string;
  activityName: string;
  arkasCode: string;
  accountNumber: string;
  accountName: string;
  accountCode: string;
  paymentDescription: string;
}

export interface MasterRecipient {
  id: string;
  fullName: string;
  roleStatus: string;
  nipOrNuptk: string;
  bankAccount: string;
}

export interface ReportLineItem {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientNip: string;
  recipientRoleStatus: string;
  recipientBank: string;
  executionDates: string;
  activityType: string;
  volumeUnit: string;
  unitHonor: number;
  adminFee?: number;
  pph21: number;
}

export interface ComputedLineItem extends ReportLineItem {
  adminFee: number;
  quantity: number;
  grossAmount: number;
  netAmount: number;
}

export interface SpjReportDraft {
  id: string;
  activityId: string;
  activityCode: string;
  activityName: string;
  arkasCode: string;
  accountNumber: string;
  accountName: string;
  accountCode: string;
  paymentDescription: string;
  fiscalYear: string;
  fundingSource: string;
  periodStage: string;
  placeAndDate: string;
  attachmentTitle: string;
  printFont: PrintFontOption;
  items: ReportLineItem[];
}

export type ReportAttachmentMimeType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'application/pdf';

export interface ReportAttachment {
  id: string;
  fileName: string;
  caption: string;
  mimeType: ReportAttachmentMimeType;
  sizeBytes: number;
  dataUrl: string;
  uploadedAt: string;
}

export interface ArchivedSpjReport extends SpjReportDraft {
  totalGross: number;
  totalPph21: number;
  totalNet: number;
  terbilangText: string;
  savedAt: string;
  attachmentCount?: number;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  schoolProfile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
}

export type ActiveTab =
  | 'dashboard'
  | 'report'
  | 'activities'
  | 'recipients'
  | 'profile'
  | 'users';
