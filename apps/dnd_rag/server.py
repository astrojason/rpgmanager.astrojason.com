"""
FastAPI server wrapping the D&D RAG query engine.
Runs on port 8765. Start with: python server.py
"""

import asyncio
import json
import os
import pickle
import re
import sys
import threading
from pathlib import Path
from typing import AsyncGenerator

import httpx
import openai as _openai_lib
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Token tracker
# ---------------------------------------------------------------------------

_TRACKER_URL = "https://token-tracker-roan.vercel.app/api/tokens"
_DAILY_LIMIT = 250_000

# Direct OpenAI client for streaming calls (set during index load)
_openai_client: "_openai_lib.OpenAI | None" = None

# Thread-safe usage accumulator for the query engine callback
_usage_lock = threading.Lock()
_usage_tokens = 0


def _reset_usage() -> None:
    global _usage_tokens
    with _usage_lock:
        _usage_tokens = 0


def _add_usage(n: int) -> None:
    global _usage_tokens
    with _usage_lock:
        _usage_tokens += n


def _pop_usage() -> int:
    """Return accumulated tokens and reset to 0."""
    global _usage_tokens
    with _usage_lock:
        n = _usage_tokens
        _usage_tokens = 0
        return n


class TrackerError(RuntimeError):
    pass


def _get_tokens_used() -> int:
    try:
        res = httpx.get(_TRACKER_URL, timeout=5.0)
        res.raise_for_status()
        return int(res.json()["tokens"])
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise TrackerError(f"Could not read token usage from the token tracker: {exc}") from exc


def _report_tokens(count: int) -> None:
    try:
        httpx.post(_TRACKER_URL, json={"tokens": count}, timeout=5.0).raise_for_status()
    except httpx.HTTPError as exc:
        raise TrackerError(f"Could not record {count:,} tokens in the token tracker: {exc}") from exc


# The tracker is advisory (see INTEGRATION.md): a request goes ahead without it, carrying a warning.
async def _tokens_or_warning() -> tuple[int | None, str | None]:
    try:
        return await asyncio.get_running_loop().run_in_executor(None, _get_tokens_used), None
    except TrackerError as exc:
        print(f"[server] {exc}", file=sys.stderr)
        return None, str(exc)


async def _record_or_warning(count: int) -> str | None:
    try:
        await asyncio.get_running_loop().run_in_executor(None, _report_tokens, count)
    except TrackerError as exc:
        print(f"[server] {exc}", file=sys.stderr)
        return str(exc)
    return None


def _event(**data) -> str:
    return f"data: {json.dumps(data)}\n\n"


_usage_error: str | None = None


def _pop_usage_error() -> str | None:
    global _usage_error
    with _usage_lock:
        error, _usage_error = _usage_error, None
        return error


class _LLMUsageCallback:
    """LlamaIndex callback handler that reads actual usage from OpenAI responses."""

    # Minimal interface required by LlamaIndex's CallbackManager
    event_starts_to_ignore: list = []
    event_ends_to_ignore: list = []

    def on_event_start(self, event_type, payload=None, event_id="", **kwargs):
        return event_id

    def on_event_end(self, event_type, payload=None, event_id="", **kwargs):
        try:
            from llama_index.core.callbacks import CBEventType, EventPayload
            if event_type != CBEventType.LLM or not payload:
                return
            resp = payload.get(EventPayload.RESPONSE)
            raw = getattr(resp, "raw", None)
            usage = getattr(raw, "usage", None) if raw else None
            total = getattr(usage, "total_tokens", 0) if usage else 0
            if total:
                _add_usage(total)
        except Exception as exc:
            # LlamaIndex swallows errors raised from callbacks, so keep it for the response.
            global _usage_error
            with _usage_lock:
                _usage_error = f"Could not count the tokens this query used: {exc}"

    def start_trace(self, trace_id=None):
        pass

    def end_trace(self, trace_id=None, trace_map=None):
        pass


# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(title="DnD RAG Server")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Global state
# ---------------------------------------------------------------------------

_LAST_INGEST_PATH = Path(__file__).parent / "data" / "last_ingest.txt"


def _read_last_ingest() -> str | None:
    try:
        return _LAST_INGEST_PATH.read_text().strip() or None
    except FileNotFoundError:
        return None


def _write_last_ingest() -> None:
    from datetime import datetime, timezone
    _LAST_INGEST_PATH.parent.mkdir(parents=True, exist_ok=True)
    _LAST_INGEST_PATH.write_text(datetime.now(timezone.utc).isoformat())


_state = {
    "loaded": False,
    "loading": False,
    "loading_step": None,
    "loading_started_at": None,
    "error": None,
    "doc_count": 0,
    "query_engine": None,
    "index": None,
    "nodes": None,
    "last_ingest": _read_last_ingest(),
}

_LOAD_TIMEOUT = 300  # seconds before declaring the reload hung

