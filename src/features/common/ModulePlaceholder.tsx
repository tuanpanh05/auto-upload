import { Layers } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface ModulePlaceholderProps {
  title: string;
  sprint: string;
  summary: string;
  plannedCapabilities: readonly string[];
}

export function ModulePlaceholder({
  title,
  sprint,
  summary,
  plannedCapabilities,
}: ModulePlaceholderProps) {
  return (
    <div className="mx-auto max-w-4xl">
      <Card>
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            <Layers className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">{title}</h2>
              <Badge tone="primary">Dự kiến: {sprint}</Badge>
              <Badge tone="neutral">Chưa triển khai trong Sprint 1</Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600">{summary}</p>

            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Phạm vi chức năng dự kiến
              </h3>
              <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {plannedCapabilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
