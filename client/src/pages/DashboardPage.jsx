import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertOctagon,
  Archive,
  CheckCircle2,
  Clock,
  FolderKanban,
  ArrowRight,
} from 'lucide-react';
import { dashboardApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { extractApiError, formatDate } from '../utils/constants';
import { StatCard } from '../components/dashboard/StatCard';
import { IncidentCharts } from '../components/dashboard/IncidentCharts';
import { PriorityBadge, StatusBadge } from '../components/common/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';

export function DashboardPage() {
  const { isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await dashboardApi.getStats();
      setStats(response.data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return <LoadingState message="Loading dashboard metrics..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadStats} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {isAdmin ? 'Global Operations Dashboard' : 'My Incident Dashboard'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {isAdmin
              ? 'Organization-wide incident volume, severity distribution, and recent activity.'
              : 'Summary of incidents you reported or are currently assigned to resolve.'}
          </p>
        </div>
        <Link
          to="/incidents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <span>View all incidents</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Incidents"
          value={stats.total}
          icon={FolderKanban}
          accentClass="text-slate-700 bg-slate-100"
        />
        <StatCard
          label="Open"
          value={stats.open}
          icon={AlertCircle}
          accentClass="text-blue-600 bg-blue-50"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          icon={Clock}
          accentClass="text-amber-600 bg-amber-50"
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          icon={CheckCircle2}
          accentClass="text-emerald-600 bg-emerald-50"
        />
        <StatCard
          label="Closed"
          value={stats.closed}
          icon={Archive}
          accentClass="text-slate-600 bg-slate-100"
        />
        <StatCard
          label="Critical"
          value={stats.critical}
          icon={AlertOctagon}
          accentClass="text-red-600 bg-red-50"
        />
      </div>

      <IncidentCharts byPriority={stats.byPriority} byStatus={stats.byStatus} />

      <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Recent Incidents</h2>
            <p className="text-xs text-slate-500">Latest 5 incidents within your visibility scope</p>
          </div>
          <Link
            to="/incidents/new"
            className="text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            + Report Incident
          </Link>
        </div>

        {!stats.recentIncidents || stats.recentIncidents.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No incidents yet"
              description="Create your first incident report to start tracking resolution progress."
              action={
                <Link
                  to="/incidents/new"
                  className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                >
                  Report Incident
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Incident
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Category
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Priority
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Status
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Assigned To
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {stats.recentIncidents.map((inc) => (
                  <tr key={inc._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 text-sm">
                      <Link
                        to={`/incidents/${inc._id}`}
                        className="font-medium text-blue-600 hover:text-blue-700 block"
                      >
                        {inc.incidentNumber}
                      </Link>
                      <span className="text-slate-800 line-clamp-1">{inc.title}</span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 whitespace-nowrap">
                      {inc.category}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <PriorityBadge priority={inc.priority} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 whitespace-nowrap">
                      {inc.assignedTo?.name || <span className="text-slate-400">Unassigned</span>}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-500 whitespace-nowrap">
                      {formatDate(inc.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
