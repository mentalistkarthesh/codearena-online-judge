import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { user, loginStudent, loginAdmin, loading } = useAuth();
  const [tab, setTab] = useState('student');
  const [rollNo, setRollNo] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (user) return <Navigate to={user.role === 'admin' ? '/teacher' : '/lobby'} replace />;

  const handleStudentLogin = async (e) => {
    e.preventDefault();
    setError('');
    try { await loginStudent(rollNo, name); }
    catch (err) { setError(err.message); }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setError('');
    try { await loginAdmin(password); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-arena-bg px-4">
      <div className="w-full max-w-md bg-arena-card border border-arena-border rounded-lg p-8 shadow-2xl animate-fade-slide-up">
        <h1 className="text-arena-accent text-2xl font-bold mb-1 font-mono">&lt;CodeArena /&gt;</h1>
        <p className="text-arena-muted text-sm mb-6 font-mono">&gt; Coding Practice Platform</p>

        <div className="flex gap-2 mb-6">
          {['student', 'admin'].map(t => (
            <button key={t} onClick={() => { setTab(t); setError(''); }}
              className={`px-4 py-2 rounded text-sm font-mono transition-all ${tab === t ? 'bg-arena-accent text-arena-bg font-bold' : 'bg-arena-bg text-arena-muted border border-arena-border hover:border-arena-accent'}`}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {error && <div className="bg-red-900/30 border border-red-500/50 text-red-400 text-sm p-3 rounded mb-4 font-mono">{error}</div>}

        {tab === 'student' ? (
          <form onSubmit={handleStudentLogin} className="space-y-4">
            <div>
              <label className="text-arena-muted text-xs font-mono block mb-1">Roll Number</label>
              <input value={rollNo} onChange={e => setRollNo(e.target.value)} required placeholder="e.g. CS2024001"
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none transition-colors" />
            </div>
            <div>
              <label className="text-arena-muted text-xs font-mono block mb-1">Name</label>
              <input value={name} onChange={e => setName(e.target.value)} required placeholder="Your full name"
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none transition-colors" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-arena-accent text-arena-bg py-2 rounded font-mono font-bold text-sm hover:bg-arena-accent-dim transition-colors disabled:opacity-50">
              {loading ? '> Authenticating...' : '> Login'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="text-arena-muted text-xs font-mono block mb-1">Admin Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none transition-colors" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-arena-accent text-arena-bg py-2 rounded font-mono font-bold text-sm hover:bg-arena-accent-dim transition-colors disabled:opacity-50">
              {loading ? '> Authenticating...' : '> Admin Login'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
