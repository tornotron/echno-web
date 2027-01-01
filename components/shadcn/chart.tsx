'use client';

// ─── Re-export base primitives ────────────────────────────────────────────────
export * from '@/components/ui/chart';

// ─── Variant additions ────────────────────────────────────────────────────────
import * as React from 'react';
import { cn } from '@/lib/utils/index';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/shadcn/card';
import {
  ChartContainer as BaseChartContainer,
  type ChartConfig,
} from '@/components/ui/chart';
import * as RechartsPrimitive from 'recharts';

type ChartProps = React.ComponentProps<typeof BaseChartContainer>;
type ChartDatum = Record<string, unknown>;
const compactNumber = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 1,
  notation: 'compact',
});

type ChartElementProps = {
  children?: React.ReactNode;
  data?: ChartDatum[];
  dataKey?: string | ((row: ChartDatum) => unknown);
  dot?: unknown;
  isAnimationActive?: boolean;
  minTickGap?: number;
  tickFormatter?: (value: unknown, index: number) => string;
  type?: 'category' | 'number';
};

const seriesTypes = new Set<React.ElementType>([
  RechartsPrimitive.Area,
  RechartsPrimitive.Bar,
  RechartsPrimitive.Line,
  RechartsPrimitive.Pie,
  RechartsPrimitive.RadialBar,
  RechartsPrimitive.Scatter,
  RechartsPrimitive.Treemap,
]);

function chartDataStatus(
  node: React.ReactNode,
  parentData?: ChartDatum[]
): boolean | undefined {
  if (!React.isValidElement<ChartElementProps>(node)) return;
  const data = node.props.data ?? parentData;
  const key = node.props.dataKey;
  if (data && key && seriesTypes.has(node.type as React.ElementType)) {
    return data.some((row) => {
      const value = typeof key === 'function' ? key(row) : row[key];
      return typeof value === 'number' && Number.isFinite(value) && value !== 0;
    });
  }
  const states: boolean[] = [];
  React.Children.forEach(node.props.children, (child) => {
    const status = chartDataStatus(child, data);
    if (status !== undefined) states.push(status);
  });
  if (states.length > 0) return states.includes(true);
  if (node.props.data?.length === 0) return false;
}

function prepareChart(
  node: React.ReactNode,
  width: number,
  parentData?: ChartDatum[]
): React.ReactNode {
  if (!React.isValidElement<ChartElementProps>(node)) return node;
  const data = node.props.data ?? parentData;
  const isSeries = seriesTypes.has(node.type as React.ElementType);
  const isAxis =
    node.type === RechartsPrimitive.XAxis ||
    node.type === RechartsPrimitive.YAxis;
  const maxLabelLength = width < 400 ? 10 : 17;
  const tickFormatter = (value: unknown, index: number) => {
    if (node.props.tickFormatter) return node.props.tickFormatter(value, index);
    if (typeof value === 'number')
      return Math.abs(value) >= 100_000
        ? compactNumber.format(value)
        : String(value);
    const label = typeof value === 'string' ? value : '';
    return label.length > maxLabelLength
      ? label.slice(0, maxLabelLength - 1) + '…'
      : label;
  };
  return React.cloneElement(node, {
    ...(node.props.data
      ? {
          data: node.props.data.map((row) =>
            Object.fromEntries(
              Object.entries(row).map(([key, value]) => [
                key,
                typeof value === 'number' && !Number.isFinite(value)
                  ? null
                  : value,
              ])
            )
          ),
        }
      : {}),
    ...(isAxis && { minTickGap: node.props.minTickGap ?? 8, tickFormatter }),
    ...(isSeries && { isAnimationActive: false }),
    ...(data?.length === 1 &&
      (node.type === RechartsPrimitive.Line ||
        node.type === RechartsPrimitive.Area) && { dot: { r: 4 } }),
    ...(node.props.children && {
      children: React.Children.map(node.props.children, (child) =>
        prepareChart(child, width, data)
      ),
    }),
  });
}

function ChartEmpty({ className, children }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'text-muted-foreground flex min-h-0 items-center justify-center px-4 text-center text-sm',
        className
      )}
      role="status"
    >
      {children}
    </div>
  );
}

function ChartContainer({ children, className, config, ...props }: ChartProps) {
  const summary = Object.values(config)
    .flatMap(({ label }) => (typeof label === 'string' ? [label] : []))
    .join(', ');
  if (chartDataStatus(children) === false) {
    return (
      <ChartEmpty className={cn('aspect-video w-full', className)}>
        {summary ? `No data for ${summary}` : 'No chart data available'}
      </ChartEmpty>
    );
  }

  return (
    <MeasuredChart
      className={className}
      label={summary || 'Chart'}
      config={config}
      {...props}
    >
      {children}
    </MeasuredChart>
  );
}

function MeasuredChart({
  children,
  className,
  label,
  ...props
}: ChartProps & { label: string }) {
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  const measure = React.useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const update = ({ height, width }: { height: number; width: number }) => {
      const next = { height: Math.round(height), width: Math.round(width) };
      setSize((previous) =>
        previous.height === next.height && previous.width === next.width
          ? previous
          : next
      );
    };
    update(node.getBoundingClientRect());
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => update(entry.contentRect));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-label={props['aria-label'] ?? label}
      className={cn('relative aspect-video w-full min-w-0', className)}
      ref={measure}
      role="group"
    >
      {size.width > 0 && size.height > 0 && (
        <RechartsPrimitive.ResponsiveContainer
          width={size.width}
          height={size.height}
        >
          <BaseChartContainer {...props} className="absolute inset-0 size-full">
            {prepareChart(children, size.width) as ChartProps['children']}
          </BaseChartContainer>
        </RechartsPrimitive.ResponsiveContainer>
      )}
    </div>
  );
}

