# RELAY AX STUDIO · 올인원 업무 자동화 에이전트

자연어 한 줄로 **결정론적 업무 워크플로우**를 만들고, **승인 게이트**를 거쳐
**Excel · PowerPoint · Word · 메일 초안**까지 사람이 만든 수준으로 산출하는 웹 워크스페이스입니다.

- **라이브**: https://miracle2617.github.io/relay-ax-studio/
- **저장소**: https://github.com/miracle2617/relay-ax-studio
- 외부 CDN · 번들러 · 유료 라이브러리 **0건**. 정적 파일(HTML/CSS/JS)만으로 동작하며,
  OOXML 생성기와 XLSX 리더를 자체 구현해 브라우저 안에서 실제 파일을 만들고 읽습니다.
- 한국어 우선 · 다크/라이트 테마 · 데스크톱(1440px)/모바일(390px) 완전 반응형.

![데스크톱 실행 완료](tests/out/03-desktop-done.png)
![승인 카드](tests/out/02-desktop-approval.png)

---

## 1. 무엇을 하는가

```
지시문 → ① Trigger → ② Extract → ③ AI → ④ Connector → ⑤ Approval Gate → ⑥ Document
```

| 단계 | 내용 |
| --- | --- |
| Trigger | 수동 지시 · **웹훅 페이로드 테스트** · **cron 스케줄**(다음 실행 시각 계산) |
| Extract | `.xlsx`(직접 파싱) `.csv` `.tsv` `.txt` `.md` `.json` 을 **실제로 읽음** |
| AI | 스마트 내장 엔진(키 불필요) 또는 Live AI(BYOK) · **모델 티어**(빠름/균형/정밀) |
| Connector | Slack·Gmail·네이버메일·Outlook·Teams·Sheets·Notion·GitHub·카카오·정부24 + **커스텀 HTTP** |
| Gate | 「먼저 묻기」면 실행이 멈추고 **승인 카드**(대상·본문·Payload·가드레일·재시도) |
| Document | Excel(대시보드+상세, 실수식) · Word(콜아웃·표·Action) · PPT(액션 타이틀) · **메일 초안** |

### 원클릭 업무 템플릿 8종
1. **주간 매출 집계** — 매출 파일 → 지표 계산 → Slack 공유(재시도 3회) → Excel·PPT·Word·메일
2. **회의록 정리** — 메모 → 참석·안건·결정·Action Item → Word·Markdown·HTML·공유 메일
3. **수신함 분류·답장** — 5유형 분류·답장 초안 → 승인 후 발송(실패 시 초안 보존)
4. **REST API·웹 조회** — 어떤 엔드포인트든 GET → 표 정리 → Excel·Word·메일
5. **견적 비교·발주** — 비교 → **격차 5% 이상일 때만 팀장 승인** → 발주 메일 → 비교표
6. **재고 부족 점검** — **부족 품목이 있을 때만** Teams 알림 → 발주 후보표
7. **정부24 민원 준비** — 서류 체크 → 제출 확인서 → 승인 후 브릿지 호출
8. **주간 업무 보고** — 메모 → 보고서·PPT·공유 메일

---

## 2. RelayAX 의 철학 그대로

| RelayAX 원칙 | 이 앱에서 |
| --- | --- |
| **매니페스트가 BOM** (`relay.yaml`) | 화면에서 고치면 YAML이, YAML을 고치면 노드가 함께 바뀜 |
| **Fail-loud** | YAML 오류는 줄 번호와 함께 표시하고 **적용하지 않음** (없는 type·중복 id·잘못된 cron·없는 onFalse 대상) |
| **선언은 상한, 실행은 허락** | 전역 권한 + **단계별 권한**(전역 따름/먼저 묻기/확인 없이) + 승인 카드 3버튼 |
| **자격증명은 트리에 없다** | API 키·토큰은 `localStorage` vault 에만. 화면·로그·매니페스트·저장소 코드에 값이 없음 |
| **하는 일을 눈으로** | 실행 로그 + **판단 근거(Reasoning)** + **단계별 입출력 인스펙터** |
| **쓰던 툴 그대로** | Slack·메일·Excel 로 결과가 나감. Gmail 작성 창·메일 앱으로 바로 넘김 |

### `relay.yaml` 예시 (고도화 필드 포함)

