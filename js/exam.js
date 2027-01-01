// ---------- 모의고사: 지난 기출(제12회 8급)과 같은 9가지 유형, 50문제, 50분 ----------
// 이야기 글: [글, 정답 한자 3개]. [ ] 안의 낱말이 문제가 된다
const STORIES = [
  ['오늘은 온 가족이 산에 갔어요. [아버지]가 앞장서고 [어머니]가 뒤따라왔어요. 산 [위]에 오르니 바람이 시원했어요.', '父母上'],
  ['[해]가 지고 [달]이 떴어요. 우리는 모닥[불] 앞에 앉아 노래를 불렀어요.', '日月火'],
  ['우리 집에는 [큰] 개와 [작은] 고양이가 있어요. 고양이 털은 눈처럼 [흰] 빛이에요.', '大小白'],
  ['마당에 [나무]를 심었어요. [흙]을 덮고 [물]을 듬뿍 주었어요.', '木土水'],
  ['아침 일찍 [학교]에 갔어요. [문]을 열고 들어가 새 노래를 [배울] 준비를 했어요.', '校門學'],
  ['[형]과 [아우]가 공놀이를 했어요. 공이 담장 [바깥]으로 넘어갔어요.', '兄弟外'],
  ['옛날 어느 [나라]에 착한 [임금]이 살았어요. 임금은 [백성]을 아끼고 사랑했어요.', '國王民'],
  ['밥을 먹기 전에 [손]을 씻어요. [입]을 크게 벌려 냠냠 먹고, 자기 전에는 [발]도 씻어요.', '手口足'],
  ['[사람]들이 [밭]에서 일해요. 모두 [힘]을 모아 감자를 캤어요.', '人田力'],
  ['토끼가 굴 [안]으로 들어갔어요. 굴 옆에는 맑은 [내]가 졸졸 흘러요. 방 [가운데]에는 당근이 있었어요.', '內川中'],
  ['해가 뜨는 [동녘]과 해가 지는 [서녘]을 보았어요. 따뜻한 바람은 [남녘]에서 불어와요.', '東西南'],
  // 제9~11회 기출 글의 낱말과 소재로 새로 쓴 이야기
  ['소방관 [아버지]는 [불]이 나면 얼른 달려가요. [사람]들을 안전하게 구해 줘요.', '父火人'],
  ['소방차가 도착했어요. [먼저] 모두 [바깥]으로 나가고, 소방관이 [물]을 뿌려 불을 껐어요.', '先外水'],
  ['오늘은 [학교]에서 반장을 뽑는 [날]이에요. 친구가 교실 [문]을 열고 씩씩하게 들어왔어요.', '校日門'],
  ['새 반장은 모르는 것을 잘 [가르쳐] 줘요. [한] 번 더 물어봐도 웃으며 [손]을 내밀어요.', '敎一手'],
  ['가족과 [산]에 올랐어요. [형]이 꼭대기에서 [큰] 소리로 메아리를 불렀어요.', '山兄大'],
  ['산에서 내려와 [작은] [내]에서 가재를 보았어요. 차가운 물에 [발]을 담갔어요.', '小川足'],
  ['[여자]아이가 [먼저] 와서 기다렸어요. 기차가 지나가는 [긴] 다리를 함께 건넜어요.', '女先長'],
];
// 그림 문제: 한자 → 그림
const GOLD = '<svg viewBox="0 0 120 80" width="150" aria-hidden="true"><g stroke="#8a5a10" stroke-width="3" stroke-linejoin="round"><path d="M8 72l9-26h34l9 26zM60 72l9-26h34l9 26z" fill="#f5bd3c"/><path d="M34 46l9-26h34l9 26z" fill="#ffd766"/></g><path d="M100 8v14M93 15h14M18 18v10M13 23h10" stroke="#f0a81c" stroke-width="3" stroke-linecap="round"/></svg>';
const PICS = { 日: '☀️', 月: '🌙', 火: '🔥', 水: '💧', 木: '🌳', 山: '⛰️', 口: '👄', 手: '✋', 足: '🦶', 耳: '👂', 目: '👁️', 門: '🚪', 王: '👑', 女: '👩', 母: '🤱', 金: GOLD, 子: '👶', 校: '🏫',
  一: '🍎', 二: '🍎🍎', 三: '🍓🍓🍓', 四: '🍓🍓🍓🍓', 五: '🍊🍊🍊🍊🍊', 六: '🍒🍒🍒🍒🍒🍒', 七: '🍋🍋🍋🍋🍋🍋🍋', 八: '🍎🍎🍎🍎🍎🍎🍎🍎', 九: '🍓🍓🍓🍓🍓🍓🍓🍓🍓', 十: '🍊🍊🍊🍊🍊🍊🍊🍊🍊🍊' };
