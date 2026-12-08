import { CALCULUS_DECK, type FormulaCard, type SectionId } from '../data/calculusDeck';

export type Rating = 'forgot' | 'hard' | 'good';

export type TimeBudgetMinutes = 15 | 30 | 60;

export interface CardProgress {
  cardId: string;
  streak: number;
  intervalOffset: number;
  mistakes: number;
  attempts: number;
  lastRating?: Rating;
  mastered: boolean;
}

export type ProgressMap = Record<string, CardProgress>;

export interface QuizQuestion {
  card: FormulaCard;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    isProse: boolean;
  }[];
}

export function createInitialProgress(deck: FormulaCard[] = CALCULUS_DECK): ProgressMap {
  const map: ProgressMap = {};
  for (const card of deck) {
    map[card.id] = {
      cardId: card.id,
      streak: 0,
      intervalOffset: card.priority,
      mistakes: 0,
      attempts: 0,
      mastered: false,
    };
  }
  return map;
}

/**
 * Updates a card's adaptive Leitner / SM-2 rapid-cram state.
 * - 'forgot': resets streak, forces card back within 2 steps, increments mistakes.
 * - 'hard': keeps streak at 0..1, schedules after 4 steps, increments mistakes if repeated.
 * - 'good': increments streak; marks mastered once streak >= 2 (or >= 1 on priority 3).
 */
export function rateCardProgress(
  prev: CardProgress,
  rating: Rating
): CardProgress {
  const attempts = prev.attempts + 1;
  if (rating === 'forgot') {
    return {
      ...prev,
      streak: 0,
      intervalOffset: 1,
      mistakes: prev.mistakes + 1,
      attempts,
      lastRating: rating,
      mastered: false,
    };
  }
  if (rating === 'hard') {
    return {
      ...prev,
      streak: Math.max(0, prev.streak),
      intervalOffset: 4,
      mistakes: prev.mistakes + 1,
      attempts,
      lastRating: rating,
      mastered: false,
    };
  }
  const nextStreak = prev.streak + 1;
  const mastered = nextStreak >= 2 || (prev.mistakes === 0 && attempts >= 1 && prev.intervalOffset >= 2);
  return {
    ...prev,
    streak: nextStreak,
    intervalOffset: 8 + nextStreak * 6,
    attempts,
    lastRating: rating,
    mastered,
  };
}

/**
 * Selects the next card from an adaptive rapid-cram priority queue.
 * Lower urgency score = shown sooner (forgot / unattempted high priority first).
 */
export function buildAdaptiveQueue(
  deck: FormulaCard[],
  progress: ProgressMap,
  filterSection: SectionId | 'all' | 'traps' = 'all',
  excludeCardId?: string
): FormulaCard[] {
  const filtered = deck.filter((card) => {
    if (filterSection === 'traps') return card.hasMinusTrap || card.section === 'theory';
    if (filterSection !== 'all') return card.section === filterSection;
    return true;
  });

  const scored = filtered.map((card) => {
    const p = progress[card.id] ?? {
      cardId: card.id,
      streak: 0,
      intervalOffset: card.priority,
      mistakes: 0,
      attempts: 0,
      mastered: false,
    };

    let score = 0;
    if (p.lastRating === 'forgot') score -= 100;
    else if (p.lastRating === 'hard') score -= 40;
    else if (p.attempts === 0) score -= 25;

    // Higher priority (1) comes before lower (3)
    score += card.priority * 10;
    // More mistakes pull card to front
    score -= p.mistakes * 15;
    // Mastered cards go to the back of the queue
    if (p.mastered) score += 200;
    score += p.streak * 25;

    if (excludeCardId && card.id === excludeCardId && filtered.length > 1) {
      score += 500;
    }

    return { card, score };
  });

  scored.sort((a, b) => a.score - b.score);
  return scored.map((s) => s.card);
}

/**
 * Deterministic shuffle using a linear congruential generator so unit tests
 * and quiz runs can be reproducible or varied cleanly.
 */
export function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const copy = [...items];
  let s = (seed % 2147483647) || 1;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 48271) % 2147483647;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Builds an interleaved 20-question exam from all 4 sections, prioritizing
 * high-frequency exam cards and any weak spots recorded in progress.
 */
export function buildInterleavedQuiz(
  deck: FormulaCard[],
  progress: ProgressMap,
  count = 20,
  seed = 42
): QuizQuestion[] {
  const prioritized = [...deck].sort((a, b) => {
    const pa = progress[a.id];
    const pb = progress[b.id];
    const scoreA = (pa?.mistakes ?? 0) * 10 + (4 - a.priority) * 3;
    const scoreB = (pb?.mistakes ?? 0) * 10 + (4 - b.priority) * 3;
    return scoreB - scoreA;
  });

  const selected = deterministicShuffle(prioritized.slice(0, Math.min(count, prioritized.length)), seed);

  return selected.map((card, idx) => {
    const rawOptions = [
      {
        id: `${card.id}-correct`,
        label: card.answerLatexForQuiz,
        isCorrect: true,
        isProse: Boolean(card.isProseQuiz),
      },
      ...card.distractors.map((d, dIdx) => ({
        id: `${card.id}-d-${dIdx}`,
        label: d,
        isCorrect: false,
        isProse: Boolean(card.isProseQuiz),
      })),
    ];
    return {
      card,
      options: deterministicShuffle(rawOptions, seed + idx * 17 + 7),
    };
  });
}

