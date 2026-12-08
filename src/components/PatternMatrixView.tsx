import { useState } from 'react';
import { Eye, EyeOff, RotateCcw } from 'lucide-react';
import { CALCULUS_DECK, type FormulaCard } from '../data/calculusDeck';
import { type ProgressMap } from '../utils/memoryEngine';
import { DerivativeSandbox } from './DerivativeSandbox';
import { MathBlock } from './MathBlock';

type MatrixFilter = 'all' | 'co-pairs' | 'power-clones' | 'rules' | 'theory';
type MaskMode = 'visible' | 'rhs-cloze' | 'traps-only';

interface PatternMatrixViewProps {
  progress: ProgressMap;
}

const MATRIX_FILTERS: { id: MatrixFilter; label: string }[] = [
  { id: 'all', label: 'Все 34 формулы' },
  { id: 'co-pairs', label: 'Пары и правило «ко-»' },
  { id: 'power-clones', label: '3 клона xⁿ и логарифмы' },
  { id: 'rules', label: '9 правил дифференцирования' },
  { id: 'theory', label: 'Смысл и ловушки теории' },
];

export function PatternMatrixView({ progress }: PatternMatrixViewProps) {
  const [filter, setFilter] = useState<MatrixFilter>('all');
  const [maskMode, setMaskMode] = useState<MaskMode>('rhs-cloze');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const cards = CALCULUS_DECK.filter((card) => {
    if (filter === 'co-pairs') {
      return card.chunkGroup === 'trig' || card.chunkGroup === 'inverse-trig';
    }
    if (filter === 'power-clones') {
      return card.chunkGroup === 'power-exp' || card.chunkGroup === 'log-exp';
    }
    if (filter === 'rules') return card.section === 'rules';
    if (filter === 'theory') return card.section === 'sense' || card.section === 'theory';
    return true;
  });

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isCardMasked = (card: FormulaCard) => {
    if (revealedIds[card.id]) return false;
    if (maskMode === 'visible') return false;
    if (maskMode === 'traps-only') return card.hasMinusTrap || card.section === 'theory';
    return true;
  };

  return (
    <div className="space-y-10">
      <DerivativeSandbox />

      <section aria-label="Матрица чанкинга и шторка Cloze">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Chunking &amp; Cloze Deletion · Нажмите на закрытую ячейку, чтобы проверить себя
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                Матрица паттернов и «шторка» формул
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Режим шторки">
                <button
                  type="button"
                  onClick={() => {
                    setMaskMode('visible');
                    setRevealedIds({});
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    maskMode === 'visible' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Показать всё</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMaskMode('rhs-cloze');
                    setRevealedIds({});
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    maskMode === 'rhs-cloze' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Шторка на ответах</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMaskMode('traps-only');
                    setRevealedIds({});
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    maskMode === 'traps-only' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Скрыть только ловушки
                </button>
              </div>

              {Object.keys(revealedIds).length > 0 && (
                <button
                  type="button"
                  onClick={() => setRevealedIds({})}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Снова закрыть</span>
                </button>
              )}
            </div>
          </div>

          {/* Chunking hack strip */}
          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3 border-b border-slate-100 pb-5 text-xs text-slate-700">
            <div>
              <span className="block font-semibold text-slate-900">Чит-код 1 · Правило «ко-»</span>
              <span className="mt-1 block text-slate-600 leading-relaxed">
                Все 4 функции на «ко-» (<MathBlock latex="\cos, \cot, \arccos, \operatorname{arccot}" />) — точная копия пары, но со знаком <strong className="text-red-700">минус</strong>.
              </span>
            </div>
            <div>
              <span className="block font-semibold text-slate-900">Чит-код 2 · Спуск и подъём ln a</span>
              <span className="mt-1 block text-slate-600 leading-relaxed">
                У показательной <MathBlock latex="(a^x)'" /> множитель <MathBlock latex="\ln a" /> <strong>сверху</strong>, а у логарифма <MathBlock latex="(\log_a x)'" /> — <strong>снизу</strong> в знаменателе.
              </span>
            </div>
            <div>
              <span className="block font-semibold text-slate-900">Чит-код 3 · 3 вывода из xⁿ</span>
              <span className="mt-1 block text-slate-600 leading-relaxed">
                <MathBlock latex="\sqrt{x} = x^{1/2}" /> и <MathBlock latex="1/x = x^{-1}" /> не нужно зубрить — они мгновенно считаются по правилу <MathBlock latex="n x^{n-1}" />.
              </span>
            </div>
          </div>

          {/* Section filter tabs */}
          <div className="mt-5 flex flex-wrap gap-2">
            {MATRIX_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === f.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Matrix Cards */}
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2">
            {cards.map((card) => {
              const masked = isCardMasked(card);
              const prog = progress[card.id];
              const isMastered = prog?.mastered;

              return (
                <div
                  key={card.id}
                  className="border-b border-slate-100 pb-5 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">
                        {card.sectionLabel}
                        {card.hasMinusTrap ? ' · Ловушка знака' : ''}
                      </span>
                      <span
                        className={`font-medium shrink-0 ${
                          isMastered ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {isMastered ? 'Усвоено' : 'Повтор'}
                      </span>
                    </div>

                    <h3 className="mt-1 text-sm font-bold text-slate-900">{card.title}</h3>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5">
                      <span className="text-slate-900 font-medium">
                        <MathBlock latex={card.lhsLatex} />
                      </span>
                      <span className="text-slate-400">=</span>

                      {masked ? (
                        <button
                          type="button"
                          onClick={() => toggleReveal(card.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-sky-400 bg-white px-3 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-50 transition-colors cursor-pointer"
                          aria-label={`Открыть ответ для ${card.title}`}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Вспомнить и открыть</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleReveal(card.id)}
                          className="text-left text-slate-900 hover:text-sky-800 transition-colors cursor-pointer"
                          title="Нажмите, чтобы снова скрыть"
                        >
                          <MathBlock latex={card.rhsLatex} />
                        </button>
                      )}
                    </div>

                    {card.conditionLatex && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Условие: <MathBlock latex={card.conditionLatex} />
                      </p>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 pt-1">
                    {masked ? (
                      <span>
                        <span className="font-semibold text-slate-800">Подсказка:</span> {card.clozeParts.hint}
                      </span>
                    ) : (
                      <span>
                        <span className="font-semibold text-amber-800">Якорь:</span> {card.mnemonic}
                      </span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
