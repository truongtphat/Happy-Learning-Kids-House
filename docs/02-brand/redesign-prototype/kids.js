'use strict';
// New wording this redesign needs. The Vietnamese is a draft: TODO(review-vi)
const NEW = {
  en: { nextUp: 'Next', soonTap: 'Nunu is still building this island!', leaveTitle: 'Leave the lesson?', leaveText: 'You can play it again any time.', stay: 'Keep playing', leave: 'Leave', nextLesson: 'Next lesson', newSticker: 'New sticker!', toGo: '{{n}} more to go', toGoStars: 'Get 3 stars in one lesson', stars: 'stars', sample: 'Sample numbers for this prototype.', week: ['Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue'], close: 'Close', stickers: 'Stickers' },
  vi: { nextUp: 'Tiếp theo', soonTap: 'Nunu vẫn đang xây hòn đảo này!', leaveTitle: 'Con muốn dừng bài học?', leaveText: 'Con có thể chơi lại bất cứ lúc nào.', stay: 'Chơi tiếp', leave: 'Dừng lại', nextLesson: 'Bài tiếp theo', newSticker: 'Hình dán mới!', toGo: 'Còn {{n}} bài nữa', toGoStars: 'Đạt 3 sao trong một bài', stars: 'ngôi sao', sample: 'Số liệu mẫu cho bản thử này.', week: ['T4', 'T5', 'T6', 'T7', 'CN', 'T2', 'T3'], close: 'Đóng', stickers: 'Hình dán' },
};
const params = new URLSearchParams(location.search);
const app = document.getElementById('app');
const state = {
  screen: 'welcome', lang: params.get('lang') === 'vi' ? 'vi' : 'en', island: 'math', lessonId: null,
  step: 0, answer: null, result: 'none', tries: 0, firstTry: 0, asking: false, soon: null, earned: null, gateWrong: false,
  progress: { 'lang-letters-01': 3, 'lang-letters-02': 2, 'math-count-01': 3 },
};
const text = () => DATA.kidsText[state.lang];
const fresh = () => NEW[state.lang];
const refsOf = (island) => LESSON_REFS.filter((ref) => ref.island === island);
const nextOf = (island) => refsOf(island).find((ref) => !state.progress[ref.lessonId]) ?? refsOf(island)[0];
const starsOf = (island) => refsOf(island).reduce((sum, ref) => sum + (state.progress[ref.lessonId] ?? 0), 0);
const allStars = () => Object.values(state.progress).reduce((sum, n) => sum + n, 0);
const doneCount = () => Object.keys(state.progress).length;
const nunu = (pose, cls = 'nunu') => `<img class="${cls}" src="nunu/nunu-${pose}.webp" alt="">`;
const starRow = (n, size = 24) => `<span class="stars" role="img" aria-label="${n}/3">${[1, 2, 3].map((i) => `<span class="${i <= n ? 'on' : ''}">${icon('star', size)}</span>`).join('')}</span>`;

const STICKERS = [
  { slug: 'first-lesson', pose: 'wave', need: 1 }, { slug: 'three-stars', pose: 'clap', need: 0 },
  { slug: 'five-lessons', pose: 'thumb', need: 5 }, { slug: 'ten-lessons', pose: 'point', need: 10 },
];
const hasSticker = (s) => (s.need ? doneCount() >= s.need : Object.values(state.progress).includes(3));

// Island boxes as percentages of the world map picture; Nunu stands at nx, ny.
const PLACES = {
  language: { x: 18, y: 48, w: 28, h: 47, nx: 24.5, ny: 30 }, math: { x: 39, y: 28, w: 28, h: 38, nx: 43, ny: 17 },
  logic: { x: 73, y: 33, w: 30, h: 35 }, science: { x: 49, y: 70, w: 30, h: 36 }, stories: { x: 82.5, y: 71, w: 27, h: 40 },
};