export interface CramStep {
  step: number;
  minutes: number;
  title: string;
  technique: string;
  description: string;
  targetView: 'matrix' | 'sprint' | 'palace' | 'quiz';
}

export function buildEmergencyCramPlan(budget: TimeBudgetMinutes): CramStep[] {
  if (budget === 15) {
    return [
      {
        step: 1,
        minutes: 4,
        title: 'Симметрия «ко-» и 4 пары',
        technique: 'Чанкинг (Chunking)',
        description: 'Закрепи правило знака минус для cos, cot, arccos, arccot и 3 вывода из xⁿ. Это сразу закрывает 11 из 15 формул таблицы.',
        targetView: 'matrix',
      },
      {
        step: 2,
        minutes: 6,
        title: 'Блиц с закрытием ловушек',
        technique: 'Cloze + Leitner',
        description: 'Пройди очередь самых частых вопросов (приоритет 1) и добей карточки, в которых ошибся.',
        targetView: 'sprint',
      },
      {
        step: 3,
        minutes: 5,
        title: 'Контрольный срез (20 вопросов)',
        technique: 'Interleaving',
        description: 'Перемешай теорию, правила и таблицу — проверь слабые места за 5 минут до старта.',
        targetView: 'quiz',
      },
    ];
  }

  if (budget === 30) {
    return [
      {
        step: 1,
        minutes: 7,
        title: 'Смысл Δx → 0 и 4 пары таблицы',
        technique: 'Dual Coding + Chunking',
        description: 'Покрути ползунок Δx → 0 на графике касательной и разбей таблицу производных на 4 парных блока.',
        targetView: 'matrix',
      },
      {
        step: 2,
        minutes: 8,
        title: 'Прогулка по Дворцу памяти',
        technique: 'Method of Loci',
        description: 'Привяжи 9 правил дифференцирования и контрпримеры |x| и x³ к ярким образам на 4 станциях.',
        targetView: 'palace',
      },
      {
        step: 3,
        minutes: 8,
        title: 'Адаптивный блиц до 0 ошибок',
        technique: 'Active Recall + Cloze',
        description: 'Отработай скрытые фрагменты формул. Карточки с ошибкой будут возвращаться через 2–3 шага.',
        targetView: 'sprint',
      },
      {
        step: 4,
        minutes: 7,
        title: 'Экзамен 20 вопросов',
        technique: 'Interleaving + Panic Sheet',
        description: 'Пройди полную симуляцию опроса и распечатай/пробеги глазами «Шпаргалку последних 5 минут».',
        targetView: 'quiz',
      },
    ];
  }

  return [
    {
      step: 1,
      minutes: 12,
      title: 'Интерактивный разбор и вывод формул',
      technique: 'Генерация + Dual Coding',
      description: 'Изучи геометрический смысл Δx → 0, излом |x| и выведи √x, 1/x, tan x из базовых правил.',
      targetView: 'matrix',
    },
    {
      step: 2,
      minutes: 15,
      title: 'Глубокое кодирование во Дворце памяти',
      technique: 'Method of Loci',
      description: 'Пройди все 4 комнаты маршрута и запомни мнемонические якоря для всех 34 пунктов программы.',
      targetView: 'palace',
    },
    {
      step: 3,
      minutes: 20,
      title: 'Полный блиц по всем 34 карточкам',
      technique: 'Spaced Repetition + Cloze',
      description: 'Доведи статус «Усвоено» до 100% в режиме активного припоминания со шторкой.',
      targetView: 'sprint',
    },
    {
      step: 4,
      minutes: 13,
      title: 'Два круга экзамена из 20 вопросов',
      technique: 'Interleaving',
      description: 'Закрепи скорость реакции и убедись, что не путаешь arcsin и arctan, u′v−uv′ и −sin x.',
      targetView: 'quiz',
    },
  ];
}

export function getMasteryStats(deck: FormulaCard[], progress: ProgressMap) {
  let mastered = 0;
  let weakCount = 0;
  let attempted = 0;

  for (const card of deck) {
    const p = progress[card.id];
    if (!p) continue;
    if (p.attempts > 0) attempted++;
    if (p.mastered) mastered++;
    if (p.mistakes > 0 && !p.mastered) weakCount++;
  }

  return {
    total: deck.length,
    mastered,
    weakCount,
    attempted,
    percent: deck.length > 0 ? Math.round((mastered / deck.length) * 100) : 0,
  };
}

export function getWeakCards(deck: FormulaCard[], progress: ProgressMap): FormulaCard[] {
  return deck
    .filter((card) => {
      const p = progress[card.id];
      return p && p.mistakes > 0 && !p.mastered;
    })
    .sort((a, b) => (progress[b.id]?.mistakes ?? 0) - (progress[a.id]?.mistakes ?? 0));
}