# ---------------------------------------------------------------------------
# Index loading (runs in background thread at startup)
# ---------------------------------------------------------------------------


def _step(msg: str) -> None:
    """Update the loading step visible via /status."""
    _state["loading_step"] = msg
    print(f"[server] {msg}")


def _load_index() -> None:
    """Load ChromaDB + BM25 index. Runs once in a background thread."""
    import time
    _state["loading"] = True
    _state["loading_step"] = "Starting..."
    _state["loading_started_at"] = time.monotonic()
    _state["error"] = None

    try:
        # Import here so we don't block the event loop at module load time
        from config import (
            CHROMA_DB_PATH,
            OPENAI_API_KEY,
            USE_OPENAI_EMBEDDINGS,
        )
        from llama_index.core import Settings, VectorStoreIndex
        from llama_index.core.callbacks import CallbackManager
        from llama_index.core.prompts import PromptTemplate
        from llama_index.core.query_engine import RetrieverQueryEngine
        from llama_index.core.retrievers import QueryFusionRetriever
        from llama_index.llms.openai import OpenAI
        from llama_index.retrievers.bm25 import BM25Retriever
        from llama_index.vector_stores.chroma import ChromaVectorStore
        import chromadb

        _step("Configuring OpenAI LLM...")
        global _openai_client
        Settings.callback_manager = CallbackManager([_LLMUsageCallback()])
        Settings.llm = OpenAI(model="gpt-4o-mini", api_key=OPENAI_API_KEY)
        _openai_client = _openai_lib.OpenAI(api_key=OPENAI_API_KEY)

        if USE_OPENAI_EMBEDDINGS:
            from llama_index.embeddings.openai import OpenAIEmbedding
            _step("Configuring embeddings...")
            Settings.embed_model = OpenAIEmbedding(
                model="text-embedding-3-small", api_key=OPENAI_API_KEY
            )

        _step("Opening ChromaDB...")
        chroma_client = chromadb.PersistentClient(path=str(CHROMA_DB_PATH))
        existing = [c.name for c in chroma_client.list_collections()]
        if "dnd_campaign" not in existing:
            _state["loading"] = False
            _state["loaded"] = False
            _state["loading_step"] = None
            _state["loading_started_at"] = None
            _state["error"] = "Not yet indexed. Run the dnd-ingest job (cron-jobs/jobs/dnd-ingest/sync_to_server.sh) on the Mac to build the index."
            print(f"[server] {_state['error']}", file=sys.stderr)
            return
        chroma_collection = chroma_client.get_collection("dnd_campaign")

        nodes_path = Path(CHROMA_DB_PATH) / "bm25_nodes.pkl"
        if not nodes_path.exists():
            raise FileNotFoundError(
                f"BM25 nodes not found at {nodes_path}. Run ingest.py first."
            )

        _step("Loading BM25 nodes from cache...")
        with open(nodes_path, "rb") as f:
            nodes = pickle.load(f)

        _step(f"Building vector index ({len(nodes):,} chunks)...")
        vector_store = ChromaVectorStore(chroma_collection=chroma_collection)
        index = VectorStoreIndex.from_vector_store(vector_store)

        _step("Setting up hybrid retriever...")
        vector_retriever = index.as_retriever(similarity_top_k=10)
        bm25_retriever = BM25Retriever.from_defaults(
            nodes=nodes, similarity_top_k=10
        )

        hybrid_retriever = QueryFusionRetriever(
            retrievers=[vector_retriever, bm25_retriever],
            similarity_top_k=15,
            num_queries=1,
            mode="reciprocal_rerank",
            use_async=False,
        )

        STRICT_QA_PROMPT = PromptTemplate(
            "You are an assistant for a D&D campaign. Answer ONLY using the campaign notes provided below.\n"
            "If the answer is not present in the notes, say exactly: "
            '"I don\'t have that information in my campaign notes."\n'
            "Do NOT use your general knowledge to fill in gaps or invent details.\n\n"
            "Campaign notes:\n"
            "---------------------\n"
            "{context_str}\n"
            "---------------------\n\n"
            "Question: {query_str}\n"
            "Answer: "
        )

        query_engine = RetrieverQueryEngine.from_args(
            retriever=hybrid_retriever,
            llm=Settings.llm,
            text_qa_template=STRICT_QA_PROMPT,
            streaming=False,
        )

        _state["index"] = index
        _state["query_engine"] = query_engine
        _state["nodes"] = nodes
        _state["doc_count"] = len(nodes)
        _state["loaded"] = True
        _state["loading"] = False
        _state["loading_step"] = None
        _state["loading_started_at"] = None
        print(f"[server] Index loaded. {len(nodes)} chunks ready.")

    except Exception as exc:
        _state["loading"] = False
        _state["loaded"] = False
        _state["loading_step"] = None
        _state["loading_started_at"] = None
        _state["error"] = str(exc)
        print(f"[server] ERROR loading index: {exc}", file=sys.stderr)


