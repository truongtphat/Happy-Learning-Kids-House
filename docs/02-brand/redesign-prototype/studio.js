'use strict';
// New wording for the Studio. The Vietnamese is a draft: TODO(review-vi)
const NEW = {
  en: {
    home: 'Home', todo: 'What needs you', waiting: 'Waiting for your review', drafts: 'Drafts to finish', cover: 'Live lessons by island', review: 'Review', cont: 'Continue', open: 'Open', edit: 'Edit',
    search: 'Find a lesson', all: 'All', live: 'Live', version: 'Version', noMatch: 'No lesson matches. Try another word or status.', clear: 'Clear filters', sample: 'Statuses and voices are samples. Lessons and pictures are the real ones.',
    details: 'Lesson details', ready: 'Ready for review', fix_one: '1 thing to fix', fix_other: '{{n}} things to fix', saved: 'Saved', unsaved: 'Unsaved changes', preview: 'Live preview', playing: 'Playing in', en: 'English', vi: 'Vietnamese',
    miss: '{{field}}: Vietnamese is missing', missEn: '{{field}}: English is missing', needCount: 'The answers must include {{n}}', needRight: 'Pick one correct answer', feedback: 'Hint and feedback', answers: 'Answers', count: 'How many to count', correct: 'Correct', saidDraft: 'Draft saved', saidReview: 'Sent for review', saidLive: 'Published', saidBack: 'Sent back to the author', removed: 'Activity removed', notWired: 'Not connected in this prototype', confirmTitle: 'Publish this lesson?', confirmText: 'Children get it the next time their device is online.', noteTitle: 'What should the author change?', cancel: 'Cancel', send: 'Send', readOnly: 'You are reviewing. Play it on the right, then decide.', pictures: 'Pictures', drop: 'Drop pictures or audio here', choose: 'Choose files', find: 'Find a picture', again: 'Play again', order: 'Correct order', pairs: 'Pairs', activity: 'activities',
  },
  vi: {
    home: 'Trang chính', todo: 'Việc cần làm', waiting: 'Đang chờ bạn duyệt', drafts: 'Bản nháp cần hoàn thành', cover: 'Bài đã xuất bản theo đảo', review: 'Duyệt', cont: 'Làm tiếp', open: 'Mở', edit: 'Sửa',
    search: 'Tìm bài học', all: 'Tất cả', live: 'Đang dùng', version: 'Phiên bản', noMatch: 'Không có bài nào khớp. Hãy thử từ khác hoặc trạng thái khác.', clear: 'Xóa bộ lọc', sample: 'Trạng thái và giọng đọc là dữ liệu mẫu. Bài học và hình ảnh là thật.',
    details: 'Thông tin bài học', ready: 'Sẵn sàng gửi duyệt', fix_one: '1 mục cần sửa', fix_other: '{{n}} mục cần sửa', saved: 'Đã lưu', unsaved: 'Có thay đổi chưa lưu', preview: 'Xem thử trực tiếp', playing: 'Ngôn ngữ xem thử', en: 'Tiếng Anh', vi: 'Tiếng Việt',
    miss: '{{field}}: thiếu tiếng Việt', missEn: '{{field}}: thiếu tiếng Anh', needCount: 'Các đáp án phải có số {{n}}', needRight: 'Hãy chọn một đáp án đúng', feedback: 'Gợi ý và phản hồi', answers: 'Đáp án', count: 'Số lượng cần đếm', correct: 'Đúng', saidDraft: 'Đã lưu bản nháp', saidReview: 'Đã gửi duyệt', saidLive: 'Đã xuất bản', saidBack: 'Đã gửi lại cho tác giả', removed: 'Đã xóa hoạt động', notWired: 'Chưa kết nối trong bản thử này', confirmTitle: 'Xuất bản bài học này?', confirmText: 'Các bé sẽ nhận bài khi thiết bị có mạng lần tới.', noteTitle: 'Tác giả cần sửa gì?', cancel: 'Hủy', send: 'Gửi', readOnly: 'Bạn đang duyệt. Hãy chơi thử ở bên phải rồi quyết định.', pictures: 'Hình ảnh', drop: 'Thả hình ảnh hoặc âm thanh vào đây', choose: 'Chọn tệp', find: 'Tìm hình ảnh', again: 'Chơi lại', order: 'Thứ tự đúng', pairs: 'Các cặp', activity: 'hoạt động',
  },
};
const PICTURES = ['apple', 'baby', 'ball', 'balloon', 'banana', 'bird', 'blue', 'bread', 'cat', 'dad', 'dog', 'ear', 'egg', 'eye', 'fish', 'flower', 'goat', 'grandma', 'green', 'hat', 'kite', 'ladybird', 'lamp', 'milk', 'monkey', 'mouth', 'mum', 'nose', 'plane', 'question', 'red', 'robot', 'star', 'sun', 'watermelon', 'window', 'yellow', 'zebra'];
const ICONS = { draft: 'pencil', in_review: 'clock', published: 'check' };
const params = new URLSearchParams(location.search);
const app = document.getElementById('app');
const clone = (value) => JSON.parse(JSON.stringify(value));
const SAMPLE = { 'math-count-06': 'in_review', 'lang-words-04': 'in_review', 'math-count-02': 'draft', 'lang-sounds-02': 'draft', 'math-sub-02': 'draft' };
const state = {
  screen: 'home', lang: params.get('lang') === 'vi' ? 'vi' : 'en', query: '', filter: 'all', find: '',
  lessons: Object.fromEntries(LESSON_REFS.map((ref) => [ref.lessonId, { status: SAMPLE[ref.lessonId] ?? 'published', live: ['lang-sounds-02', 'math-sub-02'].includes(ref.lessonId) ? null : 1, pack: clone(DATA.lessons[ref.lessonId]) }])),
  id: null, at: 0, dirty: false, play: null, playLang: 'en', openMore: false,
};
// One missing translation, so the checks have something real to show.
state.lessons['math-count-02'].pack.activities[1].prompt.vi = '';

