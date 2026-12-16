"use client";

import { PC } from "@/types/interfaces";
import type { Dispatch,SetStateAction } from "react";

export interface UserData {
  uid: string;
  email: string;
  role: string;
  displayName?: string;
  lastSignIn?: string;
  created?: string;
  assignedCharacter?: string | null; // PC ID
}

export interface RoleUpdateData {
  uid: string;
  role: string;
}

export interface DisplayNameUpdateData {
  uid: string;
  displayName: string;
}

export const ROLE_AVATAR_BG: Record<string, string> = {
  admin:  "linear-gradient(180deg, oklch(0.40 0.16 22), oklch(0.28 0.14 22))",
  dm:     "linear-gradient(180deg, oklch(0.40 0.12 40), oklch(0.28 0.08 35))",
  player: "linear-gradient(180deg, oklch(0.38 0.09 145), oklch(0.24 0.06 145))",
};

export const ROLE_AVATAR_BORDER: Record<string, string> = {
  admin:  "var(--grim-blood-2)",
  dm:     "var(--grim-ember)",
  player: "oklch(0.55 0.090 145)",
};

export const SELECT_CLASS = "bg-grim-bg-3 border border-grim-line-2 text-grim-ink font-body text-lg py-1.5 px-2.5 outline-none rounded-xs";

export function RoleDescriptions() {
  return (
    <section className="mb-7">
      <h2 className="grim-h-section">Roles of the Realm</h2>
      <div className="grid grid-cols-3 gap-3.5">

        {/* Admin */}
        <div className="grim-tome py-5 px-5.5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="font-display text-4xl text-grim-blood-2">⚙</span>
            <span className="font-head text-xl tracking-widest uppercase text-grim-ink">Administrator</span>
          </div>
          <span className="grim-chip is-blood mb-2.5">admin</span>
          <p className="font-body text-lg text-grim-ink-3 mt-2.5 mx-0 mb-0">Full system access</p>
        </div>

        {/* DM */}
        <div className="grim-tome py-5 px-5.5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="font-display text-4xl text-grim-ember">⚔</span>
            <span className="font-head text-xl tracking-widest uppercase text-grim-ink">Dungeon Master</span>
          </div>
          <span className="grim-chip is-ember mb-2.5">dm</span>
          <p className="font-body text-lg text-grim-ink-3 mt-2.5 mx-0 mb-0">Enhanced campaign access</p>
        </div>

        {/* Player */}
        <div className="grim-tome py-5 px-5.5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="font-display text-4xl text-grim-moss">⚑</span>
            <span className="font-head text-xl tracking-widest uppercase text-grim-ink">Player</span>
          </div>
          <span className="grim-chip is-alive mb-2.5">player</span>
          <p className="font-body text-lg text-grim-ink-3 mt-2.5 mx-0 mb-0">Standard user access</p>
        </div>

      </div>
    </section>
  );
}

