# QA

| 스크립트 | 확인하는 것 |
| --- | --- |
| `qa_ui.py` | Playwright 통합: 콘솔 오류 0, 승인 카드, 문서 3형 미리보기, 확장 슬라이드 16:9, 인라인 편집→다운로드, relay.yaml 적용/차단, XSS, 커넥터 실HTTP, Live AI 오류 표면화, 다크 테마, 모바일 390 가로 스크롤 없음 |
| `qa_xlsx_read.py` | 브라우저에서 실제 `.xlsx`(5시트)를 첨부해 파싱·분석·왕복 내보내기 확인 |
| `export_docs.py` | 브라우저에서 8개 템플릿 × 3형식 실물 파일을 꺼내 `out/docs/` 에 저장 (+ 편집본 다운로드) |
| `qa_ooxml.py` | ZIP 무결성 · ISO/IEC 29500-4 XSD · OPC Content-Types/rels · 빈 텍스트상자 · xlsx 스타일 인덱스 |
| `qa_open.py` | python-docx / python-pptx / openpyxl / mammoth 로 교차 열기, 수식 개수, 편집 반영 확인 |

## 실행

```bash
python3 tests/qa_ui.py        # needs playwright + chromium
python3 tests/export_docs.py
python3 tests/qa_ooxml.py     # needs lxml
python3 tests/qa_open.py      # needs python-docx, python-pptx, openpyxl, mammoth
```

> 이 컨테이너에서는 Chromium 실행에 시스템 라이브러리 경로가 필요합니다.
> `LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu` 를 붙여 실행했습니다.
