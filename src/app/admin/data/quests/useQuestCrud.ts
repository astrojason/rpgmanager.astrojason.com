import { useCrudResource } from "@/hooks/useCrudResource";
import type { Quest } from "@/types/interfaces";

export function useQuestCrud() {
  return useCrudResource<Quest>({
    endpoint: "/api/data/quests",
    getId: (q) => q.id,
    validate: (f) => (!f.name ? "Please fill in quest name" : null),
    successMessage: (creating) => (creating ? "Quest created successfully!" : "Quest updated successfully!"),
    deleteConfirmMessage: (q) => `Are you sure you want to delete "${q.name}"?`,
    deleteSuccessMessage: "Quest deleted successfully!",
  });
}

const STATUS_CHIPS: Record<string, string> = {
  active: "grim-chip is-ember",
  rumored: "grim-chip is-arcane",
  completed: "grim-chip",
  closed: "grim-chip is-dead",
  undiscovered: "grim-chip is-arcane",
};

export const questStatusChip = (status: string) => STATUS_CHIPS[status] ?? "grim-chip";
