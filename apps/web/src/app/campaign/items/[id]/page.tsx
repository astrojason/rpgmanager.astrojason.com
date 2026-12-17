"use client";

import { useParams, useRouter } from "next/navigation";
import { usePageTracking } from "@/utils/referrerTracking";
import { useIsAdmin } from "@/utils/adminCheck";
import { useIsDM } from "@/utils/role";
import { renderMarkdownWithLinks } from "@/utils/markdown";
import ErrorBlock from "@/components/ErrorBlock";
import ConfirmModal from "@/components/ConfirmModal";
import { useEffectiveUserId } from "@/lib/useEffectiveUserId";
import { Appearances, PartyNotes, MasterNotes, AssociatedPlaces, CarriedBy, AssociatedSouls, Hero, TopBar, EditItemModal } from "./parts";
import { useDmMode } from "@/hooks/useDmMode";
import { useRecordEditor } from "@/hooks/useRecordEditor";
import { useItemDetail } from "./useItemDetail";

export default function ItemDetailPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : String(params.id ?? "");
  const router = useRouter();

  const userId = useEffectiveUserId();
  const isAdmin = useIsAdmin();
  const isDM = useIsDM();
  const [dmMode, setDmMode] = useDmMode(isDM || isAdmin);

  usePageTracking();

  const { item, loading, notFound, locations, linkedRecaps, linkedNpcs, linkedPcs, linkedLocations, availableNpcs, availablePcs, linkEntities } = useItemDetail(id, isAdmin || isDM);
  const {
    error, setError, showEditForm, setShowEditForm, editing: editingItem, setEditing: setEditingItem,
    startEditing, save: handleSave, askDelete: handleDelete, saveNotes: handleUpdateNotes, confirmState, closeConfirm,
  } = useRecordEditor({ url: "/api/data/items", listPath: "/campaign/items", noun: "item", record: item });

  if (loading) {
    return (
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        <div className="flex items-center gap-3 text-grim-ink-3 font-mono text-base tracking-widest-2 uppercase">
          <span className="grim-flame" />
          Consulting the reliquary&hellip;
        </div>
      </div>
    );
  }

  if (notFound || !item) {
    return (
      <div className="pt-9 px-14 pb-20">
        <button className="grim-btn is-ghost" onClick={() => router.push("/campaign/items")}>‹ Back to the Armoury</button>
        <div className="mt-8 text-center text-grim-ink-4">
          <div className="font-display text-5xl text-grim-ink-3">~ relic not found ~</div>
          <div className="grim-mono text-sm tracking-widest-2 uppercase mt-2">No record of this artefact in the ledger</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <EditItemModal showEditForm={showEditForm} isAdmin={isAdmin} editingItem={editingItem} setEditingItem={setEditingItem} linkEntities={linkEntities} error={error} setError={setError} handleSave={handleSave} setShowEditForm={setShowEditForm} availableNpcs={availableNpcs} availablePcs={availablePcs} locations={locations} />

      {/* ITEM DETAIL */}
      <div className="pt-9 px-14 pb-20 h-full overflow-y-auto">
        {error && <ErrorBlock error={error} onDismiss={() => setError("")} />}

        {/* Top bar */}
        <TopBar router={router} item={item} isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} setDmMode={setDmMode} startEditing={startEditing} handleDelete={handleDelete} />

        {/* Hero */}
        <Hero item={item} isAdmin={isAdmin} />

        {/* Description parchment */}
        {item.description && (
          <section className="grim-parchment mb-7">
            <div className="prose dark:prose-invert max-w-none prose-sm m-0 text-xl text-grim-parchment-ink-2" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(item.description, isAdmin) }} />
          </section>
        )}

        {/* Two-column body */}
        <div className="grid gap-5.5" style={{ gridTemplateColumns: "1.1fr 0.9fr" }}>

          {/* Left column */}
          <div className="grim-stack gap-5.5">
            {item.properties && (
              <section className="grim-tome">
                <div className="grim-tome-head">
                  <h3 className="grim-tome-title">Properties</h3>
                  <span className="grim-tome-sub">mechanics &amp; powers</span>
                </div>
                <div className="prose dark:prose-invert max-w-none prose-sm text-grim-ink-2 font-body text-xl" style={{ lineHeight: 1.65 }} dangerouslySetInnerHTML={{ __html: renderMarkdownWithLinks(item.properties, isAdmin) }} />
              </section>
            )}
            {!item.description && !item.properties && (
              <section className="grim-tome border border-dashed border-grim-line-2 text-center py-7 px-6 text-grim-ink-4">
                <div className="font-display text-4xl text-grim-ink-3">~ unwritten ~</div>
                <div className="grim-mono text-sm tracking-widest-2 uppercase mt-1">No further record in the reliquary</div>
              </section>
            )}

            {/* Associated NPCs */}
            <AssociatedSouls linkedNpcs={linkedNpcs} isAdmin={isAdmin} isDM={isDM} />

            {/* Associated PCs */}
            <CarriedBy linkedPcs={linkedPcs} />

            {/* Associated Locations */}
            <AssociatedPlaces linkedLocations={linkedLocations} />
          </div>

          {/* Right column */}
          <div className="grim-stack gap-5.5">
            {/* GM Notes */}
            <MasterNotes isDM={isDM} isAdmin={isAdmin} dmMode={dmMode} item={item} />

            {/* User notes */}
            <PartyNotes item={item} handleUpdateNotes={handleUpdateNotes} userId={userId} isAdmin={isAdmin} linkEntities={linkEntities} />

            {/* Session appearances */}
            <Appearances linkedRecaps={linkedRecaps} />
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
