import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Trash2, UserCheck, CheckCircle2, Play, Lock } from 'lucide-react';
import { incidentApi, userApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, PRIORITIES, extractApiError, formatDateTime } from '../utils/constants';
import { PriorityBadge, StatusBadge } from '../components/common/Badges';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorState, LoadingState } from '../components/common/States';
import { ActivityTimeline } from '../components/incidents/ActivityTimeline';

export function IncidentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    priority: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Assignment
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Status transition
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [statusNoteError, setStatusNoteError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadIncident = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const incRes = await incidentApi.getById(id);
      const data = incRes.data;
      setIncident(data);
      setEditForm({
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
      });
      setSelectedAssignee(data.assignedTo?._id || '');
      setResolutionNotes(data.resolutionNotes || '');

      if (isAdmin) {
        const usersRes = await userApi.list();
        setUsers(usersRes.data || []);
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load incident details.'));
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  if (loading) {
    return <LoadingState message="Loading incident details..." />;
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadIncident} />;
  }

  if (!incident) {
    return <ErrorState message="Incident not found." />;
  }

  const currentUserId = user?.id || user?._id;
  const isReporter = incident.reportedBy?._id === currentUserId;
  const isAssignee = incident.assignedTo?._id === currentUserId;
  const isClosed = incident.status === 'Closed';

  const canEditDetails = !isClosed && (isAdmin || (isReporter && incident.status === 'Open'));
  const canMoveToInProgress =
    incident.status === 'Open' && (isAdmin || isAssignee);
  const canResolve =
    incident.status === 'In Progress' && (isAdmin || isAssignee);
  const canClose = incident.status === 'Resolved' && isAdmin;

  async function handleSaveEdit(e) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const payload = {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
      };
      if (isAdmin) {
        payload.priority = editForm.priority;
      }
      const res = await incidentApi.update(incident._id, payload);
      setIncident(res.data);
      setEditing(false);
      toast.success('Incident updated');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update incident'));
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    if (!selectedAssignee) {
      toast.error('Please select a user to assign.');
      return;
    }
    setAssigning(true);
    try {
      const res = await incidentApi.assign(incident._id, selectedAssignee);
      setIncident(res.data);
      toast.success('Incident assigned successfully');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to assign incident'));
    } finally {
      setAssigning(false);
    }
  }

  async function handleStatusTransition(nextStatus) {
    setStatusNoteError('');
    if (nextStatus === 'Resolved' && !resolutionNotes.trim()) {
      setStatusNoteError('Resolution notes are mandatory before resolving an incident.');
      return;
    }

    setUpdatingStatus(true);
    try {
      const payload = { status: nextStatus };
      if (nextStatus === 'Resolved') {
        payload.resolutionNotes = resolutionNotes.trim();
      }
      const res = await incidentApi.updateStatus(incident._id, payload);
      setIncident(res.data);
      toast.success(`Incident moved to ${nextStatus}`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update incident status'));
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await incidentApi.remove(incident._id);
      toast.success(`Incident ${incident.incidentNumber} deleted`);
      navigate('/incidents', { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete incident'));
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/incidents"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Incidents</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-semibold px-2.5 py-1 rounded bg-slate-900 text-white">
              {incident.incidentNumber}
            </span>
            <PriorityBadge priority={incident.priority} />
            <StatusBadge status={incident.status} />
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">{incident.title}</h1>
        </div>

        <div className="flex items-center gap-2">
          {canEditDetails && (
            <button
              type="button"
              onClick={() => setEditing((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" />
              <span>{editing ? 'Cancel Edit' : 'Edit'}</span>
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => setDeleteDialogOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content column */}
        <div className="lg:col-span-2 space-y-6">
          {editing ? (
            <form
              onSubmit={handleSaveEdit}
              className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">Edit Incident Details</h2>
              <div>
                <label htmlFor="edit-title" className="block text-sm font-medium text-slate-700">
                  Title
                </label>
                <input
                  id="edit-title"
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-category"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Category
                  </label>
                  <select
                    id="edit-category"
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {isAdmin && (
                  <div>
                    <label
                      htmlFor="edit-priority"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Priority (Admin)
                    </label>
                    <select
                      id="edit-priority"
                      value={editForm.priority}
                      onChange={(e) => setEditForm({ ...editForm, priority: e.target.value })}
                      className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                    >
                      {PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="edit-description"
                  className="block text-sm font-medium text-slate-700"
                >
                  Description
                </label>
                <textarea
                  id="edit-description"
                  rows={4}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-md text-sm font-medium text-slate-700 border border-slate-300 bg-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
              <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                Description
              </h2>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {incident.description}
              </p>

              {incident.resolutionNotes && (
                <div className="pt-4 border-t border-slate-200">
                  <h3 className="text-sm font-semibold text-emerald-800 uppercase tracking-wider">
                    Resolution Notes
                  </h3>
                  <p className="mt-2 text-sm text-slate-700 bg-emerald-50 border border-emerald-200 rounded-md p-3.5 whitespace-pre-line">
                    {incident.resolutionNotes}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Workflow Actions Card (only rendered if user has an actionable transition) */}
          {(canMoveToInProgress || canResolve || canClose) && (
            <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Workflow Actions</h2>

              {canMoveToInProgress && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-600">
                    Start investigating this incident by moving it to{' '}
                    <span className="font-medium text-amber-700">In Progress</span>.
                  </p>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusTransition('In Progress')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60"
                  >
                    <Play className="h-4 w-4" />
                    <span>Start Investigation</span>
                  </button>
                </div>
              )}

              {canResolve && (
                <div className="space-y-3">
                  <label
                    htmlFor="resolution-notes-input"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Resolution Notes (required to resolve)
                  </label>
                  <textarea
                    id="resolution-notes-input"
                    rows={3}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Document root cause, corrective action taken, and verification steps..."
                    className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                  {statusNoteError && (
                    <p className="text-xs text-red-600">{statusNoteError}</p>
                  )}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleStatusTransition('Resolved')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{updatingStatus ? 'Resolving...' : 'Mark as Resolved'}</span>
                    </button>
                  </div>
                </div>
              )}

              {canClose && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-600">
                    Confirm the resolution and lock this incident as{' '}
                    <span className="font-medium text-slate-900">Closed</span>.
                  </p>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusTransition('Closed')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Lock className="h-4 w-4" />
                    <span>{updatingStatus ? 'Closing...' : 'Close Incident'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Activity Timeline */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-4">Activity History</h2>
            <ActivityTimeline entries={incident.activityLog} />
          </div>
        </div>

        {/* Metadata & Admin Assignment Sidebar */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-4">
            <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
              Incident Details
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-900">{incident.category}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Reported By</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {incident.reportedBy?.name || '—'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Assigned To</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {incident.assignedTo?.name || (
                    <span className="text-slate-400 font-normal">Unassigned</span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Created At</dt>
                <dd className="text-slate-700 text-right">{formatDateTime(incident.createdAt)}</dd>
              </div>
              {incident.resolvedAt && (
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Resolved At</dt>
                  <dd className="text-slate-700 text-right">
                    {formatDateTime(incident.resolvedAt)}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {isAdmin && !isClosed && (
            <form
              onSubmit={handleAssign}
              className="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-3"
            >
              <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
                Assign Engineer
              </h2>
              <div>
                <label htmlFor="assign-user" className="sr-only">
                  Select assignee
                </label>
                <select
                  id="assign-user"
                  value={selectedAssignee}
                  onChange={(e) => setSelectedAssignee(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select a registered user...</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={assigning}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" />
                <span>{assigning ? 'Assigning...' : 'Update Assignment'}</span>
              </button>
            </form>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete Incident"
        description={`Are you sure you want to permanently delete ${incident.incidentNumber}? This action cannot be undone.`}
        confirmLabel="Delete Incident"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
