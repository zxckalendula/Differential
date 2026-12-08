import test from 'node:test';
import assert from 'node:assert/strict';
import { CALCULUS_DECK } from '../data/calculusDeck';
import {
  buildAdaptiveQueue,
  buildEmergencyCramPlan,
  buildInterleavedQuiz,
  createInitialProgress,
  getMasteryStats,
  getWeakCards,
  rateCardProgress,
} from './memoryEngine';

test('deck contains all 34 expected calculus formulas and theory items', () => {
  assert.equal(CALCULUS_DECK.length, 34);
  const sections = new Set(CALCULUS_DECK.map((c) => c.section));
  assert.deepEqual([...sections].sort(), ['rules', 'sense', 'table', 'theory']);
});

test('adaptive rating prioritizes forgotten cards immediately and graduates repeated good cards', () => {
  const progress = createInitialProgress(CALCULUS_DECK);
  const cosCard = progress['tbl-cos'];
  assert.ok(cosCard);

  const afterForgot = rateCardProgress(cosCard, 'forgot');
  assert.equal(afterForgot.mistakes, 1);
  assert.equal(afterForgot.mastered, false);
  assert.equal(afterForgot.lastRating, 'forgot');

  const updatedProgress = { ...progress, 'tbl-cos': afterForgot };
  const queue = buildAdaptiveQueue(CALCULUS_DECK, updatedProgress, 'all');
  assert.equal(queue[0].id, 'tbl-cos');

  const afterGood1 = rateCardProgress(afterForgot, 'good');
  assert.equal(afterGood1.streak, 1);
  assert.equal(afterGood1.mastered, false);

  const afterGood2 = rateCardProgress(afterGood1, 'good');
  assert.equal(afterGood2.streak, 2);
  assert.equal(afterGood2.mastered, true);
});

test('weak cards list captures mistakes until mastered', () => {
  const progress = createInitialProgress(CALCULUS_DECK);
  progress['rule-quot'] = rateCardProgress(progress['rule-quot'], 'forgot');
  progress['tbl-cot'] = rateCardProgress(progress['tbl-cot'], 'hard');

  const weak = getWeakCards(CALCULUS_DECK, progress);
  assert.equal(weak.length, 2);
  assert.ok(weak.some((c) => c.id === 'rule-quot'));
  assert.ok(weak.some((c) => c.id === 'tbl-cot'));

  const stats = getMasteryStats(CALCULUS_DECK, progress);
  assert.equal(stats.weakCount, 2);
  assert.equal(stats.total, 34);
});

test('interleaved quiz generates 20 distinct questions with 4 options and 1 correct option', () => {
  const progress = createInitialProgress(CALCULUS_DECK);
  const quiz = buildInterleavedQuiz(CALCULUS_DECK, progress, 20, 123);
  assert.equal(quiz.length, 20);

  const ids = new Set(quiz.map((q) => q.card.id));
  assert.equal(ids.size, 20);

  for (const q of quiz) {
    assert.equal(q.options.length, 4);
    const correctCount = q.options.filter((o) => o.isCorrect).length;
    assert.equal(correctCount, 1);
  }
});

test('emergency cram plans sum accurately to 15, 30, and 60 minutes', () => {
  for (const budget of [15, 30, 60] as const) {
    const plan = buildEmergencyCramPlan(budget);
    const totalMinutes = plan.reduce((acc, s) => acc + s.minutes, 0);
    assert.equal(totalMinutes, budget);
    assert.ok(plan.length >= 3);
  }
});
