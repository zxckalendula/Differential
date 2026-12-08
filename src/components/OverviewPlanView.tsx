import { ArrowRight, BookOpen, Brain, CheckCircle2, Clock, EyeOff, Flame, Layers } from 'lucide-react';
import { type FormulaCard } from '../data/calculusDeck';
import {
  buildEmergencyCramPlan,
  type ProgressMap,
  type TimeBudgetMinutes,
} from '../utils/memoryEngine';
import { MathBlock } from './MathBlock';

type AppTab = 'plan' | 'matrix' | 'sprint' | 'palace' | 'quiz';

interface OverviewPlanViewProps {
  budget: TimeBudgetMinutes;
  onBudgetChange: (b: TimeBudgetMinutes) => void;
  stats: {
    total: number;
    mastered: number;
    weakCount: number;
    attempted: number;
    percent: number;
  };
  weakCards: FormulaCard[];
  priorityTraps: FormulaCard[];
  progress: ProgressMap;
  onNavigate: (tab: AppTab, opts?: { sprintFilter?: 'all' | 'traps' }) => void;
  onResetProgress: () => void;
}

const CHEAT_TECHNIQUES = [
  {
    icon: Layers,
    title: '01. Чанкинг и правило «ко-»',
    meta: 'Сжимает 15 формул до 4 пар',
    body: 'Рабочая память удерживает 4 блока. Все функции на «ко-» (cos, cot, arccos, arccot) — точные копии своих пар с добавленным минусом. А √x и 1/x выводятся из xⁿ за 2 секунды.',
  },
  {
    icon: EyeOff,
    title: '02. Cloze-шторка (Active Recall)',
    meta: 'Убирает иллюзию узнавания',
    body: 'Простое чтение обманывает мозг. Закрытие критической части формулы (знака, знаменателя ln a или v²) заставляет мозг доставать ответ из памяти, увеличивая удержание в разы.',
  },
  {
    icon: Brain,
    title: '03. Дворец памяти (Method of Loci)',
    meta: 'Пространственная привязка',
    body: 'Мозг эволюционно лучше помнит маршруты, чем символы. Мы разместили все 34 пункта на 4 понятных станциях с визуальными якорями для контрпримеров |x| и x³.',
  },
  {
    icon: Flame,
    title: '04. Адаптивный Leitner + Interleaving',
    meta: 'Ноль времени на лёгкое',
    body: 'Знакомые формулы уходят в архив, а карточки с ошибкой возвращаются через 2 шага. В конце — перемешанный срез на 20 вопросов без подсказки контекста.',
  },
];

export function OverviewPlanView({
  budget,
  onBudgetChange,
  stats,
  weakCards,
  priorityTraps,
  onNavigate,
  onResetProgress,
}: OverviewPlanViewProps) {
  const plan = buildEmergencyCramPlan(budget);
  const panicList = weakCards.length > 0 ? weakCards : priorityTraps;

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-8">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Математический анализ · Опрос по производным · 34 пункта конспекта
            </p>
            <h1 className="headline-balance mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Экспресс-подготовка к опросу без зубрёжки вслепую
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 max-w-2xl">
              Вся ваша программа — от предела приращений до 15 табличных формул и подвохов вроде{' '}
              <MathBlock latex="y = |x|" /> и <MathBlock latex="y = x^3" /> — собрана в систему из четырёх научно доказанных техник ускоренного запоминания.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('sprint', { sprintFilter: 'all' })}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Запустить блиц-тренажёр</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('matrix')}
              className="text-sm font-semibold text-slate-700 hover:text-sky-700 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Паттерны и график
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="text-sm font-semibold text-slate-700 hover:text-sky-700 underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Симулятор 20 вопросов
            </button>
          </div>
        </div>

        {/* Right: Readiness + Emergency Timer Plan */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Готовность к опросу</span>
              {stats.attempted > 0 && (
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer"
                >
                  Сбросить прогресс
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                {stats.percent}%
              </span>
              <span className="text-sm text-slate-600 tabular-nums">
                Усвоено {stats.mastered} из {stats.total}
                {stats.attempted > 0 ? ` · Пройдено: ${stats.attempted}` : ''}
                {stats.weakCount > 0 ? ` · Ошибок: ${stats.weakCount}` : ''}
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-emerald-600 transition-all duration-200"
                style={{ width: `${Math.max(stats.percent, stats.attempted > 0 ? 4 : 0)}%` }}
              />
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <Clock className="h-4 w-4 text-sky-700" aria-hidden="true" />
                Сколько у вас времени?
              </span>
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {([15, 30, 60] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onBudgetChange(m)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      budget === m
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {m} мин
                  </button>
                ))}
              </div>
            </div>

            <ol className="mt-4 divide-y divide-slate-100">
              {plan.map((item) => (
                <li key={item.step}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.targetView)}
                    className="w-full text-left py-3 px-2 -mx-2 rounded-lg transition-colors hover:bg-slate-50 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {item.step}. {item.title}
                      </span>
                      <span className="font-mono text-xs font-medium text-sky-700 tabular-nums whitespace-nowrap shrink-0">
                        {item.minutes} мин
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {item.technique} — {item.description}
                    </p>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 4 Cheat-Code Memory Techniques */}
      <section aria-label="Четыре техники ускоренного запоминания">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">
            Почему эти 4 техники работают как чит-код
          </h2>
          <span className="text-xs text-slate-500 hidden sm:inline">
            По данным когнитивной психологии (Testing Effect, Method of Loci, Dual Coding)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {CHEAT_TECHNIQUES.map((tech) => {
            const Icon = tech.icon;
            return (
              <div
                key={tech.title}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-slate-500">
                    <span className="text-xs font-medium">{tech.meta}</span>
                    <Icon className="h-4 w-4 text-sky-700 shrink-0" aria-hidden="true" />
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-slate-900">{tech.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{tech.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Last-5-Min Panic Sheet */}
      <section
        aria-label="Шпаргалка последних 5 минут"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {weakCards.length > 0
                ? 'Сформировано на основе ваших ошибок в блице и тесте'
                : 'Главные ловушки знаков и теоретические подвохи'}
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Шпаргалка последних 5 минут перед опросом
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sprint', { sprintFilter: 'traps' })}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            <span>Отработать только ловушки</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
          {panicList.slice(0, 8).map((card) => (
            <div
              key={card.id}
              className="flex flex-col justify-between border-b border-slate-100 pb-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{card.sectionLabel}</span>
                  {card.hasMinusTrap ? (
                    <span className="font-semibold text-red-700">Ловушка знака «−»</span>
                  ) : (
                    <span className="font-medium text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Ключевой факт
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-sm font-bold text-slate-900">{card.title}</h3>
                <div className="mt-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-slate-900">
                  <MathBlock latex={card.fullLatex} display />
                </div>
              </div>
              <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-amber-800">Якорь:</span> {card.mnemonic}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