const SCREENS = {
  welcome() {
    const t = text().welcome;
    return `<main class="welcome"><div class="corner"><button class="btn float" data-go="gate">${icon('adult')}${t.parentArea}</button><button class="btn float" data-do="lang" lang="${state.lang === 'en' ? 'vi' : 'en'}">${t.switchLanguage}</button></div>
      <div class="hello">${nunu('wave')}<div class="sheet"><h1>${t.title}</h1><p>${t.subtitle}</p><button class="btn main" data-go="map">${icon('play', 32)}${t.start}</button></div></div></main>`;
  },
  map() {
    const t = text();
    const next = nextOf(state.island);
    const isles = ISLANDS.map((island) => {
      const p = PLACES[island.id];
      const live = island.status === 'live';
      const here = live && island.id === state.island;
      const tag = live
        ? `${t.islands[island.id]}<span class="count">${icon('star')}${starsOf(island.id)}</span>`
        : `${icon('sprout')}${t.islands[island.id]}`;
      const label = live ? `${t.islands[island.id]}, ${starsOf(island.id)} ${fresh().stars}` : `${t.islands[island.id]}, ${t.map.comingSoon}`;
      return `<button class="isle ${live ? '' : 'soon'} ${here ? 'here' : ''}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%" data-isle="${island.id}" aria-label="${label}"><span class="tag">${tag}</span></button>`;
    }).join('');
    const p = PLACES[state.island];
    const soon = state.soon && PLACES[state.soon];
    return `<div class="top"><button class="btn float" data-go="welcome">${icon('back')}${t.nav.back}</button><button class="btn float" data-go="stickers"><span class="count">${icon('star', 28)}${allStars()}</span>${fresh().stickers}</button></div>
      <div class="screen"><main class="sea"><h1 class="sr">${t.map.title}</h1><div class="world"><img src="${ART}world-map-v1-1600.webp" alt="">${isles}
      <img class="here-nunu" style="left:${p.nx}%;top:${p.ny}%;width:7.5%;height:auto" src="nunu/nunu-point.webp" alt="">
      ${soon ? `<p class="bubble" style="left:${soon.x}%;top:${soon.y + soon.h / 2 - 9}%">${fresh().soonTap}</p>` : ''}</div></main>
      <div class="dock"><p class="what"><small>${fresh().nextUp} · ${t.islands[state.island]}</small><b>${esc(local(next.title, state.lang))}</b></p><button class="btn main" data-lesson="${next.lessonId}">${icon('play', 32)}${t.island.play}</button></div></div>`;
  },
  island() {
    const t = text();
    const next = nextOf(state.island);
    let n = 0;
    const trails = LEVELS.filter((level) => level.island === state.island).map((level) => `<h2>${esc(local(level.title, state.lang))}</h2><ol class="stones"><svg class="line" aria-hidden="true"></svg>${level.lessons.map((ref) => {
      n += 1;
      const stars = state.progress[ref.lessonId] ?? 0;
      const isNext = ref.lessonId === next.lessonId;
      const title = local(ref.title, state.lang);
      return `<li><button class="stone ${stars ? 'done' : ''} ${isNext ? 'next' : ''}" style="width:100%" data-lesson="${ref.lessonId}" aria-label="${n}. ${esc(t.island.lessonLabel_other.replace('{{title}}', title).replace('{{count}}', stars))}${isNext ? `. ${t.island.youAreHere}` : ''}"><i>${isNext ? icon('play', 44) : n}</i>${isNext ? nunu('stand') : ''}<span>${esc(title)}</span>${stars ? starRow(stars) : ''}</button></li>`;
    }).join('')}</ol>`).join('');
    return `<div class="top"><button class="btn float" data-go="map">${icon('map')}${fresh().map ?? (state.lang === 'vi' ? 'Bản đồ' : 'Map')}</button></div>
      <main class="island"><div class="scene" style="background-image:url(${ART}island-${state.island}-v1-960.webp)"></div>
      <div class="path"><header><h1>${t.islands[state.island]}</h1><span class="count">${icon('star', 30)}${starsOf(state.island)}</span></header><div class="trail">${trails}</div>
      <div class="dock"><p class="what"><small>${fresh().nextUp}</small><b>${esc(local(next.title, state.lang))}</b></p><button class="btn main" data-lesson="${next.lessonId}">${icon('play', 32)}${t.island.play}</button></div></div></main>`;
  },
  lesson() {
    const t = text();
    const pack = DATA.lessons[state.lessonId];
    const activity = pack.activities[state.step];
    const pose = state.result === 'correct' ? 'clap' : state.result === 'retry' ? 'thumb' : 'think';
    const right = state.result === 'correct';
    const hint = state.tries >= 2 && activity.hint ? local(activity.hint, state.lang) : '';
    const foot = right
      ? `<p class="say"><i>${icon('check', 32)}</i>${esc(local(activity.feedback.correct, state.lang))}</p><button class="btn main" data-do="next">${t.lesson.next}${icon('next', 30)}</button>`
      : state.result === 'retry'
        ? `<p class="say"><i>${icon('again', 30)}</i><span>${esc(local(activity.feedback.retry, state.lang))}${hint ? `<small>${esc(hint)}</small>` : ''}</span></p>`
        : `<button class="btn main" data-do="check" ${RULES[activity.type].done(activity, state.answer) ? '' : 'disabled'}>${icon('check', 30)}${t.lesson.check}</button>`;
    return `<main class="lesson ${right ? 'right' : ''}"><div class="bar"><button class="btn" data-do="ask">${icon('back')}${t.nav.back}</button><ol class="steps" aria-label="${t.lesson.progress.replace('{{current}}', state.step + 1).replace('{{total}}', pack.activities.length)}">${pack.activities.map((_, i) => `<li class="${i < state.step || (i === state.step && right) ? 'past' : i === state.step ? 'now' : ''}">${i < state.step || (i === state.step && right) ? icon('check', 18) : ''}</li>`).join('')}</ol></div>
      <div class="stage"><div><div class="guide">${nunu(pose)}<div class="prompt"><h1>${esc(local(activity.prompt, state.lang))}</h1><button data-say="${esc(local(activity.prompt, state.lang))}" data-say-lang="${state.lang}" aria-label="${t.lesson.listen}">${icon('sound', 32)}</button></div></div>
      ${activityHtml(activity, { answer: state.answer, result: state.result, lang: contentLanguage(pack.island, state.lang), text: t, lessonId: state.lessonId })}</div></div>
      <div class="foot ${right ? 'ok' : state.result === 'retry' ? 'no' : ''}"><div class="in">${foot}</div></div></main>
      ${state.asking ? `<div class="veil"><div class="ask" role="dialog" aria-modal="true" aria-labelledby="ask">${nunu('stand')}<h2 id="ask">${fresh().leaveTitle}</h2><p>${fresh().leaveText}</p><button class="btn main" data-do="stay">${icon('play', 28)}${fresh().stay}</button><button class="btn" data-go="island">${fresh().leave}</button></div></div>` : ''}`;
  },
  finish() {
    const t = text();
    const stars = state.lastStars;
    return `<main class="finish"><div class="in">${nunu('clap')}<div class="sheet"><h1>${t.completion.title}</h1>${starRow(stars, 76)}
      ${state.earned ? `<p class="won">${nunu(state.earned.pose, '')}<span><b>${fresh().newSticker}</b><br>${t.rewards.names[state.earned.slug]}</span></p>` : ''}
      <div class="acts"><button class="btn" data-go="island">${icon('map')}${t.completion.continue}</button><button class="btn main" data-lesson="${nextOf(state.island).lessonId}">${fresh().nextLesson}${icon('next', 30)}</button></div></div></div></main>`;
  },
  stickers() {
    const t = text();
    return `<main class="stickers"><div class="page"><header><button class="btn" data-go="map">${icon('back')}${t.nav.back}</button><h1>${t.rewards.title}</h1><span class="count" style="font:600 28px var(--heading)">${icon('star', 34)}${allStars()}</span></header>
      <ul class="album">${STICKERS.map((s) => {
        const got = hasSticker(s);
        const left = s.need ? fresh().toGo.replace('{{n}}', s.need - doneCount()) : fresh().toGoStars;
        return `<li class="${got ? 'got' : 'yet'}">${nunu(s.pose, '')}<b>${t.rewards.names[s.slug]}</b><span>${got ? t.rewards.earned : left}</span></li>`;
      }).join('')}</ul></div></main>`;
  },
  gate() {
    const t = text().gate;
    return `<main class="adult"><div class="gate"><form class="panel" data-form="gate"><h1>${t.title}</h1><label for="sum">${t.question.replace('{{a}}', 7).replace('{{b}}', 6)}</label><input id="sum" inputmode="numeric" autocomplete="off" aria-label="${t.answerLabel}">${state.gateWrong ? `<p role="alert">${t.wrong}</p>` : ''}<button class="btn main">${t.submit}</button><button class="btn" type="button" data-go="welcome">${t.cancel}</button></form></div></main>`;
  },
  parent() {
    const t = text();
    const d = t.dashboard;
    const minutes = [12, 0, 16, 22, 18, 9, 14];
    const top = Math.max(...minutes);
    const skills = LEVELS.map((level) => ({ name: `${t.islands[level.island]} · ${local(level.title, state.lang)}`, done: level.lessons.filter((ref) => state.progress[ref.lessonId]).length, total: level.lessons.length })).filter((s) => s.done);
    return `<main class="adult"><div class="page"><header><h1>${d.title.replace('{{nickname}}', 'Minh')}</h1><button class="btn" data-go="welcome">${icon('close', 20)}${fresh().close}</button></header>
      <div class="two"><section class="panel"><div class="nums"><p><b>${doneCount()}</b><span>${d.lessons}</span></p><p><b>${allStars()}</b><span>${d.stars}</span></p><p><b>${minutes.reduce((a, b) => a + b)}</b><span>${d.minutes.replace('{{count}} ', '')} · ${d.last7}</span></p></div></section>
      <section class="panel"><p>${icon('clock', 22)}</p><h2 style="margin:4px 0 6px">${t.access.openUntil.replace('{{date}}', state.lang === 'vi' ? '21/1/2027' : '21 January 2027')}</h2><button class="btn" disabled>${t.access.change}</button></section>
      <section class="panel"><h2>${d.chartLabel}</h2><ul class="week">${minutes.map((m, i) => `<li><span>${m}</span><i style="height:${(m / top) * 70}%"></i><span>${fresh().week[i]}</span></li>`).join('')}</ul></section>
      <section class="panel"><h2>${d.skills}</h2>${skills.map((s) => `<div class="skill"><div><b>${esc(s.name)}</b><span>${s.done}/${s.total}</span></div><div class="meter"><i style="width:${(s.done / s.total) * 100}%"></i></div></div>`).join('')}</section></div><p class="note" style="margin-top:20px">${fresh().sample}</p></div></main>`;
  },
};