def _watchdog() -> None:
    """Background thread: marks the load as failed if it exceeds _LOAD_TIMEOUT."""
    import time
    while True:
        time.sleep(10)
        if _state["loading"] and _state["loading_started_at"] is not None:
            elapsed = time.monotonic() - _state["loading_started_at"]
            if elapsed > _LOAD_TIMEOUT:
                _state["loading"] = False
                _state["loading_step"] = None
                _state["loading_started_at"] = None
                _state["error"] = (
                    f"Index load timed out after {int(elapsed)}s on step: "
                    f"{_state.get('loading_step') or 'unknown'}. "
                    f"ChromaDB may be locked — restart the server to retry."
                )
                print(f"[server] WATCHDOG: {_state['error']}", file=sys.stderr)


@app.on_event("startup")
async def startup_event() -> None:
    threading.Thread(target=_watchdog, daemon=True).start()
    threading.Thread(target=_load_index, daemon=True).start()


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------


class QueryRequest(BaseModel):
    question: str


@app.get("/status")
async def get_status():
    return {
        "loaded": _state["loaded"],
        "loading": _state["loading"],
        "loading_step": _state["loading_step"],
        "loading_elapsed": (
            int(__import__("time").monotonic() - _state["loading_started_at"])
            if _state["loading"] and _state["loading_started_at"] is not None
            else None
        ),
        "error": _state["error"],
        "doc_count": _state["doc_count"],
        "last_ingest": _state["last_ingest"],
    }


@app.get("/tokens")
async def get_tokens():
    used, error = await _tokens_or_warning()
    if error:
        from fastapi import HTTPException
        raise HTTPException(502, error)
    return {"used": used, "limit": _DAILY_LIMIT}


# ---------------------------------------------------------------------------
# Tool helpers
# ---------------------------------------------------------------------------

def _build_shop_prompt(location_name: str, location_notes: str, pc_info: str) -> str:
    pc_section = (
        f"\n\nActive party members and their goals (weight inventory to what they need):\n{pc_info}"
        if pc_info else ""
    )
    loc_section = f"\n\nLocation notes (use to inform the types of shops present):\n{location_notes[:800]}" if location_notes else ""
    return (
        f'Generate exactly 10 D&D shops for the location "{location_name}".\n\n'
        "REQUIRED — you MUST include exactly these three:\n"
        "1. A magic items shop\n"
        "2. A weapons shop\n"
        "3. An armor shop\n\n"
        "Fill the remaining 7 with shops appropriate for the location's character."
        + loc_section
        + pc_section + "\n\n"
        "For the magic items, weapons, and armor shops: list 5–8 specific items in stock "
        "with a general price range (e.g. '50–200 gp'). Weight inventory toward what the "
        "party actually needs based on their goals.\n"
        "For other shops: describe their general stock in one sentence.\n\n"
        "Each shop has 1–2 proprietors. Generate a full NPC block for each proprietor.\n"
        "Proprietor characteristics must be ACTIONABLE — things they DO, not just personality traits.\n\n"
        "Format each shop EXACTLY as shown below. Use --- on its own line to separate shops. "
        "No extra text before the first shop or after the last ---.\n\n"
        "**[Creative Shop Name]** ([Shop Type])\n"
        "- Description: [one sentence about atmosphere/specialty]\n"
        "- Inventory: [items with price ranges, or general stock description]\n\n"
        "Proprietors:\n"
        "**[Full Name]** ([PRONUNCIATION])\n"
        "- Race: [race] | Gender: [gender]\n"
        "- Appearance: [one sentence]\n"
        "- Characteristics: [habit 1], [habit 2], [habit 3]\n\n"
        "---\n\n"
        "Example:\n"
        "**The Ember Forge** (Weapons Shop)\n"
        "- Description: Soot-stained walls and the constant ring of hammer on steel.\n"
        "- Inventory: Longswords (15–50 gp), Daggers (2–10 gp), Warhammers (15 gp)\n\n"
        "Proprietors:\n"
        "**Borii Blackshield** (BORE-ee BLACK-sheeld)\n"
        "- Race: Goliath | Gender: Male\n"
        "- Appearance: Stone-grey skin etched with tribal tattoos, broad as a barrel.\n"
        "- Characteristics: Slaps backs hard in greeting, downs tankards in one go, never breaks eye contact\n\n"
        "---"
    )


