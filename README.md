# Kwanghyun Lim 포트폴리오

빌드가 필요 없는 정적 웹사이트입니다. 폴더 그대로 올리면 동작합니다.

## 파일 구성
- `index.html` : 페이지 뼈대, About 문구, 메타 태그(제목·미리보기)
- `style.css`  : 스타일
- `data.js`    : 작품·전시·프로젝트 데이터 (새 작품은 여기에 추가)
- `app.js`     : 동작(줄 튕기기, 소리, 인트로, 스크롤 연동)
- `assets/`    : 이미지 (`og.jpg`는 공유 미리보기용)
- `favicon.svg`

## 올리는 방법 (무료)
- **Netlify** : app.netlify.com/drop 에 이 폴더를 통째로 끌어다 놓기
- **Cloudflare Pages** : Pages > Create > Upload assets 에 폴더 올리기
- **GitHub Pages** : 저장소에 파일을 올리고 Settings > Pages 에서 켜기
수정할 때는 파일을 고친 뒤 같은 방법으로 다시 올리면 됩니다.

## 새 작품 추가하기
1. 이미지를 `assets/` 에 넣습니다 (가로 1600px 이하 JPG 권장, 파일당 200KB 안팎).
2. `data.js` 에서 `work`, `ex`, `pj` 중 해당 배열의 항목 하나를 복사해 아래 값을 바꿉니다.
   - `id` (겹치지 않는 영문), `title`, `meta`, `ko`, `en`
   - 긴 구성 설명이 필요하면 `work` (없으면 줄 삭제)
   - `cover` (대표 이미지: `src`, `alt`), `caption` (한글, 영문 캡션)
   - `gallery` (추가 이미지 묶음: `cols` 1 또는 2, 이미지마다 `cap` 으로 캡션)
3. 배열 순서가 화면 순서입니다.

## 공개 전에 확인할 것
- `index.html` 의 `og:image` 를 `https://내도메인/assets/og.jpg` 처럼 전체 주소로 바꾸기 (카카오톡·인스타 미리보기)
- 작업 노트(줄을 네 번 세게 튕기면 나옴)의 날짜와 문구는 `index.html`의 `id="note"`에서 고칩니다.