const s = () => NEW[state.lang];
const t = () => DATA.studioText[state.lang];
const kids = (lang) => DATA.kidsText[lang];
const fill = (text, values) => Object.entries(values).reduce((out, [k, v]) => out.replace(`{{${k}}}`, v), text);
const islandName = (id) => kids(state.lang).islands[id];
const levelName = (ref) => `${islandName(ref.island)} · ${local(ref.level.title, state.lang)}`;
const badge = (status) => `<span class="badge ${status}">${icon(ICONS[status], 18)}${t().lessons.status[status]}</span>`;
const withStatus = (status) => LESSON_REFS.filter((ref) => state.lessons[ref.lessonId].status === status);
const thumb = (ref) => {
  const items = DATA.lessons[ref.lessonId].activities.flatMap((a) => [a.object, ...(a.choices ?? []), ...(a.pairs ?? []).flatMap((p) => [p.item, p.target]), ...(a.items ?? [])]);
  const image = items.find((item) => item?.image)?.image;
  return `<img class="mini" src="${image ? `../../../content/seed/${ref.lessonId}/${image}` : `${ART}island-${ref.island}-v1-480.webp`}" alt="">`;
};
const isReview = () => state.lessons[state.id].status === 'in_review';
const editable = () => state.lessons[state.id].status === 'draft';

function problems(pack) {
  const f = t().editor.fields;
  const out = [];
  const bi = (at, field, value) => {
    if (!value || typeof value === 'string') return;
    if (!value.en?.trim()) out.push({ at, text: fill(s().missEn, { field }) });
    if (!value.vi?.trim()) out.push({ at, text: fill(s().miss, { field }) });
  };
  bi(-1, f.objective, pack.objective);
  pack.activities.forEach((a, at) => {
    bi(at, f.prompt, a.prompt); bi(at, f.hint, a.hint); bi(at, f.correct, a.feedback.correct); bi(at, f.retry, a.feedback.retry);
    if (a.type === 'count-objects' && !a.choices.includes(a.count)) out.push({ at, text: fill(s().needCount, { n: a.count }) });
    if (['tap-choice', 'listen-and-pick'].includes(a.type)) {
      if (a.choices.filter((c) => c.correct).length !== 1) out.push({ at, text: s().needRight });
      a.choices.forEach((c, i) => bi(at, `${s().answers} ${i + 1}`, c.label));
    }
  });
  return out;
}