def _build_npc_prompt(location_name: str, population: str, count: int) -> str:
    if population:
        seed = f'for the location "{location_name}" using these population demographics as a racial distribution guide:\n\n{population}'
    elif location_name:
        seed = f'for the location "{location_name}"'
    else:
        seed = "for a generic D&D settlement"
    return (
        f"Generate exactly {count} D&D NPCs {seed}\n\n"
        "Requirements:\n"
        "- Match racial proportions to the demographics\n"
        "- Randomly assign genders; include androgynous or non-binary for ~10–15% of NPCs\n"
        "- Characteristics must be ACTIONABLE — things they DO, not just personality traits\n"
        "- Appearance: one concise sentence\n\n"
        "Format each NPC exactly as follows (blank line between each NPC, no extra text):\n\n"
        "**[Full Name]** ([PRONUNCIATION])\n"
        "- Race: [race] | Gender: [gender]\n"
        "- Appearance: [one sentence]\n"
        "- Characteristics: [habit 1], [habit 2], [habit 3]\n\n"
        "Example:\n"
        "**Borii Blackshield** (BORE-ee BLACK-sheeld)\n"
        "- Race: Goliath | Gender: Male\n"
        "- Appearance: Stone-grey skin etched with tribal tattoos, broad as a barrel.\n"
        "- Characteristics: Slaps backs hard in greeting, downs tankards in one go, "
        "never breaks eye contact"
    )


# ---------------------------------------------------------------------------
# Tool endpoints
# ---------------------------------------------------------------------------


class NpcRequest(BaseModel):
    location_name: str
    population: str = ""
    count: int = 10


@app.post("/generate/npcs")
async def generate_npcs_endpoint(req: NpcRequest):
    """SSE streaming endpoint: streams LLM-generated NPCs for a location."""

    async def generate() -> AsyncGenerator[str, None]:
        if not _state["loaded"]:
            yield f"data: {json.dumps({'error': 'Index not loaded yet.'})}\n\n"
            return

        try:
            import queue as _queue

            prompt = _build_npc_prompt(req.location_name, req.population, req.count)
            full_text = ""
            q: _queue.Queue = _queue.Queue()

            def stream_thread() -> None:
                tokens_used = 0
                try:
                    stream = _openai_client.chat.completions.create(
                        model="gpt-4o-mini",
                        messages=[{"role": "user", "content": prompt}],
                        stream=True,
                        stream_options={"include_usage": True},
                    )
                    for chunk in stream:
                        if chunk.choices and chunk.choices[0].delta.content:
                            q.put(("token", chunk.choices[0].delta.content))
                        if chunk.usage:
                            tokens_used = chunk.usage.total_tokens
                    q.put(("done", tokens_used))
                except Exception as e:
                    q.put(("error", str(e)))

            threading.Thread(target=stream_thread, daemon=True).start()

            loop = asyncio.get_running_loop()
            while True:
                kind, value = await loop.run_in_executor(None, q.get)
                if kind == "token":
                    full_text += value
                    yield f"data: {json.dumps({'token': value})}\n\n"
                elif kind == "done":
                    warning = await _record_or_warning(value)
                    if warning:
                        yield _event(warning=warning)
                    yield 'data: {"done": true}\n\n'
                    break
                else:
                    yield f"data: {json.dumps({'error': value})}\n\n"
                    break

        except Exception as exc:
            yield f"data: {json.dumps({'error': str(exc)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


class ShopRequest(BaseModel):
    location_name: str
    location_content: str = ""
    pc_info: str = ""


@app.post("/generate/shops")
async def generate_shops_endpoint(req: ShopRequest):
    """SSE streaming endpoint: streams LLM-generated shops for a location."""

    async def generate() -> AsyncGenerator[str, None]:
        if not _state["loaded"]:
            yield f"data: {json.dumps({'error': 'Index not loaded yet.'})}\n\n"
            return

        try:
            import queue as _queue

            prompt = _build_shop_prompt(req.location_name, req.location_content, req.pc_info)
            full_text = ""
            q: _queue.Queue = _queue.Queue()

            def stream_thread() -> None:
                tokens_used = 0
                try:
                    stream = _openai_client.chat.completions.create(
                        model="gpt-4o-mini",
                        messages=[{"role": "user", "content": prompt}],
                        stream=True,
                        stream_options={"include_usage": True},
                    )
                    for chunk in stream:
                        if chunk.choices and chunk.choices[0].delta.content:
                            q.put(("token", chunk.choices[0].delta.content))
                        if chunk.usage:
                            tokens_used = chunk.usage.total_tokens
                    q.put(("done", tokens_used))
                except Exception as e:
                    q.put(("error", str(e)))

            threading.Thread(target=stream_thread, daemon=True).start()

            loop = asyncio.get_running_loop()
            while True:
                kind, value = await loop.run_in_executor(None, q.get)
                if kind == "token":
                    full_text += value
                    yield f"data: {json.dumps({'token': value})}\n\n"
                elif kind == "done":
                    warning = await _record_or_warning(value)
                    if warning:
                        yield _event(warning=warning)
                    yield 'data: {"done": true}\n\n'
                    break
                else:
                    yield f"data: {json.dumps({'error': value})}\n\n"
                    break

        except Exception as exc:
            yield f"data: {json.dumps({'error': str(exc)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.get("/suggest")
