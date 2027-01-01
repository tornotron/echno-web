'use client';

import { StatTile, StatTileGrid } from '@/components/shared/stat-tiles';
import { useMemo } from 'react';
import { Layers, WarehouseIcon, Ruler } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  CartesianGrid,
} from 'recharts';
import { Card } from '@/components/shadcn/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  CHART_PALETTE,
  type ChartConfig,
} from '@/components/shadcn/chart';
import type {
  Material,
  MaterialConsumption,
} from '@tornotron/echno-core/materials/types';
import { useMaterialsSummary } from '@/features/materials/hooks/use-materials-summary';
import {
  stockValueCaption,
  unavailableCaption,
} from '@/features/materials/lib/stock-summary-captions';
import { formatRupeesShort } from '@/lib/utils/currency';

interface MaterialsKpiStripProps {
  materials: Material[];
  consumptions: MaterialConsumption[];
}

function buildMonthlyTrend(consumptions: MaterialConsumption[], count: number) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const value = consumptions
      .filter((c) => {
        const cd = new Date(c.consumptionDate);
        return cd.getFullYear() === year && cd.getMonth() === month;
      })
      .reduce((sum, c) => sum + c.quantity, 0);
    return { month: d.toLocaleDateString('en-US', { month: 'short' }), value };
  });
}

export function MaterialsKpiStrip({
  materials,
  consumptions,
}: MaterialsKpiStripProps) {
  // All three figures below are the server's, totalled in the database
  // over the whole organization. None of them can be worked out from
  // `materials`: that array is GET /materials/web, which stops at 500 rows
  // and reports the cut in a header the API proxy does not forward, so a
  // sum over it is the value of 500 materials however large the catalogue
  // is and a set of its units counts only what those 500 are held in.
  // Both fail short, which is the direction nobody checks.
  const {
    materialCount,
    distinctUnits,
    totalStockValue,
    unvaluedHoldingCount,
    holdsWholeCatalogue,
    isLoading,
  } = useMaterialsSummary(materials.length);

  const compositionData = useMemo(() => {
    const groups = new Map<string, number>();
    for (const m of materials) {
      groups.set(m.unit, (groups.get(m.unit) ?? 0) + 1);
    }
    // Deliberately the loaded count, not the catalogue size: these are
    // percentages of the rows the donut is drawn from.
    const loaded = materials.length;
    return [...groups.entries()]
      .map(([name, count], i) => ({
        name,
        value: count,
        pct: loaded > 0 ? Math.round((count / loaded) * 100) : 0,
        fill: CHART_PALETTE[i % CHART_PALETTE.length],
      }))
      .toSorted((a, b) => b.value - a.value);
  }, [materials]);

  const compositionConfig: ChartConfig = useMemo(
    () =>
      Object.fromEntries(
        compositionData.map((d) => [d.name, { label: d.name, color: d.fill }])
      ),
    [compositionData]
  );

  const trendData = useMemo(
    () => buildMonthlyTrend(consumptions, 6),
    [consumptions]
  );

  const trendConfig: ChartConfig = {
    value: { label: 'Qty', color: CHART_PALETTE[0] },
  };

  return (
    <div className="space-y-4">
      <StatTileGrid>
        <StatTile
          label="Total Materials"
          icon={Layers}
          value={materialCount ?? '—'}
          hint={
            materialCount === undefined
              ? unavailableCaption(isLoading)
              : 'across all categories'
          }
        />
        <StatTile
          label="Total Stock Value"
          icon={WarehouseIcon}
          tone="blue"
          value={
            totalStockValue === undefined
              ? '—'
              : formatRupeesShort(totalStockValue)
          }
          hint={stockValueCaption({
            totalStockValue,
            unvaluedHoldingCount,
            isLoading,
          })}
        />
        <StatTile
          label="Unique Units"
          icon={Ruler}
          tone="green"
          value={distinctUnits ?? '—'}
          hint={
            distinctUnits === undefined
              ? unavailableCaption(isLoading)
              : 'material unit types'
          }
        />
      </StatTileGrid>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Composition by Unit */}
        <Card className="gap-2 p-5">
          <p className="text-sm font-semibold">Materials by unit</p>
          {!holdsWholeCatalogue && compositionData.length > 0 && (
            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              of the {materials.length} loaded
            </p>
          )}
          {compositionData.length === 0 ? (
            <p className="py-2 text-center text-xs text-zinc-400 dark:text-zinc-500">
              No data
            </p>
          ) : (
            <div className="flex min-h-0 flex-1 items-center gap-3">
              <ChartContainer
                config={compositionConfig}
                className="h-24 w-24 shrink-0"
              >
                <PieChart>
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideLabel nameKey="name" />}
                  />
                  <Pie
                    data={compositionData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={26}
                    outerRadius={42}
                    strokeWidth={0}
                  >
                    {compositionData.map((d) => (
                      <Cell key={d.name} fill={d.fill} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="flex-1 space-y-1 overflow-hidden">
                {compositionData.slice(0, 4).map((d) => (
                  <div
                    key={d.name}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <div
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: d.fill }}
                      />
                      <span className="truncate text-zinc-600 dark:text-zinc-400">
                        {d.name}
                      </span>
                    </div>
                    <span className="ml-1 shrink-0 font-medium text-zinc-500 dark:text-zinc-400">
                      {d.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Trend (Consumption) */}
        <Card className="gap-2 p-5">
          <p className="text-sm font-semibold">Consumption, last 6 months</p>
          <ChartContainer config={trendConfig} className="h-24 w-full">
            <LineChart data={trendData} margin={{ left: 0, right: 4 }}>
              <CartesianGrid
                vertical={false}
                strokeDasharray="3 3"
                stroke="var(--border)"
              />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                tickMargin={2}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                type="monotone"
                dataKey="value"
                stroke={CHART_PALETTE[0]}
                strokeWidth={1.5}
                dot={false}
                activeDot={{ r: 3 }}
              />
            </LineChart>
          </ChartContainer>
        </Card>
      </div>
    </div>
  );
}