function shell(content) {
  const nav = [['home', 'home', s().home], ['lessons', 'book', t().nav.lessons], ['media', 'image', t().nav.media], ['voices', 'voice', t().nav.voices]];
  const waiting = withStatus('in_review').length;
  const current = state.screen === 'editor' ? 'lessons' : state.screen;
  return `<div class="shell ${state.screen === 'editor' ? 'editing' : ''}"><nav class="side" aria-label="DreamyLearn Studio"><div class="brand"><img src="../../../apps/kids/public/icon-192.png" alt=""><span>DreamyLearn<br>Studio</span></div>
    ${nav.map(([id, ic, label]) => `<button data-go="${id}" title="${label}" ${id === current ? 'aria-current="page"' : ''}>${icon(ic)}<span class="label">${label}</span>${id === 'home' && waiting ? `<span class="n">${waiting}</span>` : ''}</button>`).join('')}
    <div class="me"><p>${t().roles.admin}</p><button data-do="lang" style="width:100%" title="${t().nav.switchLanguage}" lang="${state.lang === 'en' ? 'vi' : 'en'}">${icon('globe')}<span class="label">${t().nav.switchLanguage}</span></button><button data-do="wire" style="width:100%" title="${t().nav.signOut}">${icon('out')}<span class="label">${t().nav.signOut}</span></button></div></nav>
    <main class="main">${content}</main></div>`;
}

