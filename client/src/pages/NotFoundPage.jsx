import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const target = isAuthenticated ? '/dashboard' : '/login';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-8 max-w-md w-full text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
          <FileQuestion className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-slate-900">404 — Page Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          The page you requested does not exist or has been moved.
        </p>
        <Link
          to={target}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isAuthenticated ? 'Back to Dashboard' : 'Go to Login'}</span>
        </Link>
      </div>
    </div>
  );
}
