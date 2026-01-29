'use client';

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';

interface DimensionRadarChartProps {
  data: Array<{
    dimension: string;
    mean: number;
    dimensionLabel: string;
  }>;
}

export function DimensionRadarChart({ data }: DimensionRadarChartProps) {
  const chartData = data.map((d) => ({
    dimension: d.dimensionLabel.split(' ')[0], // Just first word for brevity
    fullLabel: d.dimensionLabel,
    value: d.mean,
  }));

  return (
    <ResponsiveContainer width="100%" height={400}>
      <RadarChart data={chartData}>
        <PolarGrid stroke="hsl(var(--border))" />
        <PolarAngleAxis
          dataKey="dimension"
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 5]}
          className="text-xs"
          tick={{ fill: 'hsl(var(--muted-foreground))' }}
        />
        <Radar
          name="Average Score"
          dataKey="value"
          stroke="hsl(var(--primary))"
          fill="hsl(var(--primary))"
          fillOpacity={0.3}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}