```yaml
apiVersion: relay.ax/v1
package: weekly-sales-report
title: 매출 집계 · 보고 자동화
version: 0.1.0
owner: 박영준
permission: ask
policy:
  default_permission: ask
  require_approval_for: [mail.send, message.post, api.delete, document.submit]
trigger:
  type: cron
  input: "첨부한 이번 주 매출 엑셀을 집계해서 슬랙 #영업-일일보고에 보고해줘."
  cron: "0 9 * * 1"
limits:
  max_tasks: 30
  max_runtime_sec: 180
steps:
  - id: s1
    type: extract
    title: 매출 데이터 읽기
    source: attachment
    formats: [xlsx, csv, tsv, json]
  - id: s2
    type: ai
    title: 지표 계산 · 인사이트
    model: smart
    tier: balanced
  - id: s3
    type: connector
    title: 슬랙 채널 공유
    connector: slack
    action: chat.postMessage
    method: POST
    ask: inherit
    access: write
    retry: { attempts: 3, delay_ms: 300 }
    fallback: skip
    when: { field: metrics.growth, op: ">=", value: 0 }
    onFalse: skip
    payload:
      channel: "#영업-일일보고"
      text: "{{step2.output}}"
  - id: s4
    type: document
    title: 주간 보고서 산출
    formats: [xlsx, pptx, docx, email]
outputs: [xlsx, pptx, docx, email]
```

---

## 3. 다른 업무 자동화 도구의 장점을 실제로 통합

| 출처 | 가져온 장점 | 이 앱의 구현 (모두 동작·검증됨) |
| --- | --- | --- |
| **Make AI Agents** | 조건 분기(Router) · 에러 핸들러 · Reasoning | 스텝 `when`/`onFalse`(건너뜀·중단·이동) · `retry`/`fallback`(다른 커넥터·skip·draft·stop) · **판단 근거 탭 + 노드별 "왜?"** |
| **n8n** | 노드 입출력 인스펙터 · 변수 바인딩 · 트리거 | 노드 클릭 → **입력/출력/판단** 인스펙터(JSON·표) · `{{step2.output}}` `{{metrics.growth}}` `{{payload.order_id}}` · 웹훅 페이로드 검증 · cron 다음 실행 계산 |
| **Dify** | Knowledge Base (RAG) | `지식베이스`에 txt/md/csv/xlsx 등록 → 실행 시 상위 3조각 검색 → **"지식베이스 근거" 섹션 + 출처 인용**(검색 테스트 제공) |
| **Gumloop** | Company Brain · 커넥터 가드레일 | **Brain**(회사·부서·작성자·서명·문체·기본 채널) → 문서·메일 초안에 자동 반영 · 커넥터별 **읽기 전용/읽기+쓰기** 토글, 읽기 전용이면 쓰기/발송 **자동 차단** |
| **Zapier Agents** | 단계별 승인 · 실행 상한 · 모델 티어 | 단계별 승인 토글(전역 따름/먼저 묻기/확인 없이) · **태스크 상한·시간 상한**(초과 시 즉시 중단·로그) · AI 스텝 **티어**(빠름/균형/정밀) |
| **RelayAX** | 매니페스트·fail-loud·승인·감사 로그 | 위 2장 참조 |

---

## 4. 산출물 품질 (사람이 만든 수준)

### Excel `.xlsx` — "요약 대시보드 + 상세 내역"
- **요약** 시트: 제목·기준일·작성자 → **KPI 밴드** → 핵심 지표 표(산출식 병기) → 안내 문구
- **인사이트** 시트: 계산 근거가 되는 문장만(줄바꿈·행 높이 자동)
- **상세** 시트: 원본 전 행 + **합계 행(실제 `=SUM`/`=AVERAGE`)**, 틀 고정
- **집계**: `=B5/$B$8` **비중 수식**, 0.0% 서식 · **월별**: `=IF(...)` 전기 대비 수식
- 숫자 `#,##0` 서식, 헤더 다크 밴드 + 흰 글씨, 넉넉한 열 너비(숫자 잘림 없음), 인쇄 여백·가로 인쇄

### PowerPoint `.pptx` — "결론을 말하는 슬라이드"
- 16:9(12192000×6858000) · 표지 → **결론 요약(KPI 카드)** → 데이터(표) → 인사이트 → 실행계획 → 마무리
- 각 슬라이드 제목이 **Action Title**(예: "강남이 44.7%로 1위") — 제목 길이에 따라 글자 크기 자동 축소
- 표는 네이티브 표(그림 아님) · 여백·정렬·컬러 일관 · **경계 이탈 0 / 텍스트 겹침 0**(자동 검사)