async def suggest_endpoint():
    """Generate 5 relevant questions based on a sample of indexed content."""
    if not _state["loaded"] or not _state.get("nodes"):
        return {"questions": []}

    import random
    from llama_index.core import Settings

    nodes = _state["nodes"]
    sampled = random.sample(nodes, min(20, len(nodes)))
    context = "\n\n---\n\n".join(n.get_content()[:400] for n in sampled)

    prompt = (
        "Based on these D&D campaign notes, generate exactly 5 short, specific questions "
        "a player or DM might want to ask. Make them concrete — reference actual names, "
        "places, or events from the notes. Each question should be under 10 words.\n"
        "Respond with ONLY a JSON array of 5 strings, no other text.\n\n"
        f"Campaign notes:\n{context}\n\nJSON array:"
    )

    from fastapi import HTTPException
    loop = asyncio.get_running_loop()
    try:
        response = await loop.run_in_executor(None, lambda: Settings.llm.complete(prompt))
        text = response.text.strip()
        questions = json.loads(text[text.index('['):text.rindex(']') + 1])
    except Exception as exc:
        print(f"[server] /suggest failed: {exc}", file=sys.stderr)
        raise HTTPException(500, f"Could not generate suggestions: {exc}") from exc
    return {"questions": [str(q) for q in questions[:5]]}


@app.post("/query")
async def query_endpoint(req: QueryRequest):
    """SSE streaming endpoint: yields tokens then a sources payload."""

    async def generate() -> AsyncGenerator[str, None]:
        if not _state["loaded"]:
            payload = json.dumps({"error": "Index not loaded yet. Please wait."})
            yield f"data: {payload}\n\n"
            return

        question = req.question.strip()
        if not question:
            payload = json.dumps({"error": "Empty question."})
            yield f"data: {payload}\n\n"
            return

        try:
            import queue as _queue
            # ── Pre-flight: check daily token limit ──────────────────────
            loop = asyncio.get_running_loop()
            used, warning = await _tokens_or_warning()
            if warning:
                yield _event(warning=warning)
            if used is not None and used >= _DAILY_LIMIT:
                payload = json.dumps({
                    "limit_exceeded": True,
                    "used": used,
                    "limit": _DAILY_LIMIT,
                })
                yield f"data: {payload}\n\n"
                return

            query_engine = _state["query_engine"]
            q: _queue.Queue = _queue.Queue()
            _reset_usage()

            def query_thread() -> None:
                try:
                    response = query_engine.query(question)
                    # Non-streaming: chunk the full text to simulate streaming
                    text = response.response or ""
                    chunk_size = 20
                    for i in range(0, len(text), chunk_size):
                        q.put(("token", text[i:i + chunk_size], None))
                    q.put(("done", None, response))
                except Exception as e:
                    q.put(("error", str(e), None))

            threading.Thread(target=query_thread, daemon=True).start()

            full_response = ""
            final_response = None
            while True:
                kind, value, extra = await loop.run_in_executor(None, q.get)
                if kind == "token":
                    full_response += value
                    payload = json.dumps({"token": value})
                    yield f"data: {payload}\n\n"
                elif kind == "done":
                    final_response = extra
                    break
                else:
                    payload = json.dumps({"error": value})
                    yield f"data: {payload}\n\n"
                    return

            # Use actual token count captured by _LLMUsageCallback
            total_tokens = _pop_usage()

            usage_error = _pop_usage_error()
            if usage_error:
                yield _event(warning=usage_error)

            # Build sources list
            sources = []
            if final_response and hasattr(final_response, "source_nodes") and final_response.source_nodes:
                for node in final_response.source_nodes:
                    meta = node.node.metadata or {}
                    file_path = meta.get("file_path", "")
                    file_name = Path(file_path).name if file_path else meta.get("file_name", "Unknown")
                    obsidian_url = None
                    sources.append(
                        {
                            "file": file_name,
                            "file_path": file_path,
                            "obsidian_url": obsidian_url,
                            "category": meta.get("category", ""),
                            "text": node.node.get_content()[:300],
                            "score": round(float(node.score or 0), 4),
                        }
                    )

            payload = json.dumps({"sources": sources})
            yield f"data: {payload}\n\n"

            yield _event(tokens_used=total_tokens, tokens_total=None if used is None else used + total_tokens)

            warning = await _record_or_warning(total_tokens)
            if warning:
                yield _event(warning=warning)

            yield 'data: {"done": true}\n\n'

        except Exception as exc:
            payload = json.dumps({"error": str(exc)})
            yield f"data: {payload}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


_PROJECT_ROOT = Path(__file__).parent


