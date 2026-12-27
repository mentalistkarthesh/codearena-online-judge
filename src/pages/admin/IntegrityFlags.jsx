import { useState, useEffect } from 'react';
import { dataService } from '../../services/dataService';

export default function IntegrityFlags() {
  const [flags, setFlags] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFlags = async () => {
      const list = await dataService.getFlags();
      setFlags(list);
      setLoading(false);
    };
    fetchFlags();
  }, []);

  if (loading) return <p className="text-arena-muted font-mono text-sm">Loading integrity telemetry...</p>;

  return (
    <div>
      {flags.length === 0 ? (
        <div className="bg-arena-card border border-arena-border rounded p-8 text-center font-mono">
          <p className="text-arena-accent text-sm mb-1 font-bold">All clear!</p>
          <p className="text-arena-muted text-xs">No integrity violations or excessive tab switches recorded yet.</p>
        </div>
      ) : (
        <div className="bg-arena-card border border-arena-border rounded-lg overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-arena-border text-arena-muted text-xs font-mono">
                <th className="px-4 py-3 text-left">Student</th>
                <th className="px-4 py-3 text-left">Tab Switches</th>
                <th className="px-4 py-3 text-left">Paste Attempts</th>
                <th className="px-4 py-3 text-left">Fullscreen Exits</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Last Event</th>
              </tr>
            </thead>
            <tbody>
              {flags.map((flag, idx) => (
                <tr key={flag.userId || idx} className={`border-b border-arena-border/50 ${(flag.tabSwitches || 0) >= 3 ? 'bg-red-900/20' : 'hover:bg-arena-bg'}`}>
                  <td className="px-4 py-2 font-mono text-sm text-arena-text font-bold">{flag.userId}{flag.userName ? ` (${flag.userName})` : ''}</td>
                  <td className="px-4 py-2 font-mono text-sm">
                    <span className={(flag.tabSwitches || 0) >= 3 ? 'text-arena-warn font-bold' : 'text-arena-text'}>{flag.tabSwitches || 0}</span>
                  </td>
                  <td className="px-4 py-2 font-mono text-sm text-arena-text">{flag.pasteAttempts || 0}</td>
                  <td className="px-4 py-2 font-mono text-sm text-arena-text">{flag.fullscreenExits || 0}</td>
                  <td className="px-4 py-2">
                    {(flag.tabSwitches || 0) >= 3
                      ? <span className="text-xs font-mono font-bold text-arena-warn px-2 py-0.5 bg-red-900/30 rounded border border-red-500/50">⚠ FLAGGED</span>
                      : <span className="text-xs font-mono text-arena-accent font-bold">OK</span>
                    }
                  </td>
                  <td className="px-4 py-2 font-mono text-xs text-arena-muted">{flag.lastEvent ? new Date(flag.lastEvent).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
