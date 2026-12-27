# 심장내과 시술 환자 퇴원교육 챗봇

심장내과 시술(CAG/PCI/TAVI) 환자가 퇴원 후 자가간호 정보를 다시 확인할 수 있는 규칙 기반 챗봇입니다.
AI를 쓰지 않고, `content/content.json`에 적어 둔 내용만 채팅 형태로 보여줍니다.

## 폴더 구조

```
app.py                 Flask 앱 (로컬 개발용)
freeze.py              정적 HTML 빌드 (GitHub Pages 배포용)
content/content.json   ★ 챗봇 내용 (여기만 고치면 됨)
templates/index.html   화면 틀
static/css/style.css   디자인
static/js/chat.js      챗봇 동작 (버튼 메뉴, 키워드 검색, 이수율)
static/images/         안내 이미지 (선택)
.github/workflows/     GitHub Pages 자동 배포
```

## 로컬에서 실행

```bash
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python app.py                   # http://127.0.0.1:5000
```

`content.json`을 고친 뒤 브라우저를 새로고침하면 바로 반영됩니다.

## 내용 수정 방법 (`content/content.json`)

| 항목 | 설명 |
|---|---|
| `meta` | 제목, 병원명, 응급/병동 전화번호, 만족도 설문 링크(`survey_url`) |
| `welcome` | 첫 인사말 |
| `categories` | 대분류 (식이, 활동, 시술 부위 관리, 이상 증상, 약물, 외래관리) |
| `topics` | 세부 항목. `answer`에 안내 문구 입력 |

세부 항목 예시:

```json
{
  "id": "site-shower",
  "title": "샤워 및 목욕",
  "keywords": ["샤워", "목욕", "씻"],
  "answer": [
    "첫 문단입니다.",
    "- 목록 항목 1",
    "- 목록 항목 2"
  ],
  "image": "shower.png",
  "emergency": false
}
```

- `answer`: 한 줄이 한 문단입니다. `- `로 시작하면 목록으로 보입니다.
- `keywords`: 환자가 입력창에 이 단어를 쓰면 이 항목을 찾아줍니다.
- `image` (선택): `static/images/` 폴더에 넣은 파일 이름입니다.
- `emergency` (선택): `true`이면 답변 아래에 119/병동 전화 버튼이 나옵니다.
- `id`는 서로 겹치면 안 됩니다. 이수율 기록에 쓰이므로 배포 후에는 바꾸지 않는 게 좋습니다.

## GitHub Pages 배포

GitHub Pages는 정적 파일만 올릴 수 있어서 Flask 서버는 거기서 실행되지 않습니다.
그래서 `freeze.py`가 Flask 화면을 정적 HTML로 바꾸고, GitHub Actions가 자동으로 배포합니다.

1. GitHub에 저장소를 만들고 이 폴더를 `main` 브랜치에 push
2. 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 변경
3. 이후 `main`에 push할 때마다 자동 배포 (Actions 탭에서 진행 상황 확인)
4. 접속 주소: `https://<아이디>.github.io/<저장소명>/` → 이 주소로 QR코드를 만들어 환자에게 안내

배포 전에 결과물을 확인하려면 `python freeze.py`를 실행한 뒤 `build/index.html`을 브라우저로 열어보세요.

## 핵심지표 관련 참고

- **챗봇 교육 이수율**: 화면 상단 진행률이 "필수 6개 분류의 모든 항목을 확인했는지"를 보여줍니다.
  기록은 환자 휴대폰 브라우저(localStorage)에만 저장되고 병원으로 전송되지 않습니다.
- **만족도**: `meta.survey_url`에 구글폼 등의 링크를 넣으면, 필수 교육을 다 본 환자에게 설문 버튼이 나옵니다.
- **챗봇 이용률**: 서버가 없어서 접속자 수를 직접 집계하지 않습니다. 필요하면 설문에 "챗봇 접속 여부" 문항을 넣는 방법을 권장합니다.