@app.get("/changelog")
def changelog():
    import subprocess
    from fastapi import HTTPException
    # deploy_to_server.sh packages the log, because the Docker image has neither git nor the repo
    packaged = _PROJECT_ROOT / "changelog.txt"
    if packaged.exists():
        log = packaged.read_text(encoding="utf-8")
    else:
        try:
            log = subprocess.run(
                ["git", "log", "--pretty=format:%h%x09%ad%x09%s", "--date=short", "-n", "50", "--", "."],
                capture_output=True, text=True, cwd=_PROJECT_ROOT, check=True,
            ).stdout
        except (OSError, subprocess.CalledProcessError) as exc:
            reason = (getattr(exc, "stderr", None) or str(exc)).strip()
            raise HTTPException(500, f"Could not read the git log: {reason}") from exc
    entries = [dict(zip(("hash", "date", "message"), line.split("\t", 2))) for line in log.splitlines() if line]
    return {"version": (_PROJECT_ROOT / "VERSION").read_text().strip(), "entries": entries}


@app.post("/reload")
async def reload_endpoint():
    """Trigger a background reload of the ChromaDB index."""
    if _state["loading"]:
        return {"status": "already_loading", "step": _state["loading_step"]}
    _state["loaded"] = False
    _state["loading"] = True
    threading.Thread(target=_load_index, daemon=True).start()
    return {"status": "reload_started"}


# ---------------------------------------------------------------------------
# Save-to-vault endpoints
# ---------------------------------------------------------------------------

_NPC_TYPES = {"Major", "Minor", "Villains"}


class SaveNpcRequest(BaseModel):
    name: str
    pronunciation: str
    race: str
    gender: str
    appearance: str
    characteristics: str
    location_name: str = ""
    npc_type: str = "Minor"


@app.post("/save/npc")
async def save_npc_endpoint(req: SaveNpcRequest):
    from datetime import date
    today = date.today().isoformat()
    npc_type = req.npc_type if req.npc_type in _NPC_TYPES else "Minor"
    loc_line = f"\nLocation: [[{req.location_name}]]" if req.location_name else ""
    markdown = (
        f"# {req.name}\n\n"
        f"Category: Characters / NPCs / {npc_type}{loc_line}\n\n"
        f"#npc #{npc_type.lower()} #generated #date/{today}\n\n"
        f"- Race: {req.race} | Gender: {req.gender}\n"
        f"- Pronunciation: {req.pronunciation}\n\n"
        f"## Appearance\n{req.appearance}\n\n"
        f"## Characteristics\n{req.characteristics}\n"
    )
    return {"markdown": markdown}


def _parse_proprietor_names(text: str) -> list:
    """Extract individual NPC names from 'Name1 and Name2 — description' format."""
    names_part = re.split(r'\s*[—–-]{1,2}\s*', text, maxsplit=1)[0].strip()
    names = re.split(r'\s+and\s+', names_part, flags=re.IGNORECASE)
    return [n.strip() for n in names if n.strip()]


class NpcData(BaseModel):
    name: str
    pronunciation: str = ""
    race: str = ""
    gender: str = ""
    appearance: str = ""
    characteristics: str = ""


class SaveShopRequest(BaseModel):
    name: str
    shop_type: str = ""
    description: str = ""
    inventory: str = ""
    location_name: str = ""
    location_folder_path: str = ""
    npcs: list[NpcData] = []


@app.post("/save/shop")
async def save_shop_endpoint(req: SaveShopRequest):
    from datetime import date
    today = date.today().isoformat()
    safe_name = re.sub(r'[^\w\s\'\-]', '', req.name).strip()

    # Build proprietor wiki-links from NPC data
    prop_links = ", ".join(f"[[{npc.name}]]" for npc in req.npcs) if req.npcs else ""

    loc_line  = f"\nLocation: [[{req.location_name}]]" if req.location_name else ""
    type_line = f"\n- Type: {req.shop_type}" if req.shop_type else ""
    shop_markdown = (
        f"# {req.name}\n\n"
        f"Category: Shops{loc_line}\n\n"
        f"#shop #generated #date/{today}{type_line}\n\n"
        f"## Proprietors\n{prop_links}\n\n"
        f"## Description\n{req.description}\n\n"
        f"## Inventory\n{req.inventory}\n"
    )

    # Build NPC markdown for each proprietor
    npc_markdowns: dict[str, str] = {}
    for npc in req.npcs:
        loc_npc_line = f"\nLocation: [[{req.location_name}]]" if req.location_name else ""
        pron_line = f"- Pronunciation: {npc.pronunciation}\n" if npc.pronunciation else ""
        appearance_section = f"## Appearance\n{npc.appearance}\n\n" if npc.appearance else ""
        characteristics_section = f"## Characteristics\n{npc.characteristics}\n\n" if npc.characteristics else ""
        npc_markdown = (
            f"# {npc.name}\n\n"
            f"Category: Characters / NPCs / Minor{loc_npc_line}\n\n"
            f"#npc #minor #proprietor #generated #date/{today}\n\n"
            f"- Race: {npc.race} | Gender: {npc.gender}\n"
            f"{pron_line}"
            f"- Proprietor of: [[{req.name}]]\n\n"
            f"{appearance_section}"
            f"{characteristics_section}"
        )
        npc_markdowns[npc.name] = npc_markdown

    return {"shop_markdown": shop_markdown, "npc_markdowns": npc_markdowns}