function render({ keepScroll = false } = {}) {
  const scroller = document.querySelector('.stage, .trail, .sea');
  const kept = scroller && [scroller.scrollLeft, scroller.scrollTop];
  const focused = document.activeElement?.closest?.('button');
  const key = focused && Object.entries(focused.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${CSS.escape(v)}"]`).join('');
  document.documentElement.lang = state.lang;
  app.innerHTML = SCREENS[state.screen]();
  if (keepScroll) {
    const now = document.querySelector('.stage, .trail, .sea');
    if (now && kept) [now.scrollLeft, now.scrollTop] = kept;
    if (key) document.querySelector(key)?.focus({ preventScroll: true });
  } else centreMap();
  drawTrails();
  document.querySelector('.ask .main')?.focus();
}
function centreMap() {
  const sea = document.querySelector('.sea');
  if (sea) sea.scrollLeft = (sea.scrollWidth * PLACES[state.island].x) / 100 - sea.clientWidth / 2;
}
// Lays the stones out as a winding path and draws the dotted line through them.
function drawTrails() {
  for (const list of document.querySelectorAll('.stones')) {
    const cols = Math.max(2, Math.min(4, Math.floor(list.clientWidth / 112)));
    list.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    const items = [...list.querySelectorAll('li')];
    items.forEach((li, i) => {
      const row = Math.floor(i / cols);
      const c = row % 2 ? cols - 1 - (i % cols) : i % cols;
      li.style.gridColumn = c + 1; li.style.gridRow = row + 1;
      li.style.marginTop = i % 2 ? '16px' : '0';
    });
    const box = list.getBoundingClientRect();
    const dots = items.map((li) => { const r = li.querySelector('i').getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; });
    list.querySelector('.line').innerHTML = `<path d="${dots.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = dots[i - 1]; return Math.abs(y - b) > 60 ? `C${a + (a > box.width / 2 ? 78 : -78)} ${b + 20} ${x + (x > box.width / 2 ? 78 : -78)} ${y - 20} ${x} ${y}` : `Q${(a + x) / 2} ${(b + y) / 2 + (i % 2 ? 14 : -14)} ${x} ${y}`; }).join('')}" fill="none" stroke="#d9c199" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 20"/>`;
  }
}

function go(screen) {
  Object.assign(state, { screen, asking: false, soon: null, gateWrong: false });
  render();
}
function openLesson(id) {
  Object.assign(state, { lessonId: id, island: lessonRef(id).island, step: 0, firstTry: 0 });
  startActivity();
  go('lesson');
}
function startActivity() {
  const activity = DATA.lessons[state.lessonId].activities[state.step];
  Object.assign(state, { answer: RULES[activity.type].empty(activity), result: 'none', tries: 0 });
}
function finishLesson() {
  const total = DATA.lessons[state.lessonId].activities.length;
  const ratio = state.firstTry / total;
  const before = STICKERS.filter(hasSticker);
  state.lastStars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
  state.progress[state.lessonId] = Math.max(state.progress[state.lessonId] ?? 0, state.lastStars);
  state.earned = STICKERS.find((s) => hasSticker(s) && !before.includes(s)) ?? null;
  go('finish');
}
const ACTIONS = {
  lang() { state.lang = state.lang === 'en' ? 'vi' : 'en'; render({ keepScroll: true }); },
  ask() { state.asking = true; render({ keepScroll: true }); },
  stay() { state.asking = false; render({ keepScroll: true }); },
  check() {
    const activity = DATA.lessons[state.lessonId].activities[state.step];
    const right = RULES[activity.type].right(activity, state.answer);
    state.tries += 1;
    if (right && state.tries === 1) state.firstTry += 1;
    state.result = right ? 'correct' : 'retry';
    render({ keepScroll: true });
    document.getElementById('live').textContent = local(activity.feedback[right ? 'correct' : 'retry'], state.lang);
    if (right) document.querySelector('[data-do="next"]').focus({ preventScroll: true });
  },
  next() {
    if (state.step + 1 >= DATA.lessons[state.lessonId].activities.length) return finishLesson();
    state.step += 1;
    startActivity();
    render();
  },
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const d = button.dataset;
  if (d.say) say(d.say, d.sayLang);
  else if (d.go) go(d.go);
  else if (d.do) ACTIONS[d.do]();
  else if (d.lesson) openLesson(d.lesson);
  else if (d.isle) {
    if (ISLANDS.find((island) => island.id === d.isle).status === 'live') { state.island = d.isle; go('island'); }
    else { state.soon = state.soon === d.isle ? null : d.isle; render({ keepScroll: true }); }
  } else if (d.tap) {
    const activity = DATA.lessons[state.lessonId].activities[state.step];
    state.answer = tapAnswer(activity, state.answer, d.tap, d.value);
    state.result = 'none';
    render({ keepScroll: true });
  }
});
document.addEventListener('submit', (event) => {
  event.preventDefault();
  if (document.getElementById('sum').value.trim() === '42') go('parent');
  else { state.gateWrong = true; render(); document.getElementById('sum').focus(); }
});
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && state.asking) ACTIONS.stay(); });
addEventListener('resize', () => { drawTrails(); centreMap(); });
document.fonts?.ready.then(drawTrails);
// Values from the address are only looked up in the known lists, never used themselves.
const startLesson = lessonRef(params.get('lesson'));
const startScreen = ['welcome', 'map', 'island', 'stickers', 'gate', 'parent'].find((name) => name === params.get('screen'));
if (startLesson) openLesson(startLesson.lessonId);
else go(startScreen ?? 'welcome');
