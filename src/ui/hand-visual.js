// Exact source photographs; legacy handSvg remains available to other callers.
import { HAND_PHOTOS } from '../model/natural-media.js?v=0.4.0';
import { handTitle, fingerWords } from './hand.js?v=0.3.2';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function handSourceKey(hand) {
  const source = hand?.source;
  return typeof source?.video === 'string' && typeof source?.t === 'string'
    ? `${source.video}@${source.t}` : null;
}

/** The caption stays readable even when the image fails. Never mirror a photo. */
export function handVisual(hand, { lane = 'unknown', photos = HAND_PHOTOS, caption = true, brief = false } = {}) {
  const key = handSourceKey(hand);
  const photo = key ? photos[key] : null;
  const text = handTitle(hand, lane);
  const detail = hand?.short ?? hand?.hint ?? '';
  const words = brief ? fingerWords(hand) || detail || text : `${text}${detail && !text.includes(detail) ? ` · ${detail}` : ''}`;
  return `<span class="hand-visual" data-shape="${esc(hand?.shape ?? 'side')}">`
    + (photo?.src ? `<img class="hand-photo" src="${esc(photo.src)}" alt="${esc(photo.alt || text)}" decoding="async">` : '')
    + (caption || !photo?.src ? `<span class="hand-caption">${esc(words)}</span>` : '')
    + '</span>';
}
