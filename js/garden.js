// ---------- 꽃밭 여정: 20회차 뒤 10일 테스트 ----------
const GARDENS = [
  { n: '봄빛 꽃밭', from: 0, to: 3, by: 'dog', fl: ['tulip', 'daff', 'forget'], line: '여기는 봄빛 꽃밭이야!<br>튤립이랑 수선화, 물망초가 활짝 피었어.' },
  { n: '햇살 꽃밭', from: 3, to: 6, by: 'cat', fl: ['sun', 'lav', 'daisy'], line: '여기는 햇살 꽃밭이야!<br>해바라기랑 라벤더, 데이지가 반짝반짝해.' },
  { n: '노을 꽃밭', from: 6, to: 10, by: 'bunny', fl: ['cosmos', 'mari', 'gyp'], line: '여기는 노을 꽃밭이야!<br>코스모스랑 금잔화, 안개꽃이 하늘하늘 춤춰.' },
  { n: '무지개 꽃숲', from: 10, to: 10, by: null, fl: ['tulip', 'daff', 'forget', 'sun', 'lav', 'daisy', 'cosmos', 'mari', 'gyp'], line: '드디어 무지개 꽃숲에 도착했어!<br>열흘 동안 정말 열심히 했어. 네가 제일 멋져!' },
];
const ORD = ['', '첫 번째', '두 번째', '세 번째', '네 번째', '다섯 번째', '여섯 번째', '일곱 번째', '여덟 번째', '아홉 번째', '열 번째', '열한 번째', '열두 번째'];
// 앱의 획순 자료(중국)와 한국 교재의 순서가 다를 수 있는 글자: '몇 번째 획' 문제에서 뺀다
const ORDER_UNSURE = '母出王生田男耳靑敎國韓學軍年長北內';

