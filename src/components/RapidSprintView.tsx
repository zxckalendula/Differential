import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, HelpCircle, Lightbulb, XCircle } from 'lucide-react';
import { type FormulaCard, type SectionId } from '../data/calculusDeck';
import {
  buildAdaptiveQueue,
  deterministicShuffle,
  type ProgressMap,
  type Rating,
} from '../utils/memoryEngine';
import { MathBlock } from './MathBlock';

type SprintFilter = SectionId | 'all' | 'traps';
type DrillMode = 'cloze' | 'traps-mc';

interface RapidSprintViewProps {
  deck: FormulaCard[];
  progress: ProgressMap;
  initialFilter?: SprintFilter;
  onRateCard: (cardId: string, rating: Rating) => void;
  stats: {
    total: number;
    mastered: number;
    weakCount: number;
    percent: number;
  };
}

const FILTER_OPTIONS: { id: SprintFilter; label: string }[] = [
  { id: 'all', label: 'Весь курс (34)' },
  { id: 'traps', label: 'Ловушки и теория' },
  { id: 'sense', label: '1. Смысл' },
  { id: 'rules', label: '2. Правила' },
  { id: 'table', label: '3. Таблица' },
  { id: 'theory', label: '4. Теория' },
];

export function RapidSprintView({
  deck,
  progress,
  initialFilter = 'all',
  onRateCard,
  stats,
}: RapidSprintViewProps) {
  const [filter, setFilter] = useState<SprintFilter>(initialFilter);
  const [drillMode, setDrillMode] = useState<DrillMode>('cloze');
  const [currentCardId, setCurrentCardId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  const queue = useMemo(
    () => buildAdaptiveQueue(deck, progress, filter),
    [deck, progress, filter]
  );

  const activeCard = useMemo(() => {
    if (queue.length === 0) return null;
    if (currentCardId) {
      const found = queue.find((c) => c.id === currentCardId);
      if (found) return found;
    }
    return queue[0];
  }, [queue, currentCardId]);

  const mcOptions = useMemo(() => {
    if (!activeCard) return [];
    const raw = [
      { id: `${activeCard.id}-ok`, label: activeCard.answerLatexForQuiz, isCorrect: true },
      ...activeCard.distractors.map((d, idx) => ({
        id: `${activeCard.id}-d-${idx}`,
        label: d,
        isCorrect: false,
      })),
    ];
    return deterministicShuffle(raw, sessionReviewed * 13 + activeCard.id.length * 7 + 19);
  }, [activeCard, sessionReviewed]);

  const advanceToNext = (ratedId: string) => {
    setRevealed(false);
    setShowHint(false);
    setSelectedOptionId(null);
    setSessionReviewed((n) => n + 1);

    const nextQueue = buildAdaptiveQueue(deck, progress, filter, ratedId);
    setCurrentCardId(nextQueue[0]?.id ?? null);
  };

  const handleGrade = (rating: Rating) => {
    if (!activeCard) return;
    onRateCard(activeCard.id, rating);
    advanceToNext(activeCard.id);
  };

  const handleFilterChange = (nextFilter: SprintFilter) => {
    setFilter(nextFilter);
    setCurrentCardId(null);
    setRevealed(false);
    setShowHint(false);
    setSelectedOptionId(null);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeCard) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        if (!revealed && drillMode === 'cloze') {
          e.preventDefault();
          setRevealed(true);
        }
      } else if (revealed) {
        if (e.key === '1') handleGrade('forgot');
        if (e.key === '2') handleGrade('hard');
        if (e.key === '3') handleGrade('good');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!activeCard) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-base font-semibold text-slate-900">В выбранной категории нет карточек.</p>
      </div>
    );
  }

  const cardProgress = progress[activeCard.id];
  const selectedOption = mcOptions.find((o) => o.id === selectedOptionId);

  return (
    <div className="space-y-6">
      {/* Toolbar: Filter + Drill Mode + Session Counter */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleFilterChange(opt.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === opt.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Формат тренировки">
            <button
              type="button"
              onClick={() => {
                setDrillMode('cloze');
                setRevealed(false);
                setSelectedOptionId(null);
              }}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                drillMode === 'cloze' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Шторка (Cloze)
            </button>
            <button
              type="button"
              onClick={() => {
                setDrillMode('traps-mc');
                setRevealed(false);
                setSelectedOptionId(null);
              }}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                drillMode === 'traps-mc' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Выбор из ловушек
            </button>
          </div>

          <div className="text-xs text-slate-600 tabular-nums whitespace-nowrap shrink-0">
            Усвоено: <strong className="text-slate-900">{stats.mastered}/{stats.total}</strong> · Ответов: <strong className="text-slate-900">{sessionReviewed}</strong>
          </div>
        </div>
      </div>

      {/* Main Active Recall Card Stage */}
      <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {activeCard.sectionLabel}
            {activeCard.hasMinusTrap ? ' · Ловушка знака «−»' : ''}
            {cardProgress && cardProgress.mistakes > 0 ? ` · Повтор ошибки (${cardProgress.mistakes})` : ''}
          </span>
          <span className="font-mono tabular-nums">
            {cardProgress?.mastered ? 'Статус: Усвоено' : `Серия: ${cardProgress?.streak ?? 0}/2`}
          </span>
        </div>

        <h2 className="mt-2 text-2xl font-bold text-slate-900">{activeCard.title}</h2>
        <p className="mt-2 text-base text-slate-700">{activeCard.prompt}</p>

        {/* Cloze Mode Stage */}
        {drillMode === 'cloze' && (
          <div className="mt-6">
            <div className="rounded-xl bg-slate-50 p-6 text-center">
              {!revealed ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xl text-slate-900">
                    <MathBlock latex={activeCard.clozeParts.before} />
                    <span className="inline-flex items-center rounded-md border-2 border-dashed border-sky-500 bg-white px-4 py-1.5 font-mono text-sm font-semibold text-sky-800">
                      [ ? ]
                    </span>
                    {activeCard.clozeParts.after && (
                      <MathBlock latex={activeCard.clozeParts.after} />
                    )}
                  </div>

                  {showHint && (
                    <p className="text-sm text-amber-900 bg-amber-50 rounded-lg px-4 py-2 inline-block">
                      Подсказка: {activeCard.clozeParts.hint}
                    </p>
                  )}

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 transition-colors cursor-pointer"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Показать ответ</span>
                    </button>
                    {!showHint && (
                      <button
                        type="button"
                        onClick={() => setShowHint(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <HelpCircle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                        <span>Подсказка</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xl text-slate-900">
                    <MathBlock latex={activeCard.fullLatex} display />
                  </div>
                  {activeCard.conditionLatex && (
                    <p className="text-xs text-slate-600">
                      Область/условие: <MathBlock latex={activeCard.conditionLatex} />
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Multiple-Choice Trap-Aware Mode */}
        {drillMode === 'traps-mc' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-lg bg-slate-50 px-5 py-4 text-center">
              <MathBlock latex={activeCard.lhsLatex} display />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {mcOptions.map((opt) => {
                const isChosen = selectedOptionId === opt.id;
                let stateClass = 'border-slate-200 bg-white hover:border-sky-300 hover:bg-sky-50/30';
                if (revealed) {
                  if (opt.isCorrect) {
                    stateClass = 'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                  } else if (isChosen) {
                    stateClass = 'border-red-500 bg-red-50/70 text-red-950';
                  } else {
                    stateClass = 'border-slate-200 bg-slate-50 opacity-60';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={revealed}
                    onClick={() => {
                      setSelectedOptionId(opt.id);
                      setRevealed(true);
                    }}
                    className={`rounded-lg border p-4 text-left transition-colors cursor-pointer disabled:cursor-default ${stateClass}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-medium text-slate-900 overflow-x-auto">
                        {activeCard.isProseQuiz ? (
                          <span>{opt.label}</span>
                        ) : (
                          <MathBlock latex={opt.label} />
                        )}
                      </div>
                      {revealed && opt.isCorrect && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          Верно
                        </span>
                      )}
                      {revealed && isChosen && !opt.isCorrect && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          Ловушка
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {revealed && selectedOption && (
              <div className="text-xs font-medium text-slate-700">
                {selectedOption.isCorrect
                  ? 'Точно в цель! Оцените уверенность, чтобы система запланировала следующий повтор.'
                  : 'Попались в типичную ловушку. Нажмите «Забыл / Ошибка», чтобы карточка вернулась через 2 шага.'}
              </div>
            )}
          </div>
        )}

        {/* Revealed Explanation + Leitner Rating Controls */}
        {revealed && (
          <div className="mt-6 space-y-5 border-t border-slate-100 pt-5">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-sm">
              <div className="py-1">
                <span className="block text-xs font-semibold text-slate-500">Словами для устного ответа</span>
                <p className="mt-1.5 text-slate-800 leading-relaxed">{activeCard.words}</p>
              </div>
              <div className="rounded-lg bg-amber-50/70 p-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Мнемонический чит-код
                </span>
                <p className="mt-1.5 text-slate-800 leading-relaxed">{activeCard.mnemonic}</p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs font-medium text-slate-500">
                Оценка памяти (клавиши 1, 2, 3):
              </span>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGrade('forgot')}
                  className="rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  1 · Забыл (через 2 шага)
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade('hard')}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  2 · С трудом (через 5 шагов)
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade('good')}
                  className="rounded-lg bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  3 · Уверенно (дальше)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
