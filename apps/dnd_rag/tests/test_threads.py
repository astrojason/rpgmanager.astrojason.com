"""The server runs where the vault isn't, so every threads call carries the note's current text."""

import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))
import server  # noqa: E402

client = TestClient(server.app)  # not entered, so startup never loads the index

# What Plot Threads.md looks like when the DM maintains it by hand instead of through the app.
QUEST_INDEX = '---\ntype: Quest Index\n---\n# Plot Threads\n\n```dataview\nTABLE giver FROM "03 Story/Quests"\n```\n'


def save(content, *titles):
    new = [{"title": t, "description": "", "pcs": []} for t in titles]
    return client.post("/threads/save", json={"content": content, "new": new})


def test_saving_keeps_threads_already_in_the_note():
    first = save("", "The Missing Captain").json()["markdown"]
    res = save(first, "The Storm", "the missing captain").json()
    assert [t["title"] for t in res["threads"]] == ["The Missing Captain", "The Storm"]
    assert res["added"] == 1
    assert client.post("/threads/parse", json={"content": res["markdown"]}).json()["threads"] == res["threads"]


def test_similar_titles_get_different_ids():
    res = save("", "The Storm!", "The Storm?").json()
    assert len({t["id"] for t in res["threads"]}) == 2


@pytest.mark.parametrize("content", [QUEST_INDEX, "# My own notes", "---\nthreads: [\n---\n"])
def test_a_note_the_app_did_not_write_is_never_replaced(content):
    for res in (
        save(content, "The Storm"),
        client.post("/threads/parse", json={"content": content}),
        client.patch("/threads/status", json={"content": content, "id": "x", "status": "active"}),
    ):
        assert res.status_code == 422
        assert "Plot Threads.md" in res.json()["detail"] and "markdown" not in res.json()


def test_older_app_versions_that_send_no_note_text_are_refused():
    assert client.post("/threads/save", json={"threads": [{"title": "x"}]}).status_code == 422


def test_status_changes_only_the_chosen_thread():
    note = save("", "A", "B").json()
    res = client.patch("/threads/status", json={"content": note["markdown"], "id": "thread-a", "status": "resolved"})
    assert [t["status"] for t in res.json()["threads"]] == ["resolved", "active"]
    missing = client.patch("/threads/status", json={"content": note["markdown"], "id": "nope", "status": "active"})
    assert missing.status_code == 404