const SCREENS = {
  home() {
    const list = (refs, label, main) => `<ul class="todo">${refs.map((ref) => `<li>${thumb(ref)}<div><b>${esc(local(ref.title, state.lang))}</b><span>${esc(levelName(ref))}</span></div><button class="btn ${main ? 'main-act' : ''}" data-open="${ref.lessonId}" aria-label="${label}: ${esc(local(ref.title, state.lang))}">${label}</button></li>`).join('')}</ul>`;
    const bars = ISLANDS.map((island) => {
      const refs = LESSON_REFS.filter((ref) => ref.island === island.id);
      const live = refs.filter((ref) => state.lessons[ref.lessonId].live).length;
      return refs.length ? `<div><p><b>${islandName(island.id)}</b><span>${live} / ${refs.length}</span></p><div class="meter"><i style="width:${(live / refs.length) * 100}%"></i></div></div>` : `<div><p><b>${islandName(island.id)}</b><span class="quiet">${kids(state.lang).map.comingSoon}</span></p></div>`;
    }).join('');
    const review = withStatus('in_review');
    const drafts = withStatus('draft');
    return `<div class="wrap"><div class="head"><h1>${s().todo}</h1></div><div class="home"><div class="stack">
      ${review.length ? `<section class="panel"><h2>${s().waiting} (${review.length})</h2>${list(review, s().review, true)}</section>` : ''}
      ${drafts.length ? `<section class="panel"><h2>${s().drafts} (${drafts.length})</h2>${list(drafts, s().cont, false)}</section>` : ''}</div>
      <section class="panel"><h2>${s().cover}</h2><div class="cover">${bars}</div></section></div><p class="quiet" style="margin-top:24px">${s().sample}</p></div>`;
  },
  lessons() {
    const count = (f) => (f === 'all' ? LESSON_REFS.length : withStatus(f).length);
    return `<div class="wrap"><div class="head"><h1>${t().lessons.title}</h1></div><div class="tools"><label class="find">${icon('search', 20)}<span class="sr">${s().search}</span><input id="query" placeholder="${s().search}" value="${esc(state.query)}"></label>
      <div class="seg">${['all', 'draft', 'in_review', 'published'].map((f) => `<button data-filter="${f}" aria-pressed="${state.filter === f}">${f === 'all' ? s().all : t().lessons.status[f]} ${count(f)}</button>`).join('')}</div></div><div id="results">${lessonTables()}</div></div>`;
  },
  media() {
    return `<div class="wrap"><div class="head"><h1>${t().media.title}</h1></div><div class="drop">${icon('upload', 28)}<b>${s().drop}</b><span class="quiet">PNG, JPEG, WebP · OGG, MP3, MP4</span><button class="btn" data-do="wire">${s().choose}</button></div>
      <div class="tools"><label class="find">${icon('search', 20)}<span class="sr">${s().find}</span><input id="find" placeholder="${s().find}" value="${esc(state.find)}"></label></div><ul class="pics" id="results">${pictures()}</ul></div>`;
  },
  voices() {
    const v = t().voices;
    const rows = [['Linh', 'vi', 'human', 'Hà Nội'], ['Mai', 'vi', 'tts', 'Sài Gòn'], ['Emma', 'en', 'tts', 'British']];
    return `<div class="wrap"><div class="head"><h1>${v.title}</h1><button class="btn main-act" data-do="wire">${icon('plus', 20)}${v.newVoice}</button></div><div class="scroll"><table><thead><tr><th scope="col" style="width:30%">${v.fields.name}</th><th scope="col">${v.fields.locale}</th><th scope="col">${v.fields.kind}</th><th scope="col">${v.fields.accent}</th><th scope="col"><span class="sr">${v.columns.actions}</span></th></tr></thead><tbody>${rows.map(([name, lang, kind, accent]) => `<tr><th scope="row"><b>${name}</b></th><td>${s()[lang]}</td><td>${v.kinds[kind]}</td><td>${accent}</td><td><button class="btn" data-say="${lang === 'vi' ? 'Có mấy quả táo?' : 'How many apples?'}" data-say-lang="${lang}">${icon('sound', 20)}${kids(state.lang).lesson.listen}</button></td></tr>`).join('')}</tbody></table></div><p class="quiet" style="margin-top:16px">${s().sample}</p></div>`;
  },
  editor() {
    const lesson = state.lessons[state.id];
    const ref = lessonRef(state.id);
    const issues = problems(lesson.pack);
    const a = lesson.pack.activities[state.at];
    const act = (i) => issues.filter((p) => p.at === i).length;
    const a11y = (i) => (act(i) ? `<span class="bad">${icon('warn', 20)}<span class="sr">${act(i)}</span></span>` : '');
    const actions = isReview()
      ? `<button class="btn" data-do="back">${t().lessons.actions.requestChanges}</button><button class="btn main-act" data-do="publish">${icon('check', 20)}${t().lessons.actions.publish}</button>`
      : editable()
        ? `<span class="quiet" id="save-state">${state.dirty ? s().unsaved : s().saved}</span><button class="btn" data-do="save" id="save" ${state.dirty ? '' : 'disabled'}>${t().lessons.saveDraft}</button><button class="btn main-act" id="submit" data-do="submit" ${issues.length ? 'disabled' : ''}>${t().lessons.actions.submitForReview}</button>`
        : `<button class="btn main-act" data-do="draft">${icon('pencil', 20)}${t().lessons.newDraft}</button>`;
    return `<div class="editor"><div class="edit-bar"><button class="icon-btn" data-go="lessons" aria-label="${t().lessons.backToList}">${icon('back')}</button><div class="t"><div><h1>${esc(local(ref.title, state.lang))}</h1><span class="quiet">${esc(levelName(ref))}</span></div>${badge(lesson.status)}</div>${actions}</div>
      <div class="panes"><div class="outline"><button class="item" data-at="-1" ${state.at === -1 ? 'aria-current="true"' : ''}><i>${icon('book', 18)}</i><span><b>${s().details}</b></span>${a11y(-1)}</button>
      ${lesson.pack.activities.map((item, i) => `<button class="item" data-at="${i}" ${state.at === i ? 'aria-current="true"' : ''}><i>${i + 1}</i><span><b>${esc(local(item.prompt, state.lang) || item.prompt.en)}</b><small>${t().editor.activityTypes[item.type]}</small></span>${a11y(i)}</button>`).join('')}
      ${editable() ? `<div class="add"><label class="sr" for="type">${t().editor.activities.addType}</label><select class="in" id="type">${Object.entries(t().editor.activityTypes).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</select><button class="btn" data-do="add">${icon('plus', 20)}${t().editor.activities.add}</button></div>` : ''}</div>
      <div class="form">${isReview() ? `<p class="panel" style="padding:12px 16px">${s().readOnly}</p>` : ''}<div id="checks">${checks(issues)}</div>${state.at === -1 ? detailsForm(lesson.pack) : activityForm(a)}</div>
      <aside class="live"><header><h2>${s().preview}</h2><div class="seg" role="group" aria-label="${s().playing}">${['en', 'vi'].map((l) => `<button data-play-lang="${l}" aria-pressed="${state.playLang === l}">${l.toUpperCase()}</button>`).join('')}</div></header><div class="device" id="device">${device()}</div></aside></div></div>
      <dialog id="dialog"></dialog>`;
  },
};

function lessonTables() {
  const words = state.query.trim().toLowerCase();
  const html = LEVELS.map((level) => {
    const refs = LESSON_REFS.filter((ref) => ref.level.id === level.id && (state.filter === 'all' || state.lessons[ref.lessonId].status === state.filter) && (!words || `${ref.title.en} ${ref.title.vi}`.toLowerCase().includes(words)));
    if (!refs.length) return '';
    return `<section class="level"><h2><i style="background:var(--${level.island})"></i>${esc(levelName(refs[0]))}</h2><div class="scroll"><table><thead><tr><th scope="col" style="width:46%">${t().lessons.columns.title}</th><th scope="col" style="width:22%">${t().voices.columns.status}</th><th scope="col" class="live-cell" style="width:16%">${s().live}</th><th scope="col" style="width:16%"><span class="sr">${t().voices.columns.actions}</span></th></tr></thead><tbody>${refs.map((ref) => {
      const lesson = state.lessons[ref.lessonId];
      const label = { draft: s().cont, in_review: s().review, published: s().open }[lesson.status];
      const other = state.lang === 'en' ? 'vi' : 'en';
      return `<tr><th scope="row"><b>${esc(ref.title[state.lang])}</b><span lang="${other}">${esc(ref.title[other])}</span></th><td>${badge(lesson.status)}</td><td class="live-cell">${lesson.live ? `${s().version} ${lesson.live}` : `<span class="quiet">${t().lessons.notPublished}</span>`}</td><td><button class="btn" data-open="${ref.lessonId}" aria-label="${label}: ${esc(ref.title[state.lang])}">${label}</button></td></tr>`;
    }).join('')}</tbody></table></div></section>`;
  }).join('');
  return html || `<div class="panel" style="padding:36px;text-align:center"><p style="margin-bottom:14px">${s().noMatch}</p><button class="btn" data-do="clear">${s().clear}</button></div>`;
}
const pictures = () => PICTURES.filter((name) => name.includes(state.find.trim().toLowerCase())).map((name) => `<li><img src="../../../content/art/${name}.webp" alt="" loading="lazy"><b>${name}</b></li>`).join('');
const checks = (issues) => (!editable() ? '' : issues.length
  ? `<div class="checks"><b>${issues.length === 1 ? s().fix_one : fill(s().fix_other, { n: issues.length })}</b>${issues.map((p) => `<button data-at="${p.at}">${p.at >= 0 ? `${p.at + 1}. ` : ''}${esc(p.text)}</button>`).join('')}</div>`
  : `<p class="badge published">${icon('check', 18)}${s().ready}</p>`);

// Every two-language text is one field pair, side by side.
function pair(label, path, value, { area = false } = {}) {
  const off = editable() ? '' : 'disabled';
  return `<fieldset class="bi"><legend>${label}</legend>${['en', 'vi'].map((l) => `<label class="field"><span>${s()[l]}</span>${area ? `<textarea rows="2" class="in ${value?.[l]?.trim() ? '' : 'missing'}" data-path="${path}.${l}" lang="${l}" ${off}>${esc(value?.[l])}</textarea>` : `<input class="in ${value?.[l]?.trim() ? '' : 'missing'}" data-path="${path}.${l}" lang="${l}" value="${esc(value?.[l])}" ${off}>`}</label>`).join('')}</fieldset>`;
}
function itemFields(item, path) {
  const off = editable() ? '' : 'disabled';
  const image = item.image ? `<img class="mini" src="../../../content/seed/${state.id}/${esc(item.image)}" alt="">` : item.symbol ? `<span class="mini" style="display:grid;place-items:center;overflow:hidden">${esc(item.symbol)}</span>` : '';
  const one = typeof item.label === 'string';
  return image + (one ? ['label'] : ['label.en', 'label.vi']).map((key) => `<input class="in" aria-label="${one ? s().answers : s()[key.slice(-2)]}" data-path="${path}.${key}" value="${esc(one ? item.label : item.label[key.slice(-2)])}" ${off}>`).join('');
}
function detailsForm(pack) {
  const f = t().editor.fields;
  const off = editable() ? '' : 'disabled';
  return `<header><h2>${s().details}</h2></header>${pair(f.objective, 'objective', pack.objective)}
    <label class="field" style="max-width:220px"><b>${f.minutes}</b><input class="in" type="number" min="1" max="15" data-path="estimatedMinutes" value="${pack.estimatedMinutes}" ${off}></label>
    <div class="field"><b>${f.curriculum}</b>${pack.curriculum.map((c) => `<p>${esc(kids(state.lang).curriculum[c.code] ?? c.code)}<br><span class="quiet">${esc(t().editor.frameworks[c.framework])} · ${esc(c.code)}</span></p>`).join('')}</div>`;
}
function activityForm(a) {
  const e = t().editor;
  const n = state.lessons[state.id].pack.activities.length;
  const off = editable() ? '' : 'disabled';
  const root = `activities.${state.at}`;
  const remove = (list, i, min) => (editable() ? `<button class="icon-btn" data-cut="${list}.${i}" aria-label="${e.activities.remove} ${i + 1}" ${a[list].length <= min ? 'disabled' : ''}>${icon('close', 20)}</button>` : '');
  let body = '';
  if (a.type === 'count-objects') {
    body = `<div class="field"><b>${s().count}</b><div style="display:flex;align-items:center;gap:14px"><img class="mini" src="../../../content/seed/${state.id}/${esc(a.object.image)}" alt=""><span class="stepper"><button class="icon-btn" data-count="-1" aria-label="-1" ${off || (a.count <= 1 ? 'disabled' : '')}>${icon('minus', 20)}</button><output>${a.count}</output><button class="icon-btn" data-count="1" aria-label="+1" ${off || (a.count >= 10 ? 'disabled' : '')}>${icon('plus', 20)}</button></span></div></div>
      <div class="field"><b>${s().answers}</b><div style="display:flex;gap:10px;flex-wrap:wrap">${a.choices.map((c, i) => `<input class="in" style="width:84px;font-weight:700" type="number" min="0" max="20" aria-label="${s().answers} ${i + 1}" data-path="${root}.choices.${i}" value="${c}" ${off}>`).join('')}</div></div>`;
  } else if (a.choices) {
    body = `${a.targetCaption ? pair(e.choice.targetCaption, `${root}.targetCaption`, a.targetCaption) : ''}<div class="field"><b>${s().answers}</b><div class="rows">${a.choices.map((c, i) => `<div class="row ${c.correct ? 'on' : ''}">${itemFields(c, `${root}.choices.${i}`)}<label class="right"><input type="radio" name="right" data-right="${i}" ${c.correct ? 'checked' : ''} ${off}>${s().correct}</label>${remove('choices', i, 2)}</div>`).join('')}</div>${editable() && a.choices.length < 4 ? `<button class="btn" style="justify-self:start;margin-top:6px" data-do="choice">${icon('plus', 20)}${e.choice.add}</button>` : ''}</div>`;
  } else if (a.pairs) {
    body = `<div class="field"><b>${s().pairs}</b><div class="rows">${a.pairs.map((p, i) => `<div class="row">${itemFields(p.item, `${root}.pairs.${i}.item`)}${icon('next', 20)}${itemFields(p.target, `${root}.pairs.${i}.target`)}${remove('pairs', i, 2)}</div>`).join('')}</div></div>`;
  } else {
    body = `<div class="field"><b>${s().order}</b><div class="rows">${a.items.map((item, i) => `<div class="row"><b style="width:22px;text-align:center">${i + 1}</b>${itemFields(item, `${root}.items.${i}`)}${editable() ? `<button class="icon-btn" data-shift="${i}.-1" aria-label="${fill(e.sequence.moveUp, { number: i + 1 })}" ${i ? '' : 'disabled'}>${icon('up', 20)}</button><button class="icon-btn" data-shift="${i}.1" aria-label="${fill(e.sequence.moveDown, { number: i + 1 })}" ${i < a.items.length - 1 ? '' : 'disabled'}>${icon('down', 20)}</button>` : ''}</div>`).join('')}</div></div>`;
  }
  return `<header><h2>${fill(e.activities.item, { number: state.at + 1 })} · ${e.activityTypes[a.type]}</h2>${editable() ? `<button class="icon-btn" data-move="-1" aria-label="${e.activities.moveUp}" ${state.at ? '' : 'disabled'}>${icon('up')}</button><button class="icon-btn" data-move="1" aria-label="${e.activities.moveDown}" ${state.at < n - 1 ? '' : 'disabled'}>${icon('down')}</button><button class="icon-btn" data-do="remove" aria-label="${e.activities.remove}" ${n > 1 ? '' : 'disabled'}>${icon('close')}</button>` : ''}</header>
    ${pair(e.fields.prompt, `${root}.prompt`, a.prompt, { area: true })}${body}
    <details id="more" ${state.openMore ? 'open' : ''}><summary>${s().feedback}</summary><div>${a.hint ? pair(e.fields.hint, `${root}.hint`, a.hint) : ''}${pair(e.fields.correct, `${root}.feedback.correct`, a.feedback.correct)}${pair(e.fields.retry, `${root}.feedback.retry`, a.feedback.retry)}</div></details>`;
}

const activityNow = () => state.lessons[state.id].pack.activities[Math.max(0, state.at)];
function resetPlay() { const a = activityNow(); state.play = { answer: RULES[a.type].empty(a), result: 'none' }; }
function device() {
  const a = activityNow();
  const k = kids(state.playLang);
  const { answer, result } = state.play;
  const pose = { none: 'think', correct: 'clap', retry: 'thumb' }[result];
  const foot = result === 'none' ? `<div class="foot"><button data-play="check" ${RULES[a.type].done(a, answer) ? '' : 'disabled'}>${k.lesson.check}</button></div>`
    : `<div class="foot ${result === 'correct' ? 'ok' : 'no'}">${icon(result === 'correct' ? 'check' : 'again', 26)}${esc(local(a.feedback[result === 'correct' ? 'correct' : 'retry'], state.playLang))}${result === 'correct' ? `<button data-play="reset">${s().again}</button>` : ''}</div>`;
  return `<div class="q"><img src="nunu/nunu-${pose}.webp" alt=""><p lang="${state.playLang}">${esc(a.prompt[state.playLang]) || '…'}</p></div><div class="body">${activityHtml(a, { answer, result, lang: contentLanguage(state.lessons[state.id].pack.island, state.playLang), text: k, lessonId: state.id })}</div>${foot}`;
}

// Typing refreshes only the preview, checks and buttons, so the cursor never jumps.
function refreshAside() {
  const issues = problems(state.lessons[state.id].pack);
  document.getElementById('device').innerHTML = device();
  document.getElementById('checks').innerHTML = checks(issues);
  if (!editable()) return;
  document.getElementById('save-state').textContent = state.dirty ? s().unsaved : s().saved;
  document.getElementById('save').disabled = !state.dirty;
  document.getElementById('submit').disabled = issues.length > 0;
}
function render() {
  const keep = ['.main', '.form', '.outline'].map((q) => [q, document.querySelector(q)?.scrollTop]);
  document.documentElement.lang = state.lang;
  app.innerHTML = shell(SCREENS[state.screen]());
  for (const [q, y] of keep) { const el = document.querySelector(q); if (el && y) el.scrollTop = y; }
}
function changed() { state.dirty = true; resetPlay(); render(); }
let timer;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text; el.classList.add('on');
  clearTimeout(timer); timer = setTimeout(() => el.classList.remove('on'), 2600);
}
function openLesson(id) { Object.assign(state, { screen: 'editor', id, at: 0, dirty: false, openMore: false }); resetPlay(); render(); document.querySelector('.main').scrollTop = 0; }
function finish(status, text) { state.lessons[state.id].status = status; state.dirty = false; state.screen = 'home'; render(); toast(text); }
function ask(html) { const d = document.getElementById('dialog'); d.innerHTML = html; d.showModal(); }