// 화면 쪽 도구는 app.js가 시작할 때 여기에 넣어 준다
const App = {};
const Garden = (() => {
  const render = (...a) => App.render(...a), dash = () => App.dash(), voice = (...a) => App.voice(...a), chime = x => App.chime(x), spr = (...a) => App.spr(...a), kid = () => App.kid();
  const DAYS = 10, PART = { gw: ['cat', '단어 문제', 6], gs: ['dog', '획순 문제', 4], gb: ['bunny', '직접 쓰기', 3] };
  const on = k => k.done >= 20;                       // 꽃밭에 들어왔나
  const st = k => k.garden || (k.garden = { days: 0, seen: 0, parts: {}, miss: [], used: {} });
  const no = d => d >= 10 ? 3 : d >= 6 ? 2 : d >= 3 ? 1 : 0; // 며칠 마쳤는지 → 꽃밭 번호
  const active = k => on(k) && st(k).days < DAYS;
  const shuf = a => Quiz.shuffle(a);

  // 덜 나온 한자부터. 어제까지 틀린 한자는 cap개까지 먼저
  function pick(k, n, cap, ok = () => true) {
    const g = st(k), all = CHARS.map(x => x.c).filter(ok);
    const back = shuf(g.miss.filter(ok)).slice(0, cap);
    const rest = shuf(all.filter(c => !back.includes(c))).sort((a, b) => (g.used[a] || 0) - (g.used[b] || 0));
    return [...back, ...rest].slice(0, n);
  }
  // 유치원에서 알려 준 '잘 틀리는 18개'를 하루 3개씩: 틀렸던 것 하나 먼저, 나머지는 아직 안 나온 것부터
  function traps3(g) {
    const m = g.traps || (g.traps = {}), back = shuf(TRAPS.filter(t => m[t.id] && m[t.id].bad)).slice(0, 1);
    const rest = shuf(TRAPS.filter(t => !back.includes(t))).sort((a, b) => ((m[a.id] || {}).n || 0) - ((m[b.id] || {}).n || 0));
    return [...back, ...rest].slice(0, 3);
  }
  function words(id) {
    const k = Store.kid(id), g = st(k), traps = traps3(g).map(Quiz.trapQ), skip = new Set(traps.map(q => q.word.w)), seen = k.wseen || (k.wseen = {});
    const bank = [...MORE_WORDS, ...ALLWORDS.map((w, i) => ({ ...w, id: 'w' + String(i + 1).padStart(2, '0') }))]
      .filter((w, i, a) => a.findIndex(v => v.w === w.w) === i && w.w.length <= 4 && w.r !== w.m && !skip.has(w.w));
    const need = new Set(), out = [];
    // 아직 안 나온 한자가 많이 든 단어, 틀렸던 한자가 든 단어부터
    for (let j = 0; j < 3; j++) {
      const val = w => [...new Set(w.w)].reduce((s, c) => s + (!need.has(c) && !g.used[c] ? 2 : 0) + (g.miss.includes(c) ? 1 : 0), 0) - (seen[w.w] || 0) * .7 + Math.random() * .5;
      const best = bank.filter(w => !out.includes(w)).map(w => [val(w), w]).sort((a, b) => b[0] - a[0])[0][1];
      out.push(best); [...best.w].forEach(c => need.add(c));
    }
    const ty = shuf(['xread', 'xmean', 'xfill']);
    return shuf([...out.map((w, i) => { seen[w.w] = (seen[w.w] || 0) + 1; return Quiz.wordQ(w, ty[i]); }), ...traps]);
  }
  const strokeSvg = (paths, hot) => `<svg class="ksv" viewBox="0 0 1024 1024" aria-hidden="true"><g transform="translate(0,900) scale(1,-1)">${paths.map((d, i) => i === hot ? '' : `<path d="${d}" fill="#cdbb9a"/>`).join('')}<path d="${paths[hot]}" fill="#e0457b"/></g></svg>`;
  // 획순 4문제: 세 번째 획 찾기, 다른 번째 획 찾기, 몇 번째 획인지, 획수
  async function strokes(id) {
    const k = Store.kid(id), sure = c => !ORDER_UNSURE.includes(c);
    const cnt = pick(k, 1, 0, c => !sure(c) || STROKES[c] < 3)[0];
    const cs = pick(k, 3, 1, c => sure(c) && STROKES[c] >= 3 && c !== cnt);
    // 세 번째는 기출에 나온 획순 문제로 (덜 풀어 본 것부터)
    const past = pastOrder(k, 1, [...cs.slice(0, 2), cnt])[0]; cs[2] = past[0];
    const paths = await Promise.all(cs.map(c => App.Writer.strokes(c)));
    const qs = cs.map((c, j) => {
      const x = CH[c], P = paths[j], n = STROKES[c], idx = [...Array(n).keys()];
      if (!P || P.length !== n) return Quiz.countQ(c); // 획 자료를 못 받으면 획수 문제로
      if (j < 2) {
        const t = j === 0 ? 2 : shuf(idx.filter(i => i > 0 && i < 5))[0];
        const near = shuf(idx.filter(i => i !== t)).sort((a, b) => Math.abs(a - t) - Math.abs(b - t)).slice(0, 3);
        const pics = {}; [t, ...near].forEach(i => pics['s' + i] = strokeSvg(P, i));
        return { type: 'nth', c, nth: t + 1, ask: `${x.h} ${x.e} — ${ORD[t + 1]} 획은 어느 것일까요?`, choices: shuf(Object.keys(pics)), pics, ans: 's' + t, ansText: `${ORD[t + 1]} 획`, hint: '한 획씩 순서대로 세어 봐요.' };
      }
      return orderQ(c, P, past[1] - 1);
    });
    return [...qs, Quiz.countQ(cnt)];
  }
  function pastOrder(k, n, not = []) {
    const s = k.qs || (k.qs = {}), v = p => s['o' + p[0]] || 0;
    const r = shuf(PAST_ORDER.filter(p => !not.includes(p[0]))).sort((a, b) => v(a) - v(b)).slice(0, n); r.forEach(p => s['o' + p[0]] = v(p) + 1); return r;
  }
  // 분홍색 획이 몇 번째인지 묻는 문제 (모의고사도 함께 쓴다)
  function orderQ(c, P, at) {
      const x = CH[c], idx = P.map((_, i) => i);
      const t = at ?? shuf(idx)[0], near = shuf(idx.filter(i => i !== t)).sort((a, b) => Math.abs(a - t) - Math.abs(b - t)).slice(0, 3);
      return { type: 'order', c, nth: t + 1, ask: `${x.h} ${x.e} — 분홍색 획은 몇 번째로 쓸까요?`, big: strokeSvg(P, t), bigHtml: true, choices: [t, ...near].sort((a, b) => a - b).map(i => ORD[i + 1]), ans: ORD[t + 1], hint: `분홍색 획은 ${ORD[t + 1]}로 써요.` };
  }
  const writes = id => { const k = Store.kid(id); return pick(k, 3, 1).map(Quiz.writeQ); };
  const make = (mode, id) => mode === 'gw' ? words(id) : mode === 'gs' ? strokes(id) : writes(id);

  // 한 부분(단어·획순·쓰기)을 마칠 때마다 기록. 셋 다 하면 하루 끝
  function done(id, mode, Qs, res) {
    const k = Store.kid(id), g = st(k), t = Store.today(), L = Store.day(id, t), score = res.filter(Boolean).length;
    const bad = new Set(), good = new Set();
    Qs.forEach((q, i) => {
      [...new Set(q.word ? q.word.w : q.c)].filter(c => CH[c]).forEach(c => g.used[c] = (g.used[c] || 0) + 1);
      (res[i] ? good : bad).add(q.c);
      if (q.trap) { const m = g.traps || (g.traps = {}), x = m[q.trap] || (m[q.trap] = { n: 0 }); x.n++; x.bad = !res[i]; }
    });
    g.miss = [...new Set([...g.miss.filter(c => !good.has(c)), ...bad])];
    g.parts[mode] = `${score}/${Qs.length}`;
    if (Object.keys(PART).every(m => g.parts[m])) {
      g.days++; g.parts = {}; g.extra = false;
      L.gd = (L.gd || 0) + 1; L.quiz = true; // 달력 꽃, 출석
      Store.save(); return true;
    }
    Store.save(); return false;
  }
  function quests(k, t) {
    const g = st(k), L = k.log[t] || {}, rest = L.gd && !g.extra && !Object.keys(g.parts).length;
    return Object.entries(PART).map(([m, [a, title, n]]) => ({ a, title: `${title} ${n}개`, go: m,
      sub: m === 'gw' ? '조심 한자 3개 포함' : m === 'gs' ? '몇 번째 획일까?' : '기억해서 써 보기',
      state: rest || g.parts[m] ? 'done' : 'todo', label: rest ? '오늘 완료' : g.parts[m] ? `통과 ${g.parts[m]}` : '시작' }));
  }

  // ---- 그림 꽃 ----
  const O = (n, r, rx, ry, col, line, off = 0) => Array.from({ length: n }, (_, i) => `<ellipse cx="20" cy="${20 - r}" rx="${rx}" ry="${ry}" transform="rotate(${i * 360 / n + off} 20 20)" fill="${col}" stroke="${line}" stroke-width=".7"/>`).join('');
  const five = (x, y, s, col, line, mid) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-3.2" r="2.7" transform="rotate(${a})" fill="${col}" stroke="${line}" stroke-width=".5"/>`).join('')}<circle r="1.7" fill="${mid}"/></g>`;
  const stem = '<path d="M20 74C19 58 21 44 20 24" stroke="#6b9a42" stroke-width="2.6" fill="none"/><path d="M20 66C9 63 6 54 5 46c9 3 14 10 15 20zM20 70c10-3 14-11 15-19-8 2-14 9-15 19z" fill="#8dbb58" stroke="#5e8a3a" stroke-width=".8"/>';
  const HEAD = {
    tulip: '<path d="M8 8C7 25 12 33 20 33S33 25 32 8c-4 1-6 4-7 6-1-5-3-8-5-10-2 2-4 5-5 10-1-2-3-5-7-6z" fill="#f493aa" stroke="#c9607a" stroke-width="1"/><path d="M15 14c-1 9 1 15 5 19 4-4 6-10 5-19" fill="none" stroke="#d9728c" stroke-width=".9"/>',
    daff: O(6, 10, 5, 8.5, '#ffe57d', '#d8ac35') + '<circle cx="20" cy="20" r="6.2" fill="#f9b934" stroke="#cf8b1c"/><circle cx="20" cy="20" r="3" fill="#e79a1f"/>',
    forget: '<path d="M20 34L10 22M20 34l10-12" stroke="#6b9a42" stroke-width="1.6"/>' + [[20, 10, 1.25], [10, 18, 1.15], [30, 18, 1.15], [15, 27, 1], [26, 28, 1]].map(([x, y, s]) => five(x, y, s, '#8fb9f2', '#5a86c9', '#ffd95a')).join(''),
    sun: O(16, 13, 3.2, 6.5, '#ffd23f', '#d79a1e') + '<circle cx="20" cy="20" r="8" fill="#8a5a33" stroke="#64401f"/><circle cx="20" cy="20" r="4.4" fill="#704722"/>',
    lav: Array.from({ length: 8 }, (_, i) => { const y = 3 + i * 4.2, w = 3 + Math.min(i, 5) * .8; return `<ellipse cx="${20 - w}" cy="${y}" rx="3.4" ry="2.5" transform="rotate(35 ${20 - w} ${y})" fill="#a98ae0" stroke="#7657b5" stroke-width=".6"/><ellipse cx="${20 + w}" cy="${y}" rx="3.4" ry="2.5" transform="rotate(-35 ${20 + w} ${y})" fill="#b99cea" stroke="#7657b5" stroke-width=".6"/>`; }).join('') + '<ellipse cx="20" cy="1.5" rx="2.6" ry="3" fill="#c5abf0" stroke="#7657b5" stroke-width=".6"/>',
    daisy: O(12, 10.5, 3.1, 7, '#fffefa', '#c9bfa6') + '<circle cx="20" cy="20" r="5" fill="#ffcc3d" stroke="#d49a1c"/>',
    cosmos: O(8, 10, 5.6, 8.5, '#f8a9c6', '#d4709a') + '<circle cx="20" cy="20" r="4.4" fill="#ffd04a" stroke="#d49a1c"/>',
    mari: O(14, 11, 3.6, 5.5, '#ffb04a', '#d9791b') + O(10, 6, 3.4, 5, '#ff9a2e', '#d9791b', 12) + '<circle cx="20" cy="20" r="3.6" fill="#f07f16"/>',
    gyp: '<path d="M20 40L8 22M20 40l12-18M20 40V12M20 30l-7-17M20 30l8-17" stroke="#7da353" stroke-width="1.2" fill="none"/>' + [[20, 7], [11, 11], [29, 11], [6, 20], [34, 20], [15, 21], [25, 21], [20, 15], [12, 29], [28, 29]].map(([x, y]) => five(x, y, .85, '#fffdf8', '#c4b9a4', '#ffe08a')).join(''),
  };
  const flowerSvg = f => `<svg viewBox="0 -4 40 78" aria-hidden="true">${stem}${HEAD[f]}</svg>`;
  // 심는 자리(%): 가운데 동물 자리를 비우고 양옆과 앞쪽
  const SPOT = [[24, 82], [76, 82], [33, 95], [17, 90], [83, 90], [67, 95], [88, 80], [29, 74], [71, 74], [41, 98], [59, 98], [22, 99]];
  const SPOT4 = Array.from({ length: 30 }, (_, i) => i < 12 ? [6 + i * 8, 99 - (i % 2) * 2] : i < 20 ? [[8, 88], [15, 85], [22, 89], [28, 84], [72, 84], [78, 89], [85, 85], [92, 88]][i - 12] : [[12, 76], [19, 74], [26, 77], [32, 74], [68, 74], [74, 77], [81, 74], [88, 76], [35, 82], [65, 82]][i - 20]);
  function planted(i, days, fresh) {
    const G = GARDENS[i], n = i === 3 ? 30 : Math.max(0, Math.min(days, G.to) - G.from) * 3, S = i === 3 ? SPOT4 : SPOT;
    return S.slice(0, n).map(([x, y], j) => `<i class="pf ${fresh && j >= n - 3 || fresh === 'all' ? 'grow' : ''}" style="left:${x}%;top:${y}%;z-index:${Math.round(y)};--d:${fresh === 'all' ? j * .07 : .5 + (j % 3) * .45}s">${flowerSvg(G.fl[j % G.fl.length])}</i>`).join('');
  }
  const petals = (n = 26) => `<div class="petals" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="left:${(i * 37) % 100}%;--c:${['#f7b3c8', '#ffe08a', '#b8d2f7', '#cdb6f2', '#fff'][i % 5]};--t:${6 + (i % 5)}s;--w:${-(i * .7) % 9}s"></i>`).join('')}</div>`;

  function scene(i, days, { who, html, btns, fresh, party }) {
    const pals = who ? [who] : ['cat', 'dog', 'bunny'];
    render(`${party ? petals() : ''}<div class="plants">${planted(i, days, fresh)}</div>
      <div class="gtitle"><h1>${GARDENS[i].n}</h1>${days < DAYS ? `<div class="gdots" aria-label="${days}일째까지 완료">${Array.from({ length: DAYS }, (_, j) => `<i class="${j < days ? 'on' : ''} ${j === 2 || j === 5 ? 'gap' : ''}"></i>`).join('')}</div>` : '<span class="chip pink">10일 여정 완주!</span>'}</div>
      <div class="gsay">${html}</div>
      <div class="gpals">${pals.map(a => `<img class="hop ${a === 'bunny' ? 'flip' : ''}" src="${spr(a, party ? 'jump' : 'wave')}" alt="">`).join('')}</div>
      <div class="row gbtn">${btns}</div>`, `gscene g${i + 1}`);
  }
  // 꽃밭 도착. 첫 꽃밭은 꽃씨를 다 모은 축하부터
  function arrive(i) {
    const k = kid(), g = st(k), p = k.partner, G = GARDENS[i], name = KIDS[App.id()].name;
    const land = () => {
      g.seen = i + 1; Store.save();
      scene(i, g.days, { who: i === 3 ? null : G.by, html: G.line, party: true, fresh: i === 3 ? 'all' : null, btns: `<button class="btn pink" id="go">${i === 3 ? '우리 꽃숲에서 놀기' : `${g.days + 1}일째 테스트 하러 가기`}</button>` });
      chime(true); voice(i === 3 ? `l_g4_${p}` : `l_g${i + 1}`, G.line.replace('<br>', ' '));
      vonGo();
    };
    const vonGo = () => App.el.querySelector('#go').addEventListener('click', () => { App.Voice.stop(); dash(); });
    if (i > 0) return land();
    render(`${petals()}<div class="gsay big"><b>${name}아, 축하해!</b><br>${k.seeds ? `꽃씨 <b>${k.seeds}개</b>를 다 모았어!` : '꽃씨를 다 모았어!'}<br>64자를 모두 배운 너에게 꽃밭 문이 열려!</div>
      <div class="gpals">${['cat', 'dog', 'bunny'].map(a => `<img class="hop ${a === 'bunny' ? 'flip' : ''}" src="${spr(a, 'jump')}" alt="">`).join('')}</div>
      <div class="row gbtn"><button class="btn pink" id="open">🌷 꽃밭 문 열기</button></div>`, 'gscene gate');
    chime(true); voice(`l_g_open_${p}`, '꽃씨를 다 모았어! 축하해!');
    App.el.querySelector('#open').addEventListener('click', land);
  }
  // 하루 테스트를 마친 뒤: 꽃 세 송이가 피어난다
  function bloom() {
    const k = kid(), g = st(k), p = k.partner, i = no(g.days - 1), moved = no(g.days) !== i;
    scene(i, g.days, { who: p, party: true, fresh: true, html: `<b>${g.days}일째 테스트 끝!</b><br>꽃 세 송이가 새로 피었어!`,
      btns: `<button class="btn pink" id="go">${moved ? `✨ ${GARDENS[no(g.days)].n}으로 가기` : '꽃밭 길로 가기'}</button>` });
    chime(true); voice(`l_g_day_${p}`, '꽃 세 송이가 새로 피었어!');
    App.el.querySelector('#go').addEventListener('click', () => { App.Voice.stop(); dash(); });
  }
  // 지금까지 연 꽃밭 구경
  function view(i) {
    const k = kid(), g = st(k), top = no(g.days); if (i === undefined) i = top;
    const G = GARDENS[i];
    scene(i, g.days, { who: i === 3 ? null : G.by, html: i === 3 ? '우리가 함께 만든 <b>무지개 꽃숲</b>이야!' : `<b>${G.n}</b>에 꽃 <b>${Math.max(0, Math.min(g.days, G.to) - G.from) * 3}송이</b>를 피웠어!`,
      btns: `<button class="btn ghost" id="back">돌아가기</button>${GARDENS.slice(0, top + 1).map((x, j) => top ? `<button class="btn ${j === i ? 'pink' : 'ghost'} gv" data-i="${j}">${x.n}</button>` : '').join('')}` });
    App.el.querySelector('#back').addEventListener('click', () => dash());
    App.el.querySelectorAll('.gv').forEach(b => b.addEventListener('click', () => view(+b.dataset.i)));
  }
  // 대시보드 아래의 꽃밭 길
  function trail(k) {
    const g = st(k), p = k.partner, d = g.days, X = i => 9 + i * 8, Y = i => 74 + Math.sin(i * 1.1) * 8;
    const fl = i => GARDENS[no(i)].fl[i % 3];
    return `<div class="trail gtrail g${no(d) + 1}">${Array.from({ length: DAYS }, (_, i) => `<div class="stone ${i < d ? 'got' : ''}" style="left:${X(i)}%;top:${Y(i)}%">${i < d ? flowerSvg(fl(i)) : i + 1}</div>`).join('')}
      ${[0, 3, 6].map((i, j) => `<div class="flag" style="left:${X(i)}%;top:20%">${j <= no(d) ? '' : '🔒 '}${GARDENS[j].n}</div>`).join('')}
      <div class="walker" style="left:${d < DAYS ? X(d) : 93}%;top:${(d < DAYS ? Y(d) : 78) - 6}%"><img class="hop ${p === 'bunny' ? 'flip' : ''}" src="${spr(p, d < DAYS ? 'wave' : 'jump')}" alt=""></div><div class="goal">🌈 무지개 꽃숲</div></div>`;
  }
  return { DAYS, PART, on, st, no, active, make, orderQ, pastOrder, done, quests, arrive, bloom, view, trail, flowerSvg };
})();
