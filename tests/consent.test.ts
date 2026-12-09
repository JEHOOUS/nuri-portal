import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONSENT_ITEMS, CONSENT_VERSION, missingRequired } from '../lib/consent.ts';

const required = CONSENT_ITEMS.filter((i) => i.required).map((i) => i.id);

test('동의 기록이 없으면 필수 항목 전부가 빠진 것으로 본다', () => {
  assert.deepEqual(missingRequired([]).map((i) => i.id), required);
});

test('필수 항목에 모두 동의하면 빠진 것이 없다 (선택 항목은 상관없음)', () => {
  const rows = required.map((item) => ({ item, version: CONSENT_VERSION, agreed: true }));
  assert.equal(missingRequired(rows).length, 0);
});

test('예전 버전 동의는 인정하지 않는다', () => {
  const rows = required.map((item) => ({ item, version: 'old', agreed: true }));
  assert.equal(missingRequired(rows).length, required.length);
});

test('동의하지 않음(agreed=false)으로 남긴 필수 항목은 빠진 것으로 본다', () => {
  const rows = required.map((item, i) => ({ item, version: CONSENT_VERSION, agreed: i !== 0 }));
  assert.deepEqual(missingRequired(rows).map((i) => i.id), [required[0]]);
});

test('국외 이전과 소식 수신은 선택 항목이라 동의하지 않아도 이용할 수 있다', () => {
  assert.ok(!required.includes('privacy_overseas'));
  assert.ok(!required.includes('marketing'));
  const rows = required.map((item) => ({ item, version: CONSENT_VERSION, agreed: true }));
  rows.push({ item: 'privacy_overseas', version: CONSENT_VERSION, agreed: false });
  assert.equal(missingRequired(rows).length, 0);
});
