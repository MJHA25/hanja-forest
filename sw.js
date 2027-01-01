// 오프라인 저장: 앱 파일은 버전마다 한 묶음으로 저장하고, 목소리·획순·글꼴은 따로 저장해 버전이 바뀌어도 그대로 쓴다
const VERSION = 'hanja-forest-v24';
// 이미 있는 목소리를 다시 녹음해 바꾸면 이 번호를 올린다 (새 파일만 더할 때는 그대로)
const MEDIA = 'hanja-media-4';
// MEDIA 번호를 올릴 때 새로 받을 것만 적는다. 나머지는 옛 저장본을 옮겨 쓴다
const REDO = ['h01', 'h25', 'h26', 'h53', 't08', 't09', 't13', 'x14', 'x52', 'x53', 'x59', 'x64', 'x65', 'x66', 'x67'];
const APP = ['./', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/data.js', 'js/store.js', 'js/sprites.js', 'js/more.js', 'js/quiz.js', 'js/garden.js', 'js/exam.js', 'js/app.js',
  'assets/bg.jpg', 'assets/map.jpg', 'assets/invite.jpg', 'assets/envelope.jpg', 'assets/garden1.jpg', 'assets/garden2.jpg', 'assets/garden3.jpg', 'assets/garden4.jpg', 'assets/cat.png', 'assets/dog.png', 'assets/bunny.png',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const HW = 'https://cdn.jsdelivr.net/npm/hanzi-writer@3.5.0/dist/hanzi-writer.min.js';
const HWDATA = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/';
// 획순 데이터 이름 (한국 한자 → 데이터에 있는 글자)
const STROKE_MAP = { '靑': '青', '敎': '教', '內': '内', '黃': '黄' };
const ALL = '日月火水木金土口山川田力大小靑白上下中人一二少年三四五六七八九十出入內外手足耳目王子男女父母兄弟東西南北韓國民軍學校先生敎室門長';
// 미리 만든 목소리 파일 (없는 건 건너뛴다)
const VOICE = "h01 h02 h03 h04 h05 h06 h07 h08 h09 h10 h11 h12 h13 h14 h15 h16 h17 h18 h19 h20 h21 h22 h23 h24 h25 h26 h27 h28 h29 h30 h31 h32 h33 h34 h35 h36 h37 h38 h39 h40 h41 h42 h43 h44 h45 h46 h47 h48 h49 h50 h51 h52 h53 h54 h55 h56 h57 h58 h59 h60 h61 h62 h63 h64 s01 s02 s03 s04 s05 s06 s07 s08 s09 s10 s11 s12 s13 s14 s15 s16 s17 s18 s19 s20 s21 s22 s23 s24 s25 s26 s27 s28 s29 s30 s31 s32 s33 s34 s35 s36 s37 s38 s39 s40 s41 s42 s43 s44 s45 s46 s47 s48 s49 s50 s51 s52 s53 s54 s55 s56 s57 s58 s59 s60 s61 s62 s63 s64 w01 w02 w03 w04 w05 w06 w07 w08 w09 w10 w11 w12 w13 w14 w15 w16 w17 w18 w19 w20 w21 w22 w23 w24 w25 w26 w27 w28 w29 w30 w31 w32 w33 w34 w35 w36 w37 w38 w39 w40 w41 w42 w43 w44 t01 t02 t03 t04 t05 t06 t07 t08 t09 t10 t11 t12 t13 t14 t15 t16 t17 t18 t19 t20 l_home l_letter l_invite_harin l_invite_hajin l_name_cat l_name_dog l_name_bunny l_name_ok_cat l_name_ok_dog l_name_ok_bunny l_partner l_partner_ok_cat l_partner_ok_dog l_partner_ok_bunny l_dash_cat l_dash_dog l_dash_bunny l_quest_all_cat l_quest_all_dog l_quest_all_bunny l_intro l_write l_write_ready l_write_go l_write_great l_write_good l_words l_lesson_done_cat l_lesson_done_dog l_lesson_done_bunny l_boss_cat l_boss_dog l_boss_bunny l_quiz_start_cat l_quiz_start_dog l_quiz_start_bunny l_right1_cat l_right1_dog l_right1_bunny l_right2_cat l_right2_dog l_right2_bunny l_right3_cat l_right3_dog l_right3_bunny l_right_retry_cat l_right_retry_dog l_right_retry_bunny l_wrong1_cat l_wrong1_dog l_wrong1_bunny l_wrong2_cat l_wrong2_dog l_wrong2_bunny l_daily_done l_mini_pass l_mini_fail l_boss_pass_cat l_boss_pass_dog l_boss_pass_bunny l_boss_final_cat l_boss_final_dog l_boss_final_bunny l_boss_fail_cat l_boss_fail_dog l_boss_fail_bunny l_locked_cat l_locked_dog l_locked_bunny l_wq_start l_wq_done l_wr_start l_wr_write l_wr_count l_wr_count_help l_wr_miss l_wr_help l_wr_review l_wr_done n01 n02 n03 n04 n05 n06 n07 n08 n09 n10 n11 n12 n13 n14 n15 n16 n17 x01 x02 x03 x04 x05 x06 x07 x08 x09 x10 x11 x12 x13 x14 x15 x16 x17 x18 x19 x20 x21 x22 x23 x24 x25 x26 x27 x28 x29 x30 x31 x32 x33 x34 x35 x36 x37 x38 x39 x40 x41 x42 x43 x44 x45 x46 x47 x48 x49 x50 x51 x52 x53 x54 x55 x56 x57 x58 x59 x60 x61 x62 x63 x64 x65 x66 x67 x68 x69 x70 x71 x72 x73 x74 l_g_open_cat l_g4_cat l_g_day_cat l_g_dash_cat l_g_open_dog l_g4_dog l_g_day_dog l_g_dash_dog l_g_open_bunny l_g4_bunny l_g_day_bunny l_g_dash_bunny l_g1 l_g2 l_g3 l_gw_start l_gs_start l_gb_start l_nth2 l_nth3 l_nth4 l_nth5 l_gs_order l_gs_count l_gs_help d01 d02 d03 d04 d05 d06 d07 d08 d09 d10 d11 d12 d13 d14 d15 d16 d17 l_m_start_cat l_m_start_dog l_m_start_bunny l_m_5min_cat l_m_5min_dog l_m_5min_bunny l_m_blank_cat l_m_blank_dog l_m_blank_bunny l_m_great_cat l_m_great_dog l_m_great_bunny l_m_good_cat l_m_good_dog l_m_good_bunny".split(" ");

const EXTRA = () => [HW, ...VOICE.map(id => new URL(`voice/${id}.mp3`, self.location).href), ...[...ALL].map(ch => HWDATA + encodeURIComponent(STROKE_MAP[ch] || ch) + '.json')];
const isMedia = u => u.includes('/voice/') || u.includes('fonts.g') || u.includes('cdn.jsdelivr.net');

// 설치: 앱 파일만 한꺼번에 받는다. 하나라도 실패하면 옛 버전을 그대로 쓴다
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(APP.map(u => new Request(`${u}${u.includes('?') ? '&' : '?'}v=${VERSION}`, { cache: 'reload' })));
    // ?v= 를 붙여 받아 중간 서버의 옛 파일을 피하고, 원래 이름으로 저장한다
    for (const u of APP) { const k = `${u}?v=${VERSION}`; await c.put(u, await c.match(k)); await c.delete(k); }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// 목소리 등은 앱이 열릴 때마다 빠진 것만 이어서 받는다
let filling = null;
async function fill() {
  const m = await caches.open(MEDIA), olds = (await caches.keys()).filter(k => k !== VERSION && k !== MEDIA);
  for (const k of olds) {
    const o = await caches.open(k);
    if (k.startsWith('hanja-')) for (const r of await o.keys()) if (isMedia(r.url) && !REDO.some(id => r.url.endsWith(`/voice/${id}.mp3`)) && !(await m.match(r.url))) await m.put(r.url, await o.match(r));
    await caches.delete(k);
  }
  const have = new Set((await m.keys()).map(r => r.url)), todo = EXTRA().filter(u => !have.has(u));
  const work = async () => { for (let u; (u = todo.shift());) try { const r = await fetch(u, { mode: 'cors' }); if (r.ok) await m.put(u, r); } catch (err) {} };
  await Promise.all([work(), work(), work(), work(), work(), work()]);
}
self.addEventListener('message', e => {
  if (e.data === 'fill') e.waitUntil(filling = filling || fill().catch(() => {}).then(() => { filling = null; }));
});

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  e.respondWith((async () => {
    if (isMedia(req.url)) {
      const hit = await (await caches.open(MEDIA)).match(req.url) || await caches.match(req.url); if (hit) return hit;
      const r = await fetch(req);
      if (r.ok && r.status === 200) { const copy = r.clone(); e.waitUntil(caches.open(MEDIA).then(m => m.put(req.url, copy)).catch(() => {})); }
      return r;
    }
    // 앱 파일은 이 버전의 저장본만 쓴다 (옛 파일과 새 파일이 섞이지 않게)
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    try { return await fetch(req); }
    catch (err) { if (req.mode === 'navigate') return c.match('index.html'); throw err; }
  })());
});
