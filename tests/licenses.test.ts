import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upcomingEvents, requiredCapital, won, todayKST, koDate, daysBetween } from '../lib/licenses.ts';

test('전기공사업: 시공능력평가와 3년 주기 신고, 결산 일정', () => {
  const ev = upcomingEvents({ fiscalEnd: 12, licenses: [{ type: 'elec', regDate: '2024-03-12' }] }, '2026-12-08');
  const pick = ev.filter((e) => e.dday >= 0).map((e) => `${e.date} ${e.ruleId} ${e.dday}`);
  assert.deepEqual(pick, ['2027-02-15 e-perf 69', '2027-03-12 e-reg 94', '2027-03-31 fin 113']);
});

test('정보통신: 등록일 기준 3년 주기 신고가 곧 다가옴', () => {
  const ev = upcomingEvents({ fiscalEnd: 12, licenses: [{ type: 'ict', regDate: '2023-12-28' }] }, '2026-12-08');
  assert.equal(ev.find((e) => e.ruleId === 'i-reg')?.date, '2026-12-28');
  assert.equal(ev.find((e) => e.ruleId === 'i-reg')?.dday, 20);
});

test('6월 결산 법인은 9월 30일이 결산 일정', () => {
  const ev = upcomingEvents({ fiscalEnd: 6, licenses: [{ type: 'pro', regDate: null }] }, '2026-12-08');
  assert.ok(ev.some((e) => e.ruleId === 'fin' && e.date === '2027-09-30'));
});

test('11월 결산은 이듬해 2월 말 (윤년 아님)', () => {
  const ev = upcomingEvents({ fiscalEnd: 11, licenses: [{ type: 'pro', regDate: null }] }, '2026-12-08');
  assert.ok(ev.some((e) => e.ruleId === 'fin' && e.date === '2027-02-28'));
});

test('자본금 기준: 개인 종합건설은 2배, 겸업은 합산', () => {
  assert.equal(requiredCapital('corp', ['elec']), 150_000_000);
  assert.equal(requiredCapital('ind', ['arch']), 700_000_000);
  assert.equal(requiredCapital('corp', ['elec', 'ict']), 300_000_000);
});

test('금액·날짜 표시', () => {
  assert.equal(won(134_500_000), '1억 3,450만원');
  assert.equal(won(-15_500_000), '−1,550만원');
  assert.equal(won(500_000_000), '5억원');
  assert.equal(koDate('2027-02-15'), '2027년 2월 15일 (월)');
  assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
  assert.equal(todayKST(new Date('2026-12-07T16:30:00Z')), '2026-12-08');
});
