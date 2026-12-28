import { useState } from 'react';
import { RevenueSeriesPoint } from '../types';
import { formatARS } from '../data/mockData';

interface RevenueChartProps {
  data: RevenueSeriesPoint[];
}

export function AdminRevenueChart({ data }: RevenueChartProps) {
  const [selectedIndex, setSelectedIndex] = useState(data.length - 1);
  const selected = data[selectedIndex] ?? data[data.length - 1];
  const maxTotal = Math.max(
    ...data.map((d) => d.plansArs + d.featuredArs),
    1,
  );

  const chartHeight = 168;
  const barWidth = 36;
  const gap = 30;
  const paddingLeft = 10;
  const paddingRight = 10;
  const svgWidth = paddingLeft + paddingRight + data.length * barWidth + (data.length - 1) * gap;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Evolución de ingresos de la plataforma · {selected.month} 2026
          </p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
            {formatARS(selected.plansArs + selected.featuredArs)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#5B3DF5]" aria-hidden="true" />
            Planes {formatARS(selected.plansArs)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#D91A5B]" aria-hidden="true" />
            Destacados {formatARS(selected.featuredArs)}
          </span>
          <span className="text-slate-400 dark:text-slate-500">·</span>
          <span>{selected.activeBusinesses} comercios</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${chartHeight + 30}`}
          className="w-full min-w-[380px] h-52"
          role="img"
          aria-label="Gráfico mensual de ingresos por planes y destacados"
        >
          {[0.25, 0.5, 0.75, 1].map((step) => {
            const y = chartHeight - step * chartHeight;
            return (
              <line
                key={step}
                x1={0}
                x2={svgWidth}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray="3 4"
                strokeWidth="1"
              />
            );
          })}

          {data.map((point, idx) => {
            const x = paddingLeft + idx * (barWidth + gap);
            const plansH = Math.max(4, (point.plansArs / maxTotal) * (chartHeight - 10));
            const featH = Math.max(4, (point.featuredArs / maxTotal) * (chartHeight - 10));
            const totalY = chartHeight - plansH - featH;
            const isActive = idx === selectedIndex;

            return (
              <g
                key={point.month}
                onClick={() => setSelectedIndex(idx)}
                onMouseEnter={() => setSelectedIndex(idx)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${point.month}: ${formatARS(point.plansArs + point.featuredArs)}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedIndex(idx);
                  }
                }}
              >
                <rect
                  x={x - 8}
                  y={0}
                  width={barWidth + 16}
                  height={chartHeight + 24}
                  rx={8}
                  className={
                    isActive
                      ? 'fill-slate-100/90 dark:fill-slate-800/60 transition-colors'
                      : 'fill-transparent hover:fill-slate-100/50 dark:hover:fill-slate-800/30 transition-colors'
                  }
                />
                {/* Plans bottom segment */}
                <rect
                  x={x}
                  y={chartHeight - plansH}
                  width={barWidth}
                  height={plansH}
                  rx={4}
                  fill={isActive ? '#5B3DF5' : '#8B74FA'}
                  className="transition-opacity"
                />
                {/* Featured top segment */}
                <rect
                  x={x}
                  y={totalY}
                  width={barWidth}
                  height={featH}
                  rx={4}
                  fill={isActive ? '#D91A5B' : '#E8739A'}
                  className="transition-opacity"
                />
                <text
                  x={x + barWidth / 2}
                  y={chartHeight + 18}
                  textAnchor="middle"
                  className={`text-[11px] font-medium ${
                    isActive
                      ? 'fill-slate-900 dark:fill-slate-100 font-semibold'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {point.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
