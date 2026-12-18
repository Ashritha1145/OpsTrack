import { useCallback, useEffect, useState } from 'react';
import { Users as UsersIcon } from 'lucide-react';
import { userApi } from '../api/endpoints';
import { extractApiError, formatDate } from '../utils/constants';
import { RoleBadge } from '../components/common/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/common/States';

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.list();
      setUsers(res.data || []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load registered users.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">User Directory</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Read-only directory of registered OpsTrack team members and administrators.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-md">
          <UsersIcon className="h-4 w-4 text-blue-600" />
          <span>{users.length} Registered Users</span>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading user directory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <EmptyState title="No users found" description="No registered accounts exist yet." />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Name
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Email
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Role
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-600 uppercase">
                    Registered
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 text-sm font-medium text-slate-900 whitespace-nowrap">
                      {u.name}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600 whitespace-nowrap">
                      {u.email}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-500 whitespace-nowrap">
                      {formatDate(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
