import { useState, useEffect } from 'react';
import { dataService } from '../services/dataService';
import { useAuth } from '../contexts/AuthContext';

export default function Leaderboard() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const list = await dataService.getAllUsers();
        const nonAdmin = list.filter(u => u.role !== 'admin');
        nonAdmin.sort((a, b) => (b.solvedCount || 0) - (a.solvedCount || 0) || (a.totalTime || 0) - (b.totalTime || 0));
        setStudents(nonAdmin);
      } catch (err) {
        console.error('Fetch leaderboard error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64 text-arena-muted font-mono">&gt; Loading leaderboard...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold text-arena-accent mb-4 font-mono">&gt; Department Leaderboard</h1>
      <div className="bg-arena-card border border-arena-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-arena-border text-arena-muted text-xs font-mono">
              <th className="px-4 py-3 text-left">Rank</th>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Roll No</th>
              <th className="px-4 py-3 text-left">Problems Solved</th>
              <th className="px-4 py-3 text-left">Total Runtime</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-4 py-8 text-center text-arena-muted font-mono text-sm">
                  No submissions yet. Be the first to solve a problem!
                </td>
              </tr>
            ) : students.map((s, i) => (
              <tr key={s.rollNo || s.id} className={`border-b border-arena-border/50 ${s.rollNo === user?.rollNo ? 'bg-arena-accent/10' : 'hover:bg-arena-bg'} transition-colors`}>
                <td className="px-4 py-3 font-mono text-sm">
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                </td>
                <td className="px-4 py-3 font-mono text-sm text-arena-text font-bold">{s.name}</td>
                <td className="px-4 py-3 font-mono text-sm text-arena-muted">{s.rollNo}</td>
                <td className="px-4 py-3 font-mono text-sm text-arena-accent font-bold">{s.solvedCount || 0}</td>
                <td className="px-4 py-3 font-mono text-sm text-arena-muted">{s.totalTime ? `${(s.totalTime / 1000).toFixed(2)}s` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
