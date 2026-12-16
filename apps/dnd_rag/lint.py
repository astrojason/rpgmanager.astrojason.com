"""Vault checks: broken links, orphaned notes, blank notes and NPC pronunciations. Read-only; prints reports."""
import re
import sys
from pathlib import Path

NPC_FOLDER = "02 Characters/NPCs"
LINK = re.compile(r"\[\[([^\]]+)\]\]")
FRONTMATTER = re.compile(r"\A---\n(.*?)\n---\n", re.DOTALL)
PRONUNCIATION = re.compile(r"^pronunciation:[ \t]*(.*)$", re.MULTILINE)


def _check_vault(vault: Path) -> None:
    if not vault.is_dir():
        raise FileNotFoundError(f"Obsidian vault not found: {vault}")


def _visible(vault: Path, pattern: str):
    return sorted(p for p in vault.rglob(pattern)
                  if p.is_file() and not any(part.startswith(".") for part in p.relative_to(vault).parts))


def _targets(text: str) -> list[str]:
    """Names the [[links]] in text point at: alias, #heading and folder path removed."""
    out = []
    for raw in LINK.findall(text):
        name = raw.split("|")[0].split("#")[0].strip().rsplit("/", 1)[-1]
        if name:
            out.append(name)
    return out


def find_missing_links(vault: Path) -> list[tuple[str, str]]:
    """(link target, note it appears in) for every link that matches no note or attachment."""
    _check_vault(vault)
    exists = {p.stem for p in _visible(vault, "*.md")} | {p.name for p in _visible(vault, "*") if p.suffix != ".md"}
    missing = []
    for note in _visible(vault, "*.md"):
        for target in _targets(note.read_text(encoding="utf-8")):
            if target not in exists:
                missing.append((target, str(note.relative_to(vault))))
    return missing


def find_orphaned_notes(vault: Path) -> list[str]:
    """Note names that no other note links to."""
    _check_vault(vault)
    notes = _visible(vault, "*.md")
    linked: set[str] = set()
    for note in notes:
        linked.update(_targets(note.read_text(encoding="utf-8")))
    return sorted({n.stem for n in notes} - linked)


def find_blank_notes(vault: Path) -> list[str]:
    """Vault-relative paths of notes that are empty or only whitespace."""
    _check_vault(vault)
    return [str(n.relative_to(vault)) for n in _visible(vault, "*.md") if not n.read_text(encoding="utf-8").strip()]


def find_pronunciations(vault: Path) -> list[tuple[str, str | None]]:
    """(NPC, pronunciation) from each NPC note's `pronunciation:` property; None where it is absent or empty."""
    _check_vault(vault)
    folder = vault / NPC_FOLDER
    if not folder.is_dir():
        raise FileNotFoundError(f"NPCs folder not found: {folder}")
    result = []
    for note in _visible(folder, "*.md"):
        front = FRONTMATTER.match(note.read_text(encoding="utf-8"))
        match = PRONUNCIATION.search(front.group(1)) if front else None
        result.append((note.stem, (match.group(1).strip() or None) if match else None))
    return result


def main(argv: list[str]) -> int:
    from config import OBSIDIAN_VAULT
    checks = argv[1:] or ["links", "orphans", "blanks", "pronunciations"]
    unknown = set(checks) - {"links", "orphans", "blanks", "pronunciations"}
    if unknown:
        raise SystemExit(f"Unknown check(s) {sorted(unknown)}. Use: links, orphans, blanks, pronunciations")
    if "links" in checks:
        rows = find_missing_links(OBSIDIAN_VAULT)
        print(f"# Missing links ({len(rows)})")
        for target, note in rows:
            print(f"- {target} (in {note})")
    if "orphans" in checks:
        rows = find_orphaned_notes(OBSIDIAN_VAULT)
        print(f"# Orphaned notes ({len(rows)})")
        for name in rows:
            print(f"- {name}")
    if "blanks" in checks:
        rows = find_blank_notes(OBSIDIAN_VAULT)
        print(f"# Blank notes ({len(rows)})")
        for path in rows:
            print(f"- {path}")
    if "pronunciations" in checks:
        rows = find_pronunciations(OBSIDIAN_VAULT)
        print(f"# NPC pronunciations ({sum(p is None for _, p in rows)} missing of {len(rows)})")
        for name, pron in rows:
            print(f"- {name}: {pron or 'MISSING'}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
