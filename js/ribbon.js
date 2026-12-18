// ============================================================
//  오간자 리본 — 봉투를 묶은 리본을 SVG로 그리고, 양쪽 끈을 당겨 푸는 애니메이션
//  원단: assets/deco/organza.webp (실사 원단 질감) · 가장자리: 하늘색 낚싯줄 테두리
//  좌표계: 봉투 크기 기준 viewBox 0 0 340 234 (overflow visible)
// ============================================================
window.Ribbon = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const W = 340, H = 234, C = [170, 117];
  const RW = 30; // 리본 폭

  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.append(e);
    return e;
  };
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const f1 = (n) => n.toFixed(1);

  // 중심선(points)을 따라 폭(width(s))만큼 띠를 만든다 → [채움 path, 한쪽 가장자리, 반대쪽 가장자리]
  const strip = (pts, width, notch = false) => {
    const L = [], R = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const w = width(i / (pts.length - 1)) / 2;
      L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
      R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    const line = (arr) => arr.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join("");
    let fill = line(L);
    if (notch) { // 리본 끝 V자 커팅
      const e = pts[pts.length - 1], p = pts[pts.length - 2];
      const d = Math.hypot(e[0] - p[0], e[1] - p[1]) || 1;
      const k = width(1) * 0.45;
      fill += `L${f1(e[0] - ((e[0] - p[0]) / d) * k)} ${f1(e[1] - ((e[1] - p[1]) / d) * k)}`;
    }
    fill += R.slice().reverse().map((p) => `L${f1(p[0])} ${f1(p[1])}`).join("") + "Z";
    return [fill, line(L), line(R)];
  };

  // 고리 날개: 매듭 쪽은 오므라지고 바깥 끝은 넓게 부푼 모양 (오간자 리본 특유의 볼륨)
  const lobe = (dir, a, b, tilt, wob, time) => {
    const pts = [];
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    for (let i = 0; i <= 32; i++) {
      const th = (i / 32) * Math.PI * 2;
      const u = (1 - Math.cos(th)) / 2;                 // 0=매듭, 1=끝
      const x = u * a;
      const y = (Math.sin(th) / 2) * b * (0.32 + 0.68 * Math.sin(Math.PI * Math.min(u * 0.92, 1) ** 0.8))
        + Math.sin(th * 5 + time * 2) * wob * u;        // 가장자리 잔물결
      pts.push([C[0] + dir * (x * ct - y * st), C[1] - 4 + x * st * -1 + y * ct]);
    }
    return pts;
  };
  const closed = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${f1(p[0])} ${f1(p[1])}`).join("") + "Z";
  // 날개 안쪽 주름선 (매듭에서 끝쪽으로 퍼짐)
  const folds = (dir, a, b, tilt, ks) => {
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const P = (x, y) => [C[0] + dir * (x * ct - y * st), C[1] - 4 - x * st + y * ct];
    return ks.map((k) => {
      const p0 = P(10, k * 4), p1 = P(a * 0.4, b * k * 0.55), p2 = P(a * 0.78, b * k * 1.05);
      return `M${f1(p0[0])} ${f1(p0[1])}Q${f1(p1[0])} ${f1(p1[1])} ${f1(p2[0])} ${f1(p2[1])}`;
    }).join("");
  };
  // 꼬리: 매듭에서 아래 바깥으로 흘러내리는 끈 (당길수록 길어지고 수평에 가까워짐)
  const tailPts = (dir, len, ang, wave, time) => {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const s = i / 16;
      const bx = Math.cos(ang) * len * s, by = Math.sin(ang) * len * s;
      const off = Math.sin(Math.PI * s) * wave + Math.sin(time * 6 + s * 7) * 2.5 * s;
      pts.push([C[0] + dir * (bx - Math.sin(ang) * off) + dir * 4, C[1] + 6 + by + Math.cos(ang) * off]);
    }
    return pts;
  };

  let svg, parts = {};

  const mount = (host) => {
    svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "ribbon-svg", "aria-hidden": "true" });
    const defs = el("defs", {}, svg);
    const pat = el("pattern", { id: "org", patternUnits: "userSpaceOnUse", width: 150, height: 150 }, defs);
    el("image", { href: "assets/deco/organza.webp", width: 150, height: 150 }, pat);
    // 매듭 쪽은 원단이 모여 짙고, 바깥으로 갈수록 투명
    const rg = el("radialGradient", { id: "gather", gradientUnits: "userSpaceOnUse", cx: C[0], cy: C[1], r: 125 }, defs);
    [[0, 0.5], [0.35, 0.22], [1, 0]].forEach(([o, a]) => el("stop", { offset: o, "stop-color": "#8fbfe6", "stop-opacity": a }, rg));
    const blur = el("filter", { id: "soft", x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
    el("feGaussianBlur", { stdDeviation: 1.2 }, blur);
    const sh = el("linearGradient", { id: "sheen", x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    [[0, 0], [0.45, 0.55], [0.55, 0.15], [1, 0.45]].forEach(([o, a]) => el("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a }, sh));
    // 낚싯줄 테두리처럼 살짝 구불거리는 가장자리
    // 직선(높이 0)에도 적용되도록 필터 영역을 좌표로 지정
    const ft = el("filter", { id: "hem", filterUnits: "userSpaceOnUse", x: -400, y: -400, width: 1140, height: 1040 }, defs);
    el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.35", numOctaves: 1, seed: 3, result: "n" }, ft);
    el("feDisplacementMap", { in: "SourceGraphic", in2: "n", scale: 1.1 }, ft);

    const side = (name) => {
      const g = el("g", { class: `rb-${name}` }, svg);
      const mk = () => {
        const grp = el("g", {}, g);
        return {
          base: el("path", { class: "org-base" }, grp),
          fill: el("path", { fill: "url(#org)" }, grp),
          shade: el("path", { fill: "url(#gather)" }, grp),
          sheen: el("path", { fill: "url(#sheen)", opacity: 0.3 }, grp),
          e1: el("path", { class: "hem", filter: "url(#hem)" }, grp),
          e2: el("path", { class: "hem", filter: "url(#hem)" }, grp),
        };
      };
      const mkLobe = () => {
        const grp = el("g", {}, g);
        return {
          grp,
          back: el("path", { class: "org-base back" }, grp),
          backTex: el("path", { fill: "url(#org)", opacity: 0.55 }, grp),
          base: el("path", { class: "org-base" }, grp),
          fill: el("path", { fill: "url(#org)" }, grp),
          shade: el("path", { fill: "url(#gather)" }, grp),
          sheen: el("path", { fill: "url(#sheen)", opacity: 0.35 }, grp),
          fold: el("path", { class: "fold", filter: "url(#soft)" }, grp),
          foldD: el("path", { class: "fold dark", filter: "url(#soft)" }, grp),
          hem: el("path", { class: "hem", filter: "url(#hem)" }, grp),
        };
      };
      return { g, band: mk(), tail: mk(), loop: mkLobe() };
    };
    parts.l = side("l");
    parts.r = side("r");
    const kg = el("g", { class: "rb-knot" }, svg);
    parts.knot = {
      g: kg,
      base: el("path", { class: "org-base dense" }, kg),
      a: el("path", { fill: "url(#org)" }, kg),
      b: el("path", { fill: "url(#gather)" }, kg),
      s: el("path", { fill: "url(#sheen)", opacity: 0.4 }, kg),
      fold: el("path", { class: "fold dark", filter: "url(#soft)" }, kg),
      e1: el("path", { class: "hem", filter: "url(#hem)" }, kg),
      e2: el("path", { class: "hem", filter: "url(#hem)" }, kg),
    };
    host.append(svg);
    draw(0, 0);
  };

  const set = (p, [fill, a, b]) => {
    for (const n of [p.base, p.fill, p.shade, p.sheen]) n.setAttribute("d", fill);
    p.e1.setAttribute("d", a); p.e2.setAttribute("d", b);
  };

  // t: 매듭 풀림 진행도(0~1), time: 펄럭임용 시간
  const draw = (t, time) => {
    const e = ease(t);
    for (const [dir, P] of [[-1, parts.l], [1, parts.r]]) {
      // 봉투를 두른 띠 (매듭 쪽 끝은 매듭 아래로 숨김)
      if (!P.bandDrawn) {
        const x0 = dir < 0 ? -4 : C[0] + 2, x1 = dir < 0 ? C[0] - 2 : W + 4;
        set(P.band, strip([[x0, C[1]], [x1, C[1]]], () => RW));
        P.bandDrawn = true;
      }
      // 고리: 당길수록 작아지며 매듭 속으로 빨려 들어감
      const k = Math.max(0, 1 - e * 1.08);
      const loopVisible = k > 0.03;
      const L = P.loop;
      L.grp.style.display = loopVisible ? "" : "none";
      if (loopVisible) {
        const a = 118 * k ** 0.9 + 6, b = 86 * k + 6, tilt = 0.2 * k;
        const front = closed(lobe(dir, a, b, tilt, 1.6 * k, time));
        const back = closed(lobe(dir, a * 0.93, b * 1.08, tilt + 0.12, 2 * k, time + 1));
        L.back.setAttribute("d", back); L.backTex.setAttribute("d", back);
        for (const n of [L.base, L.fill, L.shade, L.sheen, L.hem]) n.setAttribute("d", front);
        L.fold.setAttribute("d", folds(dir, a, b, tilt, [-0.3, 0.12]));
        L.foldD.setAttribute("d", folds(dir, a, b, tilt, [-0.08, 0.32]));
      }
      // 꼬리: 양쪽으로 당겨지며 길어지고 수평에 가까워짐
      const ang = (1 - e) * 1.05 + e * 0.12;
      set(P.tail, strip(tailPts(dir, 96 + e * 150, ang, 12 * (1 - e) + 4, time), (s) => RW * (1.15 + 0.35 * s), true));
    }
    // 매듭: 풀리면서 작아짐
    const ks = Math.max(0, 1 - e * 1.15);
    const K = parts.knot;
    K.g.style.display = ks > 0.05 ? "" : "none";
    // 가운데가 잘록하게 모인 매듭 (위·아래는 넓고 허리는 좁음)
    const kw = 28 * ks + 2, kh = 34 * ks + 2, waist = kw * 0.36;
    const x0 = C[0] - kw / 2, x1 = C[0] + kw / 2, y0 = C[1] - kh / 2, y1 = C[1] + kh / 2;
    const d = `M${f1(x0 + 2)} ${f1(y0)}Q${f1(C[0])} ${f1(y0 - 3)} ${f1(x1 - 2)} ${f1(y0)}`
      + `Q${f1(C[0] + waist)} ${f1(C[1])} ${f1(x1 - 1)} ${f1(y1)}`
      + `Q${f1(C[0])} ${f1(y1 + 3)} ${f1(x0 + 1)} ${f1(y1)}`
      + `Q${f1(C[0] - waist)} ${f1(C[1])} ${f1(x0 + 2)} ${f1(y0)}Z`;
    for (const n of [K.base, K.a, K.b, K.s]) n.setAttribute("d", d);
    K.fold.setAttribute("d", `M${f1(C[0] - 3)} ${f1(y0 + 3)}Q${f1(C[0] + 1)} ${f1(C[1])} ${f1(C[0] - 2)} ${f1(y1 - 3)}M${f1(C[0] + 5)} ${f1(y0 + 4)}Q${f1(C[0] + 7)} ${f1(C[1])} ${f1(C[0] + 4)} ${f1(y1 - 4)}`);
    K.e1.setAttribute("d", `M${f1(x0 + 2)} ${f1(y0)}Q${f1(C[0] - waist)} ${f1(C[1])} ${f1(x0 + 1)} ${f1(y1)}`);
    K.e2.setAttribute("d", `M${f1(x1 - 2)} ${f1(y0)}Q${f1(C[0] + waist)} ${f1(C[1])} ${f1(x1 - 1)} ${f1(y1)}`);
  };

  const anim = (ms, fn) => new Promise((res) => {
    let u = 0, last = null, time = 0;
    const step = (now) => {
      const dt = last === null ? 16 : Math.min(now - last, 34); // 한 프레임 최대 34ms만큼만 진행
      last = now; time += dt / 1000;
      u = Math.min(1, u + dt / ms);
      fn(u, time);
      u < 1 ? requestAnimationFrame(step) : res();
    };
    requestAnimationFrame(step);
  });

  // 1) 양쪽 끈을 당겨 매듭을 풂 → 2) 풀린 리본이 양옆으로 빠져나감
  const untie = async () => {
    svg.classList.add("moving");
    svg.querySelectorAll("[filter]").forEach((n) => n.removeAttribute("filter"));
    await anim(1300, (u, time) => draw(u, time));
    await anim(650, (u) => {
      const x = ease(u) * 300;
      parts.l.g.setAttribute("transform", `translate(${-x} 0)`);
      parts.r.g.setAttribute("transform", `translate(${x} 0)`);
      svg.style.opacity = String(1 - u);
    });
    svg.remove();
  };

  return { mount, untie };
})();
