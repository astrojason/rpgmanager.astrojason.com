"""Keeps the index to notes that are still in the vault."""

BATCH = 500


def remove_missing(collection, vault_files) -> tuple[int, int]:
    """Delete chunks of notes that are no longer in the vault. Returns (notes, chunks) removed.

    vault_files must include notes that are there but could not be read, such as iCloud-locked ones.
    """
    present = {str(p) for p in vault_files}
    if not present:
        raise RuntimeError("No notes found in the vault, so nothing was removed from the index. Is the vault available?")
    rows = collection.get(include=["metadatas"])
    gone = [(i, m["file_path"]) for i, m in zip(rows["ids"], rows["metadatas"]) if m["file_path"] not in present]
    for start in range(0, len(gone), BATCH):
        collection.delete(ids=[i for i, _ in gone[start:start + BATCH]])
    return len({path for _, path in gone}), len(gone)
