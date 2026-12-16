import { useCrudResource } from "@/hooks/useCrudResource";
import type { Location } from "@/types/interfaces";

export function useLocationCrud() {
  return useCrudResource<Location>({
    endpoint: "/api/data/locations",
    getId: (l) => l.id,
    validate: (f) => (!f.name || !f.teaser || !f.detail ? "Please fill in all required fields" : null),
    successMessage: (creating) => (creating ? "Location created." : "Location updated."),
    deleteConfirmMessage: (l) => `Are you sure you want to delete ${l.name}?`,
    deleteSuccessMessage: "Location deleted.",
  });
}
