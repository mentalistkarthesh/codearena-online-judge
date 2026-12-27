import { useState, useEffect } from 'react';
import { dataService } from '../../services/dataService';

export default function ProblemEditor() {
  const [problems, setProblems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    id: '', title: '', difficulty: 'Easy', tags: '', description: '',
    inputFormat: '', outputFormat: '', constraints: '', order: 1,
    starterCode: { python: '', c: '', cpp: '', java: '' },
  });
  const [testCases, setTestCases] = useState([{ input: '', expectedOutput: '', hidden: false, explanation: '' }]);
  const [loading, setLoading] = useState(true);

  const fetchProblems = async () => {
    const list = await dataService.getProblems();
    setProblems(list);
    setLoading(false);
  };

  useEffect(() => { fetchProblems(); }, []);

  const handleEdit = async (prob) => {
    setEditing(prob.id);
    setForm({ ...prob, tags: (prob.tags || []).join(', '), starterCode: prob.starterCode || { python: '', c: '', cpp: '', java: '' } });
    const tcs = await dataService.getTestCases(prob.id, false);
    setTestCases(tcs.length > 0 ? tcs : [{ input: '', expectedOutput: '', hidden: false, explanation: '' }]);
  };

  const handleSave = async () => {
    const problemId = editing === 'new' ? (form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')) : editing;
    const { id: _, ...data } = form;
    data.tags = typeof form.tags === 'string' ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : (form.tags || []);
    data.order = Number(data.order) || 1;

    await dataService.saveProblem(problemId, data);
    await dataService.saveTestCasesForProblem(problemId, testCases);

    setEditing(null);
    setForm({ id: '', title: '', difficulty: 'Easy', tags: '', description: '', inputFormat: '', outputFormat: '', constraints: '', order: 1, starterCode: { python: '', c: '', cpp: '', java: '' } });
    setTestCases([{ input: '', expectedOutput: '', hidden: false, explanation: '' }]);
    fetchProblems();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this problem?')) return;
    await dataService.deleteProblem(id);
    fetchProblems();
  };

  const newProblem = () => {
    setEditing('new');
    setForm({ id: '', title: '', difficulty: 'Easy', tags: '', description: '', inputFormat: '', outputFormat: '', constraints: '', order: problems.length + 1, starterCode: { python: '', c: '', cpp: '', java: '' } });
    setTestCases([{ input: '', expectedOutput: '', hidden: false, explanation: '' }]);
  };

  if (loading) return <p className="text-arena-muted font-mono text-sm">Loading...</p>;

  return (
    <div>
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-arena-text font-mono text-sm font-bold">Problems Repository ({problems.length})</h2>
          <button onClick={newProblem} className="px-3 py-1 bg-arena-accent text-arena-bg text-xs font-mono rounded font-bold hover:bg-arena-accent-dim">+ Create Problem</button>
        </div>
        <div className="space-y-1">
          {problems.map(p => (
            <div key={p.id} className="flex items-center justify-between bg-arena-card border border-arena-border rounded px-4 py-2">
              <div className="flex items-center gap-3">
                <span className="text-arena-muted text-xs font-mono">{p.order}</span>
                <span className="text-arena-text text-sm font-mono font-bold">{p.title}</span>
                <span className={`text-xs font-mono font-bold ${p.difficulty === 'Easy' ? 'text-green-400' : p.difficulty === 'Medium' ? 'text-yellow-400' : 'text-red-400'}`}>{p.difficulty}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleEdit(p)} className="text-xs text-arena-accent font-mono hover:underline">Edit</button>
                <button onClick={() => handleDelete(p.id)} className="text-xs text-arena-warn font-mono hover:underline">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editing && (
        <div className="bg-arena-card border border-arena-border rounded-lg p-6">
          <h2 className="text-arena-accent font-mono text-sm font-bold mb-4">{editing === 'new' ? 'New Problem Definition' : `Editing: ${form.title}`}</h2>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-arena-muted text-xs font-mono block mb-1">Title</label>
              <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none" />
            </div>
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-arena-muted text-xs font-mono block mb-1">Difficulty</label>
                <select value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })}
                  className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none">
                  {['Easy', 'Medium', 'Hard'].map(d => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div className="flex-1">
                <label className="text-arena-muted text-xs font-mono block mb-1">Sort Order</label>
                <input type="number" value={form.order} onChange={e => setForm({ ...form, order: e.target.value })}
                  className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none" />
              </div>
            </div>
          </div>
          <div className="mb-4">
            <label className="text-arena-muted text-xs font-mono block mb-1">Tags (comma separated)</label>
            <input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })}
              className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none" />
          </div>
          <div className="mb-4">
            <label className="text-arena-muted text-xs font-mono block mb-1">Problem Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows="6"
              className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none resize-y" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-arena-muted text-xs font-mono block mb-1">Input Format</label>
              <textarea value={form.inputFormat} onChange={e => setForm({ ...form, inputFormat: e.target.value })} rows="2"
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none resize-y" />
            </div>
            <div>
              <label className="text-arena-muted text-xs font-mono block mb-1">Output Format</label>
              <textarea value={form.outputFormat} onChange={e => setForm({ ...form, outputFormat: e.target.value })} rows="2"
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none resize-y" />
            </div>
          </div>
          <div className="mb-4">
            <label className="text-arena-muted text-xs font-mono block mb-1">Constraints</label>
            <textarea value={form.constraints} onChange={e => setForm({ ...form, constraints: e.target.value })} rows="2"
              className="w-full bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none resize-y" />
          </div>

          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <label className="text-arena-muted text-xs font-mono">Test Cases</label>
              <button onClick={() => setTestCases([...testCases, { input: '', expectedOutput: '', hidden: false, explanation: '' }])}
                className="text-xs text-arena-accent font-mono hover:underline">+ Add Test Case</button>
            </div>
            {testCases.map((tc, i) => (
              <div key={i} className="bg-arena-bg border border-arena-border rounded p-3 mb-2">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs text-arena-muted font-mono">Test Case #{i + 1}</span>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1 text-xs text-arena-muted font-mono cursor-pointer">
                      <input type="checkbox" checked={tc.hidden} onChange={e => {
                        const updated = [...testCases];
                        updated[i] = { ...tc, hidden: e.target.checked };
                        setTestCases(updated);
                      }} className="accent-arena-accent" />
                      Hidden (Backend-Only)
                    </label>
                    {testCases.length > 1 && (
                      <button onClick={() => setTestCases(testCases.filter((_, j) => j !== i))}
                        className="text-xs text-arena-warn font-mono hover:underline">Remove</button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-xs text-arena-muted font-mono">Input (stdin)</span>
                    <textarea value={tc.input} onChange={e => {
                      const updated = [...testCases];
                      updated[i] = { ...tc, input: e.target.value };
                      setTestCases(updated);
                    }} rows="2" className="w-full bg-arena-card border border-arena-border text-arena-text px-2 py-1 rounded font-mono text-xs focus:outline-none" />
                  </div>
                  <div>
                    <span className="text-xs text-arena-muted font-mono">Expected Output (stdout)</span>
                    <textarea value={tc.expectedOutput} onChange={e => {
                      const updated = [...testCases];
                      updated[i] = { ...tc, expectedOutput: e.target.value };
                      setTestCases(updated);
                    }} rows="2" className="w-full bg-arena-card border border-arena-border text-arena-text px-2 py-1 rounded font-mono text-xs focus:outline-none" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={handleSave} className="px-4 py-2 bg-arena-accent text-arena-bg text-sm font-mono font-bold rounded hover:bg-arena-accent-dim">Save Problem</button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 bg-arena-bg border border-arena-border text-arena-muted text-sm font-mono rounded hover:text-arena-text">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
