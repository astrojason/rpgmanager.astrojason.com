/** How a role and a user are labelled in the list. */
export const getRoleChipClass = (role: string) => {
  switch (role) {
    case "admin":  return "grim-chip is-blood";
    case "dm":     return "grim-chip is-ember";
    case "player":
    default:       return "grim-chip is-alive";
  }
};

export const getRoleGlyph = (role: string) => {
  switch (role) {
    case "admin":  return "⚙";
    case "dm":     return "⚔";
    case "player":
    default:       return "⚑";
  }
};

export const getInitials = (displayName?: string, email?: string) => {
  if (displayName) {
    const parts = displayName.trim().split(" ");
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : displayName.slice(0, 2).toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return "⊕";
};

export const ROLES = [
  { value: "player", label: "Player", description: "Standard user access" },
  { value: "dm", label: "Dungeon Master", description: "Enhanced campaign access" },
  { value: "admin", label: "Administrator", description: "Full system access" }
];
