'use strict';
const DATA = window.DATA;
const ART = '../../../apps/kids/public/art/';
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const local = (text, lang) => (typeof text === 'string' ? text : (text?.[lang] ?? text?.en ?? ''));

const PATHS = {
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  again: '<path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4"/>',
  sound: '<path d="M4 10v4h3l5 4V6l-5 4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  sprout: '<path d="M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
  adult: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  book: '<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',
  voice: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M4 17l5-4 3 2 4-4 5 5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  warn: '<path d="M12 4l9 16H3zM12 10v4M12 17v.5"/>',
  out: '<path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 19h14"/>',
  globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>',
  star: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.600 9.700l5.800-.8z" fill="currentColor"/>',
};
const icon = (name, size = 24) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

const ISLANDS = DATA.catalog.islands;
const LEVELS = ISLANDS.flatMap((island) => (island.levels ?? []).map((level) => ({ ...level, island: island.id })));
const LESSON_REFS = LEVELS.flatMap((level) => level.lessons.map((ref) => ({ ...ref, island: level.island, level })));
const lessonRef = (id) => LESSON_REFS.find((ref) => ref.lessonId === id);

// Same rule as the app: the Language island always teaches in English.
const contentLanguage = (island, lang) => (island === 'language' ? 'en' : lang);

function seededShuffle(list, seed) {
  const out = [...list];
  let h = [...seed].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let i = out.length - 1; i > 0; i--) {
    h = (h * 1664525 + 1013904223) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((item, i) => item === list[i])) out.push(out.shift());
  return out;
}

const RULES = {
  'tap-choice': { empty: () => null, done: (a, x) => x !== null, right: (a, x) => a.choices.some((c) => c.id === x && c.correct) },
  'listen-and-pick': { empty: () => null, done: (a, x) => x !== null, right: (a, x) => a.choices.some((c) => c.id === x && c.correct) },
  'count-objects': { empty: () => ({ pick: null, touched: [] }), done: (a, x) => x.pick !== null, right: (a, x) => x.pick === a.count },
  'drag-match': { empty: () => ({ held: null, map: {} }), done: (a, x) => Object.keys(x.map).length === a.pairs.length, right: (a, x) => a.pairs.every((p) => x.map[p.id] === p.id) },
  sequence: { empty: () => [], done: (a, x) => x.length === a.items.length, right: (a, x) => a.items.every((item, i) => x[i] === item.id) },
};

// Applies one tap to the answer and returns the new answer.
function tapAnswer(activity, answer, kind, value) {
  if (kind === 'pick') return activity.type === 'count-objects' ? { ...answer, pick: Number(value) } : value;
  if (kind === 'touch') {
    const i = Number(value);
    return { ...answer, touched: answer.touched.includes(i) ? answer.touched.filter((x) => x !== i) : [...answer.touched, i] };
  }
  if (kind === 'hold') return { ...answer, held: answer.held === value ? null : value };
  if (kind === 'drop') {
    const map = { ...answer.map };
    if (answer.held) {
      for (const key of Object.keys(map)) if (map[key] === answer.held) delete map[key];
      map[value] = answer.held;
    } else delete map[value];
    return { held: null, map };
  }
  if (kind === 'place') return answer.includes(value) ? answer : [...answer, value];
  if (kind === 'unplace') return answer.filter((id) => id !== value);
  return answer;
}

