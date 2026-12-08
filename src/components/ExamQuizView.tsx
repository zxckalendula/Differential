import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, Timer, XCircle } from 'lucide-react';
import { type FormulaCard } from '../data/calculusDeck';
import {
  buildInterleavedQuiz,
  type ProgressMap,
  type Rating,
} from '../utils/memoryEngine';
import { MathBlock } from './MathBlock';

interface ExamQuizViewProps {
  deck: FormulaCard[];
  progress: ProgressMap;
  onRateCard: (cardId: string, rating: Rating) => void;
  onGoToTrapSprint: () => void;
}

export function ExamQuizView({
  deck,
  progress,
  onRateCard,
  onGoToTrapSprint,
}: ExamQuizViewProps) {
  const [seed, setSeed] = useState(42);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Record<number, string>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(
    () => buildInterleavedQuiz(deck, progress, 20, seed),
    // Keep stable during an active quiz run; re-generate only when seed changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [deck, seed]
  );

  useEffect(() => {
    if (finished) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [finished, seed]);

  const currentQuestion = questions[currentIndex];
  const chosenOptionId = selectedIds[currentIndex];
  const hasAnsweredCurrent = Boolean(chosenOptionId);

  const handleSelectOption = (optionId: string, isCorrect: boolean) => {
    if (hasAnsweredCurrent) return;
    setSelectedIds((prev) => ({ ...prev, [currentIndex]: optionId }));
    onRateCard(currentQuestion.card.id, isCorrect ? 'good' : 'forgot');
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
    }
  };

  const handleRestart = () => {
    setSeed((s) => s + 31);
    setCurrentIndex(0);
    setSelectedIds({});
    setElapsedSec(0);
    setFinished(false);
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const correctCount = questions.reduce((acc, q, idx) => {
    const chosen = selectedIds[idx];
    const ok = q.options.find((o) => o.id === chosen)?.isCorrect;
    return acc + (ok ? 1 : 0);
  }, 0);

  if (finished) {
    const missedQuestions = questions.filter((q, idx) => {
      const chosen = selectedIds[idx];
      return !q.options.find((o) => o.id === chosen)?.isCorrect;
    });
    const accuracy = Math.round((correctCount / questions.length) * 100);

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-8">
          <p className="text-xs font-medium text-slate-500">
            Итог симуляции опроса · Interleaving
          </p>
          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-baseline sm:justify-between">
            <h1 className="text-3xl font-extrabold text-slate-900 tabular-nums">
              Результат: {correctCount} из {questions.length} ({accuracy}%)
            </h1>
            <span className="font-mono text-sm text-slate-600 tabular-nums">
              Время: {formatTime(elapsedSec)}
            </span>
          </div>

          <p className="mt-3 text-sm text-slate-600">
            {missedQuestions.length === 0
              ? 'Идеальное прохождение! Все 20 вопросов без единой ошибки в знаках и теории.'
              : `Вы допустили ${missedQuestions.length} ош. — эти карточки автоматически подняты наверх очереди в блиц-тренажёре и добавлены в шпаргалку.`}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Новый вариант (20 вопросов)</span>
            </button>
            {missedQuestions.length > 0 && (
              <button
                type="button"
                onClick={onGoToTrapSprint}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span>Добить ошибки в блице</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>

        {missedQuestions.length > 0 && (
          <section aria-label="Разбор ошибок" className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Разбор промахов ({missedQuestions.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {missedQuestions.map(({ card }) => (
                <div key={card.id} className="rounded-lg border border-red-200 bg-red-50/40 p-4 space-y-2">
                  <span className="text-xs font-medium text-red-700">{card.sectionLabel}</span>
                  <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                  <div className="rounded-md bg-white border border-slate-200 px-3 py-2">
                    <MathBlock latex={card.fullLatex} display />
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    <strong>Якорь:</strong> {card.mnemonic}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Exam Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3.5">
        <div className="flex items-center gap-4">
          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
            Вопрос {currentIndex + 1} / {questions.length}
          </span>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Смешанный порядок (Interleaving)
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono text-sm text-slate-700 tabular-nums">
            <Timer className="h-4 w-4 text-sky-700" aria-hidden="true" />
            {formatTime(elapsedSec)}
          </span>
          <button
            type="button"
            onClick={handleRestart}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
          >
            Перемешать заново
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full bg-sky-700 transition-all duration-200"
          style={{ width: `${((currentIndex + (hasAnsweredCurrent ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="text-xs font-medium text-slate-500">
          {currentQuestion.card.sectionLabel}
          {currentQuestion.card.hasMinusTrap ? ' · Осторожно, знак!' : ''}
        </p>
        <h2 className="mt-1.5 text-xl font-bold text-slate-900">{currentQuestion.card.title}</h2>
        <p className="mt-2 text-base text-slate-700">{currentQuestion.card.prompt}</p>

        {!currentQuestion.card.isProseQuiz && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center">
            <MathBlock latex={currentQuestion.card.lhsLatex} display />
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {currentQuestion.options.map((opt) => {
            const isChosen = chosenOptionId === opt.id;
            let cls = 'border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/30';
            if (hasAnsweredCurrent) {
              if (opt.isCorrect) cls = 'border-emerald-500 bg-emerald-50/70';
              else if (isChosen) cls = 'border-red-500 bg-red-50/70';
              else cls = 'border-slate-200 bg-slate-50 opacity-55';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={hasAnsweredCurrent}
                onClick={() => handleSelectOption(opt.id, opt.isCorrect)}
                className={`rounded-lg border p-4 text-left transition-colors cursor-pointer disabled:cursor-default ${cls}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-medium text-slate-900 overflow-x-auto">
                    {opt.isProse ? <span>{opt.label}</span> : <MathBlock latex={opt.label} />}
                  </div>
                  {hasAnsweredCurrent && opt.isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Верно
                    </span>
                  )}
                  {hasAnsweredCurrent && isChosen && !opt.isCorrect && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Ошибка
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {hasAnsweredCurrent && (
          <div className="mt-6 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-700 leading-relaxed max-w-2xl">
              <strong className="text-slate-900">Пояснение:</strong> {currentQuestion.card.words}{' '}
              <span className="text-amber-800 font-medium">({currentQuestion.card.mnemonic})</span>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{currentIndex + 1 >= questions.length ? 'Завершить и подвести итог' : 'Следующий вопрос'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
