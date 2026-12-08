import { useState } from 'react';
import { MathBlock } from './MathBlock';

type DemoFuncId = 'parabola' | 'abs' | 'cubic';

interface DemoFunction {
  id: DemoFuncId;
  label: string;
  latex: string;
  takeaway: string;
  evalFn: (x: number) => number;
  slopeFn: (x: number) => number | null;
  defaultX0: number;
  xRange: [number, number];
}

const DEMO_FUNCTIONS: DemoFunction[] = [
  {
    id: 'parabola',
    label: 'Гладкая кривая: f(x) = 0.35x² + 0.4',
    latex: 'f(x) = 0.35x^2 + 0.4',
    takeaway: 'При Δx → 0 секущая поворачивается и сливается с касательной. Наклон k = tan α = f′(x₀).',
    evalFn: (x) => 0.35 * x * x + 0.4,
    slopeFn: (x) => 0.7 * x,
    defaultX0: 1.0,
    xRange: [-2.2, 2.6],
  },
  {
    id: 'abs',
    label: 'Ловушка излома: y = |x| в x₀ = 0',
    latex: 'y = |x|',
    takeaway: 'Функция непрерывна в 0, но слева наклон −1, а справа +1. Предела нет — производная не существует!',
    evalFn: (x) => Math.abs(x),
    slopeFn: (x) => (Math.abs(x) < 0.01 ? null : x > 0 ? 1 : -1),
    defaultX0: 0,
    xRange: [-2.2, 2.2],
  },
  {
    id: 'cubic',
    label: 'Ловушка Ферма: y = x³ в x₀ = 0',
    latex: 'y = x^3',
    takeaway: 'В точке x₀ = 0 касательная горизонтальна (f′(0) = 0), но функция продолжает расти — экстремума нет.',
    evalFn: (x) => 0.25 * x * x * x,
    slopeFn: (x) => 0.75 * x * x,
    defaultX0: 0,
    xRange: [-2.2, 2.2],
  },
];

