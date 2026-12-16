"use client";

import { useState,useEffect,useMemo } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { getFunctions,httpsCallable } from "firebase/functions";
import { PC } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import { fetchJson } from '@/utils/fetchJson';
import { UserData,RoleUpdateData,DisplayNameUpdateData,UserRow,RoleDescriptions } from "./parts";

async function requestUsers() {
  const listUsers = httpsCallable(getFunctions(), 'listUsers');
  return (await listUsers()).data as UserData[];
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  const { data: pcs = [] } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: () => fetchJson('/api/data/pcs'),
  });
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<string>("");
  const [newCharacter, setNewCharacter] = useState<string>("");
  const [newDisplayName, setNewDisplayName] = useState<string>("");

  const roles = [
    { value: "player", label: "Player", description: "Standard user access" },
    { value: "dm", label: "Dungeon Master", description: "Enhanced campaign access" },
    { value: "admin", label: "Administrator", description: "Full system access" }
  ];

  const showUsers = (userData: UserData[]) => {
    const normalizeRole = (role: string) => role === 'admin' || role === 'dm' || role === 'player' ? role : 'player';
    setUsers(userData.map(u => ({ ...u, role: normalizeRole(u.role) })));
  };

  const showLoadFailure = (err: unknown) => setError(err instanceof Error ? err.message : "Failed to load users");

  const loadUsers = () => {
    setLoading(true);
    setError("");
    return requestUsers().then(showUsers, showLoadFailure).finally(() => setLoading(false));
  };

  const usersWithCharacters = useMemo(() =>
    users.map(user => ({
      ...user,
      assignedCharacter: pcs.find(pc => pc.player === user.uid)?.id || null,
    })),
    [users, pcs]
  );

  const updateUserRole = async (uid: string, role: string) => {
    setLoading(true);
    setError("");
    setSuccess("");
    const normalizedRole = role === 'admin' || role === 'dm' || role === 'player' ? role : 'player';

    try {
      const functions = getFunctions();
      const setUserRole = httpsCallable<RoleUpdateData>(functions, 'setUserRole');
      await setUserRole({ uid, role: normalizedRole });

      // Update local state and ensure we don't drop other edits
      setUsers((prev) => prev.map(user =>
        user.uid === uid ? { ...user, role: normalizedRole } : user
      ));

      setEditingUser(null);
      setNewRole("");
      setSuccess(`User role updated to ${normalizedRole} successfully!`);
      // Reload from server to reflect updated custom claims
      loadUsers();

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user role");
    } finally {
      setLoading(false);
    }
  };

  const updateUserDisplayName = async (uid: string, displayName: string) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const functions = getFunctions();
      const setUserDisplayName = httpsCallable<DisplayNameUpdateData>(functions, 'setUserDisplayName');
      await setUserDisplayName({ uid, displayName });

      const trimmed = displayName.trim();
      setUsers((prev) => prev.map(user =>
        user.uid === uid ? { ...user, displayName: trimmed } : user
      ));
      setSuccess(trimmed ? `Display name updated to ${trimmed} successfully!` : "Display name cleared successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update display name");
    } finally {
      setLoading(false);
    }
  };

  const updateCharacterAssignment = async (uid: string, characterId: string | null) => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Update PCs data
      const updatedPcs = pcs.map(pc => {
        // Remove assignment from previous character
        if (pc.player === uid) {
          return { ...pc, player: null };
        }
        // Assign to new character
        if (pc.id === characterId) {
          return { ...pc, player: uid };
        }
        return pc;
      });

      // Save to API
      const response = await authFetch('/api/data/pcs', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedPcs),
      });

      if (!response.ok) {
        throw new Error('Failed to save character assignment');
      }

      await queryClient.invalidateQueries({ queryKey: ['/api/data/pcs'] });

      const characterName = characterId ? pcs.find(pc => pc.id === characterId)?.name : 'None';
      setSuccess(`Character assignment updated to ${characterName} successfully!`);

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update character assignment");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveChanges = async () => {
    if (editingUser && (newRole || newCharacter !== undefined)) {
      const user = usersWithCharacters.find(u => u.uid === editingUser);
      if (!user) return;

      // Update display name if changed
      if (newDisplayName.trim() !== (user.displayName || "")) {
        await updateUserDisplayName(editingUser, newDisplayName);
      }

      // Update role if changed
      if (newRole && newRole !== user.role) {
        await updateUserRole(editingUser, newRole);
      }

      // Update character assignment if changed
      if (newCharacter !== undefined && newCharacter !== (user.assignedCharacter || "")) {
        await updateCharacterAssignment(editingUser, newCharacter || null);
      }

      setEditingUser(null);
      setNewRole("");
      setNewCharacter("");
      setNewDisplayName("");
    }
  };

  const handleEditRole = (user: UserData) => {
    setEditingUser(user.uid);
    setNewRole(user.role);
    setNewCharacter(user.assignedCharacter || "");
    setNewDisplayName(user.displayName || "");
    setError("");
    setSuccess("");
  };

  const handleSaveRole = () => {
    handleSaveChanges();
  };

  const handleCancelEdit = () => {
    setEditingUser(null);
    setNewRole("");
    setNewCharacter("");
    setNewDisplayName("");
    setError("");
  };

  const getRoleChipClass = (role: string) => {
    switch (role) {
      case "admin":  return "grim-chip is-blood";
      case "dm":     return "grim-chip is-ember";
      case "player":
      default:       return "grim-chip is-alive";
    }
  };

  const getRoleGlyph = (role: string) => {
    switch (role) {
      case "admin":  return "⚙";
      case "dm":     return "⚔";
      case "player":
      default:       return "⚑";
    }
  };

  const getInitials = (displayName?: string, email?: string) => {
    if (displayName) {
      const parts = displayName.trim().split(" ");
      return parts.length >= 2
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : displayName.slice(0, 2).toUpperCase();
    }
    if (email) return email.slice(0, 2).toUpperCase();
    return "⊕";
  };

  useEffect(() => {
    requestUsers().then(showUsers, showLoadFailure).finally(() => setLoading(false));
  }, []);

  return (
    <div className="pt-9 px-12 pb-20">

      {/* Page header */}
      <header className="flex items-end justify-between gap-6 mb-7">
        <div>
          <div className="grim-page-eyebrow">Behind the Screen &middot; Permissions</div>
          <h1 className="grim-page-title">User Management</h1>
          <p className="grim-page-sub">Manage roles and permissions — who may enter the Scriptorium.</p>
        </div>
        <button className="grim-btn is-ghost" onClick={loadUsers} disabled={loading}>
          {loading ? <span className="grim-flame inline-block" /> : "↺"} Refresh
        </button>
      </header>

      {/* Error banner */}
      {error && (
        <div
          className="border border-grim-blood-2 text-grim-error-text py-3 px-4 mb-4 font-body text-lg"
          style={{ background: "oklch(0.25 0.12 22 / 0.4)" }}
        >
          {error}
        </div>
      )}

      {/* Success banner */}
      {success && (
        <div className="bg-grim-success-bg border border-grim-moss text-grim-moss py-3 px-4 mb-4 font-body text-lg">
          {success}
        </div>
      )}

      {/* Role descriptions */}
      <RoleDescriptions />

      {/* Users list */}
      <section>
        <h2 className="grim-h-section">
          Souls Registered
          {usersWithCharacters.length > 0 && (
            <span className="font-display text-2xl text-grim-gold ml-3 font-normal tracking-widest">
              {usersWithCharacters.length}
            </span>
          )}
        </h2>

        {/* Loading — no users yet */}
        {loading && usersWithCharacters.length === 0 ? (
          <div className="grim-tome flex items-center justify-center gap-3.5 py-12 px-7">
            <span className="grim-flame inline-block" />
            <span className="font-body text-xl text-grim-ink-3">Consulting the registry…</span>
          </div>

        /* Empty state */
        ) : usersWithCharacters.length === 0 ? (
          <div className="grim-tome text-center py-14 px-7">
            <div className="font-display text-7xl text-grim-ink-4 mb-3.5">⊕</div>
            <div className="font-head text-xl tracking-widest uppercase text-grim-ink-3 mb-2">No souls registered</div>
            <div className="font-body text-lg text-grim-ink-4">No users are currently recorded in the Scriptorium.</div>
          </div>

        /* User rows */
        ) : (
          <div className="flex flex-col gap-2">

            {/* Optional header row */}
            <div
              className="grid gap-3 py-1 px-5.5 items-center"
              style={{ gridTemplateColumns: "1fr 160px 200px 130px 140px" }}
            >
              <span className="grim-label">Soul</span>
              <span className="grim-label">Role</span>
              <span className="grim-label">Character</span>
              <span className="grim-label">Last Sign-in</span>
              <span className="grim-label text-right">Edit</span>
            </div>

            {usersWithCharacters.map((user) => {
              const isEditing = editingUser === user.uid;
              const initials = getInitials(user.displayName, user.email);
              const charName = user.assignedCharacter
                ? (() => {
                    const pc = pcs.find(p => p.id === user.assignedCharacter);
                    return pc ? `${pc.name}${pc.nickname ? ` "${pc.nickname}"` : ""}` : "Unknown";
                  })()
                : "No Character";

              return (
                <UserRow key={user.uid} user={user} initials={initials} isEditing={isEditing} newDisplayName={newDisplayName} setNewDisplayName={setNewDisplayName} newRole={newRole} setNewRole={setNewRole} roles={roles} getRoleChipClass={getRoleChipClass} getRoleGlyph={getRoleGlyph} newCharacter={newCharacter} setNewCharacter={setNewCharacter} pcs={pcs} charName={charName} handleSaveRole={handleSaveRole} loading={loading} handleCancelEdit={handleCancelEdit} handleEditRole={handleEditRole} />
              );
            })}
          </div>
        )}
      </section>

    </div>
  );
}
