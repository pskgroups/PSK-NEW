export interface ChartDataPoint {
  label?: string;
  value: number;
  color?: string;
  fill?: string;
}

export interface MultiSeriesDataPoint {
  label?: string;
  values: number[];
  colors?: string[];
}

export interface ChartProps {
  data: ChartDataPoint[] | MultiSeriesDataPoint[];
  width?: number;
  height?: number;
  padding?: number;
  showLabels?: boolean;
  showGrid?: boolean;
  showLegend?: boolean;
  colors?: string[];
  backgroundColor?: string;
  animationDuration?: number;
}

export interface BarChartProps extends ChartProps {
  orientation?: 'vertical' | 'horizontal';
  stacked?: boolean;
  grouped?: boolean;
  barWidth?: number;
  barSpacing?: number;
  borderRadius?: number;
  borderBottomWidth?: number;
}

export interface ColumnChartProps extends ChartProps {
  stacked?: boolean;
  grouped?: boolean;
  columnWidth?: number;
  columnSpacing?: number;
  borderRadius?: number;
  is3D?: boolean;
}

export interface LineChartProps extends ChartProps {
  smooth?: boolean;
  showArea?: boolean;
  lineWidth?: number;
  showPoints?: boolean;
  pointRadius?: number;
  /** Dash array per series (e.g. ['0', '5,5'] for solid first line, dashed second) */
  lineDashArrays?: (string | number[])[];
  /** Custom formatter for Y-axis labels (e.g. currency) */
  yAxisFormatter?: (value: number) => string;
}

export interface PieChartProps {
  data: ChartDataPoint[];
  size?: number;
  innerRadius?: number; // For donut chart
  showLabels?: boolean;
  showLegend?: boolean;
  exploded?: boolean;
  semiCircle?: boolean;
  colors?: string[];
  labelFontSize?: number; // Font size for slice labels
  onSlicePress?: (label: string, value: number, index: number) => void; // Callback when slice is clicked
  /** When true, slice labels are drawn outside the donut/pie */
  labelsOutside?: boolean;
}

export interface ScatterChartProps extends ChartProps {
  xKey: string;
  yKey: string;
  sizeKey?: string; // For bubble chart
  pointRadius?: number;
}

export interface RadarChartProps extends ChartProps {
  categories: string[];
  maxValue?: number;
  showGrid?: boolean;
  gridLevels?: number;
}

export interface HeatmapProps {
  data: { x: string; y: string; value: number }[];
  xLabels: string[];
  yLabels: string[];
  width?: number;
  height?: number;
  colors?: string[];
  showLabels?: boolean;
}

export interface TreeMapProps {
  data: ChartDataPoint[];
  width?: number;
  height?: number;
  padding?: number;
  colors?: string[];
}

export interface WaterfallProps extends ChartProps {
  showConnectors?: boolean;
  connectorColor?: string;
}

export interface FunnelProps {
  data: ChartDataPoint[];
  width?: number;
  height?: number;
  colors?: string[];
  showLabels?: boolean;
}

export interface CandlestickProps {
  data: {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
  }[];
  width?: number;
  height?: number;
  padding?: number;
  upColor?: string;
  downColor?: string;
  showOHLC?: boolean;
}

export interface GaugeProps {
  value: number;
  min?: number;
  max?: number;
  size?: number;
  colors?: string[];
  showValue?: boolean;
  label?: string;
}

export interface BoxPlotProps {
  data: {
    label: string;
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
    outliers?: number[];
  }[];
  width?: number;
  height?: number;
  padding?: number;
  colors?: string[];
}

export interface CombinationChartProps extends ChartProps {
  primaryType: 'bar' | 'column' | 'line';
  secondaryType: 'bar' | 'column' | 'line';
  primaryData: ChartDataPoint[];
  secondaryData: ChartDataPoint[];
  primaryColor?: string;
  secondaryColor?: string;
}

export interface PolarChartProps extends ChartProps {
  categories: string[];
  maxValue?: number;
}

