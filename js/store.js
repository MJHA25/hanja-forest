// 저장(아이패드 안 localStorage)과 날짜 도우미
const Store = (() => {
  const KEY = 'hanjaForest.v1';
  let S;
  function blankKid(id) {
    return { onboarded: false, names: null, partner: null, exam: KIDS[id].exam, done: 0, log: {}, chars: {}, types: {} };
  }
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || !S.kids) S = { pin: null, kids: {} };
    for (const id of Object.keys(KIDS)) if (!S.kids[id]) S.kids[id] = blankKid(id);
    if (S.both !== 2) { S.both = 2; S.kids.hajin.exam = false; save(); } // 하진이는 다음 해에 시험을 봐서 달력에 시험 표시를 하지 않는다 (한 번만)
    return S;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); } }

  // 날짜: 테스트용 ?date=2026-12-10 지원
  const override = new URLSearchParams(location.search).get('date');
  function today() {
    if (override) return override;
    const d = new Date(); return ymd(d);
  }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 864e5); }

  function day(kid, date) { const k = S.kids[kid]; return k.log[date] || (k.log[date] = {}); }

  // 간격 반복: 단계 1 씨앗, 2 새싹, 3 봉오리, 4 꽃
  const GAP = [0, 1, 3, 7, 14];
  function learn(kid, chars) {
    const k = S.kids[kid], t = today();
    for (const c of chars) if (!k.chars[c]) k.chars[c] = { st: 1, due: addDays(t, 1), ok: 0, ng: 0, at: t };
  }
  function answer(kid, c, correct, type) {
    const k = S.kids[kid], t = today(), x = k.chars[c];
    if (type) { const v = k.types[type] || (k.types[type] = [0, 0]); v[1]++; if (correct) v[0]++; }
    if (!x) return;
    x.last = t;
    if (correct) { x.ok++; if (x.st < 4 && t >= x.due) { x.st++; x.due = addDays(t, GAP[x.st]); } }
    else { x.ng++; x.st = Math.max(1, x.st - 1); x.due = addDays(t, 1); x.miss = t; }
  }
  function exportData() { return JSON.stringify(S); }
  function importData(txt) { const o = JSON.parse(txt); if (!o || !o.kids) throw new Error('형식이 달라요'); S = o; load(); save(); }
  function resetKid(id) { S.kids[id] = blankKid(id); save(); }

  return { load, save, get: () => S, kid: id => S.kids[id], today, addDays, diffDays, parse, ymd, day, learn, answer, exportData, importData, resetKid };
})();
