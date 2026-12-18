/**
 * @OnlyCurrentDoc  ← 권한을 '이 스프레드시트 하나'로 제한 (지우지 마세요)
 *
 * 모바일 청첩장 방명록 — Google Apps Script 웹앱
 * 저장소: 이 스크립트가 연결된 구글 스프레드시트의 '방명록' 시트
 *
 *  GET  ?action=list                         → { ok, entries:[{id,name,message,createdAt}] }
 *  POST {action:"add", name, password, message} → { ok }
 *  POST {action:"delete", id, password}         → { ok }
 *  POST {action:"rsvp", side, attend, name}      → { ok }   ('참석여부' 시트에 기록)
 *
 * 관리자 비밀번호(선택): 프로젝트 설정 > 스크립트 속성에 ADMIN_PASSWORD 추가 시
 * 그 비밀번호로 어떤 글이든 삭제 가능. (시트에서 행을 직접 지워도 됩니다)
 */
const SHEET_NAME = '방명록';
const HEADER = ['번호', '작성시각', '이름', '내용', '비밀번호(암호화)', '삭제(Y)'];
const MAX_LIST = 300;
const RSVP_SHEET = '참석여부';
const RSVP_HEADER = ['작성시각', '하객 구분', '참석 여부', '성함'];

function sheet_(name, header) {
  name = name || SHEET_NAME;
  header = header || HEADER;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(header);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function hash_(pw) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'wedding-gb:' + pw, Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

function clean_(s, max) {
  return String(s || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'list';
  if (action !== 'list') return json_({ ok: false, error: '알 수 없는 요청' });
  const rows = sheet_().getDataRange().getValues().slice(1);
  const entries = rows
    .filter((r) => r[0] && r[5] !== 'Y')
    .map((r) => ({ id: String(r[0]), createdAt: new Date(r[1]).toISOString(), name: String(r[2]), message: String(r[3]) }))
    .reverse()
    .slice(0, MAX_LIST);
  return json_({ ok: true, entries: entries });
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: '잘못된 요청' }); }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (body.action === 'add') return add_(body);
    if (body.action === 'delete') return remove_(body);
    if (body.action === 'rsvp') return rsvp_(body);
    return json_({ ok: false, error: '알 수 없는 요청' });
  } finally {
    lock.releaseLock();
  }
}

function add_(b) {
  const name = clean_(b.name, 12);
  const message = clean_(b.message, 200);
  const pw = String(b.password || '');
  if (!name || !message) return json_({ ok: false, error: '이름과 내용을 입력해 주세요' });
  if (pw.length < 4 || pw.length > 20) return json_({ ok: false, error: '비밀번호는 4~20자로 입력해 주세요' });

  // 같은 이름으로 10초 안에 연속 작성 방지
  const cache = CacheService.getScriptCache();
  if (cache.get('gb:' + name)) return json_({ ok: false, error: '잠시 후 다시 시도해 주세요' });
  cache.put('gb:' + name, '1', 10);

  const id = Utilities.getUuid().slice(0, 8);
  sheet_().appendRow([id, new Date(), name, message, hash_(pw), '']);
  return json_({ ok: true });
}

function remove_(b) {
  const sh = sheet_();
  const rows = sh.getDataRange().getValues();
  const admin = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) !== String(b.id) || rows[i][5] === 'Y') continue;
    const pw = String(b.password || '');
    if (rows[i][4] !== hash_(pw) && !(admin && pw === admin)) {
      return json_({ ok: false, error: '비밀번호가 일치하지 않아요' });
    }
    sh.getRange(i + 1, 6).setValue('Y'); // 행을 지우지 않고 삭제 표시만
    return json_({ ok: true });
  }
  return json_({ ok: false, error: '이미 삭제된 글이에요' });
}

function rsvp_(b) {
  const side = String(b.side || '');
  const attend = String(b.attend || '');
  const name = clean_(b.name, 20);
  if (['신랑측', '신부측'].indexOf(side) < 0) return json_({ ok: false, error: '하객 구분을 선택해 주세요' });
  if (['참석', '미참석'].indexOf(attend) < 0) return json_({ ok: false, error: '참석 여부를 선택해 주세요' });
  if (!name) return json_({ ok: false, error: '성함을 입력해 주세요' });

  // 같은 이름으로 10초 안에 연속 전달 방지 (버튼 연타 대비)
  const cache = CacheService.getScriptCache();
  if (cache.get('rsvp:' + name)) return json_({ ok: false, error: '이미 전달되었어요' });
  cache.put('rsvp:' + name, '1', 10);

  sheet_(RSVP_SHEET, RSVP_HEADER).appendRow([new Date(), side, attend, name]);
  return json_({ ok: true });
}
