import type { NPC } from "@/types/interfaces";
import { safeImageSrc, sanitizeOptionalText } from "@/utils/sanitize";

const cleanText = (value?: string | null) => sanitizeOptionalText(value) ?? "";

export const isNameHidden = (n: NPC) => Boolean(n.nameHidden || n.hide_name);

export function npcDisplayName(n: NPC, dmMode: boolean) {
  const showRealName = !isNameHidden(n) || dmMode;
  return showRealName
    ? cleanText(n.name) || cleanText(n.aka)
    : cleanText(n.display_name) || cleanText(n.aka);
}

export const hasValidImage = (src?: string | null) => Boolean(safeImageSrc(src));
