# RELAY AX STUDIO · 올인원 업무 자동화 에이전트

자연어 한 줄로 **결정론적 업무 워크플로우**를 만들고, **승인 게이트**를 거쳐
Excel · Word · PowerPoint 문서와 Slack/메일 발송까지 이어 주는 웹 워크스페이스입니다.

- **라이브**: https://miracle2617.github.io/relay-ax-studio/
- **저장소**: https://github.com/miracle2617/relay-ax-studio
- 외부 CDN · 번들러 · 유료 라이브러리 **0건**. 정적 파일(HTML/CSS/JS)만으로 동작하며,
  Office 파일 생성기(OOXML)를 자체 구현해 브라우저 안에서 실제 `.xlsx` · `.docx` · `.pptx` 를 만듭니다.
- 한국어 우선 · 다크/라이트 테마 · 데스크톱(1440px)/모바일(390px) 반응형.

---

## 1. 무엇을 하는가

```
지시문 → ① Trigger → ② Extract → ③ AI → ④ Connector → ⑤ Approval Gate → ⑥ Document
```

| 단계 | 내용 |
| --- | --- |
| Trigger | "첨부한 매출 파일 집계해서 슬랙에 보고하고 PPT 만들어줘" 같은 한 줄 지시 |
| Extract | `.xlsx` `.csv` `.tsv` `.txt` `.md` `.json` 첨부를 **실제로 파싱** (엑셀은 ZIP 해제 후 시트 XML 직접 읽기, 헤더·행·숫자 열·날짜·수식 결과) |
| AI | 스마트 내장 엔진(키 불필요) 또는 Live AI(BYOK: OpenAI·Anthropic·호환 API) |
| Connector | Slack·Gmail·네이버메일·Outlook·Teams·Sheets·Notion·GitHub·카카오·정부24 + **커스텀 HTTP** |
| Approval Gate | 「먼저 묻기」일 때 실행이 멈추고 **승인 카드**(대상·본문·Payload)가 뜸 |
| Document | Excel(수식) · Word(보고서/회의록) · PowerPoint(16:9) + Markdown/HTML |

### 원클릭 업무 템플릿 8종
1. **주간 매출 집계** — 매출 파일 → 지표 계산 → Slack 공유 → Excel·PPT·Word
2. **회의록 정리** — 메모/녹취 → 참석·안건·결정·Action Item → Word·Slack
3. **수신함 분류·답장** — 메일 원문 → 5유형 분류·답장 초안 → 승인 후 발송
4. **REST API·웹 조회** — 어떤 엔드포인트든 GET → 표 정리 → Excel·Word
5. **견적 비교·발주** — 견적 3건 비교 → 팀장 승인 → 발주 메일 → 비교표·발주서
6. **재고 부족 점검** — 현재고/안전재고 → 발주량 계산 → Teams 알림 → 발주 후보표
7. **정부24 민원 준비** — 서류 체크리스트 → 제출 확인서 → 승인 후 브릿지 호출
8. **주간 업무 보고** — 업무 메모 → 진행/완료/이슈/다음 주 → Word·PPT·Slack

---

## 2. RelayAX 의 철학을 그대로 옮긴 부분

| RelayAX 원칙 | 이 앱에서 |
| --- | --- |
| **매니페스트가 BOM** (`relay.yaml`) | 워크플로우의 정본은 `relay.yaml`. 화면에서 고치면 YAML이, YAML을 고치면 노드가 함께 바뀜 |
| **Fail-loud** | YAML 오류는 줄 번호와 함께 표시하고 **적용하지 않음**. 모르는 키·중복 id·없는 type 은 경고/오류 |
| **선언은 상한, 실행은 허락** | 전역 권한 + **단계별 권한**(전역 따름/먼저 묻기/확인 없이) 토글, 승인 카드 3버튼 |
| **자격증명은 트리에 없다** | API 키·토큰은 `localStorage` vault 에만. 화면·로그·매니페스트·저장소 코드에 값이 없음 |
| **하는 일을 눈으로 확인** | 실행 로그(ledger)에 승인·거절·HTTP 상태·응답 시간이 그대로 남음 |
| **쓰던 툴 그대로** | 새 툴을 배우지 않고, 이미 쓰는 Slack·메일·Excel 로 결과가 나감 |

