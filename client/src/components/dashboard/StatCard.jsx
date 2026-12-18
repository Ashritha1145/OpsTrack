export function StatCard({ label, value, icon: Icon, accentClass = 'text-blue-600 bg-blue-50' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-semibold text-slate-900">{value}</p>
      </div>
      {Icon && (
        <div className={`p-2.5 rounded-lg ${accentClass}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </div>
  );
}
