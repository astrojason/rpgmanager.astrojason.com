import { useCrudResource } from "@/hooks/useCrudResource";
import type { Item } from "@/types/interfaces";

export function useItemCrud() {
  return useCrudResource<Item>({
    endpoint: "/api/data/items",
    getId: (it) => it.id,
    validate: (f) => (!f.name ? "Name is required" : null),
    selectAfterSave: false,
    successMessage: (creating) => (creating ? "Item created!" : "Item updated!"),
    deleteConfirmMessage: (it) => `Delete "${it.name}"?`,
    deleteSuccessMessage: "Item deleted.",
  });
}