### `relay.yaml` 예시

```yaml
apiVersion: relay.ax/v1
package: weekly-sales-report
title: 매출 집계 · 보고 자동화
version: 0.1.0
owner: 박영준
permission: ask
policy:
  default_permission: ask
  require_approval_for:
    - mail.send
    - message.post
    - api.delete
    - document.submit
trigger:
  type: manual
  input: "첨부한 이번 주 매출 엑셀을 집계해서 슬랙 #영업-일일보고에 보고하고, 주간 보고 PPT와 Excel 파일을 만들어줘."
steps:
  - id: s1
    type: extract
    title: 매출 데이터 읽기
    source: attachment
    formats: [csv, tsv, xlsx, json]
  - id: s2
    type: ai
    title: 지표 계산 · 인사이트
    model: smart
    prompt: 매출 합계와 성장률, 상위 항목 비중을 계산하고 3문장 요약을 만든다.
  - id: s3
    type: connector
    title: 슬랙 채널 공유
    connector: slack
    action: chat.postMessage
    method: POST
    ask: inherit
    payload:
      channel: "#영업-일일보고"
      text: "{{prev.output}}"
  - id: s4
    type: document
    title: 주간 보고서 산출
    formats: [xlsx, pptx, docx]
outputs: [xlsx, pptx, docx]
```

---

## 3. 실행 엔진 두 가지

### ① 스마트 내장 엔진 (API 키 불필요 · 기본값)
- 첨부 파일을 파싱해 **합계·평균·최소·최대·건수·성장률·항목 비중**을 직접 계산합니다.
- 날짜 열이 있으면 월별 추이와 직전 구간 대비 증감률을 계산합니다.
- 회의록: 참석자·안건·결정 문장·담당자/기한이 붙은 Action Item 을 분리합니다.
- 메일: 문의·요청·계약·청구·공지·광고로 분류하고 유형별 답장 초안을 만듭니다.
- **없는 숫자는 만들지 않습니다.** 표 데이터가 없으면 "계산하지 않았습니다"라고 쓰고 구조만 만듭니다.

### ② Live AI (BYOK)
- OpenAI · Anthropic · OpenAI 호환 API 키를 브라우저에만 저장하고 실제 호출합니다.
- 호출 실패 시 **HTTP 상태·제공자 메시지·힌트**(401 키 오류 / 429 한도 / 404 모델명 / CORS)를 그대로 보여 주고,
  자동으로 스마트 엔진 결과로 이어서 진행합니다. 거짓 성공을 만들지 않습니다.

---

## 4. 커넥터 허브 (내장 12종 + 커스텀)

| 커넥터 | 인증 | 액션 | 브라우저 CORS |
| --- | --- | --- | --- |
| Gmail (REST v1) | Bearer | 수신함 조회 · 메일 발송 | 가능 |
| 네이버 메일 | API Key | IMAP/SMTP 브릿지 경유 발송·조회 | 게이트웨이 필요 |
| Google Sheets (v4) | Bearer | 행 추가 · 범위 조회 | 가능 |
| Google Drive (v3) | Bearer | 파일 업로드 | 가능 |
| Slack | Bearer | 채널 메시지 · Incoming Webhook | 가능 |
| Microsoft Teams | 없음 | Incoming Webhook | 가능 |
| Outlook / Microsoft 365 (Graph) | Bearer | 메일 발송 · 일정 생성 | 가능 |
| Notion | API Key | 페이지 생성 | **차단** → 프록시 필요 |
| GitHub (REST) | Bearer | 이슈 목록 · 이슈 생성 | 가능 |
| 카카오톡 | Bearer | 나에게 보내기 | **차단** → 브릿지 필요 |
| 정부24 | API Key | 제출 브릿지 웹훅 | 브릿지 필요 |
| 커스텀 API · 웹사이트 | None/Bearer/API Key/Basic | 직접 등록 | 사이트마다 다름 |

