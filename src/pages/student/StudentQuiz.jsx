import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { API_URL, LANGUAGES } from '../../utils/constants';
import { useAuth } from '../../contexts/AuthContext';
import { useIntegrity } from '../../hooks/useIntegrity';

const DEFAULT_TEMPLATES = {
  python: '# Write your Python program here\n',
  c: '#include <stdio.h>\n\nint main() {\n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    return 0;\n}\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        \n    }\n}\n',
};

function formatTime(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function StudentQuiz() {
  const { user, authHeaders } = useAuth();
  const navigate = useNavigate();
  const { logEvent } = useIntegrity(user?.rollNo, user?.name);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Server-synced timer
  const [endTime, setEndTime] = useState(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [remainingMs, setRemainingMs] = useState(null);

  // Phase 1: MCQs
  const [mcqs, setMcqs] = useState([]);
  const [mcqIndex, setMcqIndex] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState({});
  const [mcqCompleted, setMcqCompleted] = useState(false);

  // Phase 2: Program Output
  const [programs, setPrograms] = useState([]);
  const [programCount, setProgramCount] = useState(0);
  const [progIndex, setProgIndex] = useState(0);
  const [programDrafts, setProgramDrafts] = useState({});
  const [runningCode, setRunningCode] = useState(false);
  const [runOutputs, setRunOutputs] = useState({}); // questionId -> { output, error }

  const autoSubmittedRef = useRef(false);

  const submitFinalQuiz = useCallback(async () => {
    if (autoSubmittedRef.current || submitted) return;
    autoSubmittedRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/quiz/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          mcqAnswers,
          programSubmissions: programDrafts,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        autoSubmittedRef.current = false;
      }
    } catch {
      autoSubmittedRef.current = false;
    } finally {
      setSubmitting(false);
    }
  }, [authHeaders, mcqAnswers, programDrafts, submitted]);

  const loadQuizState = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/quiz/state`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load quiz');

      if (data.submitted) {
        setSubmitted(true);
        setLoading(false);
        return;
      }
      if (data.status !== 'active') {
        navigate('/lobby', { replace: true });
        return;
      }

      if (data.serverTime) {
        setServerOffsetMs(data.serverTime - Date.now());
      }
      setEndTime(data.endTime);
      setMcqs(data.mcqs || []);
      setMcqAnswers(data.mcqAnswers || {});
      setMcqCompleted(Boolean(data.mcqCompleted));
      setPrograms(data.programs || []);
      setProgramCount(data.programCount || 0);

      const drafts = data.programDrafts || {};
      const initialized = { ...drafts };
      (data.programs || []).forEach((p) => {
        if (!initialized[p.id]) {
          const lang = p.language || 'python';
          initialized[p.id] = { code: DEFAULT_TEMPLATES[lang] || '', language: lang, output: '' };
        }
      });
      setProgramDrafts(initialized);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [authHeaders, navigate]);

  useEffect(() => {
    if (user?.role === 'admin') {
      navigate('/teacher', { replace: true });
      return;
    }
    loadQuizState();

    let es;
    if (user?.token) {
      es = new EventSource(`${API_URL}/api/quiz/events?token=${encodeURIComponent(user.token)}`);
      es.addEventListener('quiz_ended', () => {
        submitFinalQuiz();
        setSubmitted(true);
      });
    }
    return () => es?.close();
  }, [user, loadQuizState, navigate, submitFinalQuiz]);

  // Server-synced countdown tick
  useEffect(() => {
    if (!endTime || submitted) return;
    const tick = () => {
      const approxServerNow = Date.now() + serverOffsetMs;
      const diff = endTime - approxServerNow;
      setRemainingMs(Math.max(0, diff));
      if (diff <= 0) {
        submitFinalQuiz();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime, serverOffsetMs, submitted, submitFinalQuiz]);

  const handleSelectMcqOption = async (questionId, option) => {
    setMcqAnswers((prev) => ({ ...prev, [questionId]: option }));
    try {
      await fetch(`${API_URL}/api/quiz/mcq-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ questionId, answer: option }),
      });
    } catch {}
  };

  const handleFinishMcqSection = async () => {
    if (programCount === 0) {
      if (!confirm('Submit your quiz now? You cannot change answers after submitting.')) return;
      await submitFinalQuiz();
      return;
    }
    if (!confirm('Proceed to the Program Output section? You cannot return to MCQs afterwards.')) return;
    try {
      const res = await fetch(`${API_URL}/api/quiz/complete-mcq`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ mcqAnswers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not unlock coding section');
      setMcqCompleted(true);
      const progs = data.programs || [];
      setPrograms(progs);
      setProgramDrafts((prev) => {
        const next = { ...prev };
        progs.forEach((p) => {
          if (!next[p.id]) {
            const lang = p.language || 'python';
            next[p.id] = { code: DEFAULT_TEMPLATES[lang] || '', language: lang, output: '' };
          }
        });
        return next;
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditorMount = (editor, monaco) => {
    editor.onKeyDown((e) => {
      if ((e.ctrlKey || e.metaKey) && e.keyCode === monaco.KeyCode.KeyV) {
        e.preventDefault();
        e.stopPropagation();
        logEvent('paste');
      }
    });
    editor.onContextMenu((e) => {
      e.event.preventDefault();
      e.event.stopPropagation();
    });
    const domNode = editor.getDomNode();
    if (domNode) {
      domNode.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); });
      domNode.addEventListener('paste', (e) => {
        e.preventDefault();
        e.stopPropagation();
        logEvent('paste');
      });
    }
  };

  const handleProgramCodeChange = (questionId, newCode) => {
    setProgramDrafts((prev) => {
      const cur = prev[questionId] || { language: 'python', output: '' };
      return { ...prev, [questionId]: { ...cur, code: newCode } };
    });
  };

  const handleProgramLanguageChange = (questionId, newLang) => {
    setProgramDrafts((prev) => {
      const cur = prev[questionId] || { code: '', output: '' };
      const shouldReset = !cur.code || Object.values(DEFAULT_TEMPLATES).includes(cur.code);
      return {
        ...prev,
        [questionId]: {
          ...cur,
          language: newLang,
          code: shouldReset ? (DEFAULT_TEMPLATES[newLang] || '') : cur.code,
        },
      };
    });
  };

  const handleRunProgram = async () => {
    const curProg = programs[progIndex];
    if (!curProg) return;
    const draft = programDrafts[curProg.id] || { code: '', language: curProg.language || 'python' };

    setRunningCode(true);
    setRunOutputs((prev) => ({ ...prev, [curProg.id]: { output: '', error: '' } }));
    try {
      const res = await fetch(`${API_URL}/api/quiz/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          questionId: curProg.id,
          code: draft.code,
          language: draft.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Execution failed');

      setRunOutputs((prev) => ({
        ...prev,
        [curProg.id]: { output: data.output || '', error: data.error || '' },
      }));
      setProgramDrafts((prev) => ({
        ...prev,
        [curProg.id]: { ...draft, output: data.output || '' },
      }));
    } catch (err) {
      setRunOutputs((prev) => ({
        ...prev,
        [curProg.id]: { output: '', error: err.message },
      }));
    } finally {
      setRunningCode(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-arena-card border border-arena-accent rounded-lg p-8 text-center font-mono">
          <div className="text-3xl mb-3 text-arena-accent">✓</div>
          <h1 className="text-lg font-bold text-arena-text">
            Your quiz has been submitted successfully.
          </h1>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-arena-muted font-mono text-sm">
        &gt; Loading your quiz session...
      </div>
    );
  }

  const currentMcq = mcqs[mcqIndex];
  const currentProg = programs[progIndex];
  const currentDraft = currentProg
    ? programDrafts[currentProg.id] || { code: '', language: currentProg.language || 'python' }
    : null;
  const currentRun = currentProg ? runOutputs[currentProg.id] : null;

  return (
    <div className="flex-1 flex flex-col">
      {/* Top Timer Bar */}
      <div className="bg-arena-card border-b border-arena-border px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 font-mono">
        <div className="flex items-center gap-3 text-xs">
          <span className="text-arena-accent font-bold">
            {!mcqCompleted ? 'Phase 1: MCQ Section' : 'Phase 2: Program Output Section'}
          </span>
          {!mcqCompleted && mcqs.length > 0 && (
            <span className="text-arena-muted">
              Question {mcqIndex + 1} of {mcqs.length}
            </span>
          )}
          {mcqCompleted && programs.length > 0 && (
            <span className="text-arena-muted">
              Program {progIndex + 1} of {programs.length}
            </span>
          )}
        </div>

        <div
          className={`px-3 py-1 rounded border text-sm font-bold ${
            remainingMs !== null && remainingMs < 60000
              ? 'border-arena-warn text-arena-warn bg-red-900/20 animate-pulse'
              : 'border-arena-accent/50 text-arena-accent bg-arena-bg'
          }`}
        >
          ⏱ Time Left: {remainingMs !== null ? formatTime(remainingMs) : '--:--'}
        </div>
      </div>

      {error && (
        <div className="bg-red-900/30 border-b border-red-500/50 text-red-400 text-xs px-4 py-2 font-mono">
          {error}
        </div>
      )}

      {/* Phase 1: MCQ Section */}
      {!mcqCompleted && currentMcq && (
        <div className="max-w-3xl mx-auto w-full px-4 py-8 flex-1 flex flex-col justify-between gap-6 font-mono">
          <div className="space-y-6">
            {/* Question Number Pills */}
            <div className="flex flex-wrap gap-1.5">
              {mcqs.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setMcqIndex(idx)}
                  className={`w-8 h-8 rounded text-xs font-bold border transition-colors ${
                    idx === mcqIndex
                      ? 'border-arena-accent bg-arena-accent text-arena-bg'
                      : mcqAnswers[q.id]
                      ? 'border-arena-accent/60 bg-arena-accent/15 text-arena-accent'
                      : 'border-arena-border bg-arena-card text-arena-muted'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>

            {/* Question Card */}
            <div className="bg-arena-card border border-arena-border rounded-lg p-6 space-y-5">
              <div className="text-xs text-arena-muted">Question {mcqIndex + 1} (1 Mark)</div>
              <h2 className="text-base text-arena-text font-bold whitespace-pre-wrap">
                {currentMcq.question}
              </h2>

              <div className="space-y-2.5">
                {(currentMcq.options || []).map((opt, oi) => {
                  const selected = mcqAnswers[currentMcq.id] === opt;
                  return (
                    <button
                      key={oi}
                      type="button"
                      onClick={() => handleSelectMcqOption(currentMcq.id, opt)}
                      className={`w-full text-left px-4 py-3 rounded border text-sm transition-colors ${
                        selected
                          ? 'border-arena-accent bg-arena-accent/15 text-arena-accent font-bold'
                          : 'border-arena-border bg-arena-bg text-arena-text hover:border-arena-muted'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-arena-border">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={mcqIndex === 0}
                onClick={() => setMcqIndex((i) => Math.max(0, i - 1))}
                className="px-4 py-2 bg-arena-card border border-arena-border text-arena-text text-xs rounded disabled:opacity-40"
              >
                ← Previous
              </button>
              <button
                type="button"
                disabled={mcqIndex === mcqs.length - 1}
                onClick={() => setMcqIndex((i) => Math.min(mcqs.length - 1, i + 1))}
                className="px-4 py-2 bg-arena-card border border-arena-border text-arena-text text-xs rounded disabled:opacity-40"
              >
                Next →
              </button>
            </div>

            <button
              type="button"
              onClick={handleFinishMcqSection}
              disabled={submitting}
              className="px-5 py-2 bg-arena-accent text-arena-bg font-bold text-xs rounded hover:bg-arena-accent-dim transition-colors"
            >
              {programCount > 0 ? 'Finish MCQ Section & Unlock Coding →' : 'Submit Quiz'}
            </button>
          </div>
        </div>
      )}

      {/* Phase 2: Program Output Section */}
      {mcqCompleted && currentProg && currentDraft && (
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left: Question */}
          <div className="w-full lg:w-5/12 border-b lg:border-b-0 lg:border-r border-arena-border p-5 overflow-y-auto font-mono space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {programs.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProgIndex(idx)}
                  className={`px-3 py-1 rounded text-xs font-bold border transition-colors ${
                    idx === progIndex
                      ? 'border-arena-accent bg-arena-accent text-arena-bg'
                      : 'border-arena-border bg-arena-card text-arena-muted'
                  }`}
                >
                  Program {idx + 1}
                </button>
              ))}
            </div>

            <div className="bg-arena-card border border-arena-border rounded-lg p-5 space-y-3">
              <div className="text-xs text-arena-accent font-bold uppercase tracking-wider">
                Program Output Task {progIndex + 1}
              </div>
              <p className="text-sm text-arena-text whitespace-pre-wrap leading-relaxed">
                {currentProg.question}
              </p>
            </div>
          </div>

          {/* Right: Editor + Output Console (ONLY student's own output) */}
          <div className="w-full lg:w-7/12 flex flex-col min-h-[420px]">
            <div className="flex items-center justify-between px-4 py-2 bg-arena-card border-b border-arena-border font-mono">
              <div className="flex items-center gap-2">
                <span className="text-xs text-arena-muted">Language:</span>
                <select
                  value={currentDraft.language}
                  onChange={(e) => handleProgramLanguageChange(currentProg.id, e.target.value)}
                  className="bg-arena-bg border border-arena-border text-arena-text px-2 py-1 rounded text-xs focus:outline-none focus:border-arena-accent"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleRunProgram}
                  disabled={runningCode || submitting}
                  className="px-4 py-1 bg-arena-bg border border-arena-border text-arena-text text-xs rounded hover:border-arena-accent disabled:opacity-50"
                >
                  {runningCode ? 'Running...' : '▶ Run'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm('Submit your entire quiz now?')) submitFinalQuiz();
                  }}
                  disabled={submitting || runningCode}
                  className="px-4 py-1 bg-arena-accent text-arena-bg text-xs font-bold rounded hover:bg-arena-accent-dim disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Quiz'}
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-[260px]">
              <Editor
                height="100%"
                language={LANGUAGES.find((l) => l.value === currentDraft.language)?.monacoLang || 'python'}
                value={currentDraft.code}
                onChange={(val) => handleProgramCodeChange(currentProg.id, val || '')}
                onMount={handleEditorMount}
                theme="vs-dark"
                options={{
                  fontSize: 14,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  quickSuggestions: false,
                  suggestOnTriggerCharacters: false,
                  parameterHints: { enabled: false },
                  wordBasedSuggestions: 'off',
                  snippetSuggestions: 'none',
                  hover: { enabled: false },
                  inlineSuggest: { enabled: false },
                  contextmenu: false,
                  tabSize: 4,
                  lineNumbers: 'on',
                  automaticLayout: true,
                }}
              />
            </div>

            {/* Output Console — Strictly shows ONLY student's own program output */}
            <div className="h-40 border-t border-arena-border bg-arena-card p-3 overflow-y-auto font-mono text-xs">
              <div className="text-arena-muted mb-1.5">Your Program Output:</div>
              {runningCode ? (
                <div className="text-arena-muted">Executing in sandbox...</div>
              ) : currentRun ? (
                <>
                  {currentRun.output && (
                    <pre className="text-arena-text whitespace-pre-wrap">{currentRun.output}</pre>
                  )}
                  {currentRun.error && (
                    <pre className="text-arena-warn whitespace-pre-wrap mt-1">{currentRun.error}</pre>
                  )}
                  {!currentRun.output && !currentRun.error && (
                    <div className="text-arena-muted">(Program produced no output)</div>
                  )}
                </>
              ) : (
                <div className="text-arena-muted">Click &quot;Run&quot; to see your program&apos;s output.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
