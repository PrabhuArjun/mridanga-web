// Source photos are opt-in. The illustrated base is a LEFT palm, thumb viewer-left.
import { HAND_PHOTOS } from '../model/natural-media.js?v=0.4.1';
import { handTitle, fingerWords, FINGER_NAMES } from './hand.js?v=0.3.2';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function handSourceKey(hand) {
  const source = hand?.source;
  return typeof source?.video === 'string' && typeof source?.t === 'string'
    ? `${source.video}@${source.t}` : null;
}

/** Named contacts are overlays on the same open palm. Count never selects fingers. */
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
  const text = known ? handTitle(safeHand, lane) : 'Пальцы не установлены';
  const detail = safeHand?.short ?? safeHand?.hint ?? '';
  const nextCount = Number.isInteger(safeHand?.then) && safeHand.then >= 1 && safeHand.then <= 5 ? safeHand.then : null;
  const badge = shape === 'count' ? `${safeHand.count}${nextCount ? ` → ${nextCount}` : ''}` : '';
  const count = shape === 'count' && Number.isInteger(hand.count) && hand.count >= 1 && hand.count <= 5
    ? `${hand.count} пальц.${nextCount ? ` → ${nextCount}` : ''}` : '';
  const group = known && shape === 'fingers' && safeHand.fingers.length > 1 ? `${safeHand.fingers.length} пальц${safeHand.fingers.length === 5 ? 'ев' : 'а'}` : '';
  const words = !known ? `${label ? `${label} · ` : ''}${text}`
    : brief ? (group && safeHand.short) || group || count || fingerWords(safeHand) || detail || text
      : `${text}${detail && !text.includes(detail) ? ` · ${detail}` : ''}`;
  const key = mode === 'photo' && known ? handSourceKey(hand) : null;
  const photo = key ? photos[key] : null;
  const pose = mode === 'photo' ? 'palm' : illustrationPose(safeHand);
  const mirror = !photo?.src && lane === 'right';
  const selected = !photo?.src && known && shape === 'fingers' ? [...new Set(safeHand.fingers)] : [];
  const contact = photo?.src || !known ? '' : shape === 'heel'
    ? '<span class="hand-contact" data-contact="heel" aria-hidden="true"></span>'
    : shape === 'slap'
      ? ['index','middle','ring','little','palm'].map(f=>`<span class="hand-contact" data-contact="${f}" aria-hidden="true"></span>`).join('')
      : selected.map(f=>`<span class="hand-contact" data-contact="${f}" aria-hidden="true"></span>`).join('');
  const clarification = counted && known ? '<span class="hand-clarification">Состав группы не установлен</span>' : '';
  const visual = `<span class="hand-picture" data-pose="${pose}"${mirror ? ' data-mirror="1"' : ''} role="img" aria-label="${esc(text)}">`
    + '<span class="hand-sprite" aria-hidden="true"></span>' + contact
    + (photo?.src ? `<img class="hand-photo" src="${esc(photo.src)}" alt="${esc(photo.alt || text)}" decoding="async">` : '')
    + (count && mode !== 'photo' ? `<span class="hand-count" aria-hidden="true">${esc(badge)}</span>` : '')
    + '</span>';
  return `<span class="hand-visual" data-shape="${shape}" data-mode="${photo?.src ? 'photo' : 'illustration'}" ${['left', 'right'].includes(lane) ? `data-lane="${lane}"` : ''}${key && photo?.src ? ` data-source="${esc(key)}"` : ''}>`
    + visual + (caption || !known || shape === 'count' ? `<span class="hand-caption">${esc(shape === 'count' && !caption ? count || text : words)}</span>` : '')
    + clarification
    + '</span>';
}
