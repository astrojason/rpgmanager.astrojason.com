// Tauri commands reject with plain strings; everything else throws Errors.
export const errorText = e => (typeof e === 'string' ? e : (e?.message ?? String(e)));

export const isNotFound = e => /\(os error 2\)/.test(errorText(e));

/** For files and folders that are allowed to be absent: any other failure still throws. */
export async function unlessNotFound(promise, fallback) {
  try {
    return await promise;
  } catch (e) {
    if (isNotFound(e)) return fallback;
    throw e;
  }
}

async function failedResponse(res) {
  const body = await res.text();
  let detail = body;
  if (body.startsWith('{')) detail = JSON.parse(body).detail ?? body;
  return new Error(`HTTP ${res.status}: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
}

export async function fetchJson(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw await failedResponse(res);
  return res.json();
}

export async function readSse(res, onData) {
  if (!res.ok) throw await failedResponse(res);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      let data;
      try {
        data = JSON.parse(line.slice(6));
      } catch (e) {
        throw new Error(`Unreadable server event (${e.message}): ${line}`);
      }
      await onData(data);
    }
  }
}
