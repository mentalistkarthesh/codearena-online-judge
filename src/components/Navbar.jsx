import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  if (!user) return null;

  const links = user.role === 'admin'
    ? [
        { to: '/teacher', label: 'Teacher Dashboard', exact: true },
        { to: '/teacher/results', label: 'Results', exact: true },
      ]
    : [
        { to: '/lobby', label: 'Quiz Lobby', exact: true },
      ];

  return (
    <nav className="bg-arena-card border-b border-arena-border px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-6">
        <Link to={user.role === 'admin' ? '/teacher' : '/lobby'} className="text-arena-accent font-bold text-xl tracking-wider">
          &lt;CodeArena /&gt;
        </Link>
        <div className="flex gap-4">
          {links.map((l) => {
            const active = l.exact ? location.pathname === l.to : location.pathname.startsWith(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`text-sm transition-colors ${active ? 'text-arena-accent font-bold' : 'text-arena-muted hover:text-arena-text'}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-arena-muted text-xs">{user.name} ({user.rollNo})</span>
        <button onClick={logout} className="text-xs text-arena-warn hover:text-red-300 transition-colors">Logout</button>
      </div>
    </nav>
  );
}
