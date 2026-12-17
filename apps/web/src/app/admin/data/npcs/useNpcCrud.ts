import { useCrudResource } from "@/hooks/useCrudResource";
import type { NPC } from "@/types/interfaces";

export function useNpcCrud() {
  return useCrudResource<NPC>({
    endpoint: "/api/data/npcs",
    getId: (npc) => npc.id,
    validate: (f) => (!f.name || !f.race || !f.location ? "Please fill in all required fields (Name, Race, Location)" : null),
    successMessage: (creating) => (creating ? "NPC created successfully!" : "NPC updated successfully!"),
    saveErrorMessage: (creating) => (creating ? "Failed to create NPC" : "Failed to update NPC"),
    deleteConfirmMessage: (npc) => `Are you sure you want to delete ${npc.name}?`,
    deleteErrorMessage: "Failed to delete NPC",
    deleteSuccessMessage: "NPC deleted successfully!",
  });
}
