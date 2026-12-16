"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { NPC, Deity } from "@/types/interfaces";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import ErrorBlock from "@/components/ErrorBlock";
import ConfirmModal from "@/components/ConfirmModal";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { safeImageSrc } from "@/utils/sanitize";
import { Appearances, ConnectedSouls, DevotionList, PartyNotes, MasterNotes, RoleplayingNotes, Background, StatStrip, StatusChips, NameHeading, Portrait, TopBar, PortraitLightbox, EditNpcModal } from "./parts";
import { hasValidImage, isNameHidden, npcDisplayName } from "./names";
import { useDmMode } from "@/hooks/useDmMode";
import { useRecordEditor } from "@/hooks/useRecordEditor";
import { useNpcDetail } from "./useNpcDetail";

export default function NPCDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const [showFullImage, setShowFullImage] = useState(false);

  const userId = useEffectiveUserId();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const [dmMode, setDmMode] = useDmMode(isDM || isAdmin);

  usePageTracking();

  const { npc, allNpcs, loading, notFound, appearances, deities, getFactionName, autoLinkEntities, linkEntities, linkableNpcs } = useNpcDetail(id, dmMode);
  const displayName = (n: NPC) => npcDisplayName(n, dmMode);

  const {
    error, setError, showEditForm, setShowEditForm, editing: editingNPC, setEditing: setEditingNPC,
    startEditing, save: handleSaveNPC, askDelete: handleDeleteNPC, saveNotes: handleUpdateNPCNotes, confirmState, closeConfirm,
  } = useRecordEditor({ url: "/api/data/npcs", listPath: "/campaign/npcs", noun: "NPC", record: npc });

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the codex&hellip;
        </div>
      </div>
    );
  }

  if (notFound || !npc) {
    return (
      <div className="pt-9 px-14 pb-20">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/npcs")}>‹ Back to the Codex</button>
        <div className="mt-8 text-center text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3">~ soul not found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">No record of this soul in the codex</div>
        </div>
      </div>
    );
  }

  const selectedNpcImage = safeImageSrc(npc.image);

  return (
    <>
      <EditNpcModal showEditForm={showEditForm} isAdmin={isAdmin} editingNPC={editingNPC} setEditingNPC={setEditingNPC} linkEntities={linkEntities} userId={userId} error={error} setError={setError} handleSaveNPC={handleSaveNPC} setShowEditForm={setShowEditForm} linkableNpcs={linkableNpcs} />

      {/* Full image modal */}
      <PortraitLightbox showFullImage={showFullImage} setShowFullImage={setShowFullImage} selectedNpcImage={selectedNpcImage} displayName={displayName} npc={npc} />

      {/* NPC DETAIL */}
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">

        {error && <ErrorBlock error={error} onDismiss={() => setError("")} />}

        {/* Top bar */}
        <TopBar router={router} displayName={displayName} npc={npc} isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} setDmMode={setDmMode} startEditing={startEditing} handleDeleteNPC={handleDeleteNPC} />

        {/* Hero — portrait + name + stats */}
        <section className="grid gap-7 mb-7" style={{ gridTemplateColumns: "280px 1fr" }}>
          {/* Portrait */}
          <Portrait hasValidImage={hasValidImage} npc={npc} setShowFullImage={setShowFullImage} displayName={displayName} />

          {/* Name + info */}
          <div className="flex flex-col justify-between pt-1">
            <div>
              <div className="grim-page-eyebrow">Dossier of an Encountered Soul</div>
              <NameHeading displayName={displayName} npc={npc} isNameHidden={isNameHidden} dmMode={dmMode} />
              {!isNameHidden(npc) && npc.pronunciation && (
                <div className="font-body text-grim-ink-2 text-2xl">
                  pronounced <b className="font-head tracking-widest">{npc.pronunciation}</b>
                </div>
              )}
              {npc.aka && !isNameHidden(npc) && (
                <div className="font-body italic text-grim-ink-3 text-xl mt-0.75">
                  known as &ldquo;{npc.aka}&rdquo;
                </div>
              )}
              <StatusChips npc={npc} router={router} getFactionName={getFactionName} />
            </div>

            {/* Stat strip */}
            <StatStrip npc={npc} />
          </div>
        </section>

        {/* Description parchment block */}
        {npc.description && (
          <section className="grim-parchment mb-7">
            <div className="m-0 text-2xl text-grim-parchment-ink-2" style={{ lineHeight: 1.65 }}
              dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(npc.description, isAdmin, autoLinkEntities) }}
            />
          </section>
        )}

        {/* Two-column body */}
        <div className="grid gap-5.5" style={{ gridTemplateColumns: "1.05fr 0.95fr" }}>

          {/* Left column */}
          <div className="grim-stack gap-5.5">
            <Background npc={npc} isAdmin={isAdmin} autoLinkEntities={autoLinkEntities} />
            <RoleplayingNotes isDM={isDM} isAdmin={isAdmin} npc={npc} autoLinkEntities={autoLinkEntities} />
            {!npc.background && (!(isDM || isAdmin) || !npc.roleplaying_notes) && (
              <section className="grim-tome border border-dashed border-grim-line-2 text-center py-7 px-6 text-grim-ink-4">
                <div className="font-display text-4xl text-grim-ink-3">~ unwritten ~</div>
                <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">No further record in the codex</div>
              </section>
            )}
          </div>

          {/* Right column */}
          <div className="grim-stack gap-5.5">
            {/* DM-only notes */}
            <MasterNotes isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} npc={npc} />

            {/* User notes */}
            <PartyNotes npc={npc} handleUpdateNPCNotes={handleUpdateNPCNotes} userId={userId} isAdmin={isAdmin} linkEntities={linkEntities} />

            {/* Deity */}
            <DevotionList deities={deities} dmMode={dmMode} />

            {/* Linked NPCs */}
            <ConnectedSouls npc={npc} allNpcs={allNpcs} dmMode={dmMode} hasValidImage={hasValidImage} displayName={displayName} isNameHidden={isNameHidden} />

            {/* Session appearances */}
            <Appearances appearances={appearances} />
          </div>
        </div>
      </div>
      {confirmState && (
        <ConfirmModal
          message={confirmState.message}
          onConfirm={confirmState.onConfirm}
          onCancel={closeConfirm}
        />
      )}
    </>
  );
}
