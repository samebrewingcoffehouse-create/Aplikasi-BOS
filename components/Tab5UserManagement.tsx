'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  IdCard,
  Lock,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  User,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  PRIMARY_WORKSPACE_ID,
  UNASSIGNED_WORKSPACE_ID,
  formatNipDisplay,
  generateWorkspaceId,
  isSuperAdminEmail,
  sanitizeNipForStorage,
} from '@/lib/auth-constants';
import { createSecondaryAuthUser } from '@/lib/firebase';
import {
  createUserAccountDocAsAdmin,
  createWorkspaceMetaCloud,
  deleteUserAccountAsAdmin,
  updateUserAccountAsAdmin,
} from '@/lib/firestore-service';
import { UserAccount, UserRole, UserStatus, Workspace } from '@/lib/types';

interface Tab5UserManagementProps {
  currentAdminUid: string;
  currentWorkspaceId: string;
  currentWorkspaceName: string;
  isSuperAdmin: boolean;
  workspaces: Workspace[];
  users: UserAccount[];
  onUsersChanged: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

type StatusFilter = 'all' | UserStatus;

export default function Tab5UserManagement({
  currentAdminUid,
  currentWorkspaceId,
  currentWorkspaceName,
  isSuperAdmin,
  workspaces,
  users,
  onUsersChanged,
  onNotify,
}: Tab5UserManagementProps) {
  const [displayName, setDisplayName] = useState('');
  const [nip, setNip] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('operator');
  const [targetWorkspaceId, setTargetWorkspaceId] = useState<string>(
    currentWorkspaceId || PRIMARY_WORKSPACE_ID
  );
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [workspaceFilter, setWorkspaceFilter] = useState<string>('all');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editNip, setEditNip] = useState('');

  // Modal/Inline Penetapan Ruang Kerja (khusus Admin Utama saat menyetujui/memindahkan user)
  const [assigningUser, setAssigningUser] = useState<UserAccount | null>(null);
  const [assignMode, setAssignMode] = useState<'new_admin' | 'existing_operator'>(
    'new_admin'
  );
  const [assignWorkspaceName, setAssignWorkspaceName] = useState('');
  const [assignWorkspaceId, setAssignWorkspaceId] = useState(
    PRIMARY_WORKSPACE_ID
  );

  const pendingCount = users.filter((u) => u.status === 'pending').length;
  const activeCount = users.filter((u) => u.status === 'active').length;
  const disabledCount = users.filter((u) => u.status === 'disabled').length;

  const workspaceMap = new Map<string, string>();
  workspaceMap.set(PRIMARY_WORKSPACE_ID, 'Ruang Kerja Utama (Admin 1)');
  for (const ws of workspaces) {
    workspaceMap.set(ws.id, ws.name);
  }

  const getWorkspaceLabel = (u: UserAccount): string => {
    if (u.workspaceId === UNASSIGNED_WORKSPACE_ID) return 'Belum Ditugaskan';
    if (u.workspaceId === PRIMARY_WORKSPACE_ID) {
      return isSuperAdmin ? 'Ruang Kerja Utama' : currentWorkspaceName || 'Ruang Kerja Utama';
    }
    return workspaceMap.get(u.workspaceId) || u.workspaceName || u.workspaceId;
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!displayName.trim() || !email.trim() || password.length < 6) {
      setFormError(
        'Nama, email, dan kata sandi (minimal 6 karakter) wajib diisi.'
      );
      return;
    }

    const isCreatingNewAdminWorkspace = isSuperAdmin && role === 'admin';
    if (isCreatingNewAdminWorkspace && !newWorkspaceName.trim()) {
      setFormError('Nama Ruang Kerja / Sekolah baru wajib diisi.');
      return;
    }

