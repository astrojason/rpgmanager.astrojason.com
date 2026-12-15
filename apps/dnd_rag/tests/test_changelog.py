import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))
import server  # noqa: E402

client = TestClient(server.app)  # not entered, so startup never loads the index


@pytest.fixture
def root(tmp_path, monkeypatch):
    (tmp_path / "VERSION").write_text("9.8.7\n")
    monkeypatch.setattr(server, "_PROJECT_ROOT", tmp_path, raising=False)
    return tmp_path


def test_uses_the_log_packaged_in_the_docker_image(root, monkeypatch):
    def no_git(*_a, **_k):
        raise FileNotFoundError("git")

    monkeypatch.setattr(subprocess, "run", no_git)
    (root / "changelog.txt").write_text("abc123\t2026-12-14\tFix a | b\n")
    assert client.get("/changelog").json() == {
        "version": "9.8.7",
        "entries": [{"hash": "abc123", "date": "2026-12-14", "message": "Fix a | b"}],
    }


def test_without_a_packaged_log_or_git_it_says_why(root):
    res = client.get("/changelog")
    assert res.status_code == 500 and "git log" in res.json()["detail"]


def test_reads_git_in_the_repo():
    entry = client.get("/changelog").json()["entries"][0]
    assert entry["hash"] and entry["message"] and entry["date"].startswith("20")
