import { useCrudResource } from "@/hooks/useCrudResource";
import type { Deity } from "@/types/interfaces";

export function useDeityCrud() {
  return useCrudResource<Deity>({
    endpoint: "/api/data/deities",
    getId: (d) => d.id,
    validate: (f) => (!f.name?.trim() ? "Name is required." : null),
    successMessage: (creating) => (creating ? "Deity created." : "Deity updated."),
    deleteConfirmMessage: (d) => `Delete "${d.name}"?`,
    deleteSuccessMessage: "Deity deleted.",
  });
}