// 숫자는 기출처럼 숫자 그림으로도 나온다
'一二三四五六七八九十'.split('').forEach((c, i) => { PICS[c] = [PICS[c], String(i + 1)]; });
// 그림만 보고는 헷갈릴 수 있는 보기: 같이 내지 않는다
const PIC_NOT = { 日: '火白', 月: '日', 水: '川', 木: '山', 山: '木土川', 口: '人', 門: '出入內外室', 王: '人男父金大', 女: '人母子生先', 母: '女父子人生', 金: '白土', 子: '人男女生小少弟', 校: '學敎室門先生', 手: '足人', 足: '手人', 火: '日' };
const EXAM_TYPES = [['pic', '01', '그림을 보고 한자 고르기', 5], ['xfind', '02', '뜻풀이에 맞는 한자어 고르기', 5], ['sound', '03', '문장 속 한자의 소리 고르기', 10], ['story', '04', '이야기 속 낱말의 한자 고르기', 6],
  ['hun', '05', '한자의 뜻 고르기', 7], ['pick', '06', '뜻과 소리에 맞는 한자 고르기', 6], ['hangul', '07', '한자어를 한글로 쓰기', 5], ['opp', '08', '뜻이 반대인 한자 고르기', 3], ['order', '09', '몇 번째로 쓰는 획인지 고르기', 3]];
const EXAM_MIN = 50, EXAM_GOAL = 45;

