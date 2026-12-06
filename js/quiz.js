// 문제 만들기: 기출 유형을 앱 문제로
// hun(05 뜻 고르기) pick(06 뜻·소리로 한자 고르기) sound(03 문장 속 읽기) word(07 한자어 읽기) wmean(02 뜻풀이→한자어) opp(08 반대)
const Quiz = (() => {
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickN = (arr, n, not = []) => shuffle(arr.filter(x => !not.includes(x))).slice(0, n);
  const TYPE_NAME = { hun: '뜻 고르기', pick: '한자 찾기', sound: '문장 속 소리', word: '한자어 읽기', wmean: '뜻풀이', opp: '반대 짝꿍' };

  function known(kid) { return Object.keys(Store.kid(kid).chars); }
  function pool(kid, extra = []) {
    const p = [...new Set([...known(kid), ...extra])];
    if (p.length < 8) for (const x of CHARS) { if (p.length >= 8) break; if (!p.includes(x.c)) p.push(x.c); }
    return p;
  }
  function wordsFor(kid, extra = []) {
    const k = new Set([...known(kid), ...extra]);
    return ALLWORDS.filter(w => w.w.length <= 4 && [...w.w].every(c => k.has(c)));
  }

  function make(type, c, P, W) {
    const x = CH[c];
    if (type === 'hun') {
      const others = pickN(P.map(y => CH[y].h).filter(h => h !== x.h), 3);
      return { type, c, ask: '이 한자의 뜻은 무엇일까요?', big: c, choices: shuffle([x.h, ...others]), ans: x.h, hint: x.s };
    }
    if (type === 'pick') {
      const look = [...(LOOKALIKE[c] || '')].filter(y => CH[y]);
      const others = [...new Set([...pickN(look, 2), ...pickN(P, 3, [c])])].filter(y => y !== c).slice(0, 3);
      return { type, c, ask: `'${x.h} ${x.e}'에 알맞은 한자는?`, choices: shuffle([c, ...others]), ans: c, han: true, hint: x.s };
    }
    if (type === 'sound') {
      const bad = new Set([x.r, x.e]);
      const others = [...new Set(pickN(P.map(y => CH[y].e), 8))].filter(e => !bad.has(e)).slice(0, 3);
      const sent = x.q.replace(c, `<u class="hz">${c}</u>`);
      return { type, c, ask: '밑줄 친 한자를 바르게 읽은 것은?', sent, choices: shuffle([x.r, ...others]), ans: x.r, hint: `${c}은(는) '${x.h} ${x.e}'이에요.` + (x.r !== x.e ? ` 단어 앞에서는 '${x.r}'로 읽어요.` : '') };
    }
    if (type === 'opp') {
      const o = OPPOSITE[c]; const others = pickN(P, 3, [c, o]);
      return { type, c, ask: `'${x.h} ${x.e}'와(과) 뜻이 반대인 한자는?`, big: c, choices: shuffle([o, ...others]), ans: o, han: true, hint: `${c}(${x.h}) ↔ ${o}(${CH[o].h})` };
    }
    if (type === 'word' || type === 'wmean') {
      const w = W.find(v => v.w.includes(c)) || W[0];
      const others = pickN(W.filter(v => v.w !== w.w && v.r !== w.r), 3);
      if (others.length < 3) return make('hun', c, P, W);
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
    // 반대 유형은 짝이 있는 한자에, 나머지는 순서대로
    const oppIdx = order.findIndex(c => OPPOSITE[c] && pool.k.has(OPPOSITE[c]));
    return order.map((c, i) => {
      let t = types[i];
      if (t === 'opp' && !(OPPOSITE[c] && pool.k.has(OPPOSITE[c]))) { if (oppIdx >= 0 && types[oppIdx] !== 'opp') { types[oppIdx] = 'opp'; } t = 'hun'; }
      return make(t, c, P, W);
    });
  }
  // 회차 끝 미니테스트: 오늘 한자 4자 + 1문제
  function mini(kid, chars) {
    const P = pool(kid, chars), W = wordsFor(kid, chars); pool.k = new Set([...Object.keys(Store.kid(kid).chars), ...chars]);
    const order = shuffle(chars); order.push(chars[Math.floor(Math.random() * chars.length)]);
    return build(order, seq(order.length, W, chars), P, W);
  }
  // 보스 퀘스트: 숲 16자 + 4문제
  function boss(kid, chars) {
    const P = pool(kid, chars), W = wordsFor(kid, chars); pool.k = new Set([...Object.keys(Store.kid(kid).chars), ...chars]);
    const order = shuffle(chars).concat(pickN(chars, 4));
    return build(order, seq(order.length, W, chars), P, W);
  }
  // 매일 퀴즈 7문제: 복습 날짜가 된 것, 틀린 것 먼저
  const DAY_TYPE = ['wmean', 'hun', 'sound', 'pick', 'word', 'opp', 'sound'];
  function daily(kid) {
    const k = Store.kid(kid), t = Store.today(), cs = Object.keys(k.chars);
    if (!cs.length) return [];
    const P = pool(kid), W = wordsFor(kid); pool.k = new Set(cs);
    const score = c => { const x = k.chars[c]; return (x.due <= t ? 0 : 10) + (x.miss ? -3 : 0) + x.st + Math.random() * 2; };
    let order = cs.slice().sort((a, b) => score(a) - score(b)).slice(0, 7);
    while (order.length < 7) order.push(cs[Math.floor(Math.random() * cs.length)]);
    const prefer = DAY_TYPE[Store.parse(t).getDay()];
    const types = seq(7, W, order);
    // 오늘의 주제 유형을 2~3문제 넣는다
    if (types.includes(prefer) || (prefer !== 'opp' && (prefer !== 'word' && prefer !== 'wmean' || W.length >= 4))) [0, 3, 5].forEach(j => types[j] = prefer);
    return shuffle(build(order, types, P, W));
  }
  return { mini, boss, daily, shuffle, TYPE_NAME };
})();
