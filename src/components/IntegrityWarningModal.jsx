import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function IntegrityWarningModal() {
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!user || user.role === 'admin') return;
    let tabCount = 0;
    const handler = () => {
      if (document.hidden) {
        tabCount++;
        setCount(tabCount);
        if (tabCount >= 3) setShow(true);
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [user]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="bg-arena-card border border-arena-warn rounded-lg p-8 max-w-md text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <h2 className="text-arena-warn text-xl font-bold font-mono mb-2">Integrity Warning</h2>
        <p className="text-arena-text font-mono text-sm mb-2">
          You have switched tabs <span className="text-arena-warn font-bold">{count}</span> times.
        </p>
        <p className="text-arena-muted font-mono text-xs mb-6">
          Excessive tab switching has been flagged and recorded. This activity is monitored by your instructor.
        </p>
        <button onClick={() => setShow(false)}
          className="px-6 py-2 bg-arena-warn text-white font-mono font-bold text-sm rounded hover:bg-red-500 transition-colors">
          I Understand
        </button>
      </div>
    </div>
  );
}