- **연결 테스트**는 실제 `fetch` 를 보내 HTTP 상태·응답 시간·응답 본문을 보여 줍니다.
- CORS 로 막히면 **"브라우저에서 차단됨(전송 안 됨)"** 으로 정직하게 표시하고, 프록시 URL(`{url}` 치환)을 설정할 수 있습니다.
- 자격증명이 없으면 **드라이런**으로 요청만 조립해 보여 주고 `전송 안 됨`으로 표시합니다.
- Body 템플릿 변수: `{{prev.output}}` `{{input}}` `{{prompt}}` `{{today}}` `{{channel}}` `{{to}}` `{{subject}}` `{{body}}` …
  JSON 문자열 안에 들어가는 값은 자동으로 이스케이프됩니다(줄바꿈·따옴표 안전).

---

## 5. 문서 산출물 (Zero-dependency OOXML)

| 형식 | 구현 |
| --- | --- |
| **Excel `.xlsx`** | 다중 시트(데이터·집계·항목별·월별·액션), `SUM`/`AVERAGE` **실수식**, 숫자 서식(`#,##0`), 헤더 스타일, 열 너비, 틀 고정 |
| **Word `.docx`** | 표지 밴드 · 문서 정보 · KPI 표 · 번호 섹션 · 네이티브 표 · Action Items · 서명란 · 머리글/바닥글(페이지 번호) |
| **PowerPoint `.pptx`** | 16:9(12192000×6858000), 표지·요약(KPI)·데이터 표·인사이트·실행계획·마무리, 네이티브 표(그림 아님) |
| **회의록** | 화면 미리보기 + DOCX + **Markdown** + **HTML** 내보내기 |

- 미리보기에서 **글자를 눌러 그대로 수정**하면 모델이 갱신되고, **다운로드 파일에 즉시 반영**됩니다.
- 모든 파일은 ZIP 무결성 + ISO/IEC 29500-4 XSD 스키마 검증을 통과합니다(아래 QA 참조).

---

## 6. 검증 (QA)

```bash
# 1) 브라우저 통합 검증 — 콘솔 오류 0, 승인 카드, YAML, XSS, 커넥터 실HTTP, 모바일
python3 tests/qa_ui.py

# 1-2) .xlsx 를 브라우저에서 실제로 읽는지 (왕복 포함)
python3 tests/qa_xlsx_read.py

# 2) 브라우저에서 실제 Office 파일 꺼내기 → tests/out/docs/
python3 tests/export_docs.py

# 3) ZIP 무결성 + ISO/IEC 29500-4 XSD + OPC 검증
python3 tests/qa_ooxml.py

# 4) 다른 리더(python-docx/pptx/openpyxl/mammoth)로 교차 열기
python3 tests/qa_open.py
```

결과 요약(2026-12-15 · 로컬 `127.0.0.1` 과 **라이브 GitHub Pages** 양쪽에서 동일 스크립트로 확인):

| 항목 | 결과 |
| --- | --- |
| 콘솔 오류 / 페이지 오류 / 요청 실패 | **0건** (의도적으로 유발한 401 응답 1건은 별도 기록) |
| 데스크톱 1440px / 모바일 390px 가로 스크롤 | **없음** (`scrollWidth == innerWidth`) |
| 승인 카드 | 허락 · 이 세션 동안 허락 · 거절 3버튼 동작 |
| `relay.yaml` 양방향 | 적용 반영 O, 잘못된 YAML 차단 O |
| XSS 주입 | `<img onerror>` 실행 안 됨, 텍스트로 이스케이프 |
| 커넥터 실HTTP | `GET https://api.github.com/rate_limit` → **HTTP 200** (로컬 109~157ms · 라이브 109ms) |
| Live AI 오류 표면화 | 가짜 키 → `HTTP 401 · Incorrect API key` + 힌트 |
| OOXML 스키마 | **25개 파일(8 템플릿 × 3 형식 + 편집본) · 위반 0건** |
| 문서 교차 열기 | python-docx/pptx/openpyxl/mammoth 전부 OK (Excel 수식 5개/시트 확인) |
| `.xlsx` 직접 읽기 | 5시트 20행 파싱 → 합계 26,080,000원 · 성장률 +18.4% 재계산 일치, 왕복 내보내기 정상 |

라이브 URL 검증 결과도 동일하게 **콘솔 오류 0건 · 가로 스크롤 없음(1440/390) · 산출물 생성/편집/다운로드 정상** 입니다.

![데스크톱 실행 완료](tests/out/03-desktop-done.png)

![승인 카드](tests/out/02-desktop-approval.png)

![모바일](tests/out/16-mobile-flow.png)

