// 한자 숲 앱: 화면 전환과 각 화면
{
const $app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const spr = (a, p) => Sprites.get(a, p);
const WD = ['일', '월', '화', '수', '목', '금', '토'];
let KID = null;

// ---------- 소리 ----------
let actx = null;
function chime(ok) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = ok ? [784, 988, 1319] : [392, 330];
    notes.forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
      const t = actx.currentTime + i * .12; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .35);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .4); });
  } catch (e) {}
}
function speak(text) {
  try {
    const s = window.speechSynthesis; if (!s) return; s.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = .85; u.pitch = 1.1;
    // 아이패드에 받아 둔 프리미엄·향상된 한국어 음성이 있으면 그걸 먼저 쓴다
    const ko = s.getVoices().filter(v => v.lang && v.lang.replace('_', '-').startsWith('ko'));
    // 장난감 목소리(Eddy, Grandma 등)는 피하고 유나를 고른다
    const toy = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|할머니|할아버지/i;
    const rank = v => { const s = v.voiceURI + " " + v.name; return (/premium|프리미엄/i.test(s) ? 0 : /enhanced|향상/i.test(s) ? 1 : /yuna|유나/i.test(s) ? 2 : toy.test(s) ? 9 : 5); };
    const v = ko.sort((a, b) => rank(a) - rank(b))[0]; if (v) u.voice = v;
    s.speak(u);
  } catch (e) {}
}
// 미리 만든 목소리 파일(voice/*.mp3)을 차례로 튼다. 파일이 없으면 기계 목소리로 대신 읽는다
const Voice = (() => {
  const buf = new Map(); let src = null, seq = 0;
  if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) {} // 아이패드 무음 스위치와 상관없이 들리게
  const ctx = () => (actx = actx || new (window.AudioContext || window.webkitAudioContext)());
  // 아이패드는 손가락으로 누를 때만 소리를 켤 수 있어서, 누를 때마다 깨워 둔다
  document.addEventListener('pointerdown', () => { try { const c = ctx(); if (c.state !== 'running') c.resume(); } catch (e) {} }, true);
  const load = id => {
    if (!buf.has(id)) buf.set(id, fetch(`voice/${id}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(a => new Promise((ok, bad) => ctx().decodeAudioData(a, ok, bad))).catch(e => { buf.delete(id); throw e; }));
    return buf.get(id);
  };
  const GAP = 1000; // 말과 말 사이 쉬는 시간
  let busy = false, lastEnd = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function stop() {
    seq++; if (busy) lastEnd = Date.now(); busy = false;
    try { src && src.stop(); } catch (e) {} src = null; try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {}
  }
  // how: 'next' 앞 말이 끝나고 1초 뒤에 (기본) · 'after' 앞 말을 끊지 않고 끝까지 들은 뒤 · 'now' 바로 (퀴즈 정답·오답)
  async function play(items, how = 'next') { // items: [[id, 대신 읽을 글], ...]
    if (how === 'after') { const my0 = seq; while (busy && my0 === seq) await wait(120); if (my0 !== seq) return; }
    stop(); const my = seq;
    if (how !== 'now') { const g = lastEnd + GAP - Date.now(); if (g > 0) await wait(g); if (my !== seq) return; }
    busy = true;
    for (const [k, [id, text]] of items.entries()) {
      if (k > 0) await wait(GAP); // 이어지는 말 사이에도 1초 쉰다
      if (my !== seq) return;
      try {
        const b = await load(id); if (my !== seq) return;
        const c = ctx(); if (c.state !== 'running') await c.resume();
        if (my !== seq) return; // 소리가 켜지길 기다리는 사이에 다른 말로 바뀌었으면 틀지 않는다
        await new Promise(res => { const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = res; src = s; s.start(); });
        if (my === seq) lastEnd = Date.now();
      } catch (e) { if (text && my === seq) { speak(text); break; } } // 대신 읽을 글이 없으면 다음 파일로
    }
    if (my === seq) busy = false;
  }
  return { play, stop, wait };
})();
const voice = (id, text, how) => Voice.play([[id, text]], how);
const pad2 = n => String(n).padStart(2, '0');
const hId = c => 'h' + pad2(CHARS.findIndex(x => x.c === c) + 1);
const sId = c => 's' + pad2(CHARS.findIndex(x => x.c === c) + 1);
const wId = w => 'w' + pad2(ALLWORDS.findIndex(x => x.w === w) + 1);
const greeted = new Set();
function toast(t) { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200); }

// ---------- 도장 그림 ----------
const PAW = {
  cat: '<ellipse cx="16" cy="21" rx="6.5" ry="5.5"/><circle cx="8.5" cy="13" r="3"/><circle cx="13.5" cy="8.5" r="3"/><circle cx="18.5" cy="8.5" r="3"/><circle cx="23.5" cy="13" r="3"/>',
  dog: '<path d="M16 15c5 0 9 5 8 9-1 3-4 2-8 2s-7 1-8-2c-1-4 3-9 8-9z"/><ellipse cx="7" cy="12" rx="3.2" ry="4"/><ellipse cx="12.5" cy="6.5" rx="3.2" ry="4"/><ellipse cx="19.5" cy="6.5" rx="3.2" ry="4"/><ellipse cx="25" cy="12" rx="3.2" ry="4"/>',
  bunny: '<ellipse cx="16" cy="20" rx="5.5" ry="8"/><ellipse cx="9.5" cy="9" rx="2.6" ry="3.6"/><ellipse cx="14" cy="5.5" rx="2.6" ry="3.6"/><ellipse cx="18.5" cy="5.5" rx="2.6" ry="3.6"/><ellipse cx="23" cy="9" rx="2.6" ry="3.6"/>',
};
const PAWCOL = { cat: '#d9822b', dog: '#8a5a33', bunny: '#e58aa0' };
const paw = (a, cls = 'paw') => `<svg class="${cls}" viewBox="0 0 32 32" fill="${PAWCOL[a]}">${PAW[a]}</svg>`;
const flower = (cls = 'fl') => `<svg class="${cls}" viewBox="-8 -8 16 16"><g fill="#f39ab4"><circle cy="-4" r="3.4"/><circle cx="3.8" cy="-1.2" r="3.4"/><circle cx="2.4" cy="3.3" r="3.4"/><circle cx="-2.4" cy="3.3" r="3.4"/><circle cx="-3.8" cy="-1.2" r="3.4"/></g><circle r="2.3" fill="#ffd95a"/></svg>`;
const dot = () => `<svg class="dot" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4.5" fill="#9cc58a"/></svg>`;
const star = (cls = 'star') => `<svg class="${cls}" viewBox="0 0 32 32"><path fill="#f2b630" stroke="#d99a1c" stroke-width="1.5" d="M16 3l3.8 8.2 9 1-6.7 6.1 1.9 8.8L16 22.6 8 27.1l1.9-8.8L3.2 12.2l9-1z"/></svg>`;

// ---------- 공통 ----------
const kid = () => Store.kid(KID);
const nm = a => esc(kid().names ? kid().names[a] : ANIMALS[a]);
function talk(a, pose, html, flip) { return `<div class="talk"><img class="pop ${flip ? 'flip' : ''}" src="${spr(a, pose)}" alt=""><div class="bubble">${html}</div></div>`; }
function dateLabel(t) { const d = Store.parse(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`; }
function flowers(k) { return Object.values(k.chars).filter(x => x.st >= 4).length; }
function render(html, cls = '') { $app.innerHTML = `<div class="scene ${cls}">${html}</div>`; window.scrollTo(0, 0); }
function on(sel, fn) { $app.querySelectorAll(sel).forEach(el => el.addEventListener('click', fn)); }

// ---------- 1. 누가 왔니? ----------
function home() {
  KID = null;
  const t = Store.today();
  const cards = Object.keys(KIDS).map(id => {
    const k = Store.kid(id), L = k.log[t] || {};
    const pic = k.onboarded ? `<div class="pic"><img class="hop" src="${spr(k.partner, 'wave')}" alt=""></div>` : `<div class="pic inv"><img src="assets/envelope.jpg" alt="숲에서 온 편지"></div>`;
    const st = !k.onboarded ? '숲에서 초대장이 왔어요!' : (L.s && L.s.length) ? '오늘 발자국 쾅! 찍었어요' : L.quiz ? '오늘 퀴즈 완료!' : '오늘 숲길이 기다려요';
    return `<button class="card kidcard" data-id="${id}">${pic}<h2>${KIDS[id].name}</h2><span class="today">${st}</span>${k.onboarded ? `<small>${Garden.active(k) ? `꽃밭 ${Garden.st(k).days}/10일` : `${k.done}/20 회차`} · 꽃 ${flowers(k)}/64</small>` : ''}</button>`;
  }).join('');
  render(`<h1>누가 숲에 왔니?</h1><div class="kids">${cards}</div><button class="parent" id="par">부모님</button>`, 'home');
  on('.kidcard', e => { KID = e.currentTarget.dataset.id; kid().onboarded ? dash() : invite(0); });
  on('#par', () => parent());
  voice('l_home');
}

// ---------- 2. 첫 수업 초대장 ----------
function invite(step, temp = {}) {
  const name = KIDS[KID].name, kk = KIDS[KID];
  const order = ['cat', 'dog', 'bunny'];
  if (step === 0) {
    render(`<h2 class="title">${name}에게 편지가 왔어요</h2>
      <button class="envelope" id="env" aria-label="편지 열기"><img src="assets/envelope.jpg" alt=""></button><p class="chip">봉투를 눌러 열어 보세요</p>`, 'invite');
    voice('l_letter');
    on('#env', () => invite(1, temp));
  } else if (step === 1) {
    render(`<img class="inviteimg pop" src="assets/invite.jpg" alt="고양이, 강아지, 토끼가 꽃덤불에서 초대장을 들고 있어요">
      <div class="card" style="padding:14px 22px;font-size:24px;max-width:760px">"${name}아, 우리 숲에 놀러 올래? 같이 한자 숲길을 걸어 보자!"</div>
      <button class="btn pink" id="go">좋아! 놀러 갈래</button>`, 'invite');
    voice(`l_invite_${KID}`, `${name}아, 우리 숲에 놀러 올래?`);
    on('#go', () => invite(2, temp));
  } else if (step >= 2 && step <= 4) {
    const a = order[step - 2];
    const sug = kk.names[a];
    render(`${talk(a, 'wave', `안녕, ${name}아! 나는 ${ANIMALS[a]}야.<br><b>나는 아직 이름이 없어. 지어 줄래?</b>`, a === 'bunny')}
      <div class="names">${sug.map(s => `<button class="btn ghost nm" data-n="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <div class="row"><input class="nameinput" id="own" maxlength="6" placeholder="직접 쓰기"><button class="btn" id="ok">이 이름으로!</button></div>
      <div class="dots">${order.map((x, i) => `<i class="${i <= step - 2 ? 'on' : ''}"></i>`).join('')}</div>`, 'invite soft');
    voice(`l_name_${a}`);
    const done = n => { n = (n || '').trim(); if (!n) { toast('이름을 골라 주세요'); return; } temp[a] = n.slice(0, 6); invite(step + 1, temp); };
    // 이름을 고르면 "좋은 이름이야!"를 끝까지 듣고 1초 쉰 뒤 다음 친구로 (그사이 다른 버튼은 잠근다)
    const pick = n => { $app.querySelectorAll('.nm,#ok,#own').forEach(b => b.disabled = true); $app.querySelector('.bubble').innerHTML = `<b>${esc(n)}</b>! 정말 좋은 이름이야!`; $app.querySelector('.talk img').src = spr(a, 'jump'); chime(true);
      Promise.all([voice(`l_name_ok_${a}`, null, 'now'), Voice.wait(1500)]).then(() => done(n)); };
    on('.nm', e => pick(e.currentTarget.dataset.n));
    on('#ok', () => { const n = $app.querySelector('#own').value.trim(); if (n) pick(n.slice(0, 6)); else done(n); });
  } else if (step === 5) {
    render(`<h2 class="title">누구랑 같이 숲길을 걸을까?</h2>
      <div class="partners">${order.map(a => `<button class="card partner" data-a="${a}"><img src="${spr(a, 'wave')}" alt="">${esc(temp[a])}<small style="font-size:15px;color:var(--soft)">${paw(a, 'x').replace('class="x"', 'style="width:26px;height:26px"')} 발자국 도장</small></button>`).join('')}</div>
      <p class="chip">고른 친구가 짝꿍이 되어 함께 걸어요. 다른 친구들도 계속 도와줘요!</p>`, 'invite');
    voice('l_partner');
    on('.partner', e => {
      const a = e.currentTarget.dataset.a; const k = kid();
      k.names = { cat: temp.cat, dog: temp.dog, bunny: temp.bunny }; k.partner = a; k.onboarded = true; Store.save();
      $app.querySelectorAll('.partner').forEach(b => b.classList.toggle('on', b === e.currentTarget)); chime(true);
      setTimeout(() => invite(6), 700);
    });
  } else {
    const p = kid().partner;
    render(`${talk(p, 'jump', `야호! 이제 우리는 짝꿍이야, ${name}아!<br>첫 번째 징검다리로 가 볼까?`, p === 'bunny')}
      <div class="row"><button class="btn pink" id="go">1회차 시작!</button><button class="btn ghost" id="dash">숲 구경하기</button></div>`, 'invite soft');
    voice(`l_partner_ok_${p}`);
    on('#go', () => lesson(0)); on('#dash', dash);
  }
}

// ---------- 3. 나의 숲 대시보드 ----------
let calMonth = null;
// 지도 그림의 길 위 좌표(%)
const PATH = [[2, 60], [8, 60.5], [14, 62], [20, 64], [26, 65.5], [32, 66], [37, 64.5], [41, 62], [45, 61], [49, 64], [53, 69], [57, 73], [62, 75], [67, 75], [72, 72], [77, 66], [82, 59], [86, 53], [90, 49], [93.5, 46]];
function stonePos(n) {
  const seg = []; let tot = 0;
  for (let i = 1; i < PATH.length; i++) { const l = Math.hypot(PATH[i][0] - PATH[i - 1][0], (PATH[i][1] - PATH[i - 1][1]) / 3); seg.push(l); tot += l; }
  const out = [];
  for (let k = 0; k < n; k++) {
    let d = tot * (0.02 + k * 0.92 / (n - 1)), i = 0;
    while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
    const f = d / seg[i]; out.push([PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * f, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * f]);
  }
  return out;
}
function quests(k, t) {
  if (Garden.active(k)) return Garden.quests(k, t);
  const L = k.log[t] || {}, n = k.done, s = SESSIONS[n], learned = Object.keys(k.chars).length;
  const studied = (L.s || []).length > 0;
  const q = [];
  q.push({ a: 'dog', title: '매일 퀴즈 7문제', sub: '출석 도장 받기', state: !learned ? 'lock' : L.quiz ? 'done' : 'todo', label: !learned ? '1회차 뒤 열림' : L.quiz ? `통과 ${L.quizScore || ''}` : '시작', go: 'daily' });
// 20회차를 다 마치면: 매일 퀴즈 + 단어 퀴즈(어휘 넓히기) + 쓰기 퀴즈(쓰기·획수)
if (n >= 20) {
  q.push({ a: 'cat', title: '단어 퀴즈 7문제', sub: '새 단어로 어휘 넓히기', state: L.wq ? 'done' : 'todo', label: L.wq ? `통과 ${L.wqScore || ''}` : '시작', go: 'words' });
  q.push({ a: 'bunny', title: '쓰기 퀴즈 7문제', sub: '직접 쓰고 획수 세기', state: L.wr ? 'done' : 'todo', label: L.wr ? `통과 ${L.wrScore || ''}` : '시작', go: 'write' });
  return q;
}
  if (n >= 20) q.push({ a: 'cat', title: '숲길 완주!', sub: '20회차를 모두 마쳤어요', state: 'done', label: '완주', go: null });
  else if (studied) q.push({ a: 'cat', title: `${(L.s || []).map(i => i + 1).join('·')}회차 숲길`, sub: '오늘 숲길 완료', state: 'done', label: '통과', go: null });
  else q.push({ a: 'cat', title: s.boss ? `${n + 1}회차 보스 퀘스트` : `${n + 1}회차 숲길`, sub: s.boss ? `${ZONES[s.z].n} 16글자 총정리` : `<span class="hz">${[...s.chars].join(' ')}</span>`, state: (L.s || []).length >= 2 ? 'lock' : 'todo', label: studied ? '한 번 더!' : '시작', go: 'lesson' });
  const last = studied ? SESSIONS[L.s[L.s.length - 1]] : null;
  if (last && last.boss) q.push({ a: 'bunny', title: '보스 별 도장', sub: '보스 퀘스트를 통과했어요', state: 'done', label: '별 도장', go: null });
  else q.push({ a: 'bunny', title: '미니테스트 5문제', sub: '4개 맞히면 꽃 도장', state: !studied ? 'lock' : L.mini ? 'done' : 'todo', label: !studied ? '숲길 뒤 열림' : L.mini ? '꽃 도장' : '시작', go: 'mini' });
  return q;
}
function dash() {
  const k = kid(), t = Store.today(), L = k.log[t] || {}, p = k.partner;
  const G = Garden.on(k) ? Garden.st(k) : null, gi = G ? Garden.no(G.days) : -1, gOn = Garden.active(k);
  if (G && G.seen <= gi) return Garden.arrive(gi); // 새 꽃밭에 도착하면 먼저 축하
  if (!calMonth || calMonth.kid !== KID) { const d = Store.parse(t); calMonth = { kid: KID, y: d.getFullYear(), m: d.getMonth() }; }
  const next = Math.min(k.done + 1, 20);
  const dday = Store.diffDays(t, EXAM_DATE);
  const right = `<span class="chip">${flower('x').replace('class="x"', 'style="width:24px;height:24px"')} 꽃 ${flowers(k)}/64</span>`;
  const Q = quests(k, t), nd = Q.filter(x => x.state === 'done').length;
  // 퀘스트 3개 완료 보상
  if (nd === 3 && !L.seeds && !gOn) { Store.day(KID, t).seeds = true; k.seeds = (k.seeds || 0) + 3; Store.save(); setTimeout(() => { toast('오늘 퀘스트 완료! 꽃씨 3개를 받았어요'); chime(true); voice(`l_quest_all_${p}`); }, 400); }
  // 달력
  const { y, m } = calMonth, first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  let cells = WD.map(w => `<div class="w">${w}</div>`).join('') + '<div class="d e"></div>'.repeat(first);
  let cntS = 0, cntM = 0, cntG = 0;
  for (let d = 1; d <= days; d++) {
    const ds = Store.ymd(new Date(y, m, d)), e = k.log[ds] || {};
    let inner = '';
    if (e.star) inner = star();
    else if (e.gd) inner = `<span class="gf">${Garden.flowerSvg('cosmos')}</span>`;
    else if (e.s && e.s.length) inner = paw(p);
    else if (e.quiz) inner = dot();
    if (e.mini) inner += flower();
    if (e.s && e.s.length) cntS++; if (e.mini) cntM++; cntG += e.gd || 0;
    if (k.exam && ds === EXAM_DATE) inner += '<span class="ex">시험</span>';
    const hol = ds.endsWith('12-25') || ds.endsWith('01-01');
    cells += `<div class="d ${ds === t ? 't' : ''} ${hol ? 'x' : ''}">${d}${inner}</div>`;
  }
  // 숲길
  const pos = stonePos(20);
  const stones = pos.map(([x, yy], i) => { const s = SESSIONS[i], z = ZONES[s.z];
    const inner = i < k.done ? (s.boss ? star('x').replace('class="x"', '') : paw(p, 'x').replace('class="x"', '')) : (i + 1);
    return `<div class="stone ${s.boss ? 'boss' : ''}" style="left:${x}%;top:${yy}%;background:${i < k.done ? '#fffaf0' : z.c}">${inner}</div>` + (i % 5 === 0 ? `<div class="flag" style="left:${x}%;top:${yy - 9}%">${z.n}</div>` : ''); }).join('');
  const wp = k.done < 20 ? pos[k.done] : [95, 42];
  const walker = `<div class="walker" style="left:${wp[0]}%;top:${wp[1] - 3}%"><img class="hop ${p === 'bunny' ? 'flip' : ''}" src="${spr(p, k.done < 20 ? 'wave' : 'jump')}" alt=""></div>`;
const goal = '꽃밭 도착';
// 획순 다시 보기: 오늘 배운 회차, 없으면 가장 최근에 배운 회차 (보스 회차는 건너뜀)
const today = (L.s || []).filter(i => !SESSIONS[i].boss);
let rv = today.length ? today[today.length - 1] : -1;
if (rv < 0) for (let i = k.done - 1; i >= 0; i--) if (!SESSIONS[i].boss) { rv = i; break; }
// 오늘 퀘스트를 다 하면 다음 회차를 미리 할 수 있다 (횟수 제한 없음)
const more = nd === 3 && gOn ? `<button class="btn pink more" id="moreg">🌱 ${G.days + 1}일째 미리 하기</button>` : nd === 3 && k.done < 20 ? `<button class="btn pink more" id="more">🌱 ${k.done + 1}회차${SESSIONS[k.done].boss ? ' 보스' : ''} 미리 하기</button>` : '';
const rvRow = rv < 0 ? '' : `<button class="review" id="rv"><span>✏️ 획순 다시 보기</span><span class="hzs">${[...SESSIONS[rv].chars].map(c => `<b>${c}</b>`).join('')}</span></button>`;

  render(`
    <div class="top">
      <span class="chip"><img src="${spr(p, 'wave')}" alt="">${esc(KIDS[KID].name)}이 숲</span>
      <span class="chip">${dateLabel(t)}</span>
      <span class="chip green">${(L.s || []).length && !G ? `오늘 ${L.s.map(i => i + 1).join('·')}회차 완료` : gOn ? `${GARDENS[gi].n} ${nd === 3 ? `${G.days}일째 완료` : `${G.days + 1}일째`}` : k.done >= 20 ? '꽃밭 여정 완주!' : `오늘은 ${next}회차`}</span>
      ${right}
      <span class="spacer"></span>
      ${Object.keys(k.chars).length ? `<button class="chip libbtn" id="lib">📖 배운 한자 ${Object.keys(k.chars).length}</button>` : ''}
      ${G ? '<button class="chip libbtn" id="gview">🌷 꽃밭 구경</button>' : ''}
      ${k.seeds && !gOn ? `<span class="chip">꽃씨 ${k.seeds}</span>` : ''}
      <button class="back" id="home" aria-label="다른 친구로 바꾸기" title="바꾸기">⇄</button>
    </div>
    <div class="main">
      <section class="card cal">
        <div class="hd"><button id="pm" aria-label="이전 달">‹</button><h2>${y !== Store.parse(t).getFullYear() ? y + '년 ' : ''}${m + 1}월 도장 달력</h2><button id="nm" aria-label="다음 달">›</button></div>
        <div class="sum">이번 달 ${G ? `꽃밭 테스트 ${cntG}일치 · ` : ''}숲길 ${cntS}번 · 미니테스트 꽃 ${cntM}개</div>
        <div class="g7">${cells}</div>
        <div class="legend">${G ? `<span>${Garden.flowerSvg('cosmos')} 꽃밭 테스트</span>` : ''}<span>${paw(p, 'l').replace('class="l"', '')} 숲길 완료</span><span>${flower('l').replace('class="l"', '')} 미니테스트 통과</span><span>${dot().replace('class="dot"', '')} 퀴즈만</span><span>${star('l').replace('class="l"', '')} 보스${G ? '·모의고사' : ''} 통과</span></div>
      </section>
      <section class="card quest">
        <h2>오늘의 ${gOn ? '테스트' : '퀘스트'} — ${gOn ? '셋 다 하면 꽃 세 송이가 피어요!' : k.done >= 20 ? '셋 다 하면 꽃씨 3개!' : `셋 다 하면 ${nm(p)}가 한 칸 앞으로!`}</h2>
        <div class="qs">${Q.map((q, i) => `<button class="qc ${q.state}" data-i="${i}" ${q.state === 'todo' ? '' : 'aria-disabled="true"'}><div class="im"><img class="${q.state === 'done' ? 'hop' : ''} ${q.a === 'bunny' ? 'flip' : ''}" src="${spr(q.a, q.state === 'done' ? 'jump' : q.state === 'todo' ? 'wave' : 'think')}" alt=""></div><b>${nm(q.a)}의 ${gOn ? '테스트' : '퀘스트'}</b><small>${q.title}<br>${q.sub}</small><span class="st">${q.label}</span></button>`).join('')}</div>
        <div class="qbar">오늘 ${gOn ? '테스트' : '퀘스트'} ${nd}/3<i><b style="width:${nd / 3 * 100}%"></b></i></div><div class="extra">${rvRow}${Exam.open(k) ? `<button class="btn pink more" id="mock">📝 모의고사 ${k.mockNow ? '이어 풀기' : `${Exam.list(k).length + 1}회`}</button>` : ''}${more}</div>
      </section>
    </div>
    ${G ? Garden.trail(k) : `<div class="trail">${stones}${walker}<div class="goal">${goal}</div></div>`}`, G ? `dash g${gi + 1}` : 'dash');
  on('#home', home);
  if (!greeted.has(KID + t)) { greeted.add(KID + t); voice(`${gOn ? 'l_g_dash' : 'l_dash'}_${p}`); }
  on('#rv', () => review(rv));
  on('#lib', library);
  on('#more', () => lesson(k.done));
  on('#moreg', () => { G.extra = true; Store.save(); dash(); });
  on('#mock', () => Exam.menu());
  on('#gview', () => Garden.view());
  on('#pm', () => { calMonth.m--; if (calMonth.m < 0) { calMonth.m = 11; calMonth.y--; } dash(); });
  on('#nm', () => { calMonth.m++; if (calMonth.m > 11) { calMonth.m = 0; calMonth.y++; } dash(); });
  on('.qc', e => { const q = Q[+e.currentTarget.dataset.i];
    if (q.state === 'lock') { toast(q.label); if (q.go !== 'lesson') voice(`l_locked_${p}`); return; } if (q.state !== 'todo') { toast('벌써 통과했어요!'); return; }
    if (q.go === 'daily') runQuiz('daily'); else if (q.go === 'lesson') lesson(k.done); else if (q.go === 'mini') runQuiz('mini'); else if (q.go) runQuiz(q.go); });
}

// ---------- 4. 오늘의 숲길 (학습 회차) ----------
function lesson(n) {
  const S = SESSIONS[n], chars = [...S.chars], name = KIDS[KID].name;
  if (S.boss) {
    render(`<div class="top"><button class="back" id="x">‹</button><span class="chip green">${n + 1}회차 · 보스 퀘스트</span></div>
      <div class="stage">${talk(kid().partner, 'prop', `${ZONES[S.z].n}의 마지막 징검다리야!<br><b>16글자 20문제</b>, 16개 이상 맞히면 별 도장과 함께 다음 숲이 열려!`, kid().partner === 'bunny')}</div>
      <div class="row"><button class="btn pink" id="go">보스 퀘스트 시작!</button></div>`, 'lesson soft');
    voice(`l_boss_${kid().partner}`);
    on('#x', dash); on('#go', () => runQuiz('boss', n));
    return;
  }
  const steps = [{ t: 'intro' }];
  chars.forEach(c => { steps.push({ t: 'meet', c }); steps.push({ t: 'write', c }); });
  steps.push({ t: 'words' });
  let i = 0;
  const show = () => {
    const st = steps[i], dots = `<div class="dots">${steps.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>`;
    const top = `<div class="top"><button class="back" id="x" aria-label="숲으로">‹</button><span class="chip green">${n + 1}회차 숲길</span><span class="spacer"></span>${dots}</div>`;
    const nav = `<div class="row">${i > 0 ? '<button class="btn ghost" id="prev">이전</button>' : ''}<button class="btn" id="next">${i === steps.length - 1 ? '숲길 완료!' : '다음'}</button></div>`;
    if (st.t === 'intro') {
      render(`${top}<div class="stage" style="flex-direction:column">${talk('cat', 'prop', `${name}아, 오늘 만날 한자 친구는 <b>${chars.length}글자</b>야!<br>${esc(S.tip)}`)}
        <div class="four">${chars.map(c => `<div class="card pop"><span class="hz">${c}</span><small>?</small></div>`).join('')}</div></div>${nav}`, 'lesson soft');
      Voice.play([['l_intro'], ['t' + pad2(n + 1), S.tip]]);
    } else if (st.t === 'meet') {
      const x = CH[st.c];
      render(`${top}<div class="stage">${talk('cat', 'prop', esc(x.s))}<div class="card hcard pop"><div class="big">${x.c}</div><div class="he">${x.h} ${x.e}</div>${careFor(x.c)}<button class="sound" id="say" aria-label="소리 듣기">♪</button></div></div>${nav}`, 'lesson soft');
      Voice.play([[hId(x.c), `${x.h} ${x.e}`], [sId(x.c)]]);
      on('#say', () => voice(hId(x.c), `${x.h} ${x.e}`));
    } else if (st.t === 'write') {
      const x = CH[st.c];
      render(`${top}<div class="stage">${talk('bunny', 'prop', `<b>${x.c}</b> (${x.h} ${x.e})<br>획 순서대로 따라 써 볼까? 먼저 순서를 보여 줄게!`, true)}
        <div style="display:flex;flex-direction:column;align-items:center;gap:10px"><div class="writebox" id="wb"></div><div class="row"><button class="btn ghost" id="again">순서 다시 보기</button><button class="btn pink" id="trace" hidden>✏️ 따라 쓰기</button></div></div></div>${nav}`, 'lesson soft');
      const tr = $app.querySelector('#trace');
      Writer.mount($app.querySelector('#wb'), x.c, msg => { const b = $app.querySelector('.bubble'); if (b) b.innerHTML = msg; }, show => { tr.hidden = !show; });
      voice('l_write');
      on('#again', () => Writer.replay());
      on('#trace', () => Writer.trace());
    } else if (st.t === 'words') {
      const sents = chars.map(c => CH[c]);
      render(`${top}<div class="stage" style="flex-direction:column;justify-content:flex-start;overflow:auto">${talk('dog', 'prop', '오늘 한자로 만든 <b>단어 카드</b>야! 눌러서 소리를 들어 봐.')}
        <div class="words">${S.words.map(w => `<div class="card"><span class="w">${w[0]}</span><span><span class="r">${w[1]}</span><br><span class="m">${esc(w[2])}</span></span><button class="sound" data-id="${wId(w[0])}" data-s="${esc(w[1])}" aria-label="소리">♪</button></div>`).join('')}
        ${TRAPS.filter(t => t.kind === 'read' && chars.includes(t.c)).map(trapCard).join('')}
        ${sents.map(x => `<div class="card sent">${x.q.replace(x.c, `<u class="hz">${x.c}</u>`)} <small style="color:var(--soft)">→ ${x.r}</small></div>`).join('')}</div></div>${nav}`, 'lesson soft');
      voice('l_words');
      on('.sound', e => voice(e.currentTarget.dataset.id, e.currentTarget.dataset.s));
    }
    on('#x', () => { Writer.stop(); dash(); });
    on('#prev', () => { Writer.stop(); i--; show(); });
    on('#next', () => { Writer.stop(); if (i < steps.length - 1) { i++; show(); } else finishLesson(n); });
  };
  show();
}
// 시험 조심: 잘 틀리는 읽기와 받침 (유치원 안내문)
const careFor = c => { const t = TRAPS.find(v => v.kind === 'spell' && v.c === c); return t ? `<div class="care">받침 조심! <b>${trapMark(t)}</b></div>` : ''; };
const trapCard = t => `<div class="card trapc"><span class="w">${t.w}</span><span><span class="r">${t.kind === 'spell' ? `${trapMark(t)} ${CH[t.c].e}` : t.a}</span><br><span class="m">${esc(t.why)}</span></span><button class="sound" data-id="${trapVoice(t)}" data-s="${esc(t.a)}" aria-label="소리">♪</button></div>`;
function trapPage() {
  const have = kid().chars, ts = TRAPS.filter(t => t.need.every(c => have[c]));
  const part = (name, kind) => { const v = ts.filter(t => t.kind === kind); return v.length ? `<h2>${name}</h2><div class="words">${v.map(trapCard).join('')}</div>` : ''; };
  render(`<div class="top"><button class="back" id="x" aria-label="뒤로">‹</button><span class="chip green">시험 조심 한자</span><span class="spacer"></span><button class="btn pink" id="go">문제 풀기</button></div>
    <div class="card trapl">${part('읽는 소리가 바뀌어요', 'read')}${part('받침을 잘 봐요', 'spell')}</div>`, 'lesson soft');
  on('.sound', e => voice(e.currentTarget.dataset.id, e.currentTarget.dataset.s, 'now'));
  on('#x', () => { Voice.stop(); library(); }); on('#go', () => runQuiz('trap'));
}
// 대시보드에서 들어오는 획순 다시 보기: 글자를 골라 순서를 보고, 원하면 따라 쓰기
// 약점 숲길: 틀렸던 한자를 최대 10자까지 획순으로 보고, 퀴즈로 확인한다
function weakPath() { const cs = (kid().weak || []).slice(0, 10); if (!cs.length) return dash(); review(-1, cs); }
function review(n, weak) {
  const chars = weak || [...SESSIONS[n].chars];
  const show = j => {
    const x = CH[chars[j]];
    render(`<div class="top"><button class="back" id="x" aria-label="숲으로">‹</button><span class="chip green">${weak ? `약점 숲길 ${j + 1}/${chars.length}` : `${n + 1}회차 한자 획순 다시 보기`}</span>${weak ? '<span class="spacer"></span><button class="btn pink" id="wq">퀴즈 풀기</button>' : ''}</div>
      <div class="stage">${talk('bunny', 'prop', `<b>${x.c}</b> (${x.h} ${x.e})<br>획 순서를 다시 보여 줄게!`, true)}
        <div style="display:flex;flex-direction:column;align-items:center;gap:10px"><div class="writebox" id="wb"></div><div class="row"><button class="btn ghost" id="again">순서 다시 보기</button><button class="btn pink" id="trace" hidden>✏️ 따라 쓰기</button></div></div></div>
      <div class="row picks">${chars.map((c, i) => `<button class="btn ${i === j ? '' : 'ghost'} pk" data-j="${i}"><span class="hz">${c}</span></button>`).join('')}</div>`, 'lesson soft');
    const tr = $app.querySelector('#trace');
    Writer.mount($app.querySelector('#wb'), x.c, msg => { const b = $app.querySelector('.bubble'); if (b) b.innerHTML = msg; }, v => { tr.hidden = !v; });
    voice(hId(x.c), `${x.h} ${x.e}`);
    on('#again', () => Writer.replay());
    on('#trace', () => Writer.trace());
    on('.pk', e => { Writer.stop(); show(+e.currentTarget.dataset.j); });
    on('#wq', () => { Writer.stop(); Voice.stop(); runQuiz('weak'); });
    on('#x', () => { Writer.stop(); Voice.stop(); weak ? Exam.menu() : dash(); });
  };
  show(0);
}
// 배운 한자 모음: 지금까지 배운 글자를 회차별로 모아 보고, 누르면 획순을 다시 본다
function library() {
  const k = kid(), have = new Set(Object.keys(k.chars));
  const groups = SESSIONS.map((S, i) => [i, [...S.chars].filter(c => !S.boss && have.has(c))]).filter(([, cs]) => cs.length);
  const all = groups.flatMap(([, cs]) => cs);
  render(`<div class="top"><button class="back" id="x" aria-label="숲으로">‹</button><span class="chip green">배운 한자 ${all.length}글자</span><span class="spacer"></span>${TRAPS.some(t => t.need.every(c => have.has(c))) ? '<button class="chip libbtn" id="trap">⚠️ 시험 조심 한자</button>' : ''}</div>
    <div class="lib">
      <div class="card list">${groups.map(([i, cs]) => `<div class="grp"><small>${i + 1}회차</small><div class="cs">${cs.map(c => `<button class="lc" data-c="${c}"><span class="hz">${c}</span><small>${CH[c].h} ${CH[c].e}</small></button>`).join('')}</div></div>`).join('')}</div>
      <div class="side">${talk('bunny', 'prop', '보고 싶은 한자를 눌러 봐!', true)}
        <div class="writebox" id="wb"></div>
        <div class="row"><button class="btn ghost" id="again">순서 다시 보기</button><button class="btn pink" id="trace" hidden>✏️ 따라 쓰기</button></div></div>
    </div>`, 'lesson soft');
  const tr = $app.querySelector('#trace'), wb = $app.querySelector('#wb');
  const pick = c => {
    const x = CH[c];
    $app.querySelectorAll('.lc').forEach(b => b.classList.toggle('on', b.dataset.c === c));
    $app.querySelector('.bubble').innerHTML = `<b>${x.c}</b> (${x.h} ${x.e})<br>획 순서를 보여 줄게!`;
    Writer.stop(); Writer.mount(wb, c, msg => { const b = $app.querySelector('.bubble'); if (b) b.innerHTML = msg; }, v => { tr.hidden = !v; });
    voice(hId(c), `${x.h} ${x.e}`);
  };
  on('.lc', e => pick(e.currentTarget.dataset.c));
  on('#trap', () => { Writer.stop(); Voice.stop(); trapPage(); });
  on('#again', () => Writer.replay());
  on('#trace', () => Writer.trace());
  on('#x', () => { Writer.stop(); Voice.stop(); dash(); });
  if (all.length) pick(all[all.length - 1]);
}
function finishLesson(n) {
  const k = kid(), t = Store.today(), L = Store.day(KID, t), S = SESSIONS[n];
  Store.learn(KID, [...S.chars]);
  if (k.done === n) k.done = n + 1;
  (L.s = L.s || []).push(n); delete L.mini; Store.save();
  const p = k.partner;
  render(`${paw(p, 'stamp')}<img class="hero hop ${p === 'bunny' ? 'flip' : ''}" src="${spr(p, 'jump')}" alt="">
    <h1 style="font-size:44px">${n + 1}회차 숲길 완료! 발자국 쾅!</h1>
    <div class="card" style="padding:12px 20px;font-size:22px">${nm(p)}가 한 칸 앞으로 갔어요. 이제 ${nm('bunny')}와 미니테스트 해 볼까?</div>
    <div class="row"><button class="btn pink" id="mini">미니테스트 하기</button><button class="btn ghost" id="dash">숲으로 가기</button></div>`, 'result soft');
  chime(true); voice(`l_lesson_done_${p}`, '숲길 완료!');
  on('#mini', () => runQuiz('mini')); on('#dash', dash);
}

// ---------- 획순 쓰기 (hanzi-writer, 없으면 자유 쓰기) ----------
const Writer = (() => {
  const SRC = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js';
  const DATA = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/';
  const MAP = { '靑': '青', '敎': '教', '內': '内' };
  let w = null, loading = null, cur = null;
  const lib = () => loading || (loading = new Promise((res, rej) => { if (window.HanziWriter) return res(); const s = document.createElement('script'); s.src = SRC; s.onload = res; s.onerror = rej; document.head.appendChild(s); }));
  const grid = '<svg class="grid" viewBox="0 0 100 100"><path d="M0 50H100M50 0V100M0 0L100 100M100 0L0 100" stroke="#ead9b8" stroke-width=".6" stroke-dasharray="2 2"/></svg>';
  function freeDraw(el, c, say) {
    el.innerHTML = grid + `<div class="ghost">${c}</div><canvas></canvas>`;
    const cv = el.querySelector('canvas'), r = el.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.height * 2;
    const x = cv.getContext('2d'); x.scale(2, 2); x.lineWidth = 12; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#e7708f';
    let dn = false;
    const P = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    cv.onpointerdown = e => { dn = true; x.beginPath(); x.moveTo(...P(e)); cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (dn) { x.lineTo(...P(e)); x.stroke(); } };
    cv.onpointerup = () => dn = false;
    say(`<b>${c}</b> 흐린 글자 위에 따라 써 봐!`); voice('l_write_go', null, 'after');
  }
  async function mount(el, c, say, ready = () => {}) {
    cur = { el, c, say, ready }; stop(); el.innerHTML = grid + '<div class="target"></div>';
    try {
      ready(false); await lib(); if (cur.el !== el) return;
      const size = el.clientWidth;
      w = HanziWriter.create(el.querySelector('.target'), c, {
        width: size, height: size, padding: size * .08, showOutline: true, strokeColor: '#4a3424', outlineColor: '#eadcc0', radicalColor: null,
        drawingColor: '#e7708f', highlightColor: '#7fb35b', drawingWidth: size * .06, showHintAfterMisses: 2, strokeAnimationSpeed: 1, delayBetweenStrokes: 300,
        charDataLoader: (ch, ok, bad) => fetch(DATA + encodeURIComponent(MAP[ch] || ch) + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(ok).catch(bad),
        onLoadCharDataError: () => freeDraw(el, c, say),
      });
      run();
    } catch (e) { freeDraw(el, c, say); }
  }
function run() {
  if (!w) return; const { say, c, ready } = cur, me = w;
  ready(false); w.hideCharacter(); w.cancelQuiz && w.cancelQuiz();
  // 순서를 다 보여 주면 글자를 그대로 둔 채 멈춘다. 다른 화면으로 넘어간 뒤면 무시
  w.animateCharacter({ onComplete: () => { if (w !== me) return;
    say(`순서 잘 봤지? 준비되면 <b>따라 쓰기</b>를 눌러 봐!`); voice('l_write_ready', null, 'after'); ready(true); } });
}
function trace() {
  if (!w) return; const { say, c, ready } = cur, me = w;
  ready(false); w.hideCharacter(); w.cancelQuiz && w.cancelQuiz();
  say(`이제 <b>${c}</b>를 직접 써 봐! 틀리면 반짝이는 곳을 따라가면 돼.`); voice('l_write_go', null, 'now');
  w.quiz({ onComplete: s => { if (w !== me) return; chime(true); const good = s.totalMistakes <= 2; say(good ? '와, 순서대로 정말 잘 썼어!' : '잘했어! 한 번 더 써 보면 더 멋질 거야.'); voice(good ? 'l_write_great' : 'l_write_good', null, 'now'); } });
}
  function stop() { try { w && w.cancelQuiz && w.cancelQuiz(); } catch (e) {} w = null; }
// 쓰기 퀴즈·획수 세기용: 글씨판만 만들어 돌려준다 (실패하면 null)
async function make(el, c, opt = {}) {
  try {
    await lib(); const size = el.clientWidth;
    el.innerHTML = grid + '<div class="target"></div>';
    return await new Promise(res => {
      const hw = HanziWriter.create(el.querySelector('.target'), c, Object.assign({
        width: size, height: size, padding: size * .08, showOutline: false, showCharacter: false, strokeColor: '#4a3424', outlineColor: '#eadcc0', radicalColor: null,
        drawingColor: '#e7708f', highlightColor: '#7fb35b', drawingWidth: size * .06, showHintAfterMisses: 2, strokeAnimationSpeed: 1, delayBetweenStrokes: 300,
        charDataLoader: (ch, ok, bad) => fetch(DATA + encodeURIComponent(MAP[ch] || ch) + '.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(ok).catch(bad),
        onLoadCharDataSuccess: () => res(hw), onLoadCharDataError: () => res(null),
      }, opt));
    });
  } catch (e) { return null; }
}
  // 획 모양만 받아 온다 (몇 번째 획 문제용). 못 받으면 null
  const strokes = c => fetch(DATA + encodeURIComponent(MAP[c] || c) + '.json').then(r => r.ok ? r.json() : null).then(j => j && j.strokes).catch(() => null);
  return { mount, make, strokes, trace, replay: () => { if (w) run(); else if (cur) mount(cur.el, cur.c, cur.say, cur.ready); }, stop };
})();

// ---------- 5. 퀴즈 ----------
function runQuiz(mode, n, ready) {
  // 단어 자료(more.js)가 빠진 채 열렸으면 먼저 불러온다
  if (typeof TRAPS === 'undefined') {
    const s = document.createElement('script'); s.src = 'js/more.js';
    s.onload = () => runQuiz(mode, n); s.onerror = () => toast('인터넷에 연결한 뒤 앱을 다시 열어 주세요');
    document.head.appendChild(s); return;
  }
  const k = kid(), t = Store.today();
  const part = Garden.PART[mode]; // 꽃밭 테스트 (gw 단어, gs 획순, gb 쓰기)
  if (part && !ready) { const id = KID; Promise.resolve(Garden.make(mode, id)).then(q => { if (KID === id) runQuiz(mode, n, q); }); return; }
  let Qs, helper, title, pass, dayDone = false;
  const sc = part ? `quiz soft g${Garden.no(Garden.st(k).days) + 1}` : 'quiz soft';
  if (part) { Qs = ready; helper = part[0]; title = `${Garden.st(k).days + 1}일째 ${part[1]}`; pass = 0; }
  else if (mode === 'daily') { Qs = Quiz.daily(KID); helper = 'dog'; title = '매일 퀴즈'; pass = 0; }
  else if (mode === 'mini') { const L = k.log[t] || {}; const s = SESSIONS[(L.s || [k.done - 1]).slice(-1)[0]]; Qs = Quiz.mini(KID, [...s.chars]); helper = 'bunny'; title = '미니테스트'; pass = 4; }
  else if (mode === 'words') { Qs = Quiz.words(KID); helper = 'cat'; title = '단어 퀴즈'; pass = 0; }
  else if (mode === 'weak') { Qs = Quiz.weak((k.weak || []).slice(0, 10)); helper = k.partner; title = '약점 숲길 퀴즈'; pass = 0; }
  else if (mode === 'trap') { Qs = Quiz.traps(KID, 9); helper = 'dog'; title = '시험 조심 문제'; pass = 0; }
  else if (mode === 'write') { Qs = Quiz.writing(KID); helper = 'bunny'; title = '쓰기 퀴즈'; pass = 0; }
  else { Qs = Quiz.boss(KID, [...SESSIONS[n].chars]); helper = k.partner; title = '보스 퀘스트'; pass = 16; }
  if (!Qs.length) { toast('먼저 1회차 숲길을 걸어요'); return dash(); }
  const res = [];
  let i = 0, tries = 0, tok = 0;
  const practice = mode === 'words' || mode === 'write' || mode === 'trap' || mode === 'weak' || !!part;
  // 시험 조심 문제는 맞히면 뒤로, 틀리면 앞으로 보내 다시 나오게 한다
  const trapLog = (q, ok) => { if (!q.trap) return; const m = k.trap || (k.trap = {}); m[q.trap] = ok ? Math.max(0, m[q.trap] || 0) + 1 : -1; };
  const show = () => {
    const q = Qs[i]; tries = 0; const me = ++tok;
    if (q.type === 'write') return showWrite(q, me);
    const prog = `<div class="prog">${Qs.map((_, j) => `<i class="${j < i ? (res[j] ? 'o' : 'x') : j === i ? 'c' : ''}"></i>`).join('')}</div>`;
    const body = (q.big ? `<div class="qbig ${[...q.big.replace(/<[^>]+>/g, '')].length > 2 ? 'long' : ''}">${q.bigHtml ? q.big : esc(q.big)}</div>` : '') + (q.sent ? `<div class="qsent">${q.sent}</div>` : '');
    render(`<div class="top"><button class="back" id="x" aria-label="그만하기">‹</button><span class="chip green">${title}</span>${prog}<span class="spacer"></span><span class="chip">${i + 1} / ${Qs.length}</span></div>
      <div class="qwrap"><div class="helper"><img id="hp" class="pop ${helper === 'bunny' ? 'flip' : ''}" src="${spr(helper, 'wave')}" alt=""><div class="say" id="say">${nm(helper)}: 천천히 골라 봐!</div></div>
      <div class="card qbox"><div class="ask">${esc(q.ask)}</div>${body}<div class="opts ${q.pics ? 'pics' : q.type === 'order' ? 'ords' : ''}" ${q.nth ? `style="--n:${q.choices.length}"` : ''}>${q.choices.map(c => `<button class="opt ${q.han ? 'hz' : ''} ${q.small ? 'sm' : ''} ${q.plain ? 'plain' : ''}" data-v="${esc(c)}">${q.pics ? q.pics[c] : esc(c)}</button>`).join('')}</div><div id="hint"></div></div></div>`, sc);
  on('#x', () => { if (confirmLeave()) { tok++; Voice.stop(); dash(); } });
  on('.opt', e => pickAns(e.currentTarget));
  const intro = part ? `l_${mode}_start` : mode === 'words' ? 'l_wq_start' : mode === 'write' ? 'l_wr_start' : `l_quiz_start_${helper}`;
  const askId = q.type === 'count' ? (part ? 'l_gs_count' : 'l_wr_count') : q.type === 'nth' ? 'l_nth' + q.nth : q.type === 'order' ? 'l_gs_order' : null;
  if (askId) Voice.play(i === 0 ? [[intro], [askId]] : [[askId]]);
  else if (i === 0) voice(intro);
};
const topBar = () => `<div class="top"><button class="back" id="x" aria-label="그만하기">‹</button><span class="chip green">${title}</span><div class="prog">${Qs.map((_, j) => `<i class="${j < i ? (res[j] ? 'o' : 'x') : j === i ? 'c' : ''}"></i>`).join('')}</div><span class="spacer"></span><span class="chip">${i + 1} / ${Qs.length}</span></div>`;
// 기억해서 쓰기: 테두리 없이 쓰고, 두 번 틀리면 반짝이는 힌트, '순서 알려 줘'를 누르면 같이 본다
const showWrite = async (q, me) => {
  const x = CH[q.c];
  render(`${topBar()}<div class="qwrap"><div class="helper"><img id="hp" class="pop flip" src="${spr(helper, 'wave')}" alt=""><div class="say" id="say">${nm(helper)}: 기억나는 대로 써 봐!</div></div>
    <div class="card qbox wq"><div class="ask">${esc(q.ask)}</div><div class="writebox" id="wb"></div>
    <div class="row"><button class="btn ghost" id="help">🙋 순서 알려 줘</button></div><div id="hint"></div></div></div>`, sc);
  on('#x', () => { if (confirmLeave()) { tok++; Voice.stop(); dash(); } });
  Voice.play(i === 0 ? [[part ? 'l_gb_start' : 'l_wr_start'], ['l_wr_write']] : [['l_wr_write']]);
  const hp = $app.querySelector('#hp'), say = t => { const b = $app.querySelector('#say'); if (b) b.textContent = `${nm(helper)}: ${t}`; };
  const w = await Writer.make($app.querySelector('#wb'), q.c);
  if (me !== tok) return;
  if (!w) { res[i] = true; toast('글씨판을 불러오지 못했어요. 다음 문제로 갈게요'); return setTimeout(next, 1200); }
  let helped = false, warned = -1;
  const go = () => w.quiz({
    onMistake: d => { if (me !== tok) return; if (d.mistakesOnStroke === 2 && warned !== d.strokeNum) { warned = d.strokeNum; hp.src = spr(helper, 'think'); say('괜찮아! 반짝이는 곳을 따라 써 봐.'); voice('l_wr_miss', null, 'now'); } },
    onCorrectStroke: () => { if (me === tok) hp.src = spr(helper, 'wave'); },
    onComplete: s => {
      if (me !== tok) return;
      const ok = !helped && s.totalMistakes <= 2; res[i] = ok; Store.answer(KID, q.c, ok, 'write');
      $app.querySelector('#help').hidden = true; chime(true);
      if (ok) { hp.src = spr(helper, 'jump'); say('와, 순서대로 정말 잘 썼어!'); voice('l_write_great', null, 'now'); setTimeout(() => { if (me === tok) next(); }, 2200); return; }
      // 틀린 게 많으면: 칭찬하고 순서를 한 번 더 천천히 보여 준 뒤 다음으로
      hp.src = spr(helper, 'comfort'); say('잘했어! 순서를 한 번 더 같이 볼까?'); voice('l_wr_review', null, 'now');
      setTimeout(() => { if (me !== tok) return; w.hideCharacter(); w.animateCharacter({ onComplete: () => { if (me !== tok) return;
        $app.querySelector('#hint').innerHTML = `<div class="hintbox"><b>${x.c}</b>(${x.h} ${x.e})은(는) ${STROKES[x.c]}획이에요. 다음에 또 써 보자!</div><div class="row" style="margin-top:10px"><button class="btn" id="nx">다음 문제</button></div>`; on('#nx', next); } }); }, 1600);
    },
  });
  on('#help', () => {
    helped = true; w.cancelQuiz(); hp.src = spr(helper, 'comfort'); say('같이 순서를 볼까? 잘 보고 다시 써 보자!'); voice('l_wr_help', null, 'now');
    $app.querySelector('#help').hidden = true; w.showOutline();
    w.hideCharacter(); w.animateCharacter({ onComplete: () => { if (me !== tok) return; w.hideCharacter(); say('이제 흐린 글자 위에 따라 써 봐!'); go(); } });
  });
  go();
};
// 획수를 틀리면: 글씨판에 한 획씩 그리며 같이 센다
const countDemo = async (q, me) => {
  const n = q.nth || STROKES[q.c], pre = part ? 'd' : 'n'; // 꽃밭에서는 강아지가 센다
  $app.querySelector('#hint').innerHTML = `<div class="cnt"><div class="writebox sm" id="cb"></div><div class="num" id="cn">같이 세어 보자!</div></div>`;
  const w = await Writer.make($app.querySelector('#cb'), q.c, { showOutline: true, strokeAnimationSpeed: 1.3, delayBetweenStrokes: 0 });
  const cn = $app.querySelector('#cn');
  if (!w || me !== tok) { if (cn) cn.textContent = q.nth ? `${ORD[n]} 획까지 세어 봐요.` : `${q.c}은(는) ${n}획이에요.`; return; }
  await Voice.wait(1600);
  for (let s = 0; s < n; s++) {
    if (me !== tok) return;
    cn.innerHTML = `<b>${s + 1}</b>획`; voice(pre + pad2(s + 1), `${COUNT_WORD[s + 1]} 획`, 'now');
    await new Promise(ok => w.animateStroke(s, { onComplete: ok }));
    await Voice.wait(450);
  }
  if (me === tok && q.nth) $app.querySelector('#cb').innerHTML = q.pics ? q.pics['s' + (n - 1)] : q.big; // 찾던 획만 분홍색으로
    if (me === tok) cn.innerHTML = q.nth ? `이게 <b>${ORD[n]}</b> 획!` : `${q.c}은(는) <b>${n}획</b>!`;
};
  const confirmLeave = () => { const b = $app.querySelector('#x'); if (b.dataset.sure) return true; b.dataset.sure = 1; toast('한 번 더 누르면 숲으로 돌아가요'); return false; };
  const pickAns = btn => {
    const q = Qs[i], v = btn.dataset.v, hp = $app.querySelector('#hp'), say = $app.querySelector('#say');
    if (v === q.ans) {
      btn.classList.add('ok'); res[i] = tries === 0; Store.answer(KID, q.c, tries === 0, q.type); trapLog(q, tries === 0);
      hp.src = spr(helper, 'jump'); say.textContent = tries === 0 ? '딩동댕! 맞았어!' : '맞았어! 잘 찾았어!'; chime(true);
      const rid = (tries === 0 ? ['l_right1', 'l_right2', 'l_right3'][Math.floor(Math.random() * 3)] : 'l_right_retry') + '_' + helper, me = tok;
      $app.querySelectorAll('.opt').forEach(b => b.style.pointerEvents = 'none');
      if (q.word) { $app.querySelector('#hint').innerHTML = `<div class="hintbox"><b class="hz">${q.word.w}</b> ${q.word.r} · ${esc(q.trap ? q.hint : q.word.m)}</div>`; Voice.play([[rid], [q.word.id, `${q.word.r}. ${q.word.m}`]], 'now').then(() => setTimeout(() => { if (me === tok) next(); }, 700)); }
      else { voice(rid, null, 'now'); setTimeout(() => { if (me === tok) next(); }, 1500); }
    } else {
      tries++; btn.classList.add('ng'); chime(false);
      if (tries === 1 && ['count', 'nth', 'order'].includes(q.type)) { hp.src = spr(helper, 'comfort'); say.textContent = `${nm(helper)}: 괜찮아! 한 획씩 같이 세어 볼까?`; voice(part ? 'l_gs_help' : 'l_wr_count_help', null, 'now');
        const me = tok; $app.querySelectorAll('.opt').forEach(b => b.style.pointerEvents = 'none');
        countDemo(q, me).then(() => { if (me !== tok) return; say.textContent = `${nm(helper)}: ${q.nth ? '이제 알겠지?' : '몇 획이었지?'} 다시 골라 봐!`; $app.querySelectorAll('.opt:not(.ng)').forEach(b => b.style.pointerEvents = ''); }); }
      else if (tries === 1) { hp.src = spr(helper, 'think'); say.textContent = '음… 다시 골라 볼까?'; voice('l_wrong1_' + helper, null, 'now'); $app.querySelector('#hint').innerHTML = `<div class="hintbox">힌트: ${esc(q.hint1 || q.hint)}</div>`; }
      else {
        res[i] = false; Store.answer(KID, q.c, false, q.type); trapLog(q, false);
        hp.src = spr(helper, 'comfort'); say.textContent = '괜찮아! 정답을 같이 보자.'; if (q.word) Voice.play([['l_wrong2_' + helper], [q.word.id, `${q.word.r}. ${q.word.m}`]], 'now'); else voice('l_wrong2_' + helper, null, 'now');
        $app.querySelectorAll('.opt').forEach(b => { b.style.pointerEvents = 'none'; if (b.dataset.v === q.ans) b.classList.add('ok'); });
        $app.querySelector('#hint').innerHTML = `<div class="hintbox">정답은 <b>${esc(q.ansText || q.ans)}</b> · ${esc(q.hint)}</div><div class="row" style="margin-top:10px"><button class="btn" id="nx">다음 문제</button></div>`;
        on('#nx', next);
      }
    }
  };
  const next = () => { tok++; i++; Store.save(); if (i < Qs.length) show(); else finish(); };
  const finish = () => {
    const score = res.filter(Boolean).length, L = Store.day(KID, t), ok = score >= pass;
    let stamp = '', msg = '';
    if (part) { dayDone = Garden.done(KID, mode, Qs, res); stamp = `<div class="stamp fs">${Garden.flowerSvg(mode === 'gw' ? 'cosmos' : mode === 'gs' ? 'sun' : 'daisy')}</div>`; msg = dayDone ? '오늘 테스트를 모두 끝냈어요! 꽃이 피려고 해요…' : '잘했어요! 남은 테스트도 해 볼까요?'; }
    else if (mode === 'words') { L.wq = true; L.wqScore = `${score}/${Qs.length}`; stamp = dot().replace('class="dot"', 'class="stamp"'); msg = '새 단어를 많이 알게 됐어요!'; }
    else if (mode === 'write') { L.wr = true; L.wrScore = `${score}/${Qs.length}`; stamp = dot().replace('class="dot"', 'class="stamp"'); msg = '오늘도 한자를 멋지게 썼어요!'; }
    else if (mode === 'weak') { const good = Qs.filter((_, j) => res[j]).map(q => q.c); k.weak = (k.weak || []).filter(c => !good.includes(c)); stamp = star('stamp'); msg = good.length ? `약점 한자 ${good.length}글자를 이겨 냈어요!` : '괜찮아요! 한 번 더 보면 알 수 있어요.'; }
    else if (mode === 'trap') { stamp = star('stamp'); msg = '헷갈리는 한자를 잘 연습했어요!'; }
    else if (mode === 'daily') { L.quiz = true; L.quizScore = `${score}/${Qs.length}`; stamp = dot().replace('class="dot"', 'class="stamp"'); msg = '출석 도장 쾅! 내일 또 만나!'; }
    else if (mode === 'mini') { L.miniTry = (L.miniTry || 0) + 1; if (ok) { L.mini = true; stamp = flower('stamp'); msg = '꽃 도장을 받았어요!'; } else msg = `${pass}개를 맞히면 꽃 도장! 틀린 한자를 다시 보고 도전해 볼까?`; }
    else { if (ok) { L.star = true; (L.s = L.s || []).push(n); if (k.done === n) k.done = n + 1; stamp = star('stamp'); msg = `${ZONES[SESSIONS[n].z].n} 통과! 별 도장과 함께 ${n < 19 ? '다음 숲이 열렸어요' : '숲길을 완주했어요'}!`; }
      else msg = `${pass}개 이상이면 통과! 조금만 더 연습하고 다시 도전하자.`; }
    Store.save();
    const wrong = Qs.filter((_, j) => !res[j]).map(q => q.c);
    const pose = ok || mode === 'daily' || practice ? 'jump' : 'comfort';
    render(`${stamp}<img class="hero ${ok ? 'hop' : ''} ${helper === 'bunny' ? 'flip' : ''}" src="${spr(helper, pose)}" alt="">
      <div class="score">${score} / ${Qs.length}</div>
      <div class="card" style="padding:12px 20px;font-size:22px">${msg}${wrong.length ? `<br><small style="color:var(--soft)">다시 볼 한자: <span class="hz" style="font-size:26px">${[...new Set(wrong)].join(' ')}</span></small>` : ''}</div>
      <div class="row">${!ok && mode !== 'daily' && !practice ? '<button class="btn pink" id="re">다시 도전</button>' : ''}<button class="btn ${dayDone ? 'pink' : ''}" id="dash">${dayDone ? '🌷 꽃 보러 가기' : part ? '꽃밭으로 가기' : '숲으로 가기'}</button></div>`, part ? `result ${sc.slice(5)}` : 'result soft');
    chime(ok || mode === 'daily' || practice);
    if (part) voice('l_right3_' + helper); else if (practice) voice(mode === 'words' ? 'l_wq_done' : mode === 'trap' ? 'l_right3_dog' : mode === 'weak' ? 'l_right3_' + helper : 'l_wr_done'); else voice(mode === 'daily' ? 'l_daily_done' : mode === 'mini' ? (ok ? 'l_mini_pass' : 'l_mini_fail') : (ok ? (n < 19 ? 'l_boss_pass' : 'l_boss_final') : 'l_boss_fail') + '_' + helper);
    on('#dash', dayDone ? Garden.bloom : () => dash()); on('#re', () => runQuiz(mode, n));
  };
  show();
}

// ---------- 6. 부모님 ----------
function parent(unlocked) {
  const S = Store.get();
  if (!unlocked) {
    let pin = '', first = !S.pin, confirm1 = null;
    const pad = () => {
      render(`<div class="ppanel card" style="max-width:420px;margin:auto;text-align:center">
        <h2>${first ? (confirm1 ? '한 번 더 눌러 주세요' : '부모님 비밀번호 4자리 정하기') : '부모님 비밀번호'}</h2>
        <div class="pindots">${[0, 1, 2, 3].map(j => `<i class="${j < pin.length ? 'on' : ''}"></i>`).join('')}</div>
        <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(v => v === '' ? '<span></span>' : `<button data-v="${v}">${v}</button>`).join('')}</div>
        <button class="btn ghost" id="cx">돌아가기</button></div>`, 'parentpage soft');
      on('.pinpad button', e => { const v = e.currentTarget.dataset.v; if (v === '⌫') pin = pin.slice(0, -1); else if (pin.length < 4) pin += v;
        if (pin.length === 4) {
          if (first && !confirm1) { confirm1 = pin; pin = ''; }
          else if (first) { if (pin === confirm1) { S.pin = pin; Store.save(); return parent(true); } toast('두 번이 달라요. 다시 정해 주세요'); confirm1 = null; pin = ''; }
          else if (pin === S.pin) return parent(true); else { toast('비밀번호가 달라요'); pin = ''; }
        }
        pad(); });
      on('#cx', home);
    };
    return pad();
  }
  let tab = parent.tab || 'harin';
  const draw = () => {
    parent.tab = tab;
    const k = Store.kid(tab), cs = k.chars, days = Object.values(k.log).filter(e => (e.s && e.s.length) || e.quiz).length;
    const types = Object.entries(Quiz.TYPE_NAME).map(([key, label]) => { const v = k.types[key] || [0, 0]; const p = v[1] ? Math.round(v[0] / v[1] * 100) : 0; return `<div><span>${label}</span><i><b style="width:${p}%"></b></i><span>${v[1] ? p + '%' : '-'}</span></div>`; }).join('');
    const weak = Object.entries(cs).filter(([, x]) => x.ng > 0).sort((a, b) => b[1].ng - a[1].ng).slice(0, 5);
    const garden = CHARS.map(x => `<span class="s${cs[x.c] ? cs[x.c].st : 0}" title="${x.h} ${x.e}">${x.c}</span>`).join('');
    render(`<div class="ppanel">
      <div class="top"><button class="back" id="cx">‹</button><h2>부모님 화면</h2><span class="spacer"></span><div class="tabs">${Object.keys(KIDS).map(id => `<button data-id="${id}" class="${id === tab ? 'on' : ''}">${KIDS[id].name}</button>`).join('')}</div></div>
      <div class="card" style="padding:16px 20px"><div class="stats">
        <div><b>${k.done}/20</b>회차 진도</div>${Garden.on(k) ? `<div><b>${Math.min(10, Garden.st(k).days)}/10일</b>꽃밭 테스트</div>` : ''}<div><b>${flowers(k)}/64</b>꽃 (완전히 익힘)</div><div><b>${Object.keys(cs).length}/64</b>배운 한자</div><div><b>${days}일</b>출석</div></div></div>
      <div class="card" style="padding:16px 20px"><h3 style="font-size:22px;margin-bottom:8px">64자 꽃밭 <small style="font-size:15px;color:var(--soft)">회색 아직 · 노랑 씨앗 · 초록 새싹 · 분홍 봉오리 · 진분홍 꽃</small></h3><div class="garden">${garden}</div></div>
      ${(k.mocks || []).length ? `<div class="card" style="padding:16px 20px"><h3 style="font-size:22px;margin-bottom:8px">모의고사 점수 <small style="font-size:15px;color:var(--soft)">목표 ${EXAM_GOAL}점</small></h3>${k.mocks.map((m, j) => { const low = EXAM_TYPES.filter(([y]) => m.by[y] && m.by[y][0] < m.by[y][1]).sort((a, b) => m.by[a[0]][0] / m.by[a[0]][1] - m.by[b[0]][0] / m.by[b[0]][1]).slice(0, 2); return `<p style="margin:4px 0"><b>${j + 1}회 ${m.score}점</b> · ${dateLabel(m.date)} · ${m.min}분${low.length ? ` · 약한 유형: ${low.map(y => `${y[2]} ${m.by[y[0]].join('/')}`).join(', ')}` : ''}</p>`; }).join('')}</div>` : ''}
      <div class="card bars" style="padding:16px 20px"><h3 style="font-size:22px;margin-bottom:6px">유형별 정답률 (처음 고른 답 기준)</h3>${types}
        <p style="margin:10px 0 0">자주 틀리는 한자: ${weak.length ? weak.map(([c, x]) => `<span class="hz" style="font-size:24px">${c}</span> ${x.ng}번`).join(' · ') : '아직 없어요'}</p></div>
      <div class="card" style="padding:16px 20px;display:grid;gap:14px">
        <h3 style="font-size:22px">설정</h3>
        <div class="field"><span>시험 모드 (D-day, 시험 꽃문)</span><button class="switch ${k.exam ? 'on' : ''}" id="exam" aria-label="시험 모드"></button></div>
        ${k.names ? `<div class="field">친구 이름 ${['cat', 'dog', 'bunny'].map(a => `<label>${ANIMALS[a]} <input type="text" maxlength="6" data-a="${a}" value="${esc(k.names[a])}"></label>`).join('')}<button class="btn ghost" id="savenm" style="min-height:44px;font-size:18px">이름 저장</button></div>
        <div class="field">짝꿍 ${['cat', 'dog', 'bunny'].map(a => `<button class="btn ${k.partner === a ? '' : 'ghost'} pt" data-a="${a}" style="min-height:44px;font-size:18px">${esc(k.names[a])}</button>`).join('')}</div>` : '<div class="field">아직 첫 수업(초대장)을 하지 않았어요.</div>'}
        <div class="field">다음 회차를 <select id="jump" style="font:inherit;padding:6px 10px;border-radius:10px">${SESSIONS.map((s, j) => `<option value="${j}" ${j === k.done ? 'selected' : ''}>${j + 1}회차 ${s.boss ? '(보스)' : s.chars}</option>`).join('')}</select><button class="btn ghost" id="setjump" style="min-height:44px;font-size:18px">로 정하기</button><small style="color:var(--soft)">유치원 진도에 맞출 때. 앞 회차 한자는 '배움'으로 표시돼요.</small></div>
        <div class="field"><button class="btn ghost" id="exp" style="min-height:48px;font-size:18px">기록 백업 파일 저장</button><label class="btn ghost" style="min-height:48px;font-size:18px">백업 불러오기<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
        <div class="field"><button class="btn ghost" id="pin" style="min-height:44px;font-size:18px">비밀번호 바꾸기</button><button class="btn ghost" id="reset" style="min-height:44px;font-size:18px;color:#b2463c">${KIDS[tab].name} 기록 처음부터</button></div>
      </div></div>`, 'parentpage soft');
    on('#cx', home);
    on('.tabs button', e => { tab = e.currentTarget.dataset.id; draw(); });
    on('#exam', () => { k.exam = !k.exam; Store.save(); draw(); });
    on('#savenm', () => { $app.querySelectorAll('input[data-a]').forEach(inp => { const v = inp.value.trim(); if (v) k.names[inp.dataset.a] = v.slice(0, 6); }); Store.save(); toast('이름을 저장했어요'); });
    on('.pt', e => { k.partner = e.currentTarget.dataset.a; Store.save(); draw(); });
    on('#setjump', () => { const j = +$app.querySelector('#jump').value; const prev = SESSIONS.slice(0, j).flatMap(s => s.boss ? [] : [...s.chars]); Store.learn(tab, prev); k.done = j; Store.save(); toast(`다음 회차를 ${j + 1}회차로 정했어요`); draw(); });
    on('#exp', () => { const b = new Blob([Store.exportData()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `한자숲-백업-${Store.today()}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); });
    $app.querySelector('#imp').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { Store.importData(await f.text()); toast('기록을 불러왔어요'); draw(); } catch (err) { toast('백업 파일을 읽지 못했어요'); } });
    on('#pin', () => { S.pin = null; Store.save(); parent(); });
    on('#reset', e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = '정말 지울까요? 한 번 더 누르기'; return; } Store.resetKid(tab); toast('처음부터 다시 시작해요'); draw(); });
  };
  draw();
}

// ---------- 시작 ----------
Object.assign(App, { render, dash, voice, chime, spr, kid, Voice, Writer, toast, weakPath, el: $app, id: () => KID });
Store.load();
Sprites.load(p => { const el = $app.querySelector('.loading p'); if (el) el.textContent = `숲 친구들이 오는 중… ${Math.round(p * 100)}%`; })
  .then(home)
  .catch(e => { console.error(e); $app.innerHTML = '<div class="loading"><p>그림을 불러오지 못했어요. 다시 열어 주세요.</p></div>'; });
if (window.speechSynthesis) speechSynthesis.getVoices();
}