    setIsCreating(true);
    try {
      const created = await createSecondaryAuthUser(
        email.trim(),
        password,
        displayName.trim()
      );

      let finalRole: UserRole = 'operator';
      let finalWorkspaceId = currentWorkspaceId || PRIMARY_WORKSPACE_ID;
      let finalWorkspaceName = currentWorkspaceName || 'Ruang Kerja Utama';

      if (isSuperAdmin) {
        if (isCreatingNewAdminWorkspace) {
          finalRole = 'admin';
          finalWorkspaceId = generateWorkspaceId();
          finalWorkspaceName = newWorkspaceName.trim().slice(0, 150);
          await createWorkspaceMetaCloud({
            id: finalWorkspaceId,
            name: finalWorkspaceName,
            ownerUid: created.uid,
            createdByUid: currentAdminUid,
          });
        } else {
          finalRole = 'operator';
          finalWorkspaceId = targetWorkspaceId || PRIMARY_WORKSPACE_ID;
          finalWorkspaceName =
            finalWorkspaceId === PRIMARY_WORKSPACE_ID
              ? 'Ruang Kerja Utama'
              : workspaceMap.get(finalWorkspaceId) || '';
        }
      }

      await createUserAccountDocAsAdmin({
        uid: created.uid,
        email: created.email,
        displayName: created.displayName,
        nip: sanitizeNipForStorage(nip),
        role: finalRole,
        status: 'active',
        workspaceId: finalWorkspaceId,
        workspaceName: finalWorkspaceName,
      });
      await onUsersChanged();
      setDisplayName('');
      setNip('');
      setEmail('');
      setPassword('');
      setRole('operator');
      setNewWorkspaceName('');
      setTargetWorkspaceId(currentWorkspaceId || PRIMARY_WORKSPACE_ID);
      onNotify(
        'success',
        isCreatingNewAdminWorkspace
          ? `Admin & ruang kerja baru "${finalWorkspaceName}" berhasil dibuat. Email verifikasi telah dikirim.`
          : `Akun ${created.displayName} berhasil dibuat dan email verifikasi telah dikirim.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuat akun pengguna baru.';
      setFormError(
        msg.includes('auth/email-already-in-use')
          ? 'Email tersebut sudah terdaftar di Firebase Auth.'
          : msg
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleStartEditIdentity = (target: UserAccount) => {
    setEditingUid(target.uid);
    setEditName(target.displayName);
    setEditNip(target.nip || '');
    setConfirmDeleteUid(null);
  };

  const handleSaveIdentity = async (target: UserAccount) => {
    const cleanName = editName.trim();
    const cleanNip = sanitizeNipForStorage(editNip);
    if (!cleanName) {
      onNotify('error', 'Nama lengkap pengguna tidak boleh kosong.');
      return;
    }
    setBusyUid(target.uid);
    try {
      await updateUserAccountAsAdmin(target.uid, {
        displayName: cleanName,
        nip: cleanNip,
        role: target.role,
        status: target.status,
        isSuperAdminCaller: isSuperAdmin,
      });
      await onUsersChanged();
      setEditingUid(null);
      onNotify('success', `Identitas & NIP ${cleanName} berhasil diperbarui.`);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan identitas.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleUpdateUser = async (
    target: UserAccount,
    nextRole: UserRole,
    nextStatus: UserStatus,
    successMsg: string
  ) => {
    setBusyUid(target.uid);
    try {
      await updateUserAccountAsAdmin(target.uid, {
        displayName: target.displayName,
        role: isSuperAdmin ? nextRole : undefined,
        status: nextStatus,
        isSuperAdminCaller: isSuperAdmin,
      });
      await onUsersChanged();
      onNotify('success', successMsg);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal memperbarui pengguna.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleOpenAssignModal = (target: UserAccount) => {
    setAssigningUser(target);
    setAssignMode(
      target.workspaceId === UNASSIGNED_WORKSPACE_ID
        ? 'new_admin'
        : 'existing_operator'
    );
    setAssignWorkspaceName(
      target.workspaceName || `Ruang Kerja ${target.displayName}`
    );
    setAssignWorkspaceId(
      target.workspaceId && target.workspaceId !== UNASSIGNED_WORKSPACE_ID
        ? target.workspaceId
        : PRIMARY_WORKSPACE_ID
    );
  };

  const handleConfirmAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningUser || !isSuperAdmin) return;
    if (assignMode === 'new_admin' && !assignWorkspaceName.trim()) {
      onNotify('error', 'Nama ruang kerja / sekolah baru wajib diisi.');
      return;
    }

    setBusyUid(assigningUser.uid);
    try {
      let nextRole: UserRole = 'operator';
      let nextWsId = assignWorkspaceId || PRIMARY_WORKSPACE_ID;
      let nextWsName =
        nextWsId === PRIMARY_WORKSPACE_ID
          ? 'Ruang Kerja Utama'
          : workspaceMap.get(nextWsId) || '';

      if (assignMode === 'new_admin') {
        nextRole = 'admin';
        nextWsId = generateWorkspaceId();
        nextWsName = assignWorkspaceName.trim().slice(0, 150);
        await createWorkspaceMetaCloud({
          id: nextWsId,
          name: nextWsName,
          ownerUid: assigningUser.uid,
          createdByUid: currentAdminUid,
        });
      }

      await updateUserAccountAsAdmin(assigningUser.uid, {
        displayName: assigningUser.displayName,
        role: nextRole,
        status: 'active',
        workspaceId: nextWsId,
        workspaceName: nextWsName,
        isSuperAdminCaller: true,
      });
      await onUsersChanged();
      onNotify(
        'success',
        assignMode === 'new_admin'
          ? `${assigningUser.displayName} ditetapkan sebagai Admin ruang kerja "${nextWsName}".`
          : `${assigningUser.displayName} ditempatkan sebagai Operator di "${nextWsName || 'Ruang Kerja Utama'}".`
      );
      setAssigningUser(null);
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'Gagal menetapkan ruang kerja pengguna.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    setBusyUid(uid);
    try {
      await deleteUserAccountAsAdmin(uid);
      await onUsersChanged();
      setConfirmDeleteUid(null);
      onNotify('success', 'Data pengguna berhasil dihapus dari daftar.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Gagal menghapus pengguna.'
      );
    } finally {
      setBusyUid(null);
    }
  };

  const normalized = searchQuery.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    if (isSuperAdmin && workspaceFilter !== 'all') {
      if (u.workspaceId !== workspaceFilter) return false;
    }
    if (!normalized) return true;
    return (
      u.displayName.toLowerCase().includes(normalized) ||
      (u.nip || '').toLowerCase().includes(normalized) ||
      u.email.toLowerCase().includes(normalized) ||
      u.role.toLowerCase().includes(normalized) ||
      getWorkspaceLabel(u).toLowerCase().includes(normalized)
    );
  });

  return (
    <div className="space-y-3.5">
      {/* Ringkasan Statistik Pengguna */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200/80 rounded-xl px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>{isSuperAdmin ? 'Total Akun' : 'Operator Ruang Kerja'}</span>
            <Users className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
            {users.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Menunggu Persetujuan</span>
            <Clock className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="font-mono tabular-nums text-xl font-bold text-amber-700 mt-1">
            {pendingCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Akun Aktif</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 mt-1">
            {activeCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-xl px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>{isSuperAdmin ? 'Ruang Kerja Terpisah' : 'Akun Nonaktif'}</span>
            {isSuperAdmin ? (
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
            ) : (
              <ShieldOff className="w-3.5 h-3.5 text-slate-400" />
            )}
          </div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-700 mt-1">
            {isSuperAdmin ? workspaces.length + 1 : disabledCount}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[335px_minmax(0,1fr)] gap-3.5 items-start">
        {/* Form Tambah Pengguna Langsung oleh Admin */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="pb-3 border-b border-slate-200 mb-3">
            <h1 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-700 shrink-0" />
              {isSuperAdmin ? 'Tambah Akun / Ruang Kerja' : 'Tambah Operator Sekolah'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSuperAdmin
                ? 'Buat Admin dengan database ruang kerja baru, atau tambahkan Operator ke ruang kerja tertentu.'
                : `Buat akun Operator baru khusus untuk ruang kerja "${currentWorkspaceName}".`}
            </p>
          </div>

          {formError && (
            <div className="flex items-start gap-2 p-3 mb-4 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleCreateUser} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap &amp; Gelar
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Siti Aminah"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                NIP (Identitas Pengguna)
              </label>
              <div className="relative">
                <IdCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="Contoh: 199008252025211133"
                  className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@sekolah.sch.id"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kata Sandi Awal
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>

            {isSuperAdmin ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Peran Akses
                  </label>
                  <select
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value === 'admin' ? 'admin' : 'operator')
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="operator">Operator / Bendahara</option>
                    <option value="admin">Admin Ruang Kerja Baru (Terpisah)</option>
                  </select>
                </div>

                {role === 'admin' ? (
                  <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg space-y-1.5">
                    <label className="block text-xs font-semibold text-blue-900">
                      Nama Ruang Kerja / Sekolah Baru
                    </label>
                    <input
                      type="text"
                      required
                      value={newWorkspaceName}
                      onChange={(e) => setNewWorkspaceName(e.target.value)}
                      placeholder="Contoh: SD Negeri Sukamaju II"
                      className="w-full px-3 py-1.5 text-sm bg-white border border-blue-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <p className="text-[11px] text-blue-800/80 leading-snug">
                      Profil sekolah, penerima, laporan, lampiran, dan operatornya akan terpisah penuh dari Admin 1. Hanya Master Kegiatan yang dipakai bersama.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Ruang Kerja Penempatan
                    </label>
                    <select
                      value={targetWorkspaceId}
                      onChange={(e) => setTargetWorkspaceId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value={PRIMARY_WORKSPACE_ID}>
                        Ruang Kerja Utama (Admin 1)
                      </option>
                      {workspaces.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            ) : (
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md text-[11px] text-slate-600 flex items-start gap-2">
                <Building2 className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  Akun baru otomatis terdaftar sebagai <strong>Operator</strong> di ruang kerja <strong>{currentWorkspaceName}</strong>.
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isCreating}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {isCreating
                ? 'Membuat Akun...'
                : isSuperAdmin && role === 'admin'
                  ? 'Buat Admin & Ruang Kerja'
                  : 'Buat Akun & Aktifkan'}
            </button>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Pengguna baru akan menerima tautan verifikasi email dan dapat langsung masuk setelah email diverifikasi.
            </p>
          </form>
        </section>

        {/* Tabel Daftar Pengguna & Persetujuan */}
        <section className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 flex items-center gap-2">
                  <UserCog className="w-4 h-4 text-blue-700 shrink-0" />
                  {isSuperAdmin
                    ? 'Manajemen User & Ruang Kerja'
                    : `Tim Operator (${currentWorkspaceName})`}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isSuperAdmin
                    ? 'Setujui pendaftar baru sebagai Admin ruang kerja terpisah atau Operator pada ruang kerja tertentu.'
                    : 'Kelola akun Operator yang memiliki akses ke data ruang kerja sekolah Anda.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama, NIP, email..."
                    className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onUsersChanged()}
                  title="Muat ulang daftar pengguna"
                  className="p-2 text-slate-600 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                  aria-label="Muat ulang daftar pengguna"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit border border-slate-200">
                {(
                  [
                    { id: 'all', label: 'Semua', icon: Users },
                    { id: 'pending', label: 'Menunggu', icon: Clock },
                    { id: 'active', label: 'Aktif', icon: CheckCircle2 },
                    { id: 'disabled', label: 'Nonaktif', icon: ShieldOff },
                  ] as {
                    id: StatusFilter;
                    label: string;
                    icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map((tab) => {
                  const TabIcon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        statusFilter === tab.id
                          ? 'bg-white text-blue-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <TabIcon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {isSuperAdmin && (
                <select
                  value={workspaceFilter}
                  onChange={(e) => setWorkspaceFilter(e.target.value)}
                  aria-label="Filter ruang kerja"
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="all">Semua Ruang Kerja</option>
                  <option value={PRIMARY_WORKSPACE_ID}>
                    Ruang Kerja Utama (Admin 1)
                  </option>
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name}
                    </option>
                  ))}
                  <option value={UNASSIGNED_WORKSPACE_ID}>
                    Belum Ditugaskan
                  </option>
                </select>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              Tidak ada pengguna yang sesuai dengan filter atau pencarian saat ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-2 px-3 w-10 text-center">No</th>
                    <th className="py-2 px-3">Nama, NIP &amp; Email</th>
                    {isSuperAdmin && (
                      <th className="py-2 px-3 w-44">Ruang Kerja</th>
                    )}
                    <th className="py-2 px-3 w-28">Peran</th>
                    <th className="py-2 px-3 w-28">Status</th>
                    <th className="py-2 px-3 text-right w-56">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((u, idx) => {
                    const isSelf = u.uid === currentAdminUid;
                    const isTargetSuperAdmin = isSuperAdminEmail(u.email);
                    const isBusy = busyUid === u.uid;
                    const isUnassigned =
                      u.workspaceId === UNASSIGNED_WORKSPACE_ID;
                    const canManageTarget =
                      isSuperAdmin
                        ? !isSelf && !isTargetSuperAdmin
                        : !isSelf && u.role === 'operator';
                    return (
                      <tr
                        key={u.uid}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-2 px-3 text-center text-xs font-mono tabular-nums text-slate-500 align-top">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3 align-top">
                          {editingUid === u.uid ? (
                            <div className="space-y-1.5 max-w-xs">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder="Nama lengkap"
                                className="w-full px-2.5 py-1 text-xs bg-white border border-blue-400 rounded text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                              <input
                                type="text"
                                inputMode="numeric"
                                value={editNip}
                                onChange={(e) => setEditNip(e.target.value)}
                                placeholder="NIP (18 digit)"
                                className="w-full px-2.5 py-1 text-xs font-mono bg-white border border-blue-400 rounded text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                              <div className="text-[11px] font-mono text-slate-400">
                                {u.email}
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="font-medium text-slate-900">
                                {u.displayName}{' '}
                                {isSelf && (
                                  <span className="text-xs font-normal text-blue-700">
                                    (Anda)
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-mono text-slate-600 mt-0.5 flex items-center gap-1.5">
                                <IdCard className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>
                                  {u.nip
                                    ? `NIP ${formatNipDisplay(u.nip)}`
                                    : 'NIP belum diisi'}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                {u.email}
                              </div>
                            </>
                          )}
                        </td>
                        {isSuperAdmin && (
                          <td className="py-2 px-3 align-top">
                            <div
                              className={`text-xs font-medium ${
                                isUnassigned
                                  ? 'text-amber-700'
                                  : u.workspaceId === PRIMARY_WORKSPACE_ID
                                    ? 'text-blue-800'
                                    : 'text-slate-700'
                              }`}
                            >
                              {getWorkspaceLabel(u)}
                            </div>
                            {canManageTarget && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleOpenAssignModal(u)}
                                className="mt-1 text-[11px] font-medium text-blue-700 hover:underline disabled:opacity-50"
                              >
                                {isUnassigned ? 'Tetapkan Ruang Kerja' : 'Ubah Penempatan'}
                              </button>
                            )}
                          </td>
                        )}
                        <td className="py-2 px-3 align-top">
                          {isTargetSuperAdmin ? (
                            <span className="text-xs font-semibold text-blue-800">
                              Admin Utama
                            </span>
                          ) : isSuperAdmin && !isSelf && !isUnassigned ? (
                            <select
                              disabled={isBusy}
                              value={u.role}
                              onChange={(e) => {
                                const nextRole =
                                  e.target.value === 'admin' ? 'admin' : 'operator';
                                handleUpdateUser(
                                  u,
                                  nextRole,
                                  u.status,
                                  `Peran ${u.displayName} diubah menjadi ${
                                    nextRole === 'admin' ? 'Admin' : 'Operator'
                                  }.`
                                );
                              }}
                              className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-800 disabled:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                            >
                              <option value="operator">Operator</option>
                              <option value="admin">Admin</option>
                            </select>
                          ) : (
                            <span className="text-xs font-medium text-slate-700">
                              {u.role === 'admin' ? 'Admin' : 'Operator'}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 align-top">
                          {u.status === 'active' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Aktif
                            </span>
                          ) : u.status === 'pending' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              Menunggu
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                              <ShieldOff className="w-3.5 h-3.5 text-red-600" />
                              Nonaktif
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right align-top whitespace-nowrap">
                          {editingUid === u.uid ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSaveIdentity(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-blue-700 rounded hover:bg-blue-800 disabled:opacity-50"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Simpan
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingUid(null)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200"
                              >
                                <X className="w-3.5 h-3.5" />
                                Batal
                              </button>
                            </div>
                          ) : isSelf ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStartEditIdentity(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit NIP
                              </button>
                              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                                <Shield className="w-3.5 h-3.5" />
                                Aktif
                              </span>
                            </div>
                          ) : !canManageTarget ? (
                            <span className="text-[11px] text-slate-400">
                              Terkunci
                            </span>
                          ) : confirmDeleteUid === u.uid ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteUser(u.uid)}
                                className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 rounded hover:bg-red-700"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteUid(null)}
                                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 rounded hover:bg-slate-200"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStartEditIdentity(u)}
                                title="Edit Nama & NIP"
                                aria-label={`Edit Nama dan NIP ${u.displayName}`}
                                className="p-1.5 text-slate-500 hover:text-blue-700 rounded hover:bg-blue-50 transition-colors"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {u.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    isSuperAdmin && isUnassigned
                                      ? handleOpenAssignModal(u)
                                      : handleUpdateUser(
                                          u,
                                          u.role,
                                          'active',
                                          `Akun ${u.displayName} disetujui dan diaktifkan.`
                                        )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 rounded hover:bg-emerald-700 disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Setujui
                                </button>
                              )}
                              {u.status === 'active' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateUser(
                                      u,
                                      u.role,
                                      'disabled',
                                      `Akun ${u.displayName} dinonaktifkan.`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded hover:bg-amber-100 disabled:opacity-50"
                                >
                                  <ShieldOff className="w-3.5 h-3.5" />
                                  Nonaktifkan
                                </button>
                              )}
                              {u.status === 'disabled' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateUser(
                                      u,
                                      u.role,
                                      'active',
                                      `Akun ${u.displayName} diaktifkan kembali.`
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 disabled:opacity-50"
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Aktifkan
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteUid(u.uid)}
                                aria-label={`Hapus ${u.displayName}`}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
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

      {/* Modal Penetapan Ruang Kerja (Khusus Admin Utama) */}
      {isSuperAdmin && assigningUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Tetapkan Ruang Kerja
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {assigningUser.displayName} · {assigningUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssigningUser(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmAssign} className="p-5 space-y-4">
              <div className="space-y-2">
                <label className="flex items-start gap-2.5 p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors border-slate-200">
                  <input
                    type="radio"
                    name="assignMode"
                    checked={assignMode === 'new_admin'}
                    onChange={() => setAssignMode('new_admin')}
                    className="mt-0.5 text-blue-700"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Jadikan Admin Ruang Kerja Baru
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Membuat database terpisah khusus untuk Admin ini. Master Kegiatan tetap bersama.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-2.5 p-3 border rounded-lg cursor-pointer hover:bg-slate-50 transition-colors border-slate-200">
                  <input
                    type="radio"
                    name="assignMode"
                    checked={assignMode === 'existing_operator'}
                    onChange={() => setAssignMode('existing_operator')}
                    className="mt-0.5 text-blue-700"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Gabungkan sebagai Operator
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Menempatkan pengguna ke salah satu ruang kerja yang sudah ada.
                    </div>
                  </div>
                </label>
              </div>

              {assignMode === 'new_admin' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Ruang Kerja / Sekolah Baru
                  </label>
                  <input
                    type="text"
                    required
                    value={assignWorkspaceName}
                    onChange={(e) => setAssignWorkspaceName(e.target.value)}
                    placeholder="Contoh: SD Negeri Sukamaju II"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pilih Ruang Kerja Tujuan
                  </label>
                  <select
                    value={assignWorkspaceId}
                    onChange={(e) => setAssignWorkspaceId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value={PRIMARY_WORKSPACE_ID}>
                      Ruang Kerja Utama (Admin 1)
                    </option>
                    {workspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAssigningUser(null)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyUid === assigningUser.uid}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  {busyUid === assigningUser.uid ? 'Menyimpan...' : 'Simpan & Aktifkan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