# ---------------------------------------------------------------------------
# Thread tracker helpers
# ---------------------------------------------------------------------------


def _parse_threads_file(content: str) -> list:
    """Threads from the note's YAML frontmatter.

    Raises on a note the app didn't write: treating it as "no threads" would let the
    next save replace it.
    """
    import yaml
    from fastapi import HTTPException
    if not content.strip():
        return []
    match = re.match(r"---\r?\n(.*?)\r?\n---(\r?\n|$)", content, re.DOTALL)
    try:
        data = yaml.safe_load(match[1]) if match else None
    except yaml.YAMLError as exc:
        raise HTTPException(422, f"The threads note has invalid frontmatter, so it was left alone: {exc}") from exc
    threads = data.get("threads") if isinstance(data, dict) else None
    if not isinstance(threads, list) or not all(isinstance(t, dict) for t in threads):
        raise HTTPException(
            422,
            "The threads note was not written by this app (its frontmatter has no 'threads' list), "
            "so it was left alone.",
        )
    return threads


def _build_threads_markdown(threads: list) -> str:
    """Build the full threads note (Oracle Threads.md) content from a list of thread dicts."""
    import yaml
    data = {"threads": threads}
    front = yaml.dump(data, allow_unicode=True, sort_keys=False, default_flow_style=False)
    status_labels = {"active": "Active", "dormant": "Dormant", "resolved": "Resolved"}
    lines = ["---", front.strip(), "---", "", "# Plot Threads", ""]
    for t in threads:
        status = t.get("status", "active")
        label = status_labels.get(status, status.title())
        lines.append(f"## {t.get('title', 'Untitled')} ({label})")
        if t.get("description"):
            lines.extend(["", t["description"]])
        pcs = t.get("pcs", [])
        if pcs:
            lines.extend(["", "**PCs:**"])
            for pc in pcs:
                lines.append(f"- {pc.get('name', '?')} ({pc.get('role', 'involved')})")
        lines.append("")
    return "\n".join(lines)


def _thread_slug(title: str) -> str:
    slug = re.sub(r"[^\w]+", "-", title.lower()).strip("-")
    return f"thread-{slug[:40]}"


# ---------------------------------------------------------------------------
# Thread tracker endpoints
# ---------------------------------------------------------------------------


# The vault is on the Mac, not on the server, so each request carries the note's current text.


class ThreadsFile(BaseModel):
    content: str


class ThreadsSaveRequest(ThreadsFile):
    new: list[dict]


class ThreadStatusRequest(ThreadsFile):
    id: str
    status: str


class ThreadsExtractRequest(BaseModel):
    player_recap: str
    dm_recap: str = ""


@app.post("/threads/parse")
async def parse_threads(req: ThreadsFile):
    return {"threads": _parse_threads_file(req.content)}


@app.post("/threads/save")
async def save_threads(req: ThreadsSaveRequest):
    """Add new threads to the note's existing ones. Frontend writes the returned markdown to the vault."""
    threads = _parse_threads_file(req.content)
    before = len(threads)
    titles = {str(t.get("title", "")).casefold() for t in threads}
    ids = {t.get("id") for t in threads}
    for new in req.new:
        title = str(new.get("title") or "Untitled")
        if title.casefold() in titles:
            continue
        base = uid = _thread_slug(title)
        counter = 2
        while uid in ids:
            uid = f"{base}-{counter}"
            counter += 1
        threads.append({**new, "title": title, "id": uid, "status": new.get("status", "active")})
        titles.add(title.casefold())
        ids.add(uid)
    return {"markdown": _build_threads_markdown(threads), "threads": threads, "added": len(threads) - before}


@app.patch("/threads/status")
async def patch_thread_status(req: ThreadStatusRequest):
    """Update a single thread's status. Returns updated markdown for frontend to write."""
    from fastapi import HTTPException
    valid_statuses = {"active", "dormant", "resolved"}
    if req.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status: {req.status}")
    threads = _parse_threads_file(req.content)
    updated = False
    for t in threads:
        if t.get("id") == req.id:
            t["status"] = req.status
            updated = True
            break
    if not updated:
        raise HTTPException(status_code=404, detail=f"Thread not found: {req.id}")
    return {"markdown": _build_threads_markdown(threads), "threads": threads}


