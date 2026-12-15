import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))
from lint import find_blank_notes, find_missing_links, find_orphaned_notes, find_pronunciations  # noqa: E402


def write(vault: Path, rel: str, text: str) -> None:
    p = vault / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")


def test_missing_link_reports_target_and_note(tmp_path):
    write(tmp_path, "a.md", "see [[Ghost]] and [[b]]")
    write(tmp_path, "b.md", "hi")
    assert find_missing_links(tmp_path) == [("Ghost", "a.md")]


def test_alias_heading_and_embeds_resolve_to_the_note_or_file(tmp_path):
    write(tmp_path, "a.md", "[[b|Bee]] [[b#Part]] ![[map.png]]")
    write(tmp_path, "b.md", "x")
    write(tmp_path, "assets/map.png", "")
    assert find_missing_links(tmp_path) == []


def test_links_to_a_path_use_the_last_segment(tmp_path):
    write(tmp_path, "a.md", "[[01 World/Locations/b]]")
    write(tmp_path, "b.md", "x")
    assert find_missing_links(tmp_path) == []


def test_orphans_are_notes_nothing_links_to(tmp_path):
    write(tmp_path, "a.md", "[[b|alias]]")
    write(tmp_path, "b.md", "x")
    assert find_orphaned_notes(tmp_path) == ["a"]


def test_blank_notes_are_empty_or_whitespace(tmp_path):
    write(tmp_path, "full.md", "x")
    write(tmp_path, "empty.md", "")
    write(tmp_path, "sub/space.md", "  \n\n")
    assert find_blank_notes(tmp_path) == ["empty.md", "sub/space.md"]


def test_hidden_folders_are_ignored(tmp_path):
    write(tmp_path, ".obsidian/x.md", "[[Ghost]]")
    write(tmp_path, ".trash/y.md", "")
    assert find_missing_links(tmp_path) == []
    assert find_blank_notes(tmp_path) == []


def test_pronunciations_come_from_the_frontmatter_property(tmp_path):
    npcs = "02 Characters/NPCs"
    write(tmp_path, f"{npcs}/Major/Azorian.md", "---\npronunciation: AZE-or-ee-an\nrace: Elf\n---\n# Azorian\n")
    write(tmp_path, f"{npcs}/Bob.md", "---\nrace: Human\n---\n# Bob\n")
    write(tmp_path, f"{npcs}/Cy.md", "---\npronunciation:\n---\n# Cy\n")
    write(tmp_path, f"{npcs}/Di.md", "# Di\npronunciation: not frontmatter\n")
    assert find_pronunciations(tmp_path) == [("Bob", None), ("Cy", None), ("Di", None), ("Azorian", "AZE-or-ee-an")]


def test_pronunciations_fail_loudly_when_the_npc_folder_is_missing(tmp_path):
    with pytest.raises(FileNotFoundError, match="NPCs"):
        find_pronunciations(tmp_path)


def test_missing_vault_is_an_error(tmp_path):
    with pytest.raises(FileNotFoundError, match="vault"):
        find_missing_links(tmp_path / "nope")
