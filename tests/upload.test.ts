import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storageName } from '../lib/storageName.ts';

test('한글 파일 이름은 영문 경로로 바뀌고 확장자는 남는다', () => {
  assert.equal(storageName('시험_재무제표.pdf', 1), '1_file.pdf');
  assert.equal(storageName('2026 결산 재무제표 (최종).XLSX', 2), '2_2026.xlsx');
  assert.equal(storageName('report-v2.hwpx', 3), '3_report-v2.hwpx');
  assert.equal(storageName('확장자없음', 4), '4_file');
});

test('저장소 경로에는 ASCII 문자만 들어가고 폴더를 넘나들 수 없다', () => {
  for (const n of ['시험.pdf', 'a b c.png', '../../etc/passwd', '..\\x.pdf']) {
    const s = storageName(n, 5);
    assert.match(s, /^[A-Za-z0-9._-]+$/);
    assert.ok(!s.includes('/') && !s.includes('..'), s);
  }
});
