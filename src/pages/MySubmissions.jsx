import { useState, useEffect } from 'react';
import { dataService } from '../services/dataService';
import { useAuth } from '../contexts/AuthContext';
import { VERDICT_COLORS } from '../utils/constants';

export default function MySubmissions() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (user?.rollNo) {
          const subs = await dataService.getSubmissions(user.rollNo);
          setSubmissions(subs);
        }
      } catch (err) {
        console.error('Fetch submissions error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (loading) return <div className="flex items-center justify-center h-64 text-arena-muted font-mono">&gt; Loading submissions...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold text-arena-accent mb-4 font-mono">&gt; My Submissions</h1>
      {submissions.length === 0 ? (
        <div className="bg-arena-card border border-arena-border rounded p-8 text-center font-mono">
          <p className="text-arena-muted text-sm mb-2">No submissions recorded yet for {user?.name} ({user?.rollNo}).</p>
          <p className="text-arena-muted text-xs">Head over to the Problems page and submit your first solution!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {submissions.map((s, i) => (
            <div key={s.id || i} className="bg-arena-card border border-arena-border rounded-lg overflow-hidden">
              <div onClick={() => setExpanded(expanded === (s.id || i) ? null : (s.id || i))}
                className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-arena-bg transition-colors">
                <div className="flex items-center gap-4">
                  <span className="text-arena-muted text-xs font-mono">{submissions.length - i}</span>
                  <span className="text-sm font-mono text-arena-text font-bold">{s.problemTitle || s.problemId}</span>
                  <span className="text-xs font-mono text-arena-muted px-2 py-0.5 rounded bg-arena-bg border border-arena-border">{s.language}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`text-sm font-mono font-bold ${VERDICT_COLORS[s.verdict] || 'text-arena-muted'}`}>{s.verdict}</span>
                  {s.runtime && <span className="text-xs font-mono text-arena-muted">{s.runtime}</span>}
                  <span className="text-xs font-mono text-arena-muted">{new Date(s.timestamp).toLocaleString()}</span>
                </div>
              </div>
              {expanded === (s.id || i) && (
                <div className="border-t border-arena-border p-4 bg-arena-bg">
                  <pre className="p-4 rounded text-xs font-mono text-arena-text overflow-x-auto max-h-64 overflow-y-auto border border-arena-border">{s.code}</pre>
                  {s.pasteAttempts > 0 && <p className="text-xs text-arena-warn font-mono mt-2 font-bold">⚠ Recorded Paste Attempts: {s.pasteAttempts}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
