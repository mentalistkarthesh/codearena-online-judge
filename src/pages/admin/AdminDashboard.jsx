import { useState } from 'react';
import ProblemEditor from './ProblemEditor';
import WhitelistUpload from './WhitelistUpload';
import StudentSubmissions from './StudentSubmissions';
import IntegrityFlags from './IntegrityFlags';

const tabs = [
  { id: 'problems', label: 'Problems' },
  { id: 'whitelist', label: 'Whitelist' },
  { id: 'submissions', label: 'Submissions' },
  { id: 'integrity', label: 'Integrity' },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('problems');

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold text-arena-accent mb-4 font-mono">&gt; Admin Dashboard</h1>
      <div className="flex gap-2 mb-6">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded text-sm font-mono transition-colors ${activeTab === t.id ? 'bg-arena-accent text-arena-bg' : 'bg-arena-card text-arena-muted border border-arena-border hover:border-arena-accent'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {activeTab === 'problems' && <ProblemEditor />}
      {activeTab === 'whitelist' && <WhitelistUpload />}
      {activeTab === 'submissions' && <StudentSubmissions />}
      {activeTab === 'integrity' && <IntegrityFlags />}
    </div>
  );
}
