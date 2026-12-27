import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../../utils/constants';
import { useAuth } from '../../contexts/AuthContext';

export default function TeacherResults() {
  const { authHeaders } = useAuth();
  const [results, setResults] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchResults = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/teacher/results`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load results');
      setResults(data.results || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const filtered = results.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (r.name || '').toLowerCase().includes(q) ||
      (r.rollNo || '').toLowerCase().includes(q)
    );
  });

  const handleOverride = async (rollNo, sessionId, questionId, newMarks) => {
    try {
      const res = await fetch(`${API_URL}/api/teacher/results/${encodeURIComponent(rollNo)}/override`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ sessionId, questionId, marks: newMarks }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Override failed');

      setSelected(data.submission);
      setResults((prev) =>
        prev.map((r) =>
          r.rollNo === data.submission.rollNo && r.sessionId === data.submission.sessionId
            ? data.submission
            : r
        )
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Roll No', 'Name', 'MCQ Score', 'Program Score', 'Total Score', 'Max Score', 'Time Taken (s)', 'Submitted At'];
    const rows = filtered.map((r) => [
      r.rollNo,
      `"${(r.name || '').replace(/"/g, '""')}"`,
      r.mcqScore,
      r.programScore,
      r.totalScore,
      r.maxScore,
      r.timeTakenSec,
      `"${new Date(r.submittedAt).toISOString()}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codearena-results-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-arena-accent font-mono">&gt; Quiz Results (Teacher Only)</h1>
          <p className="text-xs text-arena-muted font-mono mt-0.5">
            Click any student row to inspect MCQ answers, program code, outputs, and override marks.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/teacher"
            className="px-3 py-1.5 bg-arena-card border border-arena-border text-arena-text text-xs font-mono rounded hover:border-arena-accent"
          >
            ← Back to Dashboard
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="px-4 py-1.5 bg-arena-accent text-arena-bg text-xs font-mono font-bold rounded hover:bg-arena-accent-dim disabled:opacity-50"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="flex gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by student name or roll number..."
          className="flex-1 bg-arena-card border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none"
        />
        <button
          type="button"
          onClick={fetchResults}
          className="px-4 py-2 bg-arena-card border border-arena-border text-arena-muted text-xs font-mono rounded hover:text-arena-text"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-500/50 text-red-400 text-xs p-3 rounded font-mono">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-arena-muted font-mono text-sm py-8 text-center">Loading results...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-arena-card border border-arena-border rounded-lg p-8 text-center font-mono text-sm text-arena-muted">
          No student submissions recorded yet.
        </div>
      ) : (
        <div className="bg-arena-card border border-arena-border rounded-lg overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-arena-border text-arena-muted">
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">MCQ Score</th>
                <th className="px-4 py-3">Program Score</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Time Taken</th>
                <th className="px-4 py-3">Submitted At</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={`${r.sessionId}_${r.rollNo}`}
                  onClick={() => setSelected(r)}
                  className={`border-b border-arena-border/50 cursor-pointer transition-colors ${
                    selected?.rollNo === r.rollNo && selected?.sessionId === r.sessionId
                      ? 'bg-arena-accent/10'
                      : 'hover:bg-arena-bg'
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="text-arena-text font-bold">{r.name}</div>
                    <div className="text-arena-muted text-[11px]">{r.rollNo}</div>
                  </td>
                  <td className="px-4 py-3 text-arena-text">
                    {r.mcqScore} / {r.mcqTotal}
                  </td>
                  <td className="px-4 py-3 text-arena-text">
                    {r.programScore} / {r.programTotal}
                  </td>
                  <td className="px-4 py-3 text-arena-accent font-bold">
                    {r.totalScore} / {r.maxScore}
                  </td>
                  <td className="px-4 py-3 text-arena-muted">{r.timeTakenSec}s</td>
                  <td className="px-4 py-3 text-arena-muted">{new Date(r.submittedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Selected Student Detail View */}
      {selected && (
        <div className="bg-arena-card border border-arena-accent/60 rounded-lg p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-arena-border pb-3">
            <div>
              <h2 className="text-arena-accent font-mono text-base font-bold">
                {selected.name} ({selected.rollNo})
              </h2>
              <p className="text-xs text-arena-muted font-mono">
                Total Score: <span className="text-arena-accent font-bold">{selected.totalScore} / {selected.maxScore}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="px-3 py-1 bg-arena-bg border border-arena-border text-arena-muted text-xs font-mono rounded hover:text-arena-text"
            >
              Close Details
            </button>
          </div>

          {/* MCQ Breakdown */}
          <div>
            <h3 className="text-xs font-bold font-mono text-arena-text uppercase tracking-wider mb-3">
              MCQ Breakdown ({selected.mcqScore} / {selected.mcqTotal})
            </h3>
            <div className="space-y-2">
              {(selected.mcqDetails || []).map((m, i) => (
                <div key={m.questionId || i} className="bg-arena-bg border border-arena-border rounded p-3 font-mono text-xs space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-arena-text font-bold">
                      Q{i + 1}. {m.question}
                    </span>
                    <span className={`font-bold shrink-0 ${m.isCorrect ? 'text-arena-accent' : 'text-arena-warn'}`}>
                      {m.isCorrect ? '✓ Correct (1)' : '✗ Wrong (0)'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 text-[11px]">
                    <span className="text-arena-muted">
                      Student Answer: <span className="text-arena-text">{m.studentAnswer || '(Not answered)'}</span>
                    </span>
                    <span className="text-arena-muted">
                      Correct Answer: <span className="text-arena-accent">{m.correctAnswer}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Program Output Breakdown */}
          <div>
            <h3 className="text-xs font-bold font-mono text-arena-text uppercase tracking-wider mb-3">
              Program Output Breakdown ({selected.programScore} / {selected.programTotal})
            </h3>
            <div className="space-y-4">
              {(selected.programDetails || []).map((p, i) => (
                <div key={p.questionId || i} className="bg-arena-bg border border-arena-border rounded p-4 font-mono text-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-arena-text font-bold">
                      P{i + 1}. {p.question}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`font-bold ${p.matched ? 'text-arena-accent' : 'text-arena-warn'}`}>
                        {p.matched ? 'Matched' : 'Not Matched'}
                      </span>
                      <span className="text-arena-text font-bold">
                        Marks: {p.marks} / 1 {p.overridden && <span className="text-yellow-400">(Overridden)</span>}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOverride(selected.rollNo, selected.sessionId, p.questionId, p.marks === 1 ? 0 : 1)}
                        className="px-2.5 py-1 bg-arena-card border border-arena-border text-arena-accent rounded hover:border-arena-accent"
                      >
                        Set Mark: {p.marks === 1 ? '0' : '1'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] text-arena-muted mb-1">Student Code ({p.language}):</div>
                    <pre className="bg-arena-card border border-arena-border rounded p-2.5 text-arena-text overflow-x-auto max-h-48">
                      {p.code || '(No code submitted)'}
                    </pre>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <div className="text-[11px] text-arena-muted mb-1">Student Output:</div>
                      <pre className="bg-arena-card border border-arena-border rounded p-2.5 text-arena-text overflow-x-auto min-h-[48px]">
                        {p.studentOutput || '(Empty)'}
                      </pre>
                    </div>
                    <div>
                      <div className="text-[11px] text-arena-muted mb-1">Expected Output:</div>
                      <pre className="bg-arena-card border border-arena-border rounded p-2.5 text-arena-accent overflow-x-auto min-h-[48px]">
                        {p.expectedOutput}
                      </pre>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
