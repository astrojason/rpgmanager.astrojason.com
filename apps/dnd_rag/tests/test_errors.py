import json
import sys
from pathlib import Path
from types import SimpleNamespace

import httpx
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))
import server  # noqa: E402

client = TestClient(server.app)  # not entered, so startup never loads the index


def tracker_down(*_a, **_k):
    raise httpx.ConnectError("tracker unreachable")


def tracker_500(url, **_k):
    return httpx.Response(500, request=httpx.Request("GET", url))


@pytest.fixture
def loaded(monkeypatch):
    monkeypatch.setitem(server._state, "loaded", True)


def llm(monkeypatch, reply):
    from llama_index.core import Settings

    def complete(_prompt):
        if isinstance(reply, Exception):
            raise reply
        return SimpleNamespace(text=reply, raw=None)

    monkeypatch.setattr(type(Settings), "llm", property(lambda _s: SimpleNamespace(complete=complete)), raising=False)


def events(res):
    return [json.loads(line[6:]) for line in res.text.splitlines() if line.startswith("data: ")]


@pytest.mark.parametrize("get", [tracker_down, tracker_500])
def test_tokens_says_why_the_count_is_unknown(monkeypatch, get):
    monkeypatch.setattr(httpx, "get", get)
    res = client.get("/tokens")
    assert res.status_code == 502 and "token tracker" in res.json()["detail"]


def test_a_query_still_runs_without_the_tracker_and_warns(loaded, monkeypatch):
    monkeypatch.setattr(httpx, "get", tracker_down)
    monkeypatch.setattr(httpx, "post", tracker_down)
    engine = SimpleNamespace(query=lambda _q: SimpleNamespace(response="An answer", source_nodes=[]))
    monkeypatch.setitem(server._state, "query_engine", engine)
    seen = events(client.post("/query", json={"question": "who?"}))
    assert "".join(e.get("token", "") for e in seen) == "An answer"
    warnings = " ".join(e.get("warning", "") for e in seen)
    assert "Could not read token usage" in warnings and "Could not record" in warnings
    assert seen[-1] == {"done": True}


def test_usage_that_cannot_be_counted_is_reported():
    callback = server._LLMUsageCallback()

    class Broken:
        def get(self, _key):
            raise RuntimeError("odd payload")

    from llama_index.core.callbacks import CBEventType

    server._reset_usage()
    callback.on_event_end(CBEventType.LLM, Broken())
    assert "odd payload" in server._pop_usage_error()
    assert server._pop_usage_error() is None


@pytest.mark.parametrize("reply", [RuntimeError("llm down"), "no list here"])
def test_suggest_fails_loudly(loaded, monkeypatch, reply):
    monkeypatch.setitem(server._state, "nodes", [SimpleNamespace(get_content=lambda: "note", metadata={})] * 20)
    llm(monkeypatch, reply)
    res = client.get("/suggest")
    assert res.status_code == 500 and res.json()["detail"]


def test_thread_extraction_without_json_is_an_error(loaded, monkeypatch):
    llm(monkeypatch, "I could not do that")
    res = client.post("/threads/extract", json={"player_recap": "recap"})
    assert res.status_code == 500 and "JSON" in res.json()["detail"]