const ACTIONS = {
  lang() { state.lang = state.lang === 'en' ? 'vi' : 'en'; render(); },
  wire() { toast(s().notWired); },
  clear() { state.query = ''; state.filter = 'all'; render(); },
  save() { state.dirty = false; render(); toast(s().saidDraft); },
  submit() { finish('in_review', s().saidReview); },
  draft() { state.lessons[state.id].status = 'draft'; render(); },
  publish() { ask(`<form method="dialog" data-form="publish"><h2>${s().confirmTitle}</h2><p>${s().confirmText}</p><div class="acts"><button class="btn" value="no">${s().cancel}</button><button class="btn main-act" value="yes">${t().lessons.actions.publish}</button></div></form>`); },
  back() { ask(`<form method="dialog" data-form="back"><h2>${s().noteTitle}</h2><textarea class="in" rows="4" aria-label="${s().noteTitle}" required></textarea><div class="acts"><button class="btn" value="no" formnovalidate>${s().cancel}</button><button class="btn main-act" value="yes">${s().send}</button></div></form>`); },
  add() {
    const type = document.getElementById('type').value;
    const source = Object.values(DATA.lessons).flatMap((l) => l.activities).find((a) => a.type === type && !JSON.stringify(a).includes('"image"')) ?? activityNow();
    const list = state.lessons[state.id].pack.activities;
    const fresh = clone(source);
    // Counting needs a picture that belongs to this lesson.
    if (type === 'count-objects') fresh.object = clone(list.find((a) => a.object)?.object ?? { label: { en: 'star', vi: 'ngôi sao' }, symbol: '★' });
    fresh.id = `new-${Date.now()}`; fresh.prompt = { en: '', vi: '' };
    list.push(fresh); state.at = list.length - 1; changed();
    document.querySelector('.form textarea')?.focus();
  },
  remove() { state.lessons[state.id].pack.activities.splice(state.at, 1); state.at = Math.max(0, state.at - 1); changed(); toast(s().removed); },
  choice() { const a = activityNow(); a.choices.push({ id: `c${Date.now()}`, label: typeof a.choices[0].label === 'string' ? '' : { en: '', vi: '' } }); changed(); },
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const d = button.dataset;
  const a = state.id && state.screen === 'editor' ? activityNow() : null;
  if (d.say) say(d.say, d.sayLang);
  else if (d.go) {
    if (state.screen === 'editor' && state.dirty && !confirm(t().editor.unsavedWarning)) return;
    state.dirty = false; state.screen = d.go; render(); document.querySelector('.main').scrollTop = 0;
  } else if (d.do) ACTIONS[d.do]();
  else if (d.open) openLesson(d.open);
  else if (d.filter) { state.filter = d.filter; render(); }
  else if (d.at) { state.at = Number(d.at); resetPlay(); render(); document.querySelector('.form').scrollTop = 0; }
  else if (d.playLang) { state.playLang = d.playLang; resetPlay(); render(); }
  else if (d.play) {
    if (d.play === 'reset') resetPlay(); else state.play.result = RULES[a.type].right(a, state.play.answer) ? 'correct' : 'retry';
    document.getElementById('device').innerHTML = device();
  } else if (d.tap) { state.play = { answer: tapAnswer(a, state.play.answer, d.tap, d.value), result: 'none' }; document.getElementById('device').innerHTML = device(); }
  else if (d.count) { a.count += Number(d.count); changed(); }
  else if (d.cut) { const [list, i] = d.cut.split('.'); a[list].splice(Number(i), 1); changed(); }
  else if (d.shift) { const [i, by] = d.shift.split('.').map(Number); a.items.splice(i + by, 0, ...a.items.splice(i, 1)); changed(); }
  else if (d.move) { const list = state.lessons[state.id].pack.activities; const to = state.at + Number(d.move); list.splice(to, 0, ...list.splice(state.at, 1)); state.at = to; changed(); }
});
document.addEventListener('input', (event) => {
  const el = event.target;
  if (el.id === 'query') { state.query = el.value; document.getElementById('results').innerHTML = lessonTables(); }
  else if (el.id === 'find') { state.find = el.value; document.getElementById('results').innerHTML = pictures(); }
  else if (el.dataset.path) {
    const keys = el.dataset.path.split('.');
    const last = keys.pop();
    const target = keys.reduce((node, key) => node[key], state.lessons[state.id].pack);
    target[last] = el.type === 'number' ? Number(el.value) : el.value;
    if (el.closest('.bi')) el.classList.toggle('missing', !el.value.trim());
    state.dirty = true; resetPlay(); refreshAside();
  } else if (el.dataset.right) { activityNow().choices.forEach((c, i) => { if (i === Number(el.dataset.right)) c.correct = true; else delete c.correct; }); changed(); }
});
document.addEventListener('toggle', (event) => { if (event.target.id === 'more') state.openMore = event.target.open; }, true);
document.addEventListener('submit', (event) => {
  if (event.submitter?.value !== 'yes') return;
  if (event.target.dataset.form === 'publish') { const lesson = state.lessons[state.id]; lesson.live = (lesson.live ?? 0) + 1; finish('published', s().saidLive); }
  else finish('draft', s().saidBack);
});

// Values from the address are only looked up in the known lists, never used themselves.
const startLesson = lessonRef(params.get('open'));
if (startLesson) {
  openLesson(startLesson.lessonId);
  const at = Number(params.get('at'));
  if (DATA.lessons[startLesson.lessonId].activities[at]) { state.at = at; resetPlay(); render(); }
} else {
  state.screen = ['home', 'lessons', 'media', 'voices'].find((name) => name === params.get('screen')) ?? 'home';
  render();
}
