import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, RotateCcw, Eye } from 'lucide-react';
import { incidentApi } from '../api/endpoints';
import {
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  extractApiError,
  formatDate,
} from '../utils/constants';
import { PriorityBadge, StatusBadge } from '../components/common/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';

export function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    priority: '',
    status: '',
    category: '',
    page: 1,
    limit: 10,
  });

  const fetchIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: filters.page,
        limit: filters.limit,
      };
      if (filters.search) params.search = filters.search;
      if (filters.priority) params.priority = filters.priority;
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;

      const response = await incidentApi.list(params);
      setIncidents(response.data.incidents);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load incidents.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  }

  function handleFilterChange(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  }

  function handleResetFilters() {
    setSearchInput('');
    setFilters({
      search: '',
      priority: '',
      status: '',
      category: '',
      page: 1,
      limit: 10,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Incidents</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Search, filter, and inspect technical incidents across their resolution lifecycle.
          </p>
        </div>
        <Link
          to="/incidents/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Create Incident</span>
        </Link>
      </div>

      {/* Filters bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4 relative">
            <label htmlFor="incident-search" className="sr-only">
              Search incidents
            </label>
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="incident-search"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by ID, title, or description..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-priority" className="sr-only">
              Filter by priority
            </label>
            <select
              id="filter-priority"
              value={filters.priority}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="">All Priorities</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="filter-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-2 rounded-md text-sm font-medium text-white bg-slate-900 hover:bg-slate-800"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset filters"
              aria-label="Reset filters"
              className="px-3 py-2 rounded-md text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <LoadingState message="Loading incidents..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchIncidents} />
      ) : incidents.length === 0 ? (
        <EmptyState
          title="No matching incidents"
          description="Try adjusting your search or filter criteria, or report a new incident."
          action={
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-md text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Incident #
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Title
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
                  <th className="px-5 py-3 text-right text-xs font-semibold text-slate-600 uppercase">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {incidents.map((inc) => (
                  <tr key={inc._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 text-sm font-mono font-medium text-slate-900 whitespace-nowrap">
                      {inc.incidentNumber}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-900 max-w-xs">
                      <Link
                        to={`/incidents/${inc._id}`}
                        className="font-medium text-slate-900 hover:text-blue-600 line-clamp-1"
                      >
                        {inc.title}
                      </Link>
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
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Link
                        to={`/incidents/${inc._id}`}
                        className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:text-blue-700"
                      >
                        <Eye className="h-4 w-4" />
                        <span>View</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
            <p className="text-xs text-slate-600">
              Showing page <span className="font-semibold">{pagination.page}</span> of{' '}
              <span className="font-semibold">{pagination.totalPages}</span> ({pagination.total}{' '}
              total incidents)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() =>
                  setFilters((prev) => ({ ...prev, page: Math.max(prev.page - 1, 1) }))
                }
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    page: Math.min(prev.page + 1, pagination.totalPages),
                  }))
                }
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
