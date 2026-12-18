# GitHub Pages로 배포하기 (무료)

배포하면 `https://<깃허브아이디>.github.io/<저장소이름>/` 주소가 생기고, 이 주소로 QR 코드를 만듭니다.

> ⚠️ 무료 GitHub Pages는 **공개(Public) 저장소**에서만 됩니다.
> 청첩장 자체가 원래 링크만 있으면 누구나 보는 페이지라 문제는 없지만,
> 원본 고화질 사진은 `.gitignore`로 제외해 두었습니다 (웹용 압축본만 올라감).
> 검색엔진 노출은 `index.html`의 `noindex` 설정으로 막아두었습니다.

## 1. 준비
1. [github.com](https://github.com) 가입 (아이디가 주소에 들어가니 짧고 깔끔하게)
2. [GitHub Desktop](https://desktop.github.com) 설치 후 로그인 — 명령어 없이 클릭만으로 올릴 수 있습니다.

## 2. 저장소 만들고 올리기
1. GitHub Desktop → **File → Add local repository** → `Desktop\mobile` 폴더 선택
   - "Git 저장소가 아닙니다" 안내가 나오면 **create a repository** 클릭
   - Name: 짧은 영문 (예: `wedding`) → 주소가 `.../wedding/` 이 됩니다
2. 왼쪽 변경 목록에 `assets/`, `css/`, `js/`, `index.html` 등이 보이고 **원본 사진(난지01.jpg 등)은 없는지** 확인
3. 아래 Summary에 `첫 배포` 입력 → **Commit to main**
4. 상단 **Publish repository** → ⚠️ **"Keep this code private" 체크 해제** → Publish

## 3. Pages 켜기
1. 브라우저에서 저장소 페이지 → **Settings → Pages**
2. Source: **Deploy from a branch** / Branch: **main**, 폴더 **/(root)** → **Save**
3. 1~2분 뒤 같은 화면 상단에 주소가 표시됩니다: `https://아이디.github.io/wedding/`

## 4. 배포 후 마무리
- `index.html`의 `og:url`, `og:image`를 절대주소로 교체 (카톡 미리보기 썸네일용)
  - `og:image` → `https://아이디.github.io/wedding/assets/cover.jpg`
- 수정 후 GitHub Desktop에서 **Commit → Push origin** 하면 1~2분 뒤 반영됩니다.
- 카카오톡은 미리보기를 캐시합니다. 썸네일이 안 바뀌면
  [카카오 공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에서 주소 입력 후 **캐시 초기화**.

## 5. QR 코드
주소가 확정되면 알려주세요. 하트 모양 등 시안에 맞춘 QR 이미지를 만들어 드립니다.
(종이 청첩장 인쇄 후에도 같은 주소로 계속 수정 가능합니다)
