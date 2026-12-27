import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../../utils/constants';
import { useAuth } from '../../contexts/AuthContext';

export default function StudentLobby() {
  const { user, authHeaders } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [error, setError] = useState('');

  const checkLobby = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/quiz/lobby/join`, {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to connect to quiz lobby');

      if (data.alreadySubmitted) {
        setAlreadySubmitted(true);
        setStatus('submitted');
        return;
      }
      setStatus(data.status || 'idle');
      if (data.status === 'active') {
        navigate('/quiz', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    }
  }, [authHeaders, navigate]);

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/teacher', { replace: true });
      return;
    }

    checkLobby();
    const poll = setInterval(checkLobby, 4000);

    let es;
    if (user?.token) {
      es = new EventSource(`${API_URL}/api/quiz/events?token=${encodeURIComponent(user.token)}`);
      es.addEventListener('quiz_started', () => {
        navigate('/quiz', { replace: true });
      });
      es.addEventListener('quiz_ended', checkLobby);
      es.addEventListener('quiz_reset', checkLobby);
    }

    return () => {
      clearInterval(poll);
      es?.close();
    };
  }, [user, checkLobby, navigate]);

  if (alreadySubmitted) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-arena-card border border-arena-accent rounded-lg p-8 text-center font-mono">
          <div className="text-3xl mb-3 text-arena-accent">✓</div>
          <h1 className="text-lg font-bold text-arena-text mb-2">
            Your quiz has been submitted successfully.
          </h1>
          <p className="text-xs text-arena-muted">
            Re-entry is locked for this quiz session.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-arena-card border border-arena-border rounded-lg p-8 text-center font-mono space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-arena-bg border border-arena-border text-xs text-arena-accent">
          <span className="w-2 h-2 rounded-full bg-arena-accent animate-pulse" />
          <span>Connected as {user?.name} ({user?.rollNo})</span>
        </div>

        <h1 className="text-lg font-bold text-arena-text">
          {status === 'ended'
            ? 'The current quiz session has ended.'
            : 'Waiting for teacher to start the quiz...'}
        </h1>

        <p className="text-xs text-arena-muted">
          {status === 'ended'
            ? 'Please wait for your teacher to start a new session.'
            : 'Do not close this tab. Your quiz will start automatically the moment your teacher begins.'}
        </p>

        {error && (
          <div className="bg-red-900/30 border border-red-500/50 text-red-400 text-xs p-3 rounded">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