@app.post("/threads/extract")
async def extract_threads(req: ThreadsExtractRequest):
    """Extract proposed plot threads from session recaps using LLM."""
    from fastapi import HTTPException
    if not _state["loaded"]:
        raise HTTPException(status_code=503, detail="LLM not loaded yet.")
    from llama_index.core import Settings
    context = f"Player recap:\n{req.player_recap.strip()}"
    if req.dm_recap.strip():
        context += f"\n\nDM notes:\n{req.dm_recap.strip()}"
    prompt = (
        "You are a D&D campaign assistant. Extract active plot threads from the session recap below.\n"
        "Rules:\n"
        "- Only extract plot threads EXPLICITLY mentioned in the text. Do not invent details.\n"
        "- A plot thread is an ongoing story arc, quest, conflict, or mystery.\n"
        "- For each thread, identify which PC names are mentioned in relation to it.\n"
        "- role = 'involved' if the PC actively engaged with this thread this session.\n"
        "- role = 'stake' if the PC has a personal interest or connection to this thread.\n"
        "- Respond ONLY with valid JSON: {\"proposed\": [{\"title\": ..., \"description\": ..., \"pcs\": [{\"name\": ..., \"role\": ...}]}]}.\n"
        "- If no clear threads can be extracted, return {\"proposed\": []}.\n\n"
        f"{context}\n\n"
        "JSON:"
    )
    loop = asyncio.get_running_loop()
    try:
        response = await loop.run_in_executor(None, lambda: Settings.llm.complete(prompt))
        text = response.text.strip()
        data = json.loads(text[text.index("{"):text.rindex("}") + 1])
        proposed = data["proposed"]
        if not isinstance(proposed, list):
            raise ValueError("'proposed' is not a list")
    except Exception as exc:
        print(f"[server] /threads/extract failed: {exc}", file=sys.stderr)
        raise HTTPException(status_code=500, detail=f"No usable JSON from the model: {exc}") from exc
    raw = getattr(response, "raw", None)
    usage = getattr(raw, "usage", None) if raw else None
    warning = await _record_or_warning(getattr(usage, "total_tokens", 0) if usage else 0)
    return {"proposed": proposed, "warning": warning}


# ---------------------------------------------------------------------------
# Session planner endpoint
# ---------------------------------------------------------------------------


class SessionNextStepsRequest(BaseModel):
    player_recap: str
    dm_recap: str = ""


@app.post("/session/next-steps")
async def session_next_steps_endpoint(req: SessionNextStepsRequest):
    """SSE streaming endpoint: streams next-session prep items from recap text."""

    async def generate() -> AsyncGenerator[str, None]:
        if not _state["loaded"]:
            yield f"data: {json.dumps({'error': 'LLM not loaded yet.'})}\n\n"
            return

        # Token guard
        loop = asyncio.get_running_loop()
        used, warning = await _tokens_or_warning()
        if warning:
            yield _event(warning=warning)
        if used is not None and used >= _DAILY_LIMIT:
            yield f"data: {json.dumps({'limit_exceeded': True, 'used': used, 'limit': _DAILY_LIMIT})}\n\n"
            return

        try:
            import queue as _queue

            context = f"Player recap:\n{req.player_recap.strip()}"
            if req.dm_recap.strip():
                context += f"\n\nDM notes:\n{req.dm_recap.strip()}"

            prompt = (
                "You are a D&D campaign assistant. Based ONLY on the session recap below, "
                "generate actionable next-session prep items for the DM.\n"
                "Rules:\n"
                "- Only reference content explicitly mentioned in the recap. Do not invent details.\n"
                "- Organise items into these categories (omit any category with no items): "
                "Immediate Follow-ups, NPC Reactions, Loose Ends, Opportunities.\n"
                "- Each item must be a single concise bullet point.\n\n"
                f"{context}\n\n"
                "Next-session prep:"
            )

            q: _queue.Queue = _queue.Queue()

            def stream_thread() -> None:
                tokens_used = 0
                try:
                    stream = _openai_client.chat.completions.create(
                        model="gpt-4o-mini",
                        messages=[{"role": "user", "content": prompt}],
                        stream=True,
                        stream_options={"include_usage": True},
                    )
                    for chunk in stream:
                        if chunk.choices and chunk.choices[0].delta.content:
                            q.put(("token", chunk.choices[0].delta.content))
                        if chunk.usage:
                            tokens_used = chunk.usage.total_tokens
                    q.put(("done", tokens_used))
                except Exception as e:
                    q.put(("error", str(e)))

            threading.Thread(target=stream_thread, daemon=True).start()

            while True:
                kind, value = await loop.run_in_executor(None, q.get)
                if kind == "token":
                    yield f"data: {json.dumps({'token': value})}\n\n"
                elif kind == "done":
                    warning = await _record_or_warning(value)
                    if warning:
                        yield _event(warning=warning)
                    yield 'data: {"done": true}\n\n'
                    break
                else:
                    yield f"data: {json.dumps({'error': value})}\n\n"
                    break

        except Exception as exc:
            yield f"data: {json.dumps({'error': str(exc)})}\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8765, log_level="info")