### Word `.docx` & 회의록 — "실무 서식"
- 다크 표지 밴드 → 문서 정보 표(회사·부서·문서번호·버전) → **핵심 요약 콜아웃**(좌측 액센트 바)
- KPI 4칸 표 → 번호 섹션(제목 하단 라인) → **헤더 음영 표**(숫자 우측 정렬·단위 명시)
- **Action Items**(담당·기한·상태) → 작성/검토/승인 서명란 → 출처·고지, 머리글/바닥글(페이지 번호)
- 회의록은 참석자·안건·결정·액션을 구조화하고 **DOCX + Markdown + HTML** 로 내보냅니다.

### 메일 초안 — "바로 발송할 수 있는 문장"
- 제목: `[회사] 문서명 — 핵심 지표 값`
- 본문: 인사 → **결론 먼저** → ■ 핵심 지표 → ■ 확인 부탁(담당·기한) → ■ 회신 기한(영업일 계산) → 서명(Brain)
- 문체 4종(정중·간결·격식·친근) · **복사 / Gmail 작성 창 / 메일 앱** 버튼 · 자동 발송은 커넥터 승인 후

---

## 5. 실행 엔진 두 가지

**① 스마트 내장 엔진(기본·키 불필요)**
첨부를 읽어 합계·평균·최소·최대·건수·성장률·항목 비중·가격 격차·재고 부족 수를 **직접 계산**합니다.
회의록은 결정/액션을 분리하고, 메일은 5유형으로 분류합니다. **표가 없으면 수치를 만들지 않습니다.**

**② Live AI(BYOK)** — OpenAI·Anthropic·OpenAI 호환 키를 브라우저에만 저장.
실패 시 **HTTP 상태·제공자 메시지·힌트**(401 키/429 한도/404 모델/CORS)를 그대로 보여 주고 스마트 결과로 이어서 진행합니다.

---

## 6. 커넥터 허브 (내장 12종 + 커스텀)

Gmail · 네이버메일 · Google Sheets · Drive · Slack · Teams · Outlook(Graph) · Notion · GitHub · 카카오톡 · 정부24 · 커스텀 HTTP.
- **연결 테스트**는 실제 `fetch` → HTTP 상태·응답 시간·본문 표시 (예: `GET api.github.com/rate_limit` → **200 · 109~162ms**)
- CORS 차단은 **"전송 안 됨(차단됨)"** 으로 정직하게 표시 + 프록시 URL(`{url}`) 지원
- 자격증명이 없으면 **드라이런**(요청만 조립, 전송 표시 없음)
- HTTP 200 이어도 본문이 실패(`ok:false`)면 **실패로 처리** — 거짓 성공 금지
- 가드레일: 읽기 전용 커넥터의 POST/PUT/PATCH/DELETE 는 **실행 전 차단**

---

## 7. 검증 (직접 실행 가능)

```bash
python3 tests/qa_ui.py        # 레이아웃·승인·문서·YAML·XSS·커넥터 실HTTP·모바일 (콘솔 0)
python3 tests/qa_v2.py        # Router·Retry/Fallback·Reasoning·인스펙터·웹훅/cron·KB·Brain·가드레일·상한·티어
python3 tests/qa_xlsx_read.py # 브라우저에서 실제 .xlsx 읽기(5시트) → 재계산 일치
python3 tests/export_docs.py  # 8템플릿 × 3형식 + 메일초안 실물 파일 추출 → tests/out/docs
python3 tests/qa_ooxml.py     # ZIP 무결성 + ISO/IEC 29500-4 XSD + OPC (위반 0)
python3 tests/qa_open.py      # python-docx/pptx/openpyxl/mammoth 교차 열기 + PPT 경계/겹침 검사
```

결과(2026-12-15, 로컬·라이브 동일 스크립트):

| 항목 | 결과 |
| --- | --- |
| 콘솔 오류 / 페이지 오류 | **0건** (의도적으로 만든 401·차단 응답만 별도 기록) |
| 1440 / 390 가로 스크롤 | **없음** (`scrollWidth == innerWidth`) |
| 승인 카드 | 허락·이 세션 동안 허락·거절 + 대상/페이로드/가드레일/재시도 표시 |
| 라우터 | `metrics.growth >= 0.99` 조건 → **단계 건너뜀** 확인 |
| 재시도/대체 | 도달 불가 엔드포인트 → `1회차 blocked · 2회차 blocked` → `대체 경로 skip` |
| 가드레일 | 읽기 전용 커넥터 POST → **차단 + 실행 중단** |
| 실행 상한 | 상한 1회 → `태스크 2회 / 상한 1회` 중단 |
| 지식베이스 | 문서 1건·2조각 등록 → 실행 시 **"지식베이스 근거" 섹션 생성** |
| Brain | 회사/서명/문체가 메일 초안·문서 메타에 반영 |
| 웹훅/cron | 페이로드 JSON 검증(정상/오류), `0 9 * * 1` → `매주 월요일 09시 00분`, 다음 3회 계산 |
| `.xlsx` 읽기 | 5시트 20행 → 합계 26,080,000원 · 성장률 +18.4% 재계산 일치 |
| OOXML | **25개 파일 XSD 위반 0** · Excel 수식 10~17개/문서 |
| PPT 레이아웃 | 슬라이드 8~9 · **경계 이탈 0 · 텍스트 겹침 0** |
| Word 렌더 | mammoth 로 HTML 렌더해 표·콜아웃·서명 구조 확인 |

