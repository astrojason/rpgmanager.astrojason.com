import sys
from pathlib import Path

import chromadb
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))
from prune import remove_missing  # noqa: E402


@pytest.fixture
def collection(tmp_path):
    c = chromadb.PersistentClient(path=str(tmp_path)).create_collection("test")
    c.add(ids=["a1", "a2", "b1"], embeddings=[[1.0], [2.0], [3.0]], documents=["x", "y", "z"],
          metadatas=[{"file_path": "/v/a.md"}, {"file_path": "/v/a.md"}, {"file_path": "/v/b.md"}])
    return c


def test_removes_every_chunk_of_notes_that_left_the_vault(collection):
    assert remove_missing(collection, [Path("/v/b.md")]) == (1, 2)
    assert collection.get()["ids"] == ["b1"]


def test_changes_nothing_when_every_note_is_still_there(collection):
    assert remove_missing(collection, [Path("/v/a.md"), Path("/v/b.md")]) == (0, 0)
    assert collection.count() == 3


def test_refuses_to_empty_the_index_when_the_vault_looks_empty(collection):
    with pytest.raises(RuntimeError, match="No notes found"):
        remove_missing(collection, [])
    assert collection.count() == 3
