// Source photos are opt-in for Theory. Practice uses the anatomical atlas.
import { HAND_PHOTOS } from '../model/natural-media.js?v=0.4.1';
import { handTitle, fingerWords, FINGER_NAMES } from './hand.js?v=0.3.2';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function handSourceKey(hand) {
  const source = hand?.source;
  return typeof source?.video === 'string' && typeof source?.t === 'string'
    ? `${source.video}@${source.t}` : null;
}

/** Atlas cells are right hands. Count alone never selects named fingers. */
export function illustrationPose(hand) {
  if (hand?.status !== 'confirmed') return 'palm';
  if (hand.shape === 'heel' || hand.shape === 'slap') return hand.shape;
  if (hand.shape !== 'fingers' || !Array.isArray(hand.fingers)) return 'palm';
  const fingers = [...new Set(hand.fingers)].sort().join(',');
  return ['index', 'middle', 'index,middle'].includes(fingers) ? fingers.replace(',', '-') : 'palm';
}

/** Never mirror a source photo, or infer a side from an unknown technique. */
export function handVisual(hand, { lane = 'unknown', photos = HAND_PHOTOS, mode = 'illustration', caption = true, brief = false, label = '' } = {}) {
  const named = hand?.shape === 'fingers' && Array.isArray(hand.fingers) && hand.fingers.length > 0
    && hand.fingers.every(finger => Object.prototype.hasOwnProperty.call(FINGER_NAMES, finger));
  const counted = hand?.shape === 'count' && Number.isInteger(hand.count) && hand.count >= 1 && hand.count <= 5;
  const known = hand?.status === 'confirmed' && (named || counted || ['heel', 'slap'].includes(hand.shape));
  const safeHand = known ? hand : null;
  const shape = safeHand?.shape ?? 'side';
  const text = known ? handTitle(safeHand, lane) : 'Приём не указан';
  const detail = safeHand?.short ?? safeHand?.hint ?? '';
  const count = shape === 'count' && Number.isInteger(hand.count) && hand.count >= 1 && hand.count <= 5
    ? `${hand.count} пальц.${Number.isInteger(hand.then) && hand.then >= 1 && hand.then <= 5 ? ` → ${hand.then}` : ''}` : '';
  const words = !known ? `${label ? `${label} · ` : ''}${text}`
    : brief ? count || fingerWords(safeHand) || detail || text
      : `${text}${detail && !text.includes(detail) ? ` · ${detail}` : ''}`;
  const key = mode === 'photo' && known ? handSourceKey(hand) : null;
  const photo = key ? photos[key] : null;
  const pose = mode === 'photo' ? 'palm' : illustrationPose(safeHand);
  const mirror = !photo?.src && lane === 'left';
  const visual = `<span class="hand-picture" data-pose="${pose}"${mirror ? ' data-mirror="1"' : ''} role="img" aria-label="${esc(text)}">`
    + '<span class="hand-sprite" aria-hidden="true"></span>'
    + (photo?.src ? `<img class="hand-photo" src="${esc(photo.src)}" alt="${esc(photo.alt || text)}" decoding="async">` : '')
    + '</span>';
  return `<span class="hand-visual" data-shape="${shape}" data-mode="${photo?.src ? 'photo' : 'illustration'}" ${['left', 'right'].includes(lane) ? `data-lane="${lane}"` : ''}${key && photo?.src ? ` data-source="${esc(key)}"` : ''}>`
    + visual + (caption || !known || shape === 'count' ? `<span class="hand-caption">${esc(shape === 'count' && !caption ? count || text : words)}</span>` : '')
    + '</span>';
}
