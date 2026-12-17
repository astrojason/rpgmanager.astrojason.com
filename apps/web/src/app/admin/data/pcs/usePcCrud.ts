import { useCrudResource } from "@/hooks/useCrudResource";
import type { PC } from "@/types/interfaces";

export function usePcCrud() {
  return useCrudResource<PC>({
    endpoint: "/api/data/pcs",
    getId: (pc) => pc.id,
    validate: (f) => (!f.name || !f.race || !f.hometown || !f.class ? "Please fill in all required fields (Name, Race, Hometown, Class)" : null),
    successMessage: (creating) => (creating ? "PC created successfully!" : "PC updated successfully!"),
    saveErrorMessage: () => "Failed to save PC",
    deleteConfirmMessage: (pc) => `Are you sure you want to delete ${pc.name}?`,
    deleteErrorMessage: "Failed to delete PC",
    deleteSuccessMessage: "PC deleted successfully!",
  });
}
