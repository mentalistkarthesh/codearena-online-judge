import { useState, useEffect } from 'react';
import { dataService } from '../../services/dataService';

export default function WhitelistUpload() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newRollNo, setNewRollNo] = useState('');
  const [newName, setNewName] = useState('');

  const fetchWhitelist = async () => {
    const list = await dataService.getWhitelist();
    setEntries(list);
    setLoading(false);
  };

  useEffect(() => { fetchWhitelist(); }, []);

  const handleCSVUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
    let count = 0;
    for (const line of lines) {
      const parts = line.split(',').map(p => p.trim().replace(/"/g, ''));
      if (parts.length >= 2 && parts[0].toLowerCase() !== 'roll no' && parts[0].toLowerCase() !== 'rollno') {
        await dataService.addWhitelistEntry(parts[0], parts[1]);
        count++;
      }
    }
    alert(`Successfully whitelisted ${count} students from CSV.`);
    fetchWhitelist();
  };

  const handleAdd = async () => {
    if (!newRollNo || !newName) return;
    await dataService.addWhitelistEntry(newRollNo, newName);
    setNewRollNo(''); setNewName('');
    fetchWhitelist();
  };

  const handleRemove = async (rollNo) => {
    await dataService.removeWhitelistEntry(rollNo);
    fetchWhitelist();
  };

  return (
    <div>
      <div className="flex gap-4 mb-4">
        <div>
          <label className="block text-xs text-arena-muted font-mono mb-1">Bulk Upload CSV (RollNo, Name)</label>
          <input type="file" accept=".csv" onChange={handleCSVUpload}
            className="text-sm text-arena-muted font-mono file:mr-2 file:py-1 file:px-3 file:rounded file:border file:border-arena-border file:bg-arena-card file:text-arena-accent file:font-mono file:text-xs file:cursor-pointer" />
        </div>
      </div>
      <div className="flex gap-2 mb-4">
        <input value={newRollNo} onChange={e => setNewRollNo(e.target.value)} placeholder="Roll No (e.g. CS2024010)"
          className="bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none" />
        <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Student Name"
          className="bg-arena-bg border border-arena-border text-arena-text px-3 py-2 rounded font-mono text-sm focus:border-arena-accent focus:outline-none" />
        <button onClick={handleAdd} className="px-3 py-2 bg-arena-accent text-arena-bg text-xs font-mono font-bold rounded hover:bg-arena-accent-dim">Add Student</button>
      </div>
      <div className="bg-arena-card border border-arena-border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-arena-border text-arena-muted text-xs font-mono">
              <th className="px-4 py-3 text-left">Roll Number</th>
              <th className="px-4 py-3 text-left">Student Name</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.rollNo || e.id} className="border-b border-arena-border/50 hover:bg-arena-bg">
                <td className="px-4 py-2 font-mono text-sm text-arena-text font-bold">{e.rollNo}</td>
                <td className="px-4 py-2 font-mono text-sm text-arena-text">{e.name}</td>
                <td className="px-4 py-2 text-right">
                  <button onClick={() => handleRemove(e.rollNo || e.id)} className="text-xs text-arena-warn font-mono hover:underline">Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-arena-muted font-mono mt-2">Total whitelisted: {entries.length} students</p>
    </div>
  );
}
