import { useState } from 'react';
import { Compass, Eye, EyeOff, MapPin } from 'lucide-react';
import { CALCULUS_DECK, LOCI_STATIONS } from '../data/calculusDeck';
import { MathBlock } from './MathBlock';

export function MemoryPalaceView() {
  const [stationId, setStationId] = useState<1 | 2 | 3 | 4>(1);
  const [memoryCheckMode, setMemoryCheckMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const activeStation = LOCI_STATIONS.find((s) => s.id === stationId) ?? LOCI_STATIONS[0];
  const stationCards = CALCULUS_DECK.filter((c) => c.lociStation === stationId);

  const toggleCard = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-8">
      {/* Header & Station Tabs */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Method of Loci · Пространственное кодирование для мгновенного устного ответа
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Дворец памяти: 4 станции маршрута
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              setMemoryCheckMode((v) => !v);
              setRevealedIds({});
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              memoryCheckMode
                ? 'bg-sky-700 text-white hover:bg-sky-800'
                : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            {memoryCheckMode ? (
              <>
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Показать все формулы</span>
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                <span>Пройти маршрут по памяти</span>
              </>
            )}
          </button>
        </div>

        {/* 4 Station Navigation Buttons */}
        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {LOCI_STATIONS.map((st) => {
            const active = st.id === stationId;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStationId(st.id);
                  setRevealedIds({});
                }}
                className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-sky-600 bg-sky-50/70 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="block text-sm font-bold">{st.name}</span>
                <span className="mt-1 block text-xs text-slate-600 line-clamp-2">{st.subtitle}</span>
              </button>
            );
          })}
        </div>

        {/* Scene Anchor Banner */}
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-5">
          <div className="flex items-start gap-3">
            <Compass className="h-5 w-5 text-sky-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Визуальная сцена: {activeStation.name}
              </h2>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                {activeStation.imageCue}
              </p>
              <p className="mt-2 text-xs font-medium text-sky-800">
                Главное правило станции: {activeStation.ruleSummary}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Spatial Anchors List */}
      <section aria-label="Якоря выбранной станции" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {stationCards.map((card, index) => {
          const isHidden = memoryCheckMode && !revealedIds[card.id];

          return (
            <div
              key={card.id}
              className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                    Локация {index + 1}: {card.lociAnchor}
                  </span>
                  {card.hasMinusTrap && (
                    <span className="font-semibold text-red-700 shrink-0">Минус!</span>
                  )}
                </div>

                <h3 className="mt-2 text-base font-bold text-slate-900">{card.title}</h3>

                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  {isHidden ? (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-600">
                        Представьте «{card.lociAnchor}» и назовите формулу вслух
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCard(card.id)}
                        className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Проверить
                      </button>
                    </div>
                  ) : (
                    <div className="text-slate-900">
                      <MathBlock latex={card.fullLatex} display />
                    </div>
                  )}
                </div>
              </div>

              <div className="text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                <span className="font-semibold text-amber-800">Образ-крючок:</span> {card.mnemonic}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
