import { Card, CardTitle } from './Card';
import { cn } from '../../lib/cn';

export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: 'default' | 'positive' | 'muted';
}) {
  return (
    <Card>
      <CardTitle>{label}</CardTitle>
      <p
        className={cn(
          'money mt-3 text-3xl font-extrabold',
          tone === 'positive' && 'text-positive',
          tone === 'muted' && 'text-muted/60',
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs text-muted">{hint}</p> : null}
    </Card>
  );
}