스크린샷: `tests/out/*.png` — 데스크톱(01~14, 19, 21~29) · 모바일(15~18)
실물 샘플: `tests/out/docs/` — [sales.xlsx](tests/out/docs/sales.xlsx) · [sales.pptx](tests/out/docs/sales.pptx) · [sales.docx](tests/out/docs/sales.docx) · [sales-email.txt](tests/out/docs/sales-email.txt)

---

## 8. 로컬 실행

```bash
cd relay-ax-studio
python3 -m http.server 8000   # http://localhost:8000
```

빌드 단계 없음. (Chrome/Edge 80+, Safari 16.4+ — `.xlsx` 읽기에 `DecompressionStream` 사용)

## 9. 보안 · 개인정보

- **CSP**: `script-src 'self'`(인라인 스크립트·eval 없음), `object-src 'none'`, `base-uri 'none'`
- 모든 동적 텍스트는 `escapeHtml`/`escXml` 통과 (화면·문서·YAML·로그)
- 자격증명은 `localStorage` vault 에만, 화면엔 `sk-••••4f2a` 마스킹. 코드·매니페스트·로그에 키 없음
- 외부 호출은 (a) 승인된 커넥터 실행 (b) 사용자가 누른 연결 테스트 (c) Live AI 뿐

## 10. 알려진 한계

- **브라우저 CORS**: Notion·카카오는 직접 호출 불가 → 프록시/브릿지 필요(앱이 "차단됨"으로 표시)
- **네이버메일·정부24**: IMAP/SMTP·공식 API 부재 → 게이트웨이 주소 필요
- **Gmail/Graph 발송**: OAuth 토큰 필요(발급 흐름은 미포함)
- **`.xls`(구형)·암호 걸린 통합문서**: 미지원
- **cron 예약 실행**: 브라우저가 닫히면 돌지 않음 → Pickle 예약 작업/서버 cron 으로 매니페스트 호출 필요(화면에 명시)
- Live AI 품질은 연결 모델에 따르며, **숫자는 항상 스마트 엔진 계산값**을 사용

## 11. 구조

```
relay-ax-studio/
├─ index.html              화면 셸 · CSP · 아이콘 스프라이트
├─ css/app.css             디자인 시스템 · 다크/라이트 · 반응형
├─ assets/fonts/           Pretendard 서브셋(woff2)
└─ js/
   ├─ core.js              이스케이프 · 포맷 · CSV · 조사(은/는) · 다운로드
   ├─ zip.js               ZIP(store) 라이터 · CRC32
   ├─ yaml.js              YAML 서브셋 파서/직렬화
   ├─ docx.js              Word 빌더 (표지·콜아웃·표·서명·머리글)
   ├─ xlsx.js              Excel 빌더 (블록 대시보드·수식·서식·병합)
   ├─ pptx.js              PowerPoint 빌더 (액션 타이틀·자동 크기·표)
   ├─ xlsx-read.js         Excel 리더 (ZIP deflate · 시트/날짜/수식 파싱)
   ├─ flow.js              Router · 재시도 · cron · KB(RAG) · Brain · 가드레일 · 상한
   ├─ connectors.js        커넥터 12종 · 실 fetch · CORS/프록시/드라이런
   ├─ planner.js           지시문 → 워크플로우 · 템플릿 8종(조건/재시도 포함)
   ├─ manifest.js          relay.yaml 양방향 + fail-loud 검증
   ├─ engine.js            스마트 엔진 · Live AI · 메일 초안
   └─ app.js               상태 · 렌더링 · 실행(라우터/재시도/승인) · 인스펙터 · 인라인 편집
└─ tests/                  QA 스크립트 · OOXML 스키마 · 결과물
```
