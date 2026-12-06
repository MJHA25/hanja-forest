// 캐릭터 시트(흰 바탕, 포즈 5개)를 불러와 배경을 지우고 포즈별 이미지로 자른다.
// 포즈 순서: 0 인사, 1 소품(설명), 2 점프, 3 생각, 4 손 내밀기(위로)
const Sprites = (() => {
  const SHEETS = { cat: 'assets/cat.png', dog: 'assets/dog.png', bunny: 'assets/bunny.png' };
  const POSES = ['wave', 'prop', 'jump', 'think', 'comfort'];
  const out = {};

  function loadImg(src) {
    return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }

  function cutSheet(img) {
    const scale = Math.min(1, 1500 / img.width);
    const W = Math.round(img.width * scale), H = Math.round(img.height * scale);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0, W, H);
    const id = cx.getImageData(0, 0, W, H), d = id.data, N = W * H;

    // 1) 잉크(선·색이 있는 곳) 표시
    const ink = new Uint8Array(N);
    for (let p = 0, i = 0; p < N; p++, i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mn < 228 || mx - mn > 22) ink[p] = 1;
    }
    // 2) 잉크를 2px 부풀려 선의 작은 틈을 막는다
    const R = 2, wall = new Uint8Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!ink[y * W + x]) continue;
      for (let dy = -R; dy <= R; dy++) { const yy = y + dy; if (yy < 0 || yy >= H) continue;
        for (let dx = -R; dx <= R; dx++) { const xx = x + dx; if (xx < 0 || xx >= W) continue; wall[yy * W + xx] = 1; } }
    }
    // 3) 가장자리에서 흰 바탕을 채우기
    const bg = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
    const push = p => { if (!bg[p] && !wall[p]) { bg[p] = 1; q[qt++] = p; } };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (qh < qt) { const p = q[qh++], x = p % W;
      if (x > 0) push(p - 1); if (x < W - 1) push(p + 1); if (p >= W) push(p - W); if (p < N - W) push(p + W); }
    // 4) 부풀린 띠 안의 흰 테두리를 3px 더 지운다 (잉크가 아닌 곳만)
    for (let it = 0; it < R + 1; it++) {
      const add = [];
      for (let p = 0; p < N; p++) {
        if (bg[p] || ink[p]) continue; const x = p % W;
        if ((x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (p >= W && bg[p - W]) || (p < N - W && bg[p + W])) add.push(p);
      }
      add.forEach(p => bg[p] = 1);
    }
    // 5) 알파 적용 + 바깥쪽 가장자리 부드럽게
    for (let p = 0, i = 0; p < N; p++, i += 4) {
      if (bg[p]) { d[i + 3] = 0; continue; }
      const x = p % W;
      const edge = (x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (p >= W && bg[p - W]) || (p < N - W && bg[p + W]);
      if (edge) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; d[i + 3] = Math.max(60, Math.min(255, (255 - l) * 4)); }
    }
    cx.putImageData(id, 0, 0);

    // 6) 연결된 덩어리를 찾아 가장 큰 5개를 포즈로 삼는다
    const lab = new Int32Array(N); const comps = []; let L = 0;
    for (let p0 = 0; p0 < N; p0++) {
      if (lab[p0] || d[p0 * 4 + 3] <= 30) continue;
      L++; let h0 = 0, t0 = 0; q[t0++] = p0; lab[p0] = L;
      const c = { id: L, n: 0, x0: W, x1: 0, y0: H, y1: 0 };
      while (h0 < t0) { const p = q[h0++], x = p % W, y = (p - x) / W; c.n++;
        if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
        const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p >= W ? p - W : -1, p < N - W ? p + W : -1];
        for (const v of nb) if (v >= 0 && !lab[v] && d[v * 4 + 3] > 30) { lab[v] = L; q[t0++] = v; } }
      comps.push(c);
    }
    comps.sort((a, b) => b.n - a.n);
    const big = comps.slice(0, 5).sort((a, b) => a.x0 - b.x0);
    const owner = new Int32Array(L + 1).fill(-1);
    big.forEach((b, k) => owner[b.id] = k);
    // 작은 조각(수염, 연필 끝 등)은 가장 가까운 포즈에 붙인다
    comps.slice(5).forEach(c => {
      if (c.n < 12) return;
      const cx0 = (c.x0 + c.x1) / 2, cy0 = (c.y0 + c.y1) / 2; let best = -1, bd = 1e9;
      big.forEach((b, k) => { const dx = Math.max(b.x0 - cx0, 0, cx0 - b.x1), dy = Math.max(b.y0 - cy0, 0, cy0 - b.y1), dd = dx + dy; if (dd < bd) { bd = dd; best = k; } });
      if (bd < W * 0.03) { owner[c.id] = best; const b = big[best];
        b.x0 = Math.min(b.x0, c.x0); b.x1 = Math.max(b.x1, c.x1); b.y0 = Math.min(b.y0, c.y0); b.y1 = Math.max(b.y1, c.y1); }
    });
    return big.map((b, k) => {
      const pad = 4, x0 = Math.max(0, b.x0 - pad), y0 = Math.max(0, b.y0 - pad);
      const w = Math.min(W, b.x1 + pad + 1) - x0, h = Math.min(H, b.y1 + pad + 1) - y0;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const oc = c.getContext('2d'); const od = oc.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const p = (y + y0) * W + (x + x0); if (owner[lab[p]] !== k) continue;
        const si = p * 4, di = (y * w + x) * 4;
        od.data[di] = d[si]; od.data[di + 1] = d[si + 1]; od.data[di + 2] = d[si + 2]; od.data[di + 3] = d[si + 3];
      }
      oc.putImageData(od, 0, 0);
      return c.toDataURL('image/png');
    });
  }

  async function load(onProgress) {
    const names = Object.keys(SHEETS); let n = 0;
    for (const a of names) {
      const img = await loadImg(SHEETS[a]);
      await new Promise(r => setTimeout(r, 0));
      const urls = cutSheet(img);
      out[a] = {}; POSES.forEach((p, k) => out[a][p] = urls[k]);
      onProgress && onProgress(++n / names.length);
    }
    return out;
  }

  return { load, get: (a, pose) => (out[a] || {})[pose] || '', POSES };
})();
