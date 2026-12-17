import { useCrudResource } from "@/hooks/useCrudResource";
import type { Faction } from "@/types/interfaces";

export function useFactionCrud() {
  return useCrudResource<Faction>({
    endpoint: "/api/data/factions",
    getId: (f) => f.id,
    validate: (f) => (!f.name || !f.type || !f.location || !f.description || !f.goals ? "Please fill in all required fields" : null),
    successMessage: (creating) => (creating ? "Faction created." : "Faction updated."),
    deleteConfirmMessage: (f) => `Are you sure you want to delete ${f.name}?`,
    deleteSuccessMessage: "Faction deleted.",
  });
}
