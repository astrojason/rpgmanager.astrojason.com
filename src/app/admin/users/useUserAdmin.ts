"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getFunctions, httpsCallable } from "firebase/functions";
import type { PC } from "@/types/interfaces";
import { authFetch } from "@/utils/authFetch";
import type { DisplayNameUpdateData, RoleUpdateData, UserData } from "./parts";

async function requestUsers() {
  const listUsers = httpsCallable(getFunctions(), 'listUsers');
  return (await listUsers()).data as UserData[];
}

/** The registered users, with the banners their loading and saving report to. */
export function useUserList(pcs: PC[]) {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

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

  useEffect(() => {
    requestUsers().then(showUsers, showLoadFailure).finally(() => setLoading(false));
  }, []);

  const usersWithCharacters = useMemo(() =>
    users.map(user => ({
      ...user,
      assignedCharacter: pcs.find(pc => pc.player === user.uid)?.id || null,
    })),
    [users, pcs]
  );

  return { users: usersWithCharacters, setUsers, loadUsers, loading, setLoading, error, setError, success, setSuccess };
}

type UserList = ReturnType<typeof useUserList>;

/** The three separate writes a user row can make. */
function useUserUpdates(pcs: PC[], { setUsers, loadUsers, setLoading, setError, setSuccess }: UserList, onRoleSaved: () => void) {
  const queryClient = useQueryClient();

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

      onRoleSaved();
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

  return { updateUserRole, updateUserDisplayName, updateCharacterAssignment };
}

/** The row being edited and its unsaved values. */
export function useUserEditor(pcs: PC[], list: UserList) {
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [newRole, setNewRole] = useState<string>("");
  const [newCharacter, setNewCharacter] = useState<string>("");
  const [newDisplayName, setNewDisplayName] = useState<string>("");
  const { users: usersWithCharacters, setError, setSuccess } = list;
  const { updateUserRole, updateUserDisplayName, updateCharacterAssignment } = useUserUpdates(pcs, list, () => {
    setEditingUser(null);
    setNewRole("");
  });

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

  return {
    editingUser, newRole, setNewRole, newCharacter, setNewCharacter, newDisplayName, setNewDisplayName,
    handleEditRole, handleSaveRole, handleCancelEdit,
  };
}