const Exam = (() => {
  const render = (...a) => App.render(...a), voice = (...a) => App.voice(...a), spr = (...a) => App.spr(...a), kid = () => App.kid();
  const $ = s => App.el.querySelector(s), $$ = s => [...App.el.querySelectorAll(s)], click = (s, f) => $$(s).forEach(b => b.addEventListener('click', f));
  const shuf = a => Quiz.shuffle(a), esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const open = k => Garden.on(k) && !Garden.active(k); // 꽃밭 10일을 마치면 열린다
  const list = k => k.mocks || (k.mocks = []);
  let tick = null;
  const halt = () => { clearInterval(tick); tick = null; };
  const share = (a, b) => CH[a].h.split('/').some(h => CH[b].h.split('/').includes(h)); // 뜻이 겹치는 한자

  // ---- 문제 50개 만들기 ----
  async function make(id) {
    const k = Store.kid(id), used = k.mockUsed || (k.mockUsed = {}), all = CHARS.map(x => x.c), now = new Set(), out = [];
    // 지난 모의고사에 덜 나온 한자부터, 한 시험 안에서는 되도록 겹치지 않게
    const take = (n, ok = () => true) => {
      const cs = shuf(all.filter(ok)).sort((a, b) => (now.has(a) - now.has(b)) || (used[a] || 0) - (used[b] || 0)).slice(0, n);
      cs.forEach(c => { now.add(c); used[c] = (used[c] || 0) + 1; }); return cs;
    };
    const add = (t, qs) => qs.forEach(q => out.push({ ...q, t }));
    const bank = [...MORE_WORDS, ...ALLWORDS].filter((w, i, a) => a.findIndex(v => v.w === w.w) === i && w.w.length <= 4 && w.w !== '大韓民國' && w.r !== w.m).map(w => ({ ...w, m: w.m.replace(/ \(入은.*\)/, '') }));
    // 이야기: 아직 안 나온 글부터 2편
    const sSeen = k.storySeen || (k.storySeen = {});
    const st = shuf(STORIES.map((_, i) => i)).sort((a, b) => (sSeen[a] || 0) - (sSeen[b] || 0)).slice(0, 2);
    const story = st.flatMap(i => { sSeen[i] = (sSeen[i] || 0) + 1; const [txt, ans] = STORIES[i];
      return [...ans].map((c, j) => { let n = 0; now.add(c); used[c] = (used[c] || 0) + 1;
        const html = txt.replace(/\[(.+?)\]/g, (_, w) => n++ === j ? `<u class="hot">${w}</u>` : w), w = txt.match(/\[(.+?)\]/g)[j].slice(1, -1);
        const others = shuf(all.filter(y => y !== c && !share(y, c))).slice(0, 3);
        return { type: 'story', c, ask: `밑줄 친 '${w}'을(를) 뜻하는 한자는?`, story: html, choices: shuf([c, ...others]), ans: c, han: true, hint: `${c}은(는) '${CH[c].h} ${CH[c].e}'이에요.` }; }); });
    const M0 = Math.random() < .5;
    const pics = take(5, c => PICS[c]).map(c => { const not = PIC_NOT[c] || '';
      const others = shuf(all.filter(y => y !== c && !not.includes(y))).slice(0, 3);
      return { type: 'pic', c, ask: '그림에 알맞은 한자는?', pic: [].concat(PICS[c])[(used[c] + (M0 ? 1 : 0)) % [].concat(PICS[c]).length], choices: shuf([c, ...others]), ans: c, han: true, hint: `${c}은(는) '${CH[c].h} ${CH[c].e}'이에요.` }; });
    const ws = shuf(bank).sort((a, b) => (sSeen[a.w] || 0) - (sSeen[b.w] || 0));
    // 한글로 쓰기: 유치원 '조심할 읽기'에서 2개 + 다른 단어 3개
    const tr = shuf(TRAP_READ.map(t => t[0])).sort((a, b) => (sSeen[a] || 0) - (sSeen[b] || 0)).slice(0, 2).map(w => { const t = TRAP_READ.find(x => x[0] === w); return { w, r: t[1], m: t[3] }; });
    const wr = [...tr, ...ws.filter(w => !tr.some(t => t.w === w.w) && w.w.length === 2).slice(0, 3)], wf = ws.filter(w => !wr.some(v => v.w === w.w)).slice(0, 5);
    [...wr, ...wf].forEach(w => { sSeen[w.w] = (sSeen[w.w] || 0) + 1; });
    const opp = take(3, c => OPPOSITE[c] && '上大出內手父兄男東南'.includes(c));
    // 획순 3문제 중 2개는 기출에 나온 것
    const past = Garden.pastOrder(k, 2), ord = [...past.map(p => p[0]), ...take(1, c => !ORDER_UNSURE.includes(c) && STROKES[c] >= 4 && !past.some(p => p[0] === c))], paths = await Promise.all(ord.map(c => App.Writer.strokes(c)));
    const mk = t => c => Quiz.make(t, c, all, []);
    add('pic', pics);
    add('xfind', wf.map(w => ({ ...Quiz.wordQ(w, 'xfind'), word: null })));
    add('sound', take(10).map(mk('sound'))); add('story', story);
    add('hun', take(7).map(mk('hun'))); add('pick', take(6).map(mk('pick')));
    add('hangul', shuf(wr).map(w => ({ type: 'hangul', c: w.w[0], ask: '이 한자어를 한글로 써 보세요.', big: w.w, ans: w.r, hint: w.m })));
    add('opp', opp.map(mk('opp')));
    add('order', ord.map((c, i) => paths[i] && paths[i].length === STROKES[c] ? Garden.orderQ(c, paths[i], past[i] && past[i][1] - 1) : Quiz.countQ(c)));
    return out;
  }

  const norm = s => String(s || '').normalize('NFC').replace(/\s/g, '');
  const right = (q, a) => a != null && (q.type === 'hangul' ? norm(a) === norm(q.ans) : a === q.ans);

  // ---- 모의고사 안내 ----
  function menu() {
    halt(); const k = kid(), M = list(k), now = k.mockNow, weak = k.weak || [], best = M.length ? Math.max(...M.map(m => m.score)) : 0;
    render(`<div class="top"><button class="back" id="x" aria-label="돌아가기">‹</button><span class="chip green">모의고사</span></div>
      <div class="exmenu"><div class="card exgo"><img class="hop ${k.partner === 'bunny' ? 'flip' : ''}" src="${spr(k.partner, 'wave')}" alt="">
        <h2>${now ? `${now.no}회 이어서 풀기` : `모의고사 ${M.length + 1}회`}</h2><p>${now ? `${now.ans.filter(a => a != null && a !== '').length}문제를 풀었고, ${Math.ceil(now.left / 60)}분 남았어요.` : `50문제 · ${EXAM_MIN}분 · 진짜 시험처럼 힌트가 없어요.<br>목표는 <b>${EXAM_GOAL}개</b>!`}</p>
        <button class="btn pink" id="go">${now ? '이어서 풀기' : '시작하기'}</button></div>
      <div class="card exlog"><h2>지난 점수</h2>${M.length ? `<div class="bars2">${M.slice(-6).map((m, i) => `<div><b>${m.score}</b><i class="${m.score >= EXAM_GOAL ? 'ok' : ''}" style="height:${Math.max(6, m.score * 2)}px"></i><small>${M.length - Math.min(6, M.length) + i + 1}회</small></div>`).join('')}</div><p>가장 잘한 점수 <b>${best}점</b></p>` : '<p>아직 푼 모의고사가 없어요.</p>'}
        ${k.mockLast ? '<button class="btn ghost" id="rev">지난 시험 틀린 문제 보기</button>' : ''}
        ${weak.length ? `<button class="btn" id="weak">🌱 약점 숲길 (${Math.min(10, weak.length)}글자)</button>` : ''}</div></div>`, 'lesson soft g4');
    click('#x', () => App.dash()); click('#rev', wrongs); click('#weak', () => App.weakPath());
    click('#go', async e => { const b = e.currentTarget; b.disabled = true;
      if (!k.mockNow) { const id = App.id(), qs = await make(id); if (App.id() !== id) return; k.mockNow = { no: M.length + 1, qs, ans: Array(qs.length).fill(null), i: 0, left: EXAM_MIN * 60 }; Store.save(); voice(`l_m_start_${k.partner}`); }
      sheet(); });
  }

  // ---- 시험지 ----
  function sheet() {
    halt(); const k = kid(), E = k.mockNow, id = App.id(); let warned = E.left <= 300;
    const clock = () => `${String(Math.floor(E.left / 60)).padStart(2, '0')}:${String(E.left % 60).padStart(2, '0')}`;
    const filled = i => E.ans[i] != null && E.ans[i] !== '';
    const go = i => { E.i = Math.max(0, Math.min(E.qs.length - 1, i)); Store.save(); show(); };
    const show = () => {
      const i = E.i, q = E.qs[i], [, no, name] = EXAM_TYPES.find(t => t[0] === q.t), last = i === E.qs.length - 1;
      const body = q.pic ? `<div class="expic ${!q.pic.startsWith('<') && [...q.pic].length > 3 ? 'many' : ''}">${q.pic}</div>` : q.story ? `<div class="exstory">${q.story}</div>` : q.sent ? `<div class="qsent">${q.sent}</div>` : q.big ? `<div class="qbig ${q.type === 'hangul' ? 'long' : ''}">${q.bigHtml ? q.big : esc(q.big)}</div>` : '';
      render(`<div class="top"><button class="back" id="x" aria-label="잠깐 멈추기">‹</button><span class="chip green">모의고사 ${E.no}회</span><span class="chip">${no}. ${name}</span><span class="spacer"></span><span class="chip" id="clk">⏱ ${clock()}</span></div>
        <div class="exnum">${E.qs.map((_, j) => `<button class="${filled(j) ? 'on' : ''} ${j === i ? 'cur' : ''}" data-j="${j}">${j + 1}</button>`).join('')}</div>
        <div class="card qbox exq"><div class="ask">${i + 1}. ${esc(q.ask)}</div>${body}
          ${q.type === 'hangul' ? `<div class="row"><input class="nameinput" id="han" maxlength="8" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="한글로 쓰기" value="${esc(E.ans[i] || '')}"></div>`
          : `<div class="opts">${q.choices.map((c, j) => `<button class="opt exo ${q.han ? 'hz' : ''} ${E.ans[i] === c ? 'pick' : ''}" data-v="${esc(c)}"><em>${j + 1}</em>${esc(c)}</button>`).join('')}</div>`}</div>
        <div class="row"><button class="btn ghost" id="pv" ${i ? '' : 'disabled'}>이전</button><button class="btn ${last ? 'pink' : ''}" id="nx">${last ? '다 풀었어요!' : '다음'}</button></div>`, 'quiz soft g4 examsc');
      click('#x', () => { halt(); Store.save(); App.toast('여기까지 저장했어요'); menu(); });
      click('.exnum button', e => go(+e.currentTarget.dataset.j));
      click('.exo', e => { E.ans[i] = e.currentTarget.dataset.v; Store.save(); $$('.exo').forEach(b => b.classList.toggle('pick', b === e.currentTarget)); $$('.exnum button')[i].classList.add('on'); });
      const h = $('#han'); if (h) { h.addEventListener('input', () => { E.ans[i] = h.value; Store.save(); $$('.exnum button')[i].classList.toggle('on', !!h.value); }); h.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { h.blur(); last ? check() : go(i + 1); } }); }
      click('#pv', () => go(i - 1)); click('#nx', () => last ? check() : go(i + 1));
    };
    const check = () => {
      const blank = E.qs.map((_, j) => j).filter(j => !filled(j));
      render(`<img class="hero" src="${spr(k.partner, blank.length ? 'think' : 'wave')}" alt=""><div class="card" style="padding:18px 28px;font-size:25px">${blank.length ? `아직 안 푼 문제가 <b>${blank.length}개</b> 있어요.` : '50문제를 다 풀었어요!<br>이제 답안지를 낼까요?'}</div>
        <div class="row">${blank.length ? '<button class="btn pink" id="bk">안 푼 문제 풀기</button>' : '<button class="btn ghost" id="bk">한 번 더 보기</button>'}<button class="btn ${blank.length ? 'ghost' : 'pink'}" id="sub">답안지 내기</button></div>`, 'result soft g4 examsc');
      if (blank.length) voice(`l_m_blank_${k.partner}`);
      click('#bk', () => go(blank.length ? blank[0] : 0)); click('#sub', () => submit(k, id));
    };
    show();
    tick = setInterval(() => {
      if (App.id() !== id || !$('.examsc') && !App.el.querySelector('.examsc')) return halt(); // 시험지를 떠나면 시계도 멈춘다
      if (document.hidden) return;
      E.left = Math.max(0, E.left - 1); if (E.left % 5 === 0) Store.save();
      const c = $('#clk'); if (c) { c.textContent = `⏱ ${clock()}`; c.classList.toggle('pink', E.left <= 300); }
      if (E.left <= 300 && !warned) { warned = true; App.toast('5분 남았어요!'); voice(`l_m_5min_${k.partner}`); }
      if (!E.left) { App.toast('시간이 다 됐어요!'); submit(k, id); }
    }, 1000);
  }

  // ---- 채점 ----
  function submit(k, id) {
    halt(); const E = k.mockNow; if (!E) return;
    const ok = E.qs.map((q, i) => right(q, E.ans[i])), score = ok.filter(Boolean).length, by = {}, t = Store.today(), L = Store.day(id, t);
    E.qs.forEach((q, i) => { const b = by[q.t] || (by[q.t] = [0, 0]); b[1]++; if (ok[i]) b[0]++; if (CH[q.c]) Store.answer(id, q.c, ok[i], q.type); });
    const bad = [...new Set(E.qs.flatMap((q, i) => ok[i] ? [] : q.type === 'hangul' ? [...q.big] : [q.c]))].filter(c => CH[c]);
    k.weak = [...new Set([...bad, ...(k.weak || [])])];
    list(k).push({ date: t, score, by, min: Math.round((EXAM_MIN * 60 - E.left) / 60) });
    k.mockLast = { no: E.no, wrong: E.qs.map((q, i) => ok[i] ? null : { q, n: i + 1, a: E.ans[i] }).filter(Boolean) };
    delete k.mockNow; L.quiz = true; L.star = true; Store.save();
    const great = score >= EXAM_GOAL, blank = E.ans.filter(a => a == null || a === '').length;
    render(`<div class="exres"><div class="exl">${`<svg class="stamp" viewBox="0 0 32 32"><path fill="#f2b630" stroke="#d99a1c" stroke-width="1.5" d="M16 3l3.8 8.2 9 1-6.7 6.1 1.9 8.8L16 22.6 8 27.1l1.9-8.8L3.2 12.2l9-1z"/></svg>`}<img class="hero hop ${k.partner === 'bunny' ? 'flip' : ''}" src="${spr(k.partner, 'jump')}" alt=""><div class="score">${score} / ${E.qs.length}</div><div class="card" style="padding:10px 18px;font-size:20px">${great ? `우와! 목표 ${EXAM_GOAL}개를 넘었어요!` : blank ? `여기까지 열심히 풀었어요!<br>못 푼 ${blank}문제는 다음에 도전해요.` : '끝까지 다 풀었어요! 정말 대단해요.'}</div></div>
      <div class="card extype">${EXAM_TYPES.map(([key, no, name]) => { const b = by[key] || [0, 0]; return `<div><span>${no}. ${name}</span><i><b class="${b[0] === b[1] ? 'full' : ''}" style="width:${b[1] ? b[0] / b[1] * 100 : 0}%"></b></i><em>${b[0]}/${b[1]}</em></div>`; }).join('')}</div></div>
      <div class="row">${k.mockLast.wrong.length ? '<button class="btn pink" id="rev">틀린 문제 보기</button>' : ''}${(k.weak || []).length ? '<button class="btn" id="weak">🌱 약점 숲길</button>' : ''}<button class="btn ghost" id="dash">꽃숲으로 가기</button></div>`, 'result soft g4');
    App.chime(true); if (great || !blank) voice(`l_m_${great ? 'great' : 'good'}_${k.partner}`);
    click('#rev', wrongs); click('#weak', () => App.weakPath()); click('#dash', () => App.dash());
  }
  const showAns = (q, a) => a == null || a === '' ? '안 풀었어요' : esc(a);
  function wrongs() {
    const k = kid(), W = k.mockLast;
    render(`<div class="top"><button class="back" id="x" aria-label="돌아가기">‹</button><span class="chip green">모의고사 ${W.no}회 틀린 문제 ${W.wrong.length}개</span><span class="spacer"></span>${(k.weak || []).length ? '<button class="btn pink" id="weak">🌱 약점 숲길</button>' : ''}</div>
      <div class="card exwr">${W.wrong.map(({ q, n, a }) => `<div class="w1"><div class="wq1">${q.pic ? `<span class="pp">${q.pic}</span>` : q.bigHtml ? `<span class="sv">${q.big}</span>` : q.big ? `<span class="hz bb">${esc(q.big)}</span>` : `<span class="hz bb">${CH[q.c] && !(q.type === 'xfind') ? q.c : esc(q.ans)}</span>`}</div>
        <div><b>${n}. ${esc(q.ask)}</b>${q.sent ? `<p>${q.sent}</p>` : q.story ? `<p>${q.story}</p>` : ''}<p>내 답 <s>${showAns(q, a)}</s> → 정답 <strong>${esc(q.ans)}</strong></p><small>${esc(q.hint)}</small></div></div>`).join('') || '<p style="font-size:24px;text-align:center">틀린 문제가 없어요!</p>'}</div>`, 'lesson soft g4');
    click('#x', menu); click('#weak', () => App.weakPath());
  }
  return { open, menu, make, right, list };
})();
