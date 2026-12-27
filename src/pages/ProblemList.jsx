import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../services/dataService';
import { useAuth } from '../contexts/AuthContext';
import { DIFFICULTY_COLORS } from '../utils/constants';

export default function ProblemList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [problems, setProblems] = useState([]);
  const [userStatuses, setUserStatuses] = useState({});
  const [search, setSearch] = useState('');
  const [diffFilter, setDiffFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const probs = await dataService.getProblems();
        setProblems(probs);

        if (user?.rollNo && user.role !== 'admin') {
          const subs = await dataService.getSubmissions(user.rollNo);
          const statuses = {};
          subs.forEach(s => {
            if (s.verdict === 'Accepted') statuses[s.problemId] = 'Solved';
            else if (!statuses[s.problemId]) statuses[s.problemId] = 'Attempted';
          });
          setUserStatuses(statuses);
        }
      } catch (err) {
        console.error('Error fetching problems:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  const filtered = problems.filter(p => {
    if (diffFilter !== 'All' && p.difficulty !== diffFilter) return false;
    if (search && !p.title.toLowerCase().includes(search.toLowerCase()) && !(p.tags || []).some(t => t.toLowerCase().includes(search.toLowerCase()))) return false;
    return true;
  });

  const statusIcon = (id) => {
    const s = userStatuses[id];
    if (s === 'Solved') return <span className="text-arena-accent font-bold">✓</span>;
    if (s === 'Attempted') return <span className="text-yellow-400 font-bold">●</span>;
    return <span className="text-arena-muted">—</span>;
  };

  if (loading) return <div className="flex items-center justify-center h-64 text-arena-muted font-mono">&gt; Loading problems...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-arena-accent font-mono">&gt; Problems Directory</h1>
        <span className="text-xs text-arena-muted font-mono">{filtered.length} total problems</span>
      </div>

      <div className="flex gap-3 mb-4">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search problems or tags..."
          className="flex-1 bg-arena-card border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none" />
        <select value={diffFilter} onChange={e => setDiffFilter(e.target.value)}
          className="bg-arena-card border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none">
          {['All', 'Easy', 'Medium', 'Hard'].map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      <div className="bg-arena-card border border-arena-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-arena-border text-arena-muted text-xs font-mono">
              <th className="px-4 py-3 text-center w-16">Status</th>
              <th className="px-4 py-3 text-left w-12">#</th>
              <th className="px-4 py-3 text-left">Title</th>
              <th className="px-4 py-3 text-left">Difficulty</th>
              <th className="px-4 py-3 text-left">Tags</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => (
              <tr key={p.id} onClick={() => navigate(`/problem/${p.id}`)}
                className="border-b border-arena-border/50 hover:bg-arena-bg cursor-pointer transition-colors">
                <td className="px-4 py-3 text-center">{statusIcon(p.id)}</td>
                <td className="px-4 py-3 text-arena-muted text-sm font-mono">{i + 1}</td>
                <td className="px-4 py-3 text-sm font-mono text-arena-text font-bold hover:text-arena-accent">{p.title}</td>
                <td className={`px-4 py-3 text-sm font-mono font-bold ${DIFFICULTY_COLORS[p.difficulty] || ''}`}>{p.difficulty}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1 flex-wrap">
                    {(p.tags || []).map(t => (
                      <span key={t} className="text-xs bg-arena-bg text-arena-muted px-2 py-0.5 rounded border border-arena-border font-mono">{t}</span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan="5" className="px-4 py-8 text-center text-arena-muted font-mono text-sm">No problems match your criteria</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