// ─── Shared palette ───────────────────────────────────────────────────────────

/**
 * 10-colour categorical palette shared across all chart modules.
 * Index-stable — add new colours at the end only.
 */
export const CHART_PALETTE = [
  'var(--chart-1)', // action
  'var(--chart-positive)',
  'var(--chart-2)', // signal
  'var(--chart-negative)',
  'var(--chart-3)', // structure
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-caution)',
  'var(--action-300)',
  'var(--chart-neutral)',
] as const;

export type ChartPaletteColor = (typeof CHART_PALETTE)[number];

// ─── Size + variant maps ──────────────────────────────────────────────────────

/**
 * Size variants — maps to a fixed container height.
 * `xs`  = sparklines / mini embeds  (100 px)
 * `sm`  = compact cards             (160 px)
 * `md`  = standard card (default)   (220 px)
 * `lg`  = large card                (280 px)
 * `xl`  = full-section chart        (360 px)
 * `2xl` = hero / full-height        (480 px)
 */
const CHART_SIZES = {
  xs: 'h-[100px]',
  sm: 'h-[160px]',
  md: 'h-[220px]',
  lg: 'h-[280px]',
  xl: 'h-[360px]',
  '2xl': 'h-[480px]',
} as const;

export type ChartSize = keyof typeof CHART_SIZES;

/**
 * Visual variant for ChartCard.
 *
 * `default` – bordered panel card (Card variant="panel").
 * `ghost`   – no card border/background; floats inside a parent container.
 * `outline` – thin border ring, no panel elevation.
 */
export type ChartVariant = 'default' | 'ghost' | 'outline';

// ─── ChartCard ────────────────────────────────────────────────────────────────

interface ChartCardProps {
  title: string;
  description?: string;
  /** Container height — defaults to 'md' (220 px) */
  size?: ChartSize;
  /** Visual style — defaults to 'default' (bordered panel card) */
  variant?: ChartVariant;
  /** Slot for a toggle, select, or action button in the card header */
  headerAction?: React.ReactNode;
  config: ChartConfig;
  /** Must be a single recharts chart element (BarChart, LineChart, etc.) */
  children: React.ComponentProps<
    typeof RechartsPrimitive.ResponsiveContainer
  >['children'];
  /** Applied to the outer wrapper — use for col-span, extra spacing, etc. */
  className?: string;
  /** Applied to the inner ChartContainer div */
  chartClassName?: string;
  /** When true, renders emptyContent instead of the chart */
  isEmpty?: boolean;
  isLoading?: boolean;
  error?: string;
  /** Shown when isEmpty=true — defaults to a "No data" message */
  emptyContent?: React.ReactNode;
}

/**
 * Opinionated wrapper: header (title + description + optional action) +
 * ChartContainer in one component.
 *
 * Three visual variants:
 *  - `default`  → Card variant="panel" (border + subtle background)
 *  - `ghost`    → no Card wrapper; floats inside parent
 *  - `outline`  → thin ring border, no background
 */
function ChartCard({
  title,
  description,
  size = 'md',
  variant = 'default',
  headerAction,
  config,
  children,
  className,
  chartClassName,
  isEmpty,
  isLoading,
  error,
  emptyContent,
}: ChartCardProps) {
  const header = (
    <div className="flex flex-row flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
      <div className="space-y-1">
        <p className="text-sm leading-none font-semibold tracking-tight">
          {title}
        </p>
        {description && (
          <p className="text-muted-foreground text-xs">{description}</p>
        )}
      </div>
      {headerAction}
    </div>
  );

  const chartSize = cn('w-full min-w-0', CHART_SIZES[size], chartClassName);
  const empty = isEmpty || chartDataStatus(children) === false;
  const content =
    error || isLoading || empty ? (
      <ChartEmpty className={chartSize}>
        {error ||
          (isLoading
            ? 'Loading chart…'
            : (emptyContent ??
              `${title} will appear here when data is available.`))}
      </ChartEmpty>
    ) : (
      <ChartContainer aria-label={title} config={config} className={chartSize}>
        {children}
      </ChartContainer>
    );
  const body = <div className="min-w-0 px-2 pb-4">{content}</div>;

  if (variant === 'ghost') {
    return (
      <div className={cn('flex min-w-0 flex-col', className)}>
        {header}
        {body}
      </div>
    );
  }

  if (variant === 'outline') {
    return (
      <div
        className={cn(
          'flex min-w-0 flex-col rounded-xl border bg-transparent',
          className
        )}
      >
        {header}
        {body}
      </div>
    );
  }

  // default — panel card
  return (
    <Card variant="panel" className={cn('flex min-w-0 flex-col', className)}>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="space-y-1">
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          {description && (
            <CardDescription className="text-xs">{description}</CardDescription>
          )}
        </div>
        {headerAction}
      </CardHeader>
      <CardContent className="px-2 pb-4">{content}</CardContent>
    </Card>
  );
}

export { ChartCard, ChartContainer, ChartEmpty };
