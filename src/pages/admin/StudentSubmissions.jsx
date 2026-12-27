import { useState, useEffect } from 'react';
import { dataService } from '../../services/dataService';
import { VERDICT_COLORS } from '../../utils/constants';

export default function StudentSubmissions() {
  const [submissions, setSubmissions] = useState([]);
  const [filter, setFilter] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubs = async () => {
      const subs = await dataService.getAllSubmissions();
      setSubmissions(subs);
      setLoading(false);
    };
    fetchSubs();
  }, []);

  const filtered = submissions.filter(s =>
    !filter || s.userId?.toLowerCase().includes(filter.toLowerCase()) || s.problemTitle?.toLowerCase().includes(filter.toLowerCase())
  );

  if (loading) return <p className="text-arena-muted font-mono text-sm">Loading submissions...</p>;

  return (
    <div>
      <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter by student roll number or problem..."
        className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm mb-4 focus:border-arena-accent focus:outline-none" />
      {filtered.length === 0 ? (
        <p className="text-arena-muted font-mono text-sm py-8 text-center">No student submissions recorded yet.</p>
      ) : (
        <div className="space-y-1">
          {filtered.slice(0, 100).map((s, i) => (
            <div key={s.id || i} className="bg-arena-card border border-arena-border rounded overflow-hidden">
              <div onClick={() => setExpanded(expanded === (s.id || i) ? null : (s.id || i))}
                className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-arena-bg">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-arena-accent font-bold">{s.userId}</span>
                  <span className="text-xs font-mono text-arena-text">{s.problemTitle || s.problemId}</span>
                  <span className="text-xs font-mono text-arena-muted">{s.language}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-mono font-bold ${VERDICT_COLORS[s.verdict] || 'text-arena-muted'}`}>{s.verdict}</span>
                  {s.pasteAttempts > 0 && <span className="text-xs text-arena-warn font-mono">📋 Pastes: {s.pasteAttempts}</span>}
                  <span className="text-xs font-mono text-arena-muted">{new Date(s.timestamp).toLocaleString()}</span>
                </div>
              </div>
              {expanded === (s.id || i) && (
                <div className="border-t border-arena-border p-3 bg-arena-bg">
                  <pre className="p-3 rounded text-xs font-mono text-arena-text overflow-x-auto max-h-48 overflow-y-auto border border-arena-border">{s.code}</pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-arena-muted font-mono mt-2">Showing {Math.min(filtered.length, 100)} of {filtered.length}</p>
    </div>
  );
}
