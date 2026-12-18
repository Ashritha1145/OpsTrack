import { Clock } from 'lucide-react';
import { formatDateTime } from '../../utils/constants';

export function ActivityTimeline({ entries = [] }) {
  if (!entries.length) {
    return <p className="text-sm text-slate-500">No activity recorded yet.</p>;
  }

  const ordered = [...entries].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );

  return (
    <ol className="space-y-4">
      {ordered.map((entry, idx) => (
        <li key={entry._id || idx} className="flex gap-3">
          <div className="mt-0.5 flex flex-col items-center">
            <div className="h-7 w-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
              <Clock className="h-3.5 w-3.5" />
            </div>
            {idx < ordered.length - 1 && <div className="w-px flex-1 bg-slate-200 mt-1" />}
          </div>
          <div className="flex-1 pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-900">{entry.action}</p>
              <span className="text-xs text-slate-500">{formatDateTime(entry.timestamp)}</span>
            </div>
            {(entry.previousValue || entry.newValue) && (
              <p className="mt-1 text-xs text-slate-600">
                {entry.previousValue && (
                  <span className="text-slate-500">{entry.previousValue} → </span>
                )}
                <span className="font-medium text-slate-800">{entry.newValue}</span>
              </p>
            )}
            <p className="mt-0.5 text-xs text-slate-500">
              By {entry.performedBy?.name || 'System User'}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
