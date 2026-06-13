type MiniChartProps = {
  values: number[];
  stroke?: string;
  className?: string;
};

function buildPoints(values: number[], width: number, height: number) {
  if (values.length === 0) {
    return "";
  }

  const safeValues = values.map((value) => (Number.isFinite(value) ? value : 0));
  const min = Math.min(...safeValues, 0);
  const max = Math.max(...safeValues, 100);
  const range = max - min || 1;

  return safeValues
    .map((value, index) => {
      const x = (index / (safeValues.length - 1 || 1)) * (width - 4) + 2;
      const y = height - 2 - ((value - min) / range) * (height - 4);
      return `${x},${y}`;
    })
    .join(" ");
}

export function MiniChart({ values, stroke = "currentColor", className }: MiniChartProps) {
  const width = 120;
  const height = 40;
  const points = buildPoints(values, width, height);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label="Trend"
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
