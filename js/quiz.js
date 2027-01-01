// 문제 만들기: 기출 유형을 앱 문제로
// hun(05 뜻 고르기) pick(06 뜻·소리로 한자 고르기) sound(03 문장 속 읽기) word(07 한자어 읽기) wmean(02 뜻풀이→한자어) opp(08 반대)
const Quiz = (() => {
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickN = (arr, n, not = []) => shuffle(arr.filter(x => !not.includes(x))).slice(0, n);
  const TYPE_NAME = { hun: '뜻 고르기', pick: '한자 찾기', sound: '문장 속 소리', word: '한자어 읽기', wmean: '뜻풀이', opp: '반대 짝꿍', tread: '조심할 읽기', tspell: '받침 조심', xread: '새 단어 읽기', xmean: '새 단어 뜻', xfind: '새 단어 찾기', xfill: '빈칸 한자', write: '한자 쓰기', count: '획수 세기', nth: '몇 번째 획 찾기', order: '획 순서 맞히기', pic: '그림 보고 한자', story: '이야기 속 한자', hangul: '한글로 쓰기' };

  // 단어 모음: 회차 단어 + 생활 단어 (뜻과 소리가 같아 문제가 안 되는 것은 뺀다)
  let bank = null;
  const BANK = () => bank || (bank = [...ALLWORDS, ...MORE_WORDS].filter((w, i, a) => a.findIndex(v => v.w === w.w) === i && w.r !== w.m).map(w => ({ ...w, m: w.m.replace(/ \(入은.*\)/, '') })));
  // 같은 문제가 되풀이되지 않게, 낸 문장·단어·유형을 아이마다 세어 두고 덜 나온 것부터 낸다
  const seen = () => { const k = App.kid(); return k.qs || (k.qs = {}); };
  const least = (arr, key, base = () => 0) => { const s = seen(), v = x => (s[key(x)] || 0) + base(x), lo = Math.min(...arr.map(v)), x = shuffle(arr.filter(y => v(y) === lo))[0]; s[key(x)] = (s[key(x)] || 0) + 1; return x; };
  function known(kid) { return Object.keys(Store.kid(kid).chars); }
  function pool(kid, extra = []) {
    const p = [...new Set([...known(kid), ...extra])];
    if (p.length < 8) for (const x of CHARS) { if (p.length >= 8) break; if (!p.includes(x.c)) p.push(x.c); }
    return p;
  }
  function wordsFor(kid, extra = []) {
    const k = new Set([...known(kid), ...extra]);
    return BANK().filter(w => w.w.length <= 4 && [...w.w].every(c => k.has(c)));
  }

  function make(type, c, P, W) {
    const x = CH[c];
    if (type === 'hun') {
      // '해/날'과 '해', '날'처럼 뜻이 겹치는 보기는 같이 내지 않는다
      const mine = x.h.split('/'), others = [];
      for (const h of shuffle([...P, ...Object.keys(CH)].map(y => CH[y].h))) { if (others.length === 3) break; if (![...mine, ...others.flatMap(o => o.split('/'))].some(m => h.split('/').includes(m))) others.push(h); }
      return { type, c, ask: '이 한자의 뜻은 무엇일까요?', big: c, choices: shuffle([x.h, ...others]), ans: x.h, hint: x.s };
    }
    if (type === 'pick') {
      const look = [...(LOOKALIKE[c] || '')].filter(y => CH[y]);
      const others = [...new Set([...pickN(look, 2), ...pickN(P, 3, [c])])].filter(y => y !== c).slice(0, 3);
      return { type, c, ask: `'${x.h} ${x.e}'에 알맞은 한자는?`, choices: shuffle([c, ...others]), ans: c, han: true, hint: x.s };
    }
    if (type === 'sound') {
      // 처음 배울 때 본 문장보다 새 문장을 먼저
      const S = least(SENTS[c], v => 's' + c + SENTS[c].indexOf(v), v => v.q === x.q ? 1 : 0);
      const bad = new Set([S.r, x.e]);
      const others = [...new Set(pickN(P.map(y => CH[y].e), 8))].filter(e => !bad.has(e)).slice(0, 3);
      const sent = S.q.replace(c, `<u class="hz">${c}</u>`);
      return { type, c, ask: '밑줄 친 한자를 바르게 읽은 것은?', sent, choices: shuffle([S.r, ...others]), ans: S.r, hint: `${c}은(는) '${x.h} ${x.e}'이에요.` + (S.r !== x.e ? ` 단어 앞에서는 '${S.r}'로 읽어요.` : '') };
    }
    if (type === 'opp') {
      const o = OPPOSITE[c]; const others = pickN(P, 3, [c, o]);
      return { type, c, ask: `'${x.h} ${x.e}'와(과) 뜻이 반대인 한자는?`, big: c, choices: shuffle([o, ...others]), ans: o, han: true, hint: `${c}(${x.h}) ↔ ${o}(${CH[o].h})` };
    }
    if (type === 'word' || type === 'wmean') {
      const mine = W.filter(v => v.w.includes(c)); if (!mine.length) return make('sound', c, P, W);
      const w = least(mine, v => 'w' + v.w, v => (App.kid().wseen || {})[v.w] || 0);
      const others = pickN(W.filter(v => v.w !== w.w && v.r !== w.r && !wordNear(v.w, w.w)), 3);
      if (others.length < 3) return make('sound', c, P, W);
      if (type === 'word') return { type, c, ask: '이 한자어를 바르게 읽은 것은?', big: w.w, choices: shuffle([w.r, ...others.map(v => v.r)]), ans: w.r, hint: `${w.w}: ${w.m}` };
      return { type, c, ask: `'${w.m}'을(를) 뜻하는 한자어는?`, choices: shuffle([w.w, ...others.map(v => v.w)]), ans: w.w, han: true, hint: `${w.w}(${w.r})` };
    }
  }

  function typeFor(c, W, prefer) {
    const can = ['hun', 'pick', 'sound'];
    if (OPPOSITE[c] && pool.k && pool.k.has(OPPOSITE[c])) can.push('opp');
    if (W.some(v => v.w.includes(c))) can.push('word', 'wmean');
    if (prefer && can.includes(prefer) && Math.random() < .55) return prefer;
    return can[Math.floor(Math.random() * can.length)];
  }

  // 유형이 고르게 섞이도록 순서를 정한다
  function seq(n, W, chars) {
    const base = ['hun', 'pick', 'sound'];
    if (W.length >= 4) base.push('word', 'wmean');
    if (chars.some(c => OPPOSITE[c] && pool.k.has(OPPOSITE[c]))) base.push('opp');
    let out = [];
    while (out.length < n) out = out.concat(shuffle(base));
    return out.slice(0, n);
  }
  function build(order, types, P, W) {
    // 그 한자로 덜 풀어 본 유형을 먼저 준다 (유형마다 문제 수는 그대로)
    const s = seen(), canOpp = c => OPPOSITE[c] && pool.k.has(OPPOSITE[c]), left = types.slice();
    const cost = (c, t) => t === 'opp' && !canOpp(c) ? 99 : (t === 'word' || t === 'wmean') && !W.some(v => v.w.includes(c)) ? 50 : s[t + c] || 0;
    return order.map((c, i) => {
      const j = left.reduce((b, v, n) => cost(c, v) < cost(c, left[b]) ? n : b, 0);
      let t = left.splice(j, 1)[0]; if (t === 'opp' && !canOpp(c)) t = 'hun';
      s[t + c] = (s[t + c] || 0) + 1;
      return make(t, c, P, W);
    });
  }
  // ---- 시험 조심 문제 (잘 틀리는 읽기·받침). 틀렸던 것, 덜 풀어 본 것부터 ----
  function trapQ(t) {
    const q = { c: t.c, trap: t.id, choices: shuffle([t.a, ...t.bad]), ans: t.a, hint: t.why, hint1: t.kind === 'read' ? '한자가 앞에 있는지 뒤에 있는지, 소리가 바뀌는지 생각해 봐요.' : '글자를 하나씩 천천히 비교해 봐요.', word: { w: t.w, r: t.a, m: t.m, id: trapVoice(t) } };
    return t.kind === 'read' ? { ...q, type: 'tread', ask: '읽는 소리에 조심! 바르게 읽은 것은?', big: t.w } : { ...q, type: 'tspell', plain: true, ask: '받침에 조심! 뜻과 음을 바르게 쓴 것은?', big: t.w };
  }
  function traps(kid, n, chars) {
    const k = Store.kid(kid), log = k.trap || {}, have = new Set([...Object.keys(k.chars), ...(chars || [])]);
    // 맞힌 문제는 나흘 동안 쉰다. 조심 문제만 따로 푸는 연습(9문제)에서는 모두 나온다
    const day = k.trapDay || (k.trapDay = {}), now = Store.today(), rest = t => n < 9 && log[t.id] !== -1 && day[t.id] && Store.diffDays(day[t.id], now) < 4;
    const ts = shuffle(TRAPS.filter(t => t.need.every(c => have.has(c)) && (!chars || chars.includes(t.c)) && !rest(t)))
      .sort((a, b) => (log[a.id] || 0) - (log[b.id] || 0)).slice(0, n);
    ts.forEach(t => day[t.id] = now);
    return ts.map(trapQ);
  }
  // 뒤쪽 문제를 시험 조심 문제로 바꾼다 (전체 문제 수는 그대로)
  function withTraps(qs, ts) { return ts.length ? shuffle([...qs.slice(0, qs.length - ts.length), ...ts]) : qs; }
  // 회차 끝 미니테스트: 오늘 한자 4자 + 1문제
  function mini(kid, chars) {
    const P = pool(kid, chars), W = wordsFor(kid, chars); pool.k = new Set([...Object.keys(Store.kid(kid).chars), ...chars]);
    const order = shuffle(chars); order.push(chars[Math.floor(Math.random() * chars.length)]);
    return withTraps(build(order, seq(order.length, W, chars), P, W), traps(kid, 1, chars));
  }
  // 보스 퀘스트: 숲 16자 + 4문제
  function boss(kid, chars) {
    const P = pool(kid, chars), W = wordsFor(kid, chars); pool.k = new Set([...Object.keys(Store.kid(kid).chars), ...chars]);
    const order = shuffle(chars).concat(pickN(chars, 4));
    return withTraps(build(order, seq(order.length, W, chars), P, W), traps(kid, 4, chars));
  }
  // 이번 주에 틀린 한자는 먼저(-3), 어제오늘 이미 나온 한자는 뒤로(+6)
  const fresh = (x, t) => (x.miss && Store.diffDays(x.miss, t) <= 6 ? -3 : 0) + (x.last && Store.diffDays(x.last, t) <= 1 && x.miss !== x.last ? 6 : 0);
  // 매일 퀴즈 7문제: 복습 날짜가 된 것, 틀린 것 먼저
  const DAY_TYPE = ['wmean', 'hun', 'sound', 'pick', 'word', 'opp', 'sound'];
  function daily(kid) {
    const k = Store.kid(kid), t = Store.today(), cs = Object.keys(k.chars);
    if (!cs.length) return [];
    const P = pool(kid), W = wordsFor(kid); pool.k = new Set(cs);
    const score = c => { const x = k.chars[c]; return (x.due <= t ? 0 : 10) + fresh(x, t) + x.st + Math.random() * 2; };
    let order = cs.slice().sort((a, b) => score(a) - score(b)).slice(0, 7);
    while (order.length < 7) order.push(cs[Math.floor(Math.random() * cs.length)]);
    const prefer = DAY_TYPE[Store.parse(t).getDay()];
    const types = seq(7, W, order);
    // 오늘의 주제 유형을 2~3문제 넣는다
    if (types.includes(prefer) || (prefer !== 'opp' && (prefer !== 'word' && prefer !== 'wmean' || W.length >= 4))) [0, 3, 5].forEach(j => types[j] = prefer);
    return withTraps(shuffle(build(order, types, P, W)), traps(kid, 2));
  }
// ---- 20회차 뒤: 단어 퀴즈 (새 생활 단어로 어휘 넓히기) ----
function words(kid) {
  const k = Store.kid(kid), seen = k.wseen || (k.wseen = {});
  const bank = MORE_WORDS;
  // 덜 본 단어부터, 조금씩 섞어서
  const pick = bank.slice().sort((a, b) => (seen[a.w] || 0) - (seen[b.w] || 0) + (Math.random() - .5) * 1.5).slice(0, 7);
  const types = shuffle(['xread', 'xread', 'xmean', 'xmean', 'xfind', 'xfill', 'xfill']);
  return pick.map((w, i) => {
    seen[w.w] = (seen[w.w] || 0) + 1;
    return wordQ(w, types[i]);
  });
}
// 단어 하나로 문제 하나 만들기 (꽃밭 테스트도 함께 쓴다)
function wordQ(w, t) {
    const all = [...MORE_WORDS, ...ALLWORDS];
    const same = v => v.w !== w.w && !wordNear(v.w, w.w);
    const near = shuffle(all.filter(same)).sort((a, b) => Math.abs(a.w.length - w.w.length) - Math.abs(b.w.length - w.w.length));
    if (t === 'xread') { const o = [...new Set(near.map(v => v.r).filter(r => r !== w.r))].slice(0, 3);
      return { type: t, c: w.w[0], word: w, ask: '이 단어를 바르게 읽은 것은?', big: w.w, choices: shuffle([w.r, ...o]), ans: w.r, hint: `${[...w.w].map(c => `${c}(${CH[c].e})`).join(' ')} → ${w.m}` }; }
    if (t === 'xmean') { const o = [...new Set(near.map(v => v.m).filter(m => m !== w.m))].slice(0, 3);
      return { type: t, c: w.w[0], word: w, ask: '이 단어의 뜻은 무엇일까요?', big: w.w, choices: shuffle([w.m, ...o]), ans: w.m, small: true, hint: `${w.w}은(는) '${w.r}'이라고 읽어요. ${[...w.w].map(c => `${c}(${CH[c].h})`).join(' ')}` }; }
    if (t === 'xfind') { const o = [...new Set(near.map(v => v.w))].slice(0, 3);
      return { type: t, c: w.w[0], word: w, ask: `'${w.m}'을(를) 뜻하는 단어는?`, choices: shuffle([w.w, ...o]), ans: w.w, han: true, hint: `${w.w}(${w.r})` }; }
    // xfill: 단어 속 한 글자를 비우고 알맞은 한자 고르기
    const j = Math.floor(Math.random() * w.w.length), c = w.w[j];
    const look = [...(LOOKALIKE[c] || '')].filter(y => CH[y] && y !== c);
    const o = [...new Set([...pickN(look, 1), ...pickN(Object.keys(CH), 6, [c, ...w.w])])].slice(0, 3);
    return { type: t, c, word: w, ask: `'${w.r}' (${w.m}) — 빈칸에 알맞은 한자는?`, big: [...w.w].map((y, n) => n === j ? '<span class="blank">?</span>' : y).join(''), bigHtml: true, choices: shuffle([c, ...o]), ans: c, han: true, hint: `${c}은(는) '${CH[c].h} ${CH[c].e}'이에요.` };
}
// ---- 20회차 뒤: 쓰기 퀴즈 (기억해서 쓰기 + 획수 세기) ----
function writing(kid) {
  const k = Store.kid(kid), t = Store.today(), cs = Object.keys(k.chars);
  if (!cs.length) return [];
  const score = c => { const x = k.chars[c]; return fresh(x, t) + x.st + Math.random() * 3; };
  let order = cs.slice().sort((a, b) => score(a) - score(b)).slice(0, 7);
  while (order.length < 7) order.push(cs[Math.floor(Math.random() * cs.length)]);
  return order.map((c, i) => i % 2 ? countQ(c) : writeQ(c));
}
function countQ(c) {
      const x = CH[c];
      const n = STROKES[c], set = new Set([n]);
      for (const d of shuffle([-2, -1, 1, 2, 3])) { if (set.size >= 4) break; if (n + d >= 1) set.add(n + d); }
      return { type: 'count', c, ask: `${x.h} ${x.e} — 이 한자는 몇 획일까요?`, big: c, choices: [...set].sort((a, b) => a - b).map(v => `${v}획`), ans: `${n}획`, hint: `한 획씩 세어 봐요. ${c}은(는) ${n}획이에요.` };
}
function writeQ(c) { return { type: 'write', c, ask: `'${CH[c].h} ${CH[c].e}'을(를) 기억해서 써 봐요!` }; }
// 약점 숲길: 틀렸던 한자만 (한자 찾기 · 뜻 · 문장 속 소리를 돌아가며)
function weak(cs) { const all = CHARS.map(x => x.c), ty = ['pick', 'hun', 'sound']; return shuffle(cs.map((c, i) => make(ty[i % 3], c, all, []))); }
return { make, weak, mini, boss, daily, traps, trapQ, words, writing, wordQ, countQ, writeQ, shuffle, TYPE_NAME };

})();