export function UserRow({ user, initials, isEditing, newDisplayName, setNewDisplayName, newRole, setNewRole, roles, getRoleChipClass, getRoleGlyph, newCharacter, setNewCharacter, pcs, charName, handleSaveRole, loading, handleCancelEdit, handleEditRole }: {
  user: { assignedCharacter: string | null; uid: string; email: string; role: string; displayName?: string | undefined; lastSignIn?: string | undefined; created?: string | undefined; };
  initials: string;
  isEditing: boolean;
  newDisplayName: string;
  setNewDisplayName: Dispatch<SetStateAction<string>>;
  newRole: string;
  setNewRole: Dispatch<SetStateAction<string>>;
  roles: { value: string; label: string; description: string; }[];
  getRoleChipClass: (role: string) => "grim-chip is-blood" | "grim-chip is-ember" | "grim-chip is-alive";
  getRoleGlyph: (role: string) => "⚙" | "⚔" | "⚑";
  newCharacter: string;
  setNewCharacter: Dispatch<SetStateAction<string>>;
  pcs: PC[];
  charName: string;
  handleSaveRole: () => void;
  loading: boolean;
  handleCancelEdit: () => void;
  handleEditRole: (user: UserData) => void;
}) {
  return (
    <div
      key={user.uid}
      className="grim-tome grid gap-3 py-3.5 px-5.5 items-center"
      style={{ gridTemplateColumns: "1fr 160px 200px 130px 140px" }}
    >
      {/* Avatar + name/email */}
      <Identity user={user} initials={initials} isEditing={isEditing} newDisplayName={newDisplayName} setNewDisplayName={setNewDisplayName} />

      {/* Role */}
      <div>
        {isEditing ? (
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className={SELECT_CLASS}
          >
            {roles.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
        ) : (
          <span className={getRoleChipClass(user.role)}>
            {getRoleGlyph(user.role)} {roles.find(r => r.value === user.role)?.label || user.role}
          </span>
        )}
      </div>

      {/* Character */}
      <CharacterCell isEditing={isEditing} newCharacter={newCharacter} setNewCharacter={setNewCharacter} pcs={pcs} user={user} charName={charName} />

      {/* Last sign-in */}
      <div className="grim-mono text-sm text-grim-ink-4 tracking-widest">
        {user.lastSignIn ? new Date(user.lastSignIn).toLocaleDateString() : "Never"}
      </div>

      {/* Actions */}
      <RowActions isEditing={isEditing} handleSaveRole={handleSaveRole} loading={loading} handleCancelEdit={handleCancelEdit} handleEditRole={handleEditRole} user={user} />

    </div>
  );
}

export function Identity({ user, initials, isEditing, newDisplayName, setNewDisplayName }: {
  user: { assignedCharacter: string | null; uid: string; email: string; role: string; displayName?: string | undefined; lastSignIn?: string | undefined; created?: string | undefined; };
  initials: string;
  isEditing: boolean;
  newDisplayName: string;
  setNewDisplayName: Dispatch<SetStateAction<string>>;
}) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div
        className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center font-display text-lg border"
        style={{
          background: ROLE_AVATAR_BG[user.role] ?? ROLE_AVATAR_BG.player,
          borderColor: ROLE_AVATAR_BORDER[user.role] ?? ROLE_AVATAR_BORDER.player,
          color: "oklch(0.92 0.04 80)",
          boxShadow: "inset 0 1px 0 oklch(0.90 0.10 80 / 0.15)",
        }}
      >
        {initials}
      </div>
      <div className="min-w-0">
        {isEditing ? (
          <input
            type="text"
            value={newDisplayName}
            onChange={(e) => setNewDisplayName(e.target.value)}
            placeholder="Display name"
            aria-label="Display name"
            className={`${SELECT_CLASS} w-full`}
          />
        ) : (
          <div className="font-head text-lg tracking-wider text-grim-ink truncate">
            {user.displayName || "Unknown"}
          </div>
        )}
        <div className="grim-mono text-sm text-grim-ink-3 tracking-widest truncate">
          {user.email}
        </div>
      </div>
    </div>
  );
}

export function CharacterCell({ isEditing, newCharacter, setNewCharacter, pcs, user, charName }: {
  isEditing: boolean;
  newCharacter: string;
  setNewCharacter: Dispatch<SetStateAction<string>>;
  pcs: PC[];
  user: { assignedCharacter: string | null; uid: string; email: string; role: string; displayName?: string | undefined; lastSignIn?: string | undefined; created?: string | undefined; };
  charName: string;
}) {
  return (
    <div>
      {isEditing ? (
        <select
          value={newCharacter}
          onChange={(e) => setNewCharacter(e.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">No Character</option>
          {pcs
            .filter(pc => !pc.player || pc.player === user.uid || pc.id === newCharacter)
            .map((pc) => (
            <option key={pc.id} value={pc.id}>
              {pc.name} {pc.nickname ? `"${pc.nickname}"` : ""}
            </option>
          ))}
        </select>
      ) : (
        <span className={`font-body text-lg ${user.assignedCharacter ? "text-grim-ink-2" : "text-grim-ink-4"}`}>
          {charName}
        </span>
      )}
    </div>
  );
}

export function RowActions({ isEditing, handleSaveRole, loading, handleCancelEdit, handleEditRole, user }: {
  isEditing: boolean;
  handleSaveRole: () => void;
  loading: boolean;
  handleCancelEdit: () => void;
  handleEditRole: (user: UserData) => void;
  user: { assignedCharacter: string | null; uid: string; email: string; role: string; displayName?: string | undefined; lastSignIn?: string | undefined; created?: string | undefined; };
}) {
  return (
    <div className="flex gap-2 justify-end items-center">
      {isEditing ? (
        <>
          <button
            className="grim-btn is-ember py-1.5 px-3 text-sm"
            onClick={handleSaveRole}
            disabled={loading}
          >
            {loading ? <span className="grim-flame inline-block w-1.5 h-1.5" /> : "✓"} Save
          </button>
          <button
            className="grim-btn is-ghost py-1.5 px-3 text-sm text-grim-blood-2 border-grim-blood-2"
            onClick={handleCancelEdit}
          >
            Cancel
          </button>
        </>
      ) : (
        <button
          className="grim-btn is-ghost py-1.5 px-3 text-sm"
          onClick={() => handleEditRole(user)}
        >
          ✎ Edit
        </button>
      )}
    </div>
  );
}
