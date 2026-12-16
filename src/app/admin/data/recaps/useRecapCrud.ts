import { useCrudResource } from "@/hooks/useCrudResource";
import type { SessionRecap } from "@/types/interfaces";

export const recapKey = (recap: SessionRecap) => String(recap.id ?? recap.date);

export function useRecapCrud() {
  const crud = useCrudResource<SessionRecap>({
    endpoint: "/api/data/session-recaps",
    getId: recapKey,
    validate: (f, isCreating) => {
      if (!f.title || !f.recap || !f.date) return "Please fill in all required fields (Date, Title, Recap)";
      if (!isCreating && !f.id) return "Unable to update recap: missing identifier.";
      return null;
    },
    buildPayload: (f) => ({ ...(f as SessionRecap), notes: Array.isArray(f.notes) ? f.notes : [] }),
    resolveSelected: (payload, responseData) => {
      const sent = payload as SessionRecap;
      const saved = responseData as SessionRecap | undefined;
      const notes = Array.isArray(saved?.notes) ? saved.notes : sent.notes;
      return { ...sent, ...(saved ?? {}), notes: notes ?? [], id: String(saved?.id ?? sent.id ?? "") };
    },
    successMessage: (creating) => (creating ? "Session recap created successfully!" : "Session recap updated successfully!"),
    saveErrorMessage: (creating) => (creating ? "Failed to create session recap" : "Failed to update session recap"),
    deleteUrl: (r) => `/api/data/session-recaps?id=${encodeURIComponent(String(r.id))}`,
    deleteConfirmMessage: (r) => `Are you sure you want to delete the recap for "${r.title}"?`,
    deleteErrorMessage: "Failed to delete session recap",
    deleteSuccessMessage: "Session recap deleted successfully!",
    resolveAfterDelete: (current, deleted) => (current && recapKey(current) === recapKey(deleted) ? null : current),
  });

  const handleDelete = (recap: SessionRecap) => {
    if (!recap.id) {
      crud.setError("Unable to delete recap: missing identifier.");
      return;
    }
    crud.handleDelete(recap);
  };

  return { ...crud, handleDelete };
}