스크린샷: `tests/out/*.png` (데스크톱 15장 · 모바일 4장)
실물 샘플 문서: `tests/out/docs/` — 예) [sales.xlsx](tests/out/docs/sales.xlsx) · [sales.docx](tests/out/docs/sales.docx) · [sales.pptx](tests/out/docs/sales.pptx)

---

## 7. 로컬 실행

```bash
cd relay-ax-studio
python3 -m http.server 8000
# http://localhost:8000
```

빌드 단계가 없습니다. 파일을 그대로 열어도 되지만, `fetch`/모듈 동작을 위해 HTTP 서버 사용을 권장합니다.

## 8. 보안 · 개인정보

- **CSP 메타 태그**: `script-src 'self'` (인라인 스크립트·eval 없음), `object-src 'none'`, `base-uri 'none'`.
- 모든 동적 텍스트는 `escapeHtml`/`escXml` 을 통과합니다(화면·문서·YAML·로그 전부).
- 자격증명은 `localStorage` 의 vault 키에만 저장되고, 화면에는 `sk-••••4f2a` 형태로 마스킹됩니다.
  저장소 코드·매니페스트·로그에는 어떤 키도 들어가지 않습니다.
- 외부로 나가는 호출은 (a) 사용자가 승인한 커넥터 실행, (b) 사용자가 직접 누른 연결 테스트, (c) Live AI 호출뿐입니다.

## 9. 알려진 한계

- **브라우저 CORS**: Notion·카카오 등은 브라우저에서 직접 호출이 막힙니다. 프록시 URL 또는 서버 브릿지가 필요하며, 앱은 이를 '차단됨'으로 표시합니다.
- **네이버 메일·정부24**: IMAP/SMTP·공식 API 가 없어 게이트웨이(브릿지) 주소가 필요합니다.
- **Gmail/Graph 발송**: OAuth 액세스 토큰이 필요합니다(브라우저 저장). 토큰 발급 흐름은 포함하지 않습니다.
- **첨부 파싱**: `.xlsx` 는 브라우저 안에서 ZIP(deflate) 해제 후 시트를 직접 읽습니다(`DecompressionStream` 필요: Chrome 80+/Safari 16.4+).
  지원하지 않는 브라우저에서는 명확히 실패를 알립니다. 여러 시트 중 숫자 열이 가장 많은 시트를 기준으로 분석하고, 나머지 시트(최대 3개)는 산출물 Excel 에 함께 담습니다.
  `.xls`(구형)·암호가 걸린 통합문서는 지원하지 않습니다.
- Live AI 품질은 연결한 모델에 따릅니다. 숫자는 스마트 엔진이 계산한 값만 문서에 들어갑니다.

## 10. 구조

```
relay-ax-studio/
├─ index.html              화면 셸 · CSP · SVG 아이콘 스프라이트
├─ css/app.css             디자인 시스템 · 다크/라이트 · 반응형
├─ assets/fonts/           Pretendard 서브셋(woff2 2종)
└─ js/
   ├─ core.js              이스케이프 · 숫자/날짜 포맷 · CSV 파서 · 다운로드
   ├─ zip.js               ZIP(store) 라이터 · CRC32
   ├─ yaml.js              YAML 서브셋 파서/직렬화 (블록 스칼라 · 인라인)
   ├─ docx.js              Word 빌더 (표·머리글/바닥글·페이지 번호)
   ├─ xlsx.js              Excel 빌더 (수식·서식·열너비·틀고정)
   ├─ xlsx-read.js         Excel 리더 (ZIP deflate 해제 · 시트/공유문자열/날짜 파싱)
   ├─ pptx.js              PowerPoint 빌더 (16:9 슬라이드 6종)
   ├─ connectors.js        커넥터 카탈로그 12종 · 실제 fetch · CORS/프록시/드라이런
   ├─ planner.js           지시문 → 워크플로우 · 템플릿 8종
   ├─ manifest.js          워크플로우 ↔ relay.yaml 양방향 + fail-loud 검증
   ├─ engine.js            스마트 엔진(계산·회의록·메일) + Live AI(BYOK)
   └─ app.js               상태·렌더링·실행 오케스트레이션·승인 게이트·인라인 편집
└─ tests/                  QA 스크립트 · OOXML 스키마 · 결과물
```
