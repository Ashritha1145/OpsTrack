import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { incidentApi } from '../api/endpoints';
import { useToast } from '../context/ToastContext';
import { CATEGORIES, PRIORITIES, extractApiError } from '../utils/constants';

export function CreateIncidentPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Network',
    priority: 'Medium',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const errors = {};
    if (form.title.trim().length < 5) {
      errors.title = 'Title must be at least 5 characters.';
    }
    if (form.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters.';
    }
    if (!CATEGORIES.includes(form.category)) {
      errors.category = 'Select a valid category.';
    }
    if (!PRIORITIES.includes(form.priority)) {
      errors.priority = 'Select a valid priority.';
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await incidentApi.create({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        priority: form.priority,
      });
      toast.success(`Incident ${response.data.incidentNumber} created`);
      navigate(`/incidents/${response.data._id}`);
    } catch (err) {
      setServerError(extractApiError(err, 'Unable to create incident.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link
          to="/incidents"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Incidents</span>
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">Report New Incident</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          New incidents start in <span className="font-medium text-blue-700">Open</span> status and
          are logged automatically with your reporter identity.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-6">
        {serverError && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="inc-title" className="block text-sm font-medium text-slate-700">
              Incident Title
            </label>
            <input
              id="inc-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Core VPN gateway dropping TLS connections"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inc-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="inc-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.category}</p>
              )}
            </div>

            <div>
              <label htmlFor="inc-priority" className="block text-sm font-medium text-slate-700">
                Priority
              </label>
              <select
                id="inc-priority"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
              {fieldErrors.priority && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.priority}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="inc-description" className="block text-sm font-medium text-slate-700">
              Detailed Description
            </label>
            <textarea
              id="inc-description"
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Include affected systems, observed symptoms, error messages, and user impact..."
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              to="/incidents"
              className="px-4 py-2 rounded-md text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'Submitting...' : 'Submit Incident'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
