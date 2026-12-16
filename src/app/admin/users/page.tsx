"use client";

import { useQuery } from "@tanstack/react-query";
import { PC } from "@/types/interfaces";
import { fetchJson } from '@/utils/fetchJson';
import { UserRow,RoleDescriptions } from "./parts";
import { getInitials,getRoleChipClass,getRoleGlyph,ROLES } from "./roles";
import { useUserEditor,useUserList } from "./useUserAdmin";

export default function UserManagementPage() {
  const { data: pcs = [] } = useQuery<PC[]>({
    queryKey: ['/api/data/pcs'],
    queryFn: () => fetchJson('/api/data/pcs'),
  });
  const list = useUserList(pcs);
  const { users: usersWithCharacters, loadUsers, loading, error, success } = list;
  const {
    editingUser, newRole, setNewRole, newCharacter, setNewCharacter, newDisplayName, setNewDisplayName,
    handleEditRole, handleSaveRole, handleCancelEdit,
  } = useUserEditor(pcs, list);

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
                <UserRow key={user.uid} user={user} initials={initials} isEditing={isEditing} newDisplayName={newDisplayName} setNewDisplayName={setNewDisplayName} newRole={newRole} setNewRole={setNewRole} roles={ROLES} getRoleChipClass={getRoleChipClass} getRoleGlyph={getRoleGlyph} newCharacter={newCharacter} setNewCharacter={setNewCharacter} pcs={pcs} charName={charName} handleSaveRole={handleSaveRole} loading={loading} handleCancelEdit={handleCancelEdit} handleEditRole={handleEditRole} />
              );
            })}
          </div>
        )}
      </section>

    </div>
  );
}
