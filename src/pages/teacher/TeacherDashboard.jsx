import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../../utils/constants';
import { useAuth } from '../../contexts/AuthContext';
import QuestionBankTab from './QuestionBankTab';
import WhitelistUpload from '../admin/WhitelistUpload';
import IntegrityFlags from '../admin/IntegrityFlags';

export default function TeacherDashboard() {
  const { authHeaders, user } = useAuth();
  const [activeTab, setActiveTab] = useState('mcq');
  const [quizStatus, setQuizStatus] = useState(null);
  const [totalMinutes, setTotalMinutes] = useState(30);
  const [mcqCount, setMcqCount] = useState(5);
  const [programCount, setProgramCount] = useState(2);
  const [actionError, setActionError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/teacher/quiz/status`, {
        headers: authHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setQuizStatus(data);
      }
    } catch (err) {
      console.error('Status fetch error:', err);
    }
  }, [authHeaders]);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);

    let es;
    if (user?.token) {
      es = new EventSource(`${API_URL}/api/quiz/events?token=${encodeURIComponent(user.token)}`);
      es.addEventListener('waiting_count', (e) => {
        try {
          const payload = JSON.parse(e.data);
          setQuizStatus((prev) => (prev ? { ...prev, waitingCount: payload.waitingCount } : prev));
        } catch {}
      });
      es.addEventListener('quiz_started', fetchStatus);
      es.addEventListener('quiz_ended', fetchStatus);
    }

    return () => {
      clearInterval(interval);
      es?.close();
    };
  }, [fetchStatus, user?.token]);

  const handleStartQuiz = async () => {
    setActionError('');
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/teacher/quiz/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          totalMinutes: Number(totalMinutes),
          mcqCount: Number(mcqCount),
          programCount: Number(programCount),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start quiz');
      await fetchStatus();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndQuiz = async () => {
    if (!confirm('End the quiz now? All active students will be auto-submitted.')) return;
    setActionError('');
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/teacher/quiz/end`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to end quiz');
      await fetchStatus();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetQuiz = async () => {
    setActionError('');
    setActionLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/teacher/quiz/reset`, {
        method: 'POST',
        headers: authHeaders(),
      });
      if (res.ok) await fetchStatus();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const sessionState = quizStatus?.quizSession?.status || 'idle';

  const tabs = [
    { id: 'mcq', label: `MCQ Questions (${quizStatus?.mcqPoolSize ?? 0})` },
    { id: 'program', label: `Program Output (${quizStatus?.programPoolSize ?? 0})` },
    { id: 'start', label: 'Start Quiz Control' },
    { id: 'whitelist', label: 'Whitelist' },
    { id: 'integrity', label: 'Integrity Flags' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-arena-accent font-mono">&gt; Teacher Dashboard</h1>
          <p className="text-xs text-arena-muted font-mono mt-0.5">
            Upload MCQ &amp; Program Output questions, control quiz sessions, and review student results.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-arena-card border border-arena-border px-3 py-1.5 rounded font-mono text-xs">
            <span className="text-arena-muted">Waiting Students: </span>
            <span className="text-arena-accent font-bold">{quizStatus?.waitingCount ?? 0}</span>
          </div>
          <Link
            to="/teacher/results"
            className="px-4 py-1.5 bg-arena-accent text-arena-bg text-xs font-mono font-bold rounded hover:bg-arena-accent-dim transition-colors"
          >
            View Results →
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded text-xs sm:text-sm font-mono transition-colors ${
              activeTab === t.id
                ? 'bg-arena-accent text-arena-bg font-bold'
                : 'bg-arena-card text-arena-muted border border-arena-border hover:border-arena-accent'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'mcq' && <QuestionBankTab type="mcq" onPoolChange={fetchStatus} />}
      {activeTab === 'program' && <QuestionBankTab type="program" onPoolChange={fetchStatus} />}

      {activeTab === 'start' && (
        <div className="bg-arena-card border border-arena-border rounded-lg p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-arena-border pb-4">
            <div>
              <h2 className="text-arena-accent font-mono text-base font-bold">&gt; Quiz Session Control</h2>
              <p className="text-xs text-arena-muted font-mono mt-1">
                Status:{' '}
                <span
                  className={`font-bold uppercase ${
                    sessionState === 'active'
                      ? 'text-arena-accent'
                      : sessionState === 'ended'
                      ? 'text-arena-warn'
                      : 'text-yellow-400'
                  }`}
                >
                  {sessionState}
                </span>
              </p>
            </div>
            <div className="bg-arena-bg border border-arena-border rounded px-4 py-2 font-mono text-xs">
              <span className="text-arena-muted">Students Logged In &amp; Waiting: </span>
              <span className="text-arena-accent font-bold text-sm">{quizStatus?.waitingCount ?? 0}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-arena-muted font-mono mb-1">Total Quiz Time (minutes)</label>
              <input
                type="number"
                min="1"
                max="300"
                disabled={sessionState === 'active'}
                value={totalMinutes}
                onChange={(e) => setTotalMinutes(e.target.value)}
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs text-arena-muted font-mono mb-1">
                MCQs per Student (Pool: {quizStatus?.mcqPoolSize ?? 0})
              </label>
              <input
                type="number"
                min="0"
                max={quizStatus?.mcqPoolSize ?? 0}
                disabled={sessionState === 'active'}
                value={mcqCount}
                onChange={(e) => setMcqCount(e.target.value)}
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none disabled:opacity-50"
              />
            </div>
            <div>
              <label className="block text-xs text-arena-muted font-mono mb-1">
                Program Questions per Student (Pool: {quizStatus?.programPoolSize ?? 0})
              </label>
              <input
                type="number"
                min="0"
                max={quizStatus?.programPoolSize ?? 0}
                disabled={sessionState === 'active'}
                value={programCount}
                onChange={(e) => setProgramCount(e.target.value)}
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>

          {actionError && (
            <div className="bg-red-900/30 border border-red-500/50 text-red-400 text-xs p-3 rounded font-mono">
              {actionError}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {sessionState !== 'active' && (
              <button
                type="button"
                onClick={handleStartQuiz}
                disabled={actionLoading}
                className="px-6 py-2.5 bg-arena-accent text-arena-bg font-mono font-bold text-sm rounded hover:bg-arena-accent-dim transition-colors disabled:opacity-50"
              >
                {actionLoading ? 'Starting...' : '▶ Start Quiz Now'}
              </button>
            )}

            {sessionState === 'active' && (
              <button
                type="button"
                onClick={handleEndQuiz}
                disabled={actionLoading}
                className="px-6 py-2.5 bg-arena-warn text-white font-mono font-bold text-sm rounded hover:bg-red-500 transition-colors disabled:opacity-50"
              >
                {actionLoading ? 'Ending...' : '■ End Quiz (Auto-Submit All)'}
              </button>
            )}

            {sessionState === 'ended' && (
              <button
                type="button"
                onClick={handleResetQuiz}
                disabled={actionLoading}
                className="px-4 py-2.5 bg-arena-bg border border-arena-border text-arena-text font-mono text-sm rounded hover:border-arena-accent transition-colors"
              >
                Prepare New Session
              </button>
            )}
          </div>
        </div>
      )}

      {activeTab === 'whitelist' && <WhitelistUpload />}
      {activeTab === 'integrity' && <IntegrityFlags />}
    </div>
  );
}
