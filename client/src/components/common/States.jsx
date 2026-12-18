import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-10 flex flex-col items-center justify-center text-center">
      <Loader2 className="h-7 w-7 text-blue-600 animate-spin" />
      <p className="mt-3 text-sm text-slate-600">{message}</p>
    </div>
  );
}

export function ErrorState({ message = 'Failed to load data.', onRetry }) {
  return (
    <div className="bg-white border border-red-200 rounded-lg p-8 flex flex-col items-center justify-center text-center">
      <AlertTriangle className="h-7 w-7 text-red-600" />
      <p className="mt-3 text-sm font-medium text-slate-900">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-10 flex flex-col items-center justify-center text-center">
      <Inbox className="h-8 w-8 text-slate-400" />
      <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 text-sm text-slate-500 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