export function DerivativeSandbox() {
  const [funcId, setFuncId] = useState<DemoFuncId>('parabola');
  const [x0, setX0] = useState<number>(1.0);
  const [dx, setDx] = useState<number>(1.1);

  const active = DEMO_FUNCTIONS.find((f) => f.id === funcId) ?? DEMO_FUNCTIONS[0];

  const handleSelectFunc = (id: DemoFuncId) => {
    const next = DEMO_FUNCTIONS.find((f) => f.id === id) ?? DEMO_FUNCTIONS[0];
    setFuncId(id);
    setX0(next.defaultX0);
    setDx(id === 'parabola' ? 1.1 : 0.8);
  };

  const y0 = active.evalFn(x0);
  const x1 = x0 + dx;
  const y1 = active.evalFn(x1);
  const dy = y1 - y0;
  const secantSlope = Math.abs(dx) > 0.0001 ? dy / dx : 0;
  const trueSlope = active.slopeFn(x0);
  const angleDeg = (Math.atan(secantSlope) * 180) / Math.PI;

  // SVG coordinate transform: x in [-2.6, 2.8], y in [-1.6, 3.2]
  const width = 620;
  const height = 340;
  const padL = 44;
  const padR = 24;
  const padT = 20;
  const padB = 34;

  const xMin = -2.5;
  const xMax = 2.8;
  const yMin = -1.6;
  const yMax = 3.2;

  const toPxX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * (width - padL - padR);
  const toPxY = (y: number) => height - padB - ((y - yMin) / (yMax - yMin)) * (height - padT - padB);

  const curvePoints: string[] = [];
  const steps = 110;
  for (let i = 0; i <= steps; i++) {
    const cx = xMin + (i / steps) * (xMax - xMin);
    const cy = active.evalFn(cx);
    if (cy >= yMin - 0.5 && cy <= yMax + 0.5) {
      curvePoints.push(`${curvePoints.length === 0 ? 'M' : 'L'}${toPxX(cx).toFixed(1)},${toPxY(cy).toFixed(1)}`);
    }
  }
  const curvePath = curvePoints.join(' ');

  // Secant line extended across visible domain
  const secYLeft = y0 + secantSlope * (xMin - x0);
  const secYRight = y0 + secantSlope * (xMax - x0);

  // Tangent line if exists
  const tanYLeft = trueSlope !== null ? y0 + trueSlope * (xMin - x0) : 0;
  const tanYRight = trueSlope !== null ? y0 + trueSlope * (xMax - x0) : 0;

  return (
    <section
      aria-label="Интерактивный симулятор смысла производной"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Dual Coding · Геометрический смысл и контрпримеры
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Симулятор предела <MathBlock latex="\Delta x \to 0" />
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Выбор графика">
          {DEMO_FUNCTIONS.map((fn) => {
            const isActive = fn.id === funcId;
            return (
              <button
                key={fn.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectFunc(fn.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {fn.id === 'parabola' && 'Касательная f′(x₀)'}
                {fn.id === 'abs' && 'Излом y = |x|'}
                {fn.id === 'cubic' && 'Полка y = x³'}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        {/* Left Interactive Stage (~62%) */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-lg bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 text-xs text-slate-600">
            <span className="font-medium text-slate-900">
              <MathBlock latex={active.latex} />
            </span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 bg-amber-600" aria-hidden="true" />
                <span>Секущая (Δy/Δx)</span>
              </span>
              {trueSlope !== null ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-0.5 w-4 bg-sky-600" aria-hidden="true" />
                  <span>Касательная f′(x₀)</span>
                </span>
              ) : (
                <span className="text-red-700 font-medium">Касательной нет</span>
              )}
            </div>
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto rounded-md bg-white"
            role="img"
            aria-label={`График функции ${active.label}`}
          >
            {/* Grid */}
            {[-2, -1, 0, 1, 2].map((gx) => (
              <line
                key={`gx-${gx}`}
                x1={toPxX(gx)}
                y1={padT}
                x2={toPxX(gx)}
                y2={height - padB}
                stroke={gx === 0 ? '#94a3b8' : '#f1f5f9'}
                strokeWidth={gx === 0 ? 1.5 : 1}
              />
            ))}
            {[-1, 0, 1, 2, 3].map((gy) => (
              <line
                key={`gy-${gy}`}
                x1={padL}
                y1={toPxY(gy)}
                x2={width - padR}
                y2={toPxY(gy)}
                stroke={gy === 0 ? '#94a3b8' : '#f1f5f9'}
                strokeWidth={gy === 0 ? 1.5 : 1}
              />
            ))}

            {/* Axis labels */}
            <text x={width - padR - 6} y={toPxY(0) - 6} fontSize="11" fill="#64748b" fontFamily="monospace">
              x
            </text>
            <text x={toPxX(0) + 6} y={padT + 12} fontSize="11" fill="#64748b" fontFamily="monospace">
              y
            </text>

            {/* True tangent line */}
            {trueSlope !== null && (
              <line
                x1={toPxX(xMin)}
                y1={toPxY(tanYLeft)}
                x2={toPxX(xMax)}
                y2={toPxY(tanYRight)}
                stroke="#0284c7"
                strokeWidth="2"
                opacity="0.85"
              />
            )}

            {/* Right triangle legs dx & dy */}
            <line
              x1={toPxX(x0)}
              y1={toPxY(y0)}
              x2={toPxX(x1)}
              y2={toPxY(y0)}
              stroke="#059669"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <line
              x1={toPxX(x1)}
              y1={toPxY(y0)}
              x2={toPxX(x1)}
              y2={toPxY(y1)}
              stroke="#dc2626"
              strokeWidth="2"
              strokeDasharray="4 3"
            />

            {/* Function curve */}
            <path d={curvePath} fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinejoin="round" />

            {/* Secant line */}
            <line
              x1={toPxX(xMin)}
              y1={toPxY(secYLeft)}
              x2={toPxX(xMax)}
              y2={toPxY(secYRight)}
              stroke="#d97706"
              strokeWidth="2"
              strokeDasharray="6 4"
            />

            {/* Points (x0, y0) and (x0+dx, y1) */}
            <circle cx={toPxX(x0)} cy={toPxY(y0)} r="5.5" fill="#0284c7" stroke="#ffffff" strokeWidth="2" />
            <circle cx={toPxX(x1)} cy={toPxY(y1)} r="5" fill="#d97706" stroke="#ffffff" strokeWidth="2" />

            {/* Annotations with crisp white halo */}
            <text
              x={toPxX((x0 + x1) / 2)}
              y={toPxY(y0) + (dy >= 0 ? 16 : -8)}
              fontSize="11"
              fill="#047857"
              stroke="#ffffff"
              strokeWidth="3"
              paintOrder="stroke"
              textAnchor="middle"
              fontWeight="600"
            >
              Δx = {dx.toFixed(2)}
            </text>
            <text
              x={toPxX(x1) + (dx >= 0 ? 8 : -8)}
              y={toPxY((y0 + y1) / 2)}
              fontSize="11"
              fill="#b91c1c"
              stroke="#ffffff"
              strokeWidth="3"
              paintOrder="stroke"
              textAnchor={dx >= 0 ? 'start' : 'end'}
              fontWeight="600"
            >
              Δy = {dy.toFixed(2)}
            </text>
          </svg>
        </div>

        {/* Right Control & Concept Deck (~38%) */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="dx-slider" className="font-medium text-slate-800">
                  Шаг приращения Δx
                </label>
                <span className="font-mono text-sm font-semibold text-sky-700 tabular-nums">
                  {dx.toFixed(2)}
                </span>
              </div>
              <input
                id="dx-slider"
                type="range"
                min={funcId === 'abs' ? -1.4 : 0.02}
                max={1.5}
                step={0.02}
                value={dx}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setDx(Math.abs(val) < 0.02 ? (val >= 0 ? 0.02 : -0.02) : val);
                }}
                className="mt-2 w-full accent-sky-600 cursor-pointer"
              />
              <div className="mt-1 flex justify-between text-xs text-slate-500">
                <span>{funcId === 'abs' ? 'Слева (−1.4)' : 'К нулю (0.02)'}</span>
                <span>Справа (+1.5)</span>
              </div>
            </div>

            {funcId === 'parabola' && (
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="x0-slider" className="font-medium text-slate-800">
                    Точка касания x₀
                  </label>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {x0.toFixed(1)}
                  </span>
                </div>
                <input
                  id="x0-slider"
                  type="range"
                  min={-1.5}
                  max={1.8}
                  step={0.1}
                  value={x0}
                  onChange={(e) => setX0(parseFloat(e.target.value))}
                  className="mt-2 w-full accent-slate-800 cursor-pointer"
                />
              </div>
            )}

            {/* Live numerical table */}
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="block text-xs text-slate-500">Наклон секущей (Δy/Δx)</span>
                  <span className="mt-0.5 block font-mono text-base font-semibold text-amber-700 tabular-nums">
                    {secantSlope.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Угол наклона α</span>
                  <span className="mt-0.5 block font-mono text-base font-semibold text-slate-900 tabular-nums">
                    {angleDeg.toFixed(1)}°
                  </span>
                </div>
                <div className="col-span-2 border-t border-slate-200 pt-2.5">
                  <span className="block text-xs text-slate-500">Истинная производная f′(x₀)</span>
                  <span className="mt-0.5 block font-mono text-base font-semibold text-sky-700 tabular-nums">
                    {trueSlope === null ? 'Не существует (слева −1 ≠ справа +1)' : `${trueSlope.toFixed(2)} (= tan α)`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 text-sm text-slate-700 leading-relaxed">
            <span className="block text-xs font-semibold text-slate-900 mb-1">
              Вывод для устного опроса
            </span>
            {active.takeaway}
          </div>
        </div>
      </div>
    </section>
  );
}
