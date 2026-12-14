#!/usr/bin/env python3
"""RELAY AX STUDIO — 생성 문서를 '다른 리더'로 다시 열어 보는 독립 검증.

XSD 검증(tests/qa_ooxml.py)과 별개로, python-docx · python-pptx · openpyxl · mammoth 로
실제 파일을 열어 시트·슬라이드·문단·수식·표가 온전히 읽히는지 확인한다.
(Office/LibreOffice 가 없는 환경에서 '손상되지 않은 실물 파일'임을 보이는 교차 검증)

사용: python3 tests/qa_open.py
"""
import glob
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(HERE, 'out', 'docs')

import docx as pydocx
import pptx as pypptx
import openpyxl
import mammoth


def check_docx(path):
    d = pydocx.Document(path)
    text = '\n'.join(p.text for p in d.paragraphs)
    tables = len(d.tables)
    if not text.strip() and not tables:
        return None, '본문이 비었습니다'
    return f'문단 {len(d.paragraphs)} · 표 {tables} · 글자 {len(text)}', None


def _overlap(a, b):
    ax, ay, aw, ah = a
    bx, by, bw, bh = b
    x = max(0, min(ax + aw, bx + bw) - max(ax, bx))
    y = max(0, min(ay + ah, by + bh) - max(ay, by))
    inter = x * y
    small = min(aw * ah, bw * bh) or 1
    return inter / small


def check_pptx(path):
    prs = pypptx.Presentation(path)
    W, H = prs.slide_width, prs.slide_height
    issues = []
    n_shapes = 0
    for i, slide in enumerate(prs.slides):
        n_shapes += len(slide.shapes)
        boxes = []
        for sh in slide.shapes:
            if sh.left is None or sh.top is None or sh.width is None or sh.height is None:
                continue
            if sh.left < -1000 or sh.top < -1000 or sh.left + sh.width > W + 1000 or sh.top + sh.height > H + 1000:
                issues.append(f'슬라이드 {i + 1}: 도형이 경계를 벗어남({sh.name})')
            if sh.has_text_frame and sh.text_frame.text.strip():
                boxes.append((sh.name, sh.left, sh.top, sh.width, sh.height))
        for a in range(len(boxes)):
            for b in range(a + 1, len(boxes)):
                if _overlap(boxes[a][1:], boxes[b][1:]) > 0.12:
                    issues.append(f'슬라이드 {i + 1}: 텍스트 겹침({boxes[a][0]} ↔ {boxes[b][0]})')
    if len(prs.slides) < 2:
        return None, '슬라이드가 2장 미만'
    if n_shapes < 5:
        return None, '도형이 너무 적음'
    if issues:
        return None, ' / '.join(issues[:3])
    return f'슬라이드 {len(prs.slides)} · 도형 {n_shapes} · 경계/겹침 0', None


def check_xlsx(path):
    wb = openpyxl.load_workbook(path, data_only=False)
    formulas = 0
    cells = 0
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                if c.value is not None:
                    cells += 1
                    if isinstance(c.value, str) and c.value.startswith('='):
                        formulas += 1
    if cells == 0:
        return None, '셀이 비었습니다'
    return f'시트 {len(wb.worksheets)} · 셀 {cells} · 수식 {formulas}', None


def main():
    files = sorted(glob.glob(os.path.join(DOCS, '*.docx')) + glob.glob(os.path.join(DOCS, '*.pptx')) + glob.glob(os.path.join(DOCS, '*.xlsx')))
    if not files:
        print('검증할 파일이 없습니다. tests/export_docs.py 를 먼저 실행하세요.')
        return 2
    bad = 0
    for f in files:
        ext = f.rsplit('.', 1)[-1]
        try:
            if ext == 'docx':
                info, err = check_docx(f)
            elif ext == 'pptx':
                info, err = check_pptx(f)
            else:
                info, err = check_xlsx(f)
        except Exception as e:
            info, err = None, f'{type(e).__name__}: {e}'
        print(f'{os.path.basename(f):34s} {"OK  " + (info or "") if not err else "실패 " + err}')
        if err:
            bad += 1

    # 인라인 편집 반영 확인
    edited = os.path.join(DOCS, 'edited-sales.docx')
    if os.path.exists(edited):
        d = pydocx.Document(edited)
        parts = [p.text for p in d.paragraphs]
        for t in d.tables:
            for row in t.rows:
                for cell in row.cells:
                    parts.extend(p.text for p in cell.paragraphs)
        txt = '\n'.join(parts)
        ok = '편집본' in txt
        print(f'\n인라인 편집 반영: {"OK" if ok else "실패"} (제목에 "편집본" {"있음" if ok else "없음"})')
        if not ok:
            bad += 1

    # mammoth 로 docx → HTML 교차 확인
    sample = os.path.join(DOCS, 'sales.docx')
    if os.path.exists(sample):
        with open(sample, 'rb') as fh:
            html = mammoth.convert_to_html(fh).value
        print(f'mammoth 변환: {"OK" if "테이블" in html or "<table>" in html else "확인 필요"} ({len(html)}자)')
        if '<table>' not in html:
            bad += 1

    print(f'\n실패 {bad}건')
    return 0 if bad == 0 else 1


if __name__ == '__main__':
    sys.exit(main())
