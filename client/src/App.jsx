import { BrowserRouter, Routes, Route } from 'react-router-dom';

function PlaceholderHome() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-8 max-w-md w-full">
        <h1 className="text-2xl font-semibold text-slate-900">OpsTrack</h1>
        <p className="text-sm text-slate-600 mt-2">
          IT Incident Management System — Phase 1 frontend shell initialized.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<PlaceholderHome />} />
      </Routes>
    </BrowserRouter>
  );
}