function activityHtml(activity, { answer, result = 'none', lang, text, lessonId, inert = false }) {
  const locked = inert || result === 'correct' ? 'disabled' : '';
  const picture = (item) =>
    item.image
      ? `<img src="../../../content/seed/${esc(lessonId)}/${esc(item.image)}" alt="${item.hideLabel ? esc(local(item.label, lang)) : ''}">`
      : item.symbol
        ? `<span class="sym" ${item.hideLabel ? `role="img" aria-label="${esc(local(item.label, lang))}"` : 'aria-hidden="true"'}>${esc(item.symbol)}</span>`
        : '';
  const label = (item) => (item.hideLabel ? '' : `<span>${esc(local(item.label, lang))}</span>`);
  const mark = () => `<span class="mark">${icon(result === 'correct' ? 'check' : 'again')}<span class="sr">${esc(result === 'correct' ? text.lesson.correct : text.lesson.tryAgain)}</span></span>`;
  const stateOf = (selected) => (!selected ? '' : result === 'correct' ? 'ok' : result === 'retry' ? 'no' : 'sel');
  const tap = (kind, value) => `data-tap="${kind}" data-value="${esc(value)}" ${locked}`;
  const longest = (items) => Math.max(...items.map((item) => (item.hideLabel ? 0 : local(item.label, lang).length)));
  const isShort = (item) => !item.image && !item.symbol && local(item.label, lang).length <= 3;
  const grid = (items, body, keep = false) => {
    const pics = items.some((item) => item.image || item.symbol);
    return `<div class="tiles" style="--n: ${items.length}" data-pics="${pics ? 1 : 0}" data-wide="${longest(items) > 9 ? 1 : 0}" ${keep ? 'data-keep' : ''}>${body}</div>`;
  };
  const choices = (items, selected) =>
    grid(items, items.map((item) => {
      const on = String(item.id) === String(selected);
      return `<button class="tile ${isShort(item) ? 'big' : ''} ${stateOf(on)}" aria-pressed="${on}" ${tap('pick', item.id)}>${picture(item)}${label(item)}${on && result !== 'none' ? mark() : ''}</button>`;
    }).join(''));

  let body = '';
  if (activity.type === 'count-objects') {
    const name = local(activity.object.label, lang);
    body = `<div class="objects ${activity.count > 5 ? 'many' : ''}">${Array.from({ length: Math.max(0, activity.count || 0) }, (_, i) => {
      const n = answer.touched.indexOf(i) + 1;
      return `<button class="object ${n ? 'on' : ''}" aria-label="${esc(name)}${n ? ` ${n}` : ''}" ${tap('touch', i)}>${picture({ ...activity.object, hideLabel: false })}${n ? `<span class="n">${n}</span>` : ''}</button>`;
    }).join('')}</div>${choices(activity.choices.map((value) => ({ id: value, label: String(value) })), answer.pick)}`;
  } else if (activity.type === 'tap-choice') body = choices(activity.choices, answer);
  else if (activity.type === 'listen-and-pick') {
    const caption = local(activity.targetCaption, lang);
    body = `<button class="hear" data-say="${esc(caption)}" data-say-lang="${lang}"><i>${icon('sound', 32)}</i>${esc(text.activities.caption.replace('{{text}}', caption))}</button>${choices(activity.choices, answer)}`;
  } else if (activity.type === 'drag-match') {
    const byId = Object.fromEntries(activity.pairs.map((pair) => [pair.id, pair.item]));
    const used = Object.values(answer.map);
    const tray = seededShuffle(activity.pairs, activity.id + lessonId);
    body = `${grid(activity.pairs.map((p) => p.item), tray.map((pair) => `<button class="tile ${isShort(pair.item) ? 'big' : ''} ${answer.held === pair.id ? 'sel' : ''} ${used.includes(pair.id) ? 'gone' : ''}" aria-pressed="${answer.held === pair.id}" ${tap('hold', pair.id)}>${picture(pair.item)}${label(pair.item)}</button>`).join(''), true)}
      ${grid(activity.pairs.map((p) => p.target), activity.pairs.map((pair) => {
        const item = byId[answer.map[pair.id]];
        return `<div class="pair"><div class="target">${picture(pair.target)}${label(pair.target)}</div><button class="tile slot ${item ? 'full' : ''} ${item && isShort(item) ? 'big' : ''} ${item && result !== 'none' ? (result === 'correct' || answer.map[pair.id] === pair.id ? 'ok' : 'no') : answer.held ? 'sel' : ''}" aria-label="${esc(local(pair.target.label, lang))}: ${item ? esc(local(item.label, lang)) : esc(text.activities.emptySlot)}" ${tap('drop', pair.id)}>${item ? picture(item) + label(item) : ''}</button></div>`;
      }).join(''), true)}`;
  } else if (activity.type === 'sequence') {
    const items = Object.fromEntries(activity.items.map((item) => [item.id, item]));
    const tray = seededShuffle(activity.items, activity.id + lessonId);
    const n = activity.items.length;
    body = `<div class="tiles" style="--n: ${n}">${activity.items.map((_, i) => {
      const item = items[answer[i]];
      return `<button class="tile slot ${item ? 'full' : ''} ${item && isShort(item) ? 'big' : ''} ${item && result !== 'none' ? (result === 'correct' || activity.items[i].id === item.id ? 'ok' : 'no') : ''}" aria-label="${esc(text.activities.slot.replace('{{number}}', i + 1))}: ${item ? esc(local(item.label, lang)) : esc(text.activities.emptySlot)}" ${item ? tap('unplace', item.id) : 'disabled'}>${item ? picture(item) + label(item) : i + 1}</button>`;
    }).join('')}</div>
    <div class="tiles" style="--n: ${n}">${tray.map((item) => `<button class="tile ${isShort(item) ? 'big' : ''} ${answer.includes(item.id) ? 'gone' : ''}" ${tap('place', item.id)}>${picture(item)}${label(item)}</button>`).join('')}</div>`;
  }
  return `<div class="act">${body}</div>`;
}

// The prototype has no recorded audio, so it borrows the browser's own voice when there is one.
function say(words, lang) {
  try {
    speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(words);
    line.lang = lang === 'vi' ? 'vi-VN' : 'en-GB';
    line.rate = 0.85;
    speechSynthesis.speak(line);
  } catch { /* no voice available: the words are on the screen */ }
}
