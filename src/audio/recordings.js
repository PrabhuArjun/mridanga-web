// Recorded strokes only. No inferred aliases, synthesis, pitch changes or trimming.
const caches = new WeakMap();

/** Resolve the entire stroke, including composites. A missing layer silences it all. */
export function recordingSources(id, recordings, seen = new Set()) {
  if (seen.has(id)) return null;
  const entry = recordings?.[id];
  if (typeof entry?.src === 'string' && entry.src) return [entry.src];
  if (!Array.isArray(entry?.layers) || !entry.layers.length) return null;
  const path = new Set(seen).add(id);
  const layers = entry.layers.map(layer => recordingSources(layer, recordings, path));
  return layers.every(Boolean) ? layers.flat() : null;
}

function loadBuffer(ctx, src) {
  let cache = caches.get(ctx);
  if (!cache) { cache = new Map(); caches.set(ctx, cache); }
  if (!cache.has(src)) {
    const pending = (async () => {
      const response = await fetch(src);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return ctx.decodeAudioData(await response.arrayBuffer());
    })();
    cache.set(src, pending);
    // Failed loads can be retried; concurrent callers still share this attempt.
    pending.catch(() => { if (cache.get(src) === pending) cache.delete(src); });
  }
  return cache.get(src);
}

export function planStrokeIds(plan) {
  return [...new Set(plan.segments.flatMap(s => s.timeline.events.flatMap(e => e.rest ? [] : e.strokes)))];
}

/** Preload before choosing t0. Failures are explicit, never substituted. */
export async function prepareRecordings(ctx, ids, recordings) {
  const buffers = new Map(), missing = [], failed = [];
  await Promise.all([...new Set(ids)].map(async id => {
    const sources = recordingSources(id, recordings);
    if (!sources) { missing.push(id); return; }
    try { buffers.set(id, await Promise.all(sources.map(src => loadBuffer(ctx, src)))); }
    catch (error) { failed.push({ id, error }); }
  }));
  return { buffers, missing, failed };
}

/** Only source + gain in the audio scheduling window; return the full tail end. */
export function playRecording(ctx, out, at, buffers, accent = false, level = 1) {
  if (!buffers?.length) return at;
  const gain = ctx.createGain();
  // Conservative sum bound for simultaneous layers, including accented attacks.
  gain.gain.value = level * (accent ? 1 : 0.85) / buffers.length;
  gain.connect(out);
  let remaining = buffers.length;
  let end = at;
  for (const buffer of buffers) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain);
    source.onended = () => { source.disconnect(); if (!--remaining) gain.disconnect(); };
    source.start(at);
    end = Math.max(end, at + buffer.duration);
  }
  return end;
}

export function recordingNotice(report, label = id => id) {
  const parts = [];
  if (report.missing.length) parts.push(`Нет записи: ${report.missing.map(label).join(', ')}.`);
  if (report.failed.length) parts.push(`Не загрузились записи: ${report.failed.map(({ id }) => label(id)).join(', ')}.`);
  return parts.length ? `${parts.join(' ')} Эти удары пройдут без звука.` : '';
}
