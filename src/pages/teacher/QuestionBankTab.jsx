import { useState, useEffect, useCallback } from 'react';
import { API_URL } from '../../utils/constants';
import { useAuth } from '../../contexts/AuthContext';
import { validateUploadFile, parseMcqInput, parseProgramInput } from '../../utils/questionParser';
import AiPromptBox from '../../components/AiPromptBox';

const MCQ_FORMAT_JSON = `[
  {
    "question": "What is the output of 2+3 in Python?",
    "options": ["4", "5", "6", "23"],
    "answer": "5"
  }
]`;

const MCQ_FORMAT_TXT = `Q: What is the output of 2+3 in Python?
A) 4
B) 5
C) 6
D) 23
Answer: B`;

const PROG_FORMAT_JSON = `[
  {
    "question": "Write a program to print the first 5 even numbers, one per line.",
    "expected_output": "2\\n4\\n6\\n8\\n10",
    "language": "python"
  }
]`;

const PROG_FORMAT_TXT = `Q: Write a program to print the first 5 even numbers, one per line.
Language: python
Expected Output:
2
4
6
8
10`;

export default function QuestionBankTab({ type = 'mcq', onPoolChange }) {
  const { authHeaders } = useAuth();
  const [rawText, setRawText] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [preview, setPreview] = useState(null); // { items, errors }
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const [savedQuestions, setSavedQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/teacher/questions/${type}`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok) {
        setSavedQuestions(data.questions || []);
        onPoolChange?.();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [type, authHeaders, onPoolChange]);

  useEffect(() => {
    fetchQuestions();
    setPreview(null);
    setRawText('');
    setUploadError('');
    setSaveMessage('');
    setEditingId(null);
  }, [type, fetchQuestions]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    setUploadError('');
    setSaveMessage('');
    if (!file) return;

    const err = validateUploadFile(file);
    if (err) {
      setUploadError(err);
      return;
    }
    const text = await file.text();
    setRawText(text);
    setPreview(null);
  };

  const handlePreview = () => {
    setUploadError('');
    setSaveMessage('');
    const parsed = type === 'mcq' ? parseMcqInput(rawText) : parseProgramInput(rawText);
    setPreview(parsed);
  };

  const handleConfirmSave = async () => {
    if (!preview || preview.errors.length > 0 || preview.items.length === 0) return;
    setSaving(true);
    setUploadError('');
    try {
      const payload = preview.items.map((item) =>
        type === 'mcq'
          ? { question: item.question, options: item.options, answer: item.answer }
          : { question: item.question, expected_output: item.expected_output, language: item.language }
      );
      const res = await fetch(`${API_URL}/api/teacher/questions/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ questions: payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save questions');

      setSavedQuestions(data.questions || []);
      setSaveMessage(`Saved ${data.addedCount} question(s) successfully.`);
      setRawText('');
      setPreview(null);
      onPoolChange?.();
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (q) => {
    setEditingId(q.id);
    if (type === 'mcq') {
      setEditForm({
        question: q.question,
        optionsText: (q.options || []).join('\n'),
        answer: q.answer,
      });
    } else {
      setEditForm({
        question: q.question,
        expected_output: q.expected_output,
        language: q.language || 'python',
      });
    }
  };

  const handleUpdate = async (id) => {
    try {
      const body =
        type === 'mcq'
          ? {
              question: editForm.question,
              options: editForm.optionsText.split('\n').map((s) => s.trim()).filter(Boolean),
              answer: editForm.answer,
            }
          : {
              question: editForm.question,
              expected_output: editForm.expected_output,
              language: editForm.language,
            };

      const res = await fetch(`${API_URL}/api/teacher/questions/${type}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Update failed');
        return;
      }
      setEditingId(null);
      fetchQuestions();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this question?')) return;
    try {
      await fetch(`${API_URL}/api/teacher/questions/${type}/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      fetchQuestions();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Required Format Box */}
      <div className="bg-arena-card border border-arena-border rounded-lg p-4">
        <h3 className="text-arena-accent text-xs font-bold font-mono uppercase tracking-wider mb-3">
          Required Format ({type === 'mcq' ? 'MCQ — 1 Mark Each' : 'Program Output Question'})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="text-[11px] text-arena-muted font-mono mb-1">JSON Format (Recommended)</div>
            <pre className="bg-arena-bg border border-arena-border rounded p-3 text-xs text-arena-text font-mono overflow-x-auto">
              {type === 'mcq' ? MCQ_FORMAT_JSON : PROG_FORMAT_JSON}
            </pre>
          </div>
          <div>
            <div className="text-[11px] text-arena-muted font-mono mb-1">Plain-Text Format (.txt or paste)</div>
            <pre className="bg-arena-bg border border-arena-border rounded p-3 text-xs text-arena-text font-mono overflow-x-auto">
              {type === 'mcq' ? MCQ_FORMAT_TXT : PROG_FORMAT_TXT}
            </pre>
          </div>
        </div>
      </div>

      {/* AI Prompt Template */}
      <AiPromptBox type={type} />

      {/* Upload / Paste Area */}
      <div className="bg-arena-card border border-arena-border rounded-lg p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-arena-text text-sm font-bold font-mono">
            Upload or Paste {type === 'mcq' ? 'MCQ' : 'Program Output'} Questions
          </h3>
          <label className="text-xs text-arena-muted font-mono">
            Upload (.txt, .json, .csv, max 2MB):{' '}
            <input
              type="file"
              accept=".txt,.json,.csv"
              onChange={handleFileChange}
              className="ml-2 text-xs text-arena-muted font-mono file:mr-2 file:py-1 file:px-3 file:rounded file:border file:border-arena-border file:bg-arena-bg file:text-arena-accent file:font-mono file:text-xs file:cursor-pointer"
            />
          </label>
        </div>

        <textarea
          rows={7}
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value);
            setPreview(null);
            setSaveMessage('');
          }}
          placeholder={`Paste ${type === 'mcq' ? 'JSON or Q:/A)/B)/C)/D)/Answer:' : 'JSON or Q:/Expected Output:'} text here...`}
          className="w-full bg-arena-bg border border-arena-border text-arena-text p-3 rounded font-mono text-xs focus:border-arena-accent focus:outline-none resize-y"
        />

        {uploadError && (
          <div className="bg-red-900/30 border border-red-500/50 text-red-400 text-xs p-3 rounded font-mono">
            {uploadError}
          </div>
        )}
        {saveMessage && (
          <div className="bg-green-900/30 border border-green-500/50 text-arena-accent text-xs p-3 rounded font-mono">
            {saveMessage}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 bg-arena-bg border border-arena-accent text-arena-accent text-xs font-mono font-bold rounded hover:bg-arena-accent/10 transition-colors"
          >
            Preview &amp; Validate
          </button>
          {preview && preview.errors.length === 0 && preview.items.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmSave}
              disabled={saving}
              className="px-4 py-2 bg-arena-accent text-arena-bg text-xs font-mono font-bold rounded hover:bg-arena-accent-dim transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : `Confirm & Save (${preview.items.length})`}
            </button>
          )}
        </div>

        {/* Preview & Validation Table */}
        {preview && (
          <div className="space-y-3 pt-2 border-t border-arena-border">
            {preview.errors.length > 0 && (
              <div className="bg-red-900/20 border border-red-500/50 rounded p-3 space-y-1">
                <div className="text-xs font-bold text-arena-warn font-mono">
                  Validation Errors ({preview.errors.length}) — Fix before saving:
                </div>
                {preview.errors.map((err, i) => (
                  <div key={i} className="text-xs text-red-300 font-mono">
                    • {err}
                  </div>
                ))}
              </div>
            )}

            {preview.items.length > 0 && (
              <div className="overflow-x-auto border border-arena-border rounded">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-arena-border bg-arena-bg text-arena-muted">
                      <th className="px-3 py-2 w-12">#</th>
                      <th className="px-3 py-2">Question</th>
                      <th className="px-3 py-2">{type === 'mcq' ? 'Options / Answer' : 'Expected Output'}</th>
                      <th className="px-3 py-2 w-32">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.items.map((item) => (
                      <tr
                        key={item.index}
                        className={`border-b border-arena-border/50 ${item.valid ? '' : 'bg-red-900/15'}`}
                      >
                        <td className="px-3 py-2 text-arena-muted">{item.index}</td>
                        <td className="px-3 py-2 text-arena-text whitespace-pre-wrap max-w-md">{item.question || '—'}</td>
                        <td className="px-3 py-2 text-arena-muted">
                          {type === 'mcq' ? (
                            <div>
                              <div>[{item.options.join(' | ')}]</div>
                              <div className="text-arena-accent mt-0.5">Ans: {item.answer || '—'}</div>
                            </div>
                          ) : (
                            <pre className="whitespace-pre-wrap text-arena-accent">{item.expected_output || '—'}</pre>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {item.valid ? (
                            <span className="text-arena-accent font-bold">Valid</span>
                          ) : (
                            <span className="text-arena-warn">{item.error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Saved Questions List */}
      <div className="bg-arena-card border border-arena-border rounded-lg p-4">
        <h3 className="text-arena-text text-sm font-bold font-mono mb-3">
          Saved {type === 'mcq' ? 'MCQ' : 'Program Output'} Questions ({savedQuestions.length})
        </h3>

        {loading ? (
          <p className="text-arena-muted text-xs font-mono">Loading saved questions...</p>
        ) : savedQuestions.length === 0 ? (
          <p className="text-arena-muted text-xs font-mono">
            No {type === 'mcq' ? 'MCQ' : 'Program Output'} questions saved yet. Upload or paste above to add some.
          </p>
        ) : (
          <div className="space-y-2">
            {savedQuestions.map((q, idx) => (
              <div key={q.id} className="bg-arena-bg border border-arena-border rounded p-3">
                {editingId === q.id ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] text-arena-muted font-mono mb-1">Question</label>
                      <textarea
                        rows={2}
                        value={editForm.question}
                        onChange={(e) => setEditForm({ ...editForm, question: e.target.value })}
                        className="w-full bg-arena-card border border-arena-border text-arena-text p-2 rounded font-mono text-xs"
                      />
                    </div>
                    {type === 'mcq' ? (
                      <>
                        <div>
                          <label className="block text-[11px] text-arena-muted font-mono mb-1">Options (one per line)</label>
                          <textarea
                            rows={4}
                            value={editForm.optionsText}
                            onChange={(e) => setEditForm({ ...editForm, optionsText: e.target.value })}
                            className="w-full bg-arena-card border border-arena-border text-arena-text p-2 rounded font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-arena-muted font-mono mb-1">Correct Answer (exact match)</label>
                          <input
                            value={editForm.answer}
                            onChange={(e) => setEditForm({ ...editForm, answer: e.target.value })}
                            className="w-full bg-arena-card border border-arena-border text-arena-text px-2 py-1.5 rounded font-mono text-xs"
                          />
                        </div>
                      </>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] text-arena-muted font-mono mb-1">Expected Output</label>
                          <textarea
                            rows={3}
                            value={editForm.expected_output}
                            onChange={(e) => setEditForm({ ...editForm, expected_output: e.target.value })}
                            className="w-full bg-arena-card border border-arena-border text-arena-text p-2 rounded font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-arena-muted font-mono mb-1">Language</label>
                          <select
                            value={editForm.language}
                            onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
                            className="w-full bg-arena-card border border-arena-border text-arena-text px-2 py-1.5 rounded font-mono text-xs"
                          >
                            <option value="python">python</option>
                            <option value="c">c</option>
                            <option value="cpp">cpp</option>
                            <option value="java">java</option>
                          </select>
                        </div>
                      </div>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdate(q.id)}
                        className="px-3 py-1 bg-arena-accent text-arena-bg text-xs font-mono font-bold rounded"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 bg-arena-card border border-arena-border text-arena-muted text-xs font-mono rounded"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="text-xs font-mono text-arena-text font-bold">
                        <span className="text-arena-muted mr-2">#{idx + 1}</span>
                        {q.question}
                      </div>
                      {type === 'mcq' ? (
                        <div className="text-xs font-mono text-arena-muted flex flex-wrap gap-2 pt-1">
                          {(q.options || []).map((opt, oi) => (
                            <span
                              key={oi}
                              className={`px-2 py-0.5 rounded border ${
                                opt === q.answer
                                  ? 'border-arena-accent text-arena-accent bg-arena-accent/10'
                                  : 'border-arena-border'
                              }`}
                            >
                              {opt}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs font-mono text-arena-muted pt-1">
                          <span className="text-arena-accent">Expected Output ({q.language || 'python'}):</span>
                          <pre className="mt-1 bg-arena-card border border-arena-border/60 rounded p-2 text-arena-text overflow-x-auto">
                            {q.expected_output}
                          </pre>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(q)}
                        className="text-xs text-arena-accent font-mono hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(q.id)}
                        className="text-xs text-arena-warn font-mono hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
