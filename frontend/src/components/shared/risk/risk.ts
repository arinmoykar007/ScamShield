export const presentation = {
  Low: { icon: 'ShieldCheck', description: 'Few warning indicators detected.' },
  Moderate: { icon: 'TriangleAlert', description: 'Some warning indicators detected.' },
  High: { icon: 'ShieldAlert', description: 'Several strong warning indicators detected.' },
  Critical: { icon: 'OctagonAlert', description: 'Very strong warning indicators detected.' },
  Unknown: { icon: 'CircleHelp', description: 'Not enough information to assign a score.' },
} as const;
export type Severity = keyof typeof presentation;
export type Score = { score?: number | null };

// Presentation only. Never coerce, round or clamp unavailable data.
export function riskFor(value: unknown) {
  const score =
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100
      ? value
      : null;
  const severity: Severity =
    score === null
      ? 'Unknown'
      : score < 30
        ? 'Low'
        : score < 60
          ? 'Moderate'
          : score < 80
            ? 'High'
            : 'Critical';
  return { score, severity, label: severity + ' risk', ...presentation[severity] };
}
