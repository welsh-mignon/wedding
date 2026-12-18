// ============================================================
//  청첩장 정보 — 이 파일만 고치면 화면 전체에 반영됩니다.
//  종이 청첩장 시안(청첩장_임시1·2.png)에서 읽어 넣은 값입니다.
//  ⚠️ TODO 표시 항목은 아직 임시 값이니 확인 후 교체하세요.
// ============================================================
window.WEDDING = {
  // ── 신랑 · 신부 ───────────────────────────────────────────
  groom: {
    lastName: "정", firstName: "상준",
    relation: "장남",
    father: { name: "정문영", deceased: false },   // deceased: true → 이름 앞에 故
    mother: { name: "함옥수", deceased: false },
  },
  bride: {
    lastName: "김", firstName: "지은",
    relation: "장녀",
    father: { name: "김대우", deceased: false },
    mother: { name: "김효정", deceased: false },
  },

  // ── 예식 일시 (24시간제, 한국 시간) ────────────────────────
  date: "2027-06-05T14:10",

  // ── 인사말 ────────────────────────────────────────────────
  greeting: [
    "오래도록 함께한 저희 두 사람,",
    "처음의 설렘이 변함없는 사람이 되어",
    "어느덧 10년이라는 시간이 흘렀습니다.",
    "이제 연인이 아닌 부부로,",
    "서로의 가장 가까운 사람이 되려 합니다.",
    "귀한 걸음 하시어 저희의 앞날을",
    "함께 축하해 주시면 진심으로 감사하겠습니다.",
  ],

  // ── 예식장 ────────────────────────────────────────────────
  venue: {
    name: "비렌티웨딩홀",
    hall: "본관 3층 베르테홀",
    address: "충남 천안시 서북구 천안대로 1198-30",
    mapQuery: "비렌티웨딩홀",                             // 내비 앱 검색어
    tel: "",                                               // TODO 예식장 전화(선택)
    // 오는 방법 — icon: subway | bus | car | parking | shuttle
    //   lines: 일반 안내 줄 / stops: [위치] + 안내(다음 줄) / note: 아래에 간격을 두고 표시
    guide: [
      { icon: "car", title: "자가용", lines: ["내비게이션 '비렌티웨딩홀' 검색", "주차 무료"] },
      { icon: "bus", title: "버스", stops: [
        { place: "천안역(이디야 맞은편)", info: "100, 110번" },
        { place: "천안고속버스터미널(맥도날드 앞)", info: "112, 140, 152, 147, 143, 151번" },
      ] },
      { icon: "shuttle", title: "셔틀버스", stops: [
        { place: "천안종합터미널", info: "올리브영 & 스타벅스 건물 앞 횡단보도" },
        { place: "두정역", info: "1번 출구 오른쪽 50m 지점 셔틀버스 승강장" },
      ], note: [
        "예식 1시간 전부터 30분 간격 운행",
        "천안종합버스터미널 → 두정역 → 비렌티웨딩홀",
      ] },
    ],
  },

  // ── 마음 전하실 곳 ────────────────────────────────────────
  accounts: {
    groom: [
      { role: "신랑", bank: "○○은행", number: "000-0000-0000-00", holder: "정상준", kakaopay: "" }, // TODO
      { role: "아버지", bank: "○○은행", number: "000-0000-0000-00", holder: "정문영", kakaopay: "" }, // TODO
      { role: "어머니", bank: "○○은행", number: "000-0000-0000-00", holder: "함옥수", kakaopay: "" }, // TODO
    ],
    bride: [
      { role: "신부", bank: "○○은행", number: "000-0000-0000-00", holder: "김지은", kakaopay: "" }, // TODO
      { role: "아버지", bank: "○○은행", number: "000-0000-0000-00", holder: "김대우", kakaopay: "" }, // TODO
      { role: "어머니", bank: "○○은행", number: "000-0000-0000-00", holder: "김효정", kakaopay: "" }, // TODO
    ],
  },

  // ── 사진 ──────────────────────────────────────────────────
  coverImage: "assets/cover.jpg",   // 난지_포스터.jpg (tools/optimize_photos.py 가 생성)

  // ── 배경음악 ──────────────────────────────────────────────
  bgm: "assets/audio/bgm.mp3",

  // ── 방명록 ────────────────────────────────────────────────
  // guestbook/README.md 대로 Apps Script 배포 후 웹앱 URL을 넣으세요.
  // 비워두면 이 기기에만 저장되는 임시 모드로 동작합니다.
  guestbookEndpoint: "https://script.google.com/macros/s/AKfycbwrAwiyJ7o6nTJn8JAK9Xly-VDzqpcP4889TIXxUtxkQjf-ob5HiB3gw9f9oQDIt_2e/exec",

  // ── 공유 ──────────────────────────────────────────────────
  kakaoJsKey: "",   // 카카오톡 공유 버튼을 쓰려면 카카오 개발자 JavaScript 키 입력
};
