import { useEffect, useMemo, useState } from 'react';
import { CALCULUS_DECK } from './data/calculusDeck';
import {
  createInitialProgress,
  getMasteryStats,
  getWeakCards,
  rateCardProgress,
  type ProgressMap,
  type Rating,
  type TimeBudgetMinutes,
} from './utils/memoryEngine';
import { ExamQuizView } from './components/ExamQuizView';
import { MemoryPalaceView } from './components/MemoryPalaceView';
import { OverviewPlanView } from './components/OverviewPlanView';
import { PatternMatrixView } from './components/PatternMatrixView';
import { RapidSprintView } from './components/RapidSprintView';

type AppTab = 'plan' | 'matrix' | 'sprint' | 'palace' | 'quiz';

const STORAGE_KEY = 'calculus-memory-progress-v1';

function loadSavedProgress(): ProgressMap {
  const initial = createInitialProgress(CALCULUS_DECK);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw) as ProgressMap;
    return { ...initial, ...parsed };
  } catch {
    return initial;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'sprint' : 'plan';
  });
  const [sprintFilter, setSprintFilter] = useState<'all' | 'traps'>('all');
  const [budget, setBudget] = useState<TimeBudgetMinutes>(15);
  const [progress, setProgress] = useState<ProgressMap>(loadSavedProgress);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const stats = useMemo(() => getMasteryStats(CALCULUS_DECK, progress), [progress]);
  const weakCards = useMemo(() => getWeakCards(CALCULUS_DECK, progress), [progress]);
  const priorityTraps = useMemo(
    () => CALCULUS_DECK.filter((c) => c.hasMinusTrap || c.section === 'theory'),
    []
  );

  const handleRateCard = (cardId: string, rating: Rating) => {
    setProgress((prev) => {
      const current = prev[cardId] ?? {
        cardId,
        streak: 0,
        intervalOffset: 1,
        mistakes: 0,
        attempts: 0,
        mastered: false,
      };
      return {
        ...prev,
        [cardId]: rateCardProgress(current, rating),
      };
    });
  };

  const handleResetProgress = () => {
    const fresh = createInitialProgress(CALCULUS_DECK);
    setProgress(fresh);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleNavigate = (tab: AppTab, opts?: { sprintFilter?: 'all' | 'traps' }) => {
    if (opts?.sprintFilter) {
      setSprintFilter(opts.sprintFilter);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#plan"
            onClick={(e) => {
              e.preventDefault();
              handleNavigate('plan');
            }}
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Дифференциал
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav aria-label="Основная навигация" className="hidden md:flex items-center gap-7 text-sm font-medium">
            <a
              href="#plan"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('plan');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === 'plan'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-sky-700'
                  : 'text-slate-600'
              }`}
            >
              План
            </a>
            <a
              href="#matrix"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('matrix');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === 'matrix'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-sky-700'
                  : 'text-slate-600'
              }`}
            >
              Паттерны
            </a>
            <a
              href="#palace"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('palace');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === 'palace'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-sky-700'
                  : 'text-slate-600'
              }`}
            >
              Дворец памяти
            </a>
            <a
              href="#quiz"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('quiz');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                activeTab === 'quiz'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-sky-700'
                  : 'text-slate-600'
              }`}
            >
              Экзамен 20
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('sprint', { sprintFilter: 'all' })}
              className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Блиц-тренажёр
            </button>
          </div>
        </div>

        {/* Mobile Secondary Nav (non-sticky) */}
        <nav
          aria-label="Мобильная навигация"
          className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-100 px-6 py-2.5 text-xs font-medium"
        >
          <button
            type="button"
            onClick={() => handleNavigate('plan')}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'plan' ? 'text-sky-700 font-semibold' : 'text-slate-600'
            }`}
          >
            План
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('matrix')}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'matrix' ? 'text-sky-700 font-semibold' : 'text-slate-600'
            }`}
          >
            Паттерны
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('palace')}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'palace' ? 'text-sky-700 font-semibold' : 'text-slate-600'
            }`}
          >
            Дворец памяти
          </button>
          <button
            type="button"
            onClick={() => handleNavigate('quiz')}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'quiz' ? 'text-sky-700 font-semibold' : 'text-slate-600'
            }`}
          >
            Экзамен 20
          </button>
        </nav>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 py-8">
        {activeTab === 'plan' && (
          <OverviewPlanView
            budget={budget}
            onBudgetChange={setBudget}
            stats={stats}
            weakCards={weakCards}
            priorityTraps={priorityTraps}
            progress={progress}
            onNavigate={handleNavigate}
            onResetProgress={handleResetProgress}
          />
        )}

        {activeTab === 'matrix' && <PatternMatrixView progress={progress} />}

        {activeTab === 'sprint' && (
          <RapidSprintView
            deck={CALCULUS_DECK}
            progress={progress}
            initialFilter={sprintFilter}
            onRateCard={handleRateCard}
            stats={stats}
          />
        )}

        {activeTab === 'palace' && <MemoryPalaceView />}

        {activeTab === 'quiz' && (
          <ExamQuizView
            deck={CALCULUS_DECK}
            progress={progress}
            onRateCard={handleRateCard}
            onGoToTrapSprint={() => handleNavigate('sprint', { sprintFilter: 'traps' })}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
          <span>Дифференциал · Подготовка к опросу по производным (34 пункта)</span>
          <span className="tabular-nums">
            Усвоено: {stats.mastered} / {stats.total}
          </span>
        </div>
      </footer>
    </div>
  );
}
