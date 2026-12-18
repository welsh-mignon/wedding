(() => {
  "use strict";
  const W = window.WEDDING;
  const PHOTOS = window.PHOTOS || [];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => c != null && el.append(c));
    return el;
  };
  const pad2 = (n) => String(n).padStart(2, "0");
  const afterLoad = (fn) => {
    const run = () => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
    document.readyState === "complete" ? run() : addEventListener("load", run, { once: true });
  };

  // 항상 맨 위(표지)에서 시작 — 새로고침 시 브라우저의 스크롤 위치 복원 방지
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  // ── 날짜 ──────────────────────────────────────────────────
  // 예식 시각은 한국 시간 기준으로 해석 (해외 접속자도 카운트다운이 맞도록)
  const [, Y, Mo, D, HH, MM] = W.date.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/).map(Number);
  const weddingAt = new Date(`${W.date}:00+09:00`);
  const DOW = ["일", "월", "화", "수", "목", "금", "토"];
  const dow = new Date(Y, Mo - 1, D).getDay();
  const timeText = `${HH < 12 ? "오전" : "오후"} ${HH % 12 || 12}시${MM ? ` ${MM}분` : ""}`;
  const dateLong = `${Y}년 ${Mo}월 ${D}일 ${DOW[dow]}요일 ${timeText}`;

  // ── 텍스트 채우기 ─────────────────────────────────────────
  const fullName = (p) => p.lastName + p.firstName;
  const fields = {
    groomFirst: W.groom.firstName,
    brideFirst: W.bride.firstName,
    groomFull: fullName(W.groom),
    brideFull: fullName(W.bride),
    dateLong,
    dateDots: `${Y}. ${pad2(Mo)}. ${pad2(D)}`,
    venueLine: `${W.venue.name} ${W.venue.hall}`,
    venueName: W.venue.name,
    venueHall: W.venue.hall,
    venueAddr: W.venue.address,
  };
  $$("[data-f]").forEach((el) => (el.textContent = fields[el.dataset.f] ?? ""));

  // ── 토스트 · 복사 ─────────────────────────────────────────
  let toastTimer;
  const toast = (msg) => {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
  };
  const copy = async (text, msg = "복사되었어요") => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // 카카오톡 인앱브라우저 등 clipboard API가 막힌 환경 대비
      const ta = h("textarea", { readonly: true, style: "position:fixed;opacity:0" });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast(msg);
  };

  // ── 확대 방지 (iOS Safari는 user-scalable=no 를 무시하므로 별도 처리) ──
  ["gesturestart", "gesturechange"].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

  // ── 배경음악 ──────────────────────────────────────────────
  const audio = $("#bgm");
  const soundBtn = $("#soundBtn");
  const musicToast = $("#musicToast");
  audio.src = W.bgm;
  audio.volume = 0.6;
  let wantMusic = true; // 사용자가 끄지 않는 한 재생 상태 유지
  const syncBtn = () => soundBtn.setAttribute("aria-pressed", String(!audio.paused));
  audio.addEventListener("play", syncBtn);
  audio.addEventListener("pause", syncBtn);
  const playMusic = () => (wantMusic ? audio.play().catch(() => {}) : Promise.resolve());

  // 대비책: 봉투를 연 뒤에도 재생이 안 되면 첫 터치에 재생
  const unlockEvents = ["click", "touchend", "keydown"];
  const unlock = (e) => {
    if (soundBtn.contains(e.target)) return; // 버튼 자체 클릭은 토글이 처리
    unlockEvents.forEach((ev) => document.removeEventListener(ev, unlock, true));
    musicToast.classList.remove("show");
    playMusic();
  };
  const armUnlock = () => {
    if (!audio.paused || !wantMusic) return;
    musicToast.classList.add("show");
    setTimeout(() => musicToast.classList.remove("show"), 4000);
    unlockEvents.forEach((ev) => document.addEventListener(ev, unlock, true));
  };

  // 자동재생 시도 — 허용되는 브라우저(주로 PC)에서는 봉투 화면부터 음악이 흐름.
  // 모바일·인앱 브라우저는 정책상 막히므로 봉투를 터치하는 순간 재생된다.
  afterLoad(() => { if (!document.body.classList.contains("opened")) playMusic(); });

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    unlockEvents.forEach((ev) => document.removeEventListener(ev, unlock, true));
    musicToast.classList.remove("show");
    if (audio.paused) { wantMusic = true; audio.play().catch(() => {}); }
    else { wantMusic = false; audio.pause(); }
  });
  // 다른 앱/탭으로 나가면 멈추고, 돌아오면 이어서 재생
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) audio.pause();
    else if (wantMusic && audio.currentTime > 0) audio.play().catch(() => {});
  });

  // ── 첫 진입: 리본 풀기 → 봉투 열기 → 청첩장 ───────────────
  (() => {
    // 봉투 연출은 청첩장의 핵심 장면이라 OS '애니메이션 줄이기' 설정과 무관하게 재생
    const screen = $("#envScreen");
    const env = $("#env");
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));

    // 한글을 자모 입력 순서로 쪼갬: 초 → [ㅊ, 초], 합 → [ㅎ, 하, 합]
    const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
    const steps = (ch) => {
      const c = ch.charCodeAt(0) - 0xac00;
      if (c < 0 || c > 11171) return [ch];
      const jong = c % 28, base = ch.charCodeAt(0) - jong;
      return [CHO[Math.floor(c / 588)], String.fromCharCode(base), ...(jong ? [ch] : [])];
    };
    const typeText = async (target, text) => {
      const caret = h("span", { class: "caret" });
      let done = "";
      for (const ch of text) {
        for (const st of steps(ch)) {
          target.replaceChildren(done + st, caret);
          await wait(115);
        }
        done += ch;
        await wait(90);
      }
      target.replaceChildren(done, caret);
    };

    let opened = false;
    const open = async () => {
      if (opened) return;
      opened = true;
      playMusic(); // 터치(사용자 동작) 안에서 호출해야 모바일에서도 재생이 허용됨
      screen.classList.add("opening");
      env.classList.add("untie");
      await window.Ribbon.untie();     // 양쪽 끈을 당겨 매듭이 풀리고 리본이 빠짐
      env.classList.add("open");       // 여닫이 문이 양쪽으로 당겨 열림
      await wait(1100);
      await typeText($("#typing"), "초대합니다");
      await wait(900);
      window.scrollTo(0, 0);
      screen.classList.add("fade");
      document.body.classList.remove("locked");
      await wait(1000);
      screen.remove();
      document.body.classList.add("opened");
      window.scrollTo(0, 0);
      initGallery();
      lazyMap();
      if (audio.paused) armUnlock();
    };
    screen.addEventListener("click", open);
    screen.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  })();

  // ── 스크롤 등장 효과 ──────────────────────────────────────
  const io = new IntersectionObserver((ents) => ents.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  $$("[data-reveal]").forEach((el) => io.observe(el));

  // ── 표지 ──────────────────────────────────────────────────

  // ── 인사말 · 가족 ─────────────────────────────────────────
  $("#greeting").append(...W.greeting.flatMap((line, i) => (i ? [h("br"), line] : [line])));
  const parentName = (p) => (p.deceased ? "故 " : "") + p.name;
  const familyRow = (side) => {
    const p = W[side];
    return h("p", {},
      h("span", { class: "parents", text: `${parentName(p.father)} · ${parentName(p.mother)}` }),
      h("span", { class: "rel", text: `의 ${p.relation}` }),
      h("b", { text: fullName(p) }));
  };
  $("#family").append(familyRow("groom"), familyRow("bride"));

  // ── 달력 ──────────────────────────────────────────────────
  (() => {
    const first = new Date(Y, Mo - 1, 1).getDay();
    const days = new Date(Y, Mo, 0).getDate();
    const DOW_EN = ["S", "M", "T", "W", "T", "F", "S"];
    const MON = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const grid = h("div", { class: "cal-grid" },
      DOW_EN.map((d) => h("span", { class: "dow", text: d })),
      Array.from({ length: first }, () => h("span")),
      Array.from({ length: days }, (_, i) => {
        const d = i + 1, wd = (first + i) % 7;
        return h("span", { class: [d === D && "wed", wd === 0 && "sun"].filter(Boolean).join(" "), text: d });
      }));
    $("#calendar").append(h("p", { class: "cal-month" }, pad2(Mo), h("small", { text: MON[Mo - 1] })), grid);
  })();

  // ── D-DAY 카운트다운 ──────────────────────────────────────
  (() => {
    const dayDiff = () => {
      const kst = (t) => Math.floor((t + 9 * 3600e3) / 86400e3); // 한국 날짜 기준 일수
      return kst(weddingAt.getTime()) - kst(Date.now());
    };
    const render = () => {
      const ms = Math.max(0, weddingAt - Date.now());
      $("#cdD").textContent = Math.floor(ms / 86400e3);
      $("#cdH").textContent = pad2(Math.floor(ms / 3600e3) % 24);
      $("#cdM").textContent = pad2(Math.floor(ms / 60e3) % 60);
      $("#cdS").textContent = pad2(Math.floor(ms / 1e3) % 60);
      const dd = dayDiff();
      $("#ddayBadge").textContent = dd > 0 ? `D-${dd}` : dd === 0 ? "TODAY" : `결혼한 지 ${-dd}일째`;
    };
    render();
    setInterval(render, 1000);
  })();

  // ── 갤러리 (가로 슬라이드 · 확대 없음) ────────────────────
  // 31장 사진과 Swiper 라이브러리는 봉투 연출이 끝난 뒤에 불러온다 (첫 화면·애니메이션 가볍게)
  let swiperLib;
  const loadSwiper = () => swiperLib || (swiperLib = new Promise((res, rej) => {
    const sc = h("script", { src: "https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js" });
    sc.onload = res; sc.onerror = rej;
    document.head.append(sc);
  }));
  afterLoad(loadSwiper); // 미리 내려받기만
  const initGallery = async () => {
    const wrap = $("#galleryWrap");
    PHOTOS.forEach((p, i) => wrap.append(
      h("div", { class: `swiper-slide${p.landscape ? " land" : ""}` },
        h("img", { src: p.src, alt: `사진 ${i + 1}`, loading: i < 2 ? "eager" : "lazy", decoding: "async", draggable: "false", width: p.w, height: p.h }))));
    const count = $("#galleryCount");
    const update = (sw) => (count.textContent = `${sw.realIndex + 1} / ${PHOTOS.length}`);
    await loadSwiper();
    // eslint-disable-next-line no-undef
    new Swiper("#gallery", {
      loop: true,
      speed: 450,
      grabCursor: true,
      zoom: false,
      navigation: { prevEl: ".g-prev", nextEl: ".g-next" },
      pagination: { el: "#galleryBar", type: "progressbar" },
      on: { init: update, slideChange: update },
    });
  };

  // 지도(카카오 약도 iframe)는 스크롤이 가까워졌을 때 불러옴
  const lazyMap = () => {
    const f = $(".map-box iframe");
    const mio = new IntersectionObserver((ents) => {
      if (ents.some((e) => e.isIntersecting)) { f.src = f.dataset.src; mio.disconnect(); }
    }, { rootMargin: "800px 0px" });
    mio.observe(f);
  };

  // ── 오시는 길 ─────────────────────────────────────────────
  (() => {
    const v = W.venue;
    const q = encodeURIComponent(v.mapQuery || v.address);
    const qName = encodeURIComponent(v.name);
    $("#navNaver").href = `https://map.naver.com/p/search/${q}`;
    $("#navKakao").href = `https://map.kakao.com/link/search/${q}`;
    $("#navTmap").href = `tmap://search?name=${qName}`;
    $("#navTmap").addEventListener("click", () => {
      setTimeout(() => { if (!document.hidden) toast("티맵 앱이 설치되어 있어야 해요"); }, 1500);
    });
    if (v.tel) $("#venueTel").href = `tel:${v.tel}`; else $("#venueTel").remove();
    $("#copyAddr").addEventListener("click", () => copy(v.address, "주소가 복사되었어요"));
    const SVG = {
      car: '<svg viewBox="0 0 24 24"><path d="M4 16.5V13l1.6-4.2A2 2 0 0 1 7.5 7.5h9a2 2 0 0 1 1.9 1.3L20 13v3.5"/><path d="M3.5 16.5h17M4 13h16"/><circle cx="7.5" cy="16.5" r="1.7"/><circle cx="16.5" cy="16.5" r="1.7"/></svg>',
      bus: '<svg viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="15" rx="2.5"/><path d="M5 11h14M8 18.5v2M16 18.5v2M9 7h6"/><circle cx="8.5" cy="14.5" r=".8"/><circle cx="15.5" cy="14.5" r=".8"/></svg>',
      shuttle: '<svg viewBox="0 0 24 24"><path d="M3 16V8.5A2 2 0 0 1 5 6.5h10l4.5 4.5V16"/><path d="M3 16h17M3 11h16.5M9 6.5V11M14 6.5V11"/><circle cx="7" cy="16.5" r="1.7"/><circle cx="16" cy="16.5" r="1.7"/></svg>',
      subway: '<svg viewBox="0 0 24 24"><rect x="6" y="3.5" width="12" height="14" rx="3"/><path d="M6 11h12M9 20.5l1.5-3M15 20.5l-1.5-3"/><circle cx="9.5" cy="14" r=".8"/><circle cx="14.5" cy="14" r=".8"/></svg>',
      parking: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 16.5v-9h3a2.5 2.5 0 0 1 0 5h-3"/></svg>',
    };
    $("#guide").append(...v.guide.map((g) => {
      const ic = h("span", { class: "ic" });
      ic.innerHTML = SVG[g.icon] || SVG.car;
      return h("li", {},
        ic,
        h("div", {},
          h("h4", { text: g.title }),
          (g.lines || []).map((l) => h("p", { text: l })),
          (g.stops || []).map((s) => h("div", { class: "stop" }, h("p", { class: "place", text: `[${s.place}]` }), h("p", { text: s.info }))),
          g.note ? h("div", { class: "note" }, g.note.map((l) => h("p", { text: l }))) : null));
    }));
  })();

  // ── 계좌 ──────────────────────────────────────────────────
  (() => {
    const box = (key, title, cls) => {
      const rows = (W.accounts[key] || []).filter((a) => a.number);
      if (!rows.length) return null;
      const el = h("div", { class: `acc ${cls}` },
        h("button", { class: "acc-head", type: "button", "aria-expanded": "false", text: title }),
        h("div", { class: "acc-body" }, h("div", {}, rows.map((a) =>
          h("div", { class: "acc-row" },
            h("div", {},
              h("small", { text: `${a.role} · ${a.bank}` }),
              h("p", { class: "num", text: a.number }),
              h("small", { text: `예금주 ${a.holder}` })),
            h("div", { class: "btns" },
              h("button", { type: "button", text: "복사", onclick: () => copy(`${a.bank} ${a.number}`, "계좌번호가 복사되었어요") }),
              a.kakaopay ? h("a", { class: "pay", href: a.kakaopay, target: "_blank", rel: "noopener", text: "pay" }) : null))))));
      el.firstChild.addEventListener("click", () => {
        const open = el.classList.toggle("open");
        el.firstChild.setAttribute("aria-expanded", String(open));
      });
      return el;
    };
    $("#accounts").append(...[box("groom", "신랑측 계좌", "g"), box("bride", "신부측 계좌", "b")].filter(Boolean));
  })();

  // ── 모달 ──────────────────────────────────────────────────
  const openModal = (id) => { $(`#${id}`).hidden = false; document.body.classList.add("locked"); };
  const closeModal = (m) => { m.hidden = true; if (!$$(".modal").some((x) => !x.hidden)) document.body.classList.remove("locked"); };
  $$("[data-open]").forEach((b) => b.addEventListener("click", () => openModal(b.dataset.open)));
  $$(".modal").forEach((m) => {
    m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-close]")) closeModal(m); });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".modal:not([hidden])").forEach(closeModal); });

  // ── 방명록 ────────────────────────────────────────────────
  (() => {
    const EP = W.guestbookEndpoint;
    const LS = "gb-demo-v1";
    const local = {
      read: () => { try { return JSON.parse(localStorage.getItem(LS)) || []; } catch { return []; } },
      write: (v) => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch {} },
    };
    // Apps Script 웹앱: GET=목록, POST(text/plain JSON)=작성/삭제. text/plain 이라 CORS preflight 없음.
    const api = EP ? {
      list: () => fetch(`${EP}?action=list`).then((r) => r.json()),
      add: (d) => fetch(EP, { method: "POST", body: JSON.stringify({ action: "add", ...d }) }).then((r) => r.json()),
      remove: (id, password) => fetch(EP, { method: "POST", body: JSON.stringify({ action: "delete", id, password }) }).then((r) => r.json()),
    } : {
      // 엔드포인트가 비어 있을 때: 이 기기에만 저장 (배포 전 확인용)
      list: async () => ({ ok: true, entries: local.read() }),
      add: async (d) => {
        const all = local.read();
        all.unshift({ id: String(Date.now()), name: d.name, message: d.message, createdAt: new Date().toISOString(), _pw: d.password });
        local.write(all);
        return { ok: true };
      },
      remove: async (id, pw) => {
        const all = local.read();
        const t = all.find((e) => e.id === id);
        if (!t || t._pw !== pw) return { ok: false, error: "비밀번호가 일치하지 않아요" };
        local.write(all.filter((e) => e.id !== id));
        return { ok: true };
      },
    };

    const SHOW = 5; // 한 번에 보이는 글 수 — 넘치면 목록 안에서 세로 스크롤
    let entries = [];
    let deleting = null;
    const fmtDate = (iso) => {
      const d = new Date(iso);
      return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
    };
    const item = (e) => h("li", {},
      h("span", { class: "who", text: e.name }), h("time", { text: fmtDate(e.createdAt) }),
      h("p", { class: "msg", text: e.message }),
      h("button", { class: "del", type: "button", "aria-label": "삭제", text: "×", onclick: () => { deleting = e.id; $("#gbDelForm").reset(); openModal("gbDeleteModal"); } }));
    const render = () => {
      const list = $("#gbList");
      list.replaceChildren(...(entries.length ? entries.map(item)
        : [h("li", { class: "empty", text: "아직 작성된 글이 없어요. 첫 번째 축하를 남겨주세요." })]));
      list.scrollTop = 0;
      sizeList();
    };
    // 처음 5개 높이만큼만 보여주고 나머지는 목록 안에서 스크롤 (6번째 글 윗부분이 살짝 보이게)
    const sizeList = () => {
      const list = $("#gbList");
      list.style.maxHeight = "";
      const over = entries.length > SHOW;
      list.classList.toggle("scroll", over);
      if (over) {
        const top = list.getBoundingClientRect().top;
        list.style.maxHeight = `${list.children[SHOW].getBoundingClientRect().top - top + 28}px`;
      }
    };
    document.fonts?.ready.then(sizeList);
    addEventListener("resize", sizeList);
    const load = async () => {
      try {
        const r = await api.list();
        entries = r.ok ? r.entries : [];
      } catch { entries = []; }
      render();
    };

    $("#gbForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = ev.target;
      if (f.website.value) return; // 스팸봇 함정
      const btn = $("button[type=submit]", f);
      btn.disabled = true;
      try {
        const r = await api.add({ name: f.name.value.trim(), password: f.password.value, message: f.message.value.trim() });
        if (!r.ok) throw new Error(r.error);
        f.reset();
        closeModal($("#gbWriteModal"));
        toast("소중한 마음 감사합니다");
        await load();
      } catch (e) {
        toast(e.message || "잠시 후 다시 시도해 주세요");
      } finally { btn.disabled = false; }
    });

    $("#gbDelForm").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        const r = await api.remove(deleting, ev.target.password.value);
        if (!r.ok) throw new Error(r.error);
        closeModal($("#gbDeleteModal"));
        toast("삭제되었어요");
        await load();
      } catch (e) { toast(e.message || "잠시 후 다시 시도해 주세요"); }
    });

    afterLoad(load);
  })();

  // ── 참석 여부 (방명록과 같은 구글 시트의 '참석여부' 탭에 기록) ──
  (() => {
    const form = $("#rsvpForm");
    const done = $("#rsvpDone");
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (form.website.value) return; // 스팸봇 함정
      const side = form.side.value, attend = form.attend.value, name = form.name.value.trim();
      if (!side) return toast("하객 구분을 선택해 주세요");
      if (!attend) return toast("참석 여부를 선택해 주세요");
      if (!name) { form.name.focus(); return toast("성함을 입력해 주세요"); }
      const btn = $("button[type=submit]", form);
      btn.disabled = true;
      try {
        if (W.guestbookEndpoint) {
          const r = await fetch(W.guestbookEndpoint, { method: "POST", body: JSON.stringify({ action: "rsvp", side, attend, name }) }).then((x) => x.json());
          if (!r.ok) throw new Error(r.error);
        }
        form.reset();
        done.hidden = false;
        toast("참석 여부가 전달되었어요");
      } catch (e) {
        toast(e.message || "잠시 후 다시 시도해 주세요");
      } finally { btn.disabled = false; }
    });
  })();

  // ── 공유 ──────────────────────────────────────────────────
  $("#shareLink").addEventListener("click", () => copy(location.href.split("#")[0], "청첩장 주소가 복사되었어요"));
  if (W.kakaoJsKey) {
    const btn = $("#shareKakao");
    btn.hidden = false;
    const sdk = h("script", { src: "https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js", crossorigin: "anonymous" });
    sdk.onload = () => { if (!window.Kakao.isInitialized()) window.Kakao.init(W.kakaoJsKey); };
    document.head.append(sdk);
    btn.addEventListener("click", () => {
      const url = location.href.split("#")[0];
      window.Kakao?.Share.sendDefault({
        objectType: "feed",
        content: {
          title: `${fullName(W.groom)} ♥ ${fullName(W.bride)} 결혼합니다`,
          description: `${dateLong}\n${W.venue.name} ${W.venue.hall}`,
          imageUrl: new URL(W.coverImage, url).href,
          link: { mobileWebUrl: url, webUrl: url },
        },
        buttons: [{ title: "청첩장 보기", link: { mobileWebUrl: url, webUrl: url } }],
      });
    });
  }
})();
