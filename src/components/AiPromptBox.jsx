import { useState, useMemo } from 'react';

const MCQ_SAMPLE = `[
  {
    "question": "What is the output of 2+3 in Python?",
    "options": ["4", "5", "6", "23"],
    "answer": "5"
  }
]`;

const PROGRAM_SAMPLE = `[
  {
    "question": "Write a program to print the first 5 even numbers, one per line.",
    "expected_output": "2\\n4\\n6\\n8\\n10",
    "language": "python"
  }
]`;

export default function AiPromptBox({ type = 'mcq' }) {
  const [topic, setTopic] = useState(type === 'mcq' ? 'Python Basics' : 'Loops & Pattern Printing');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState('medium');
  const [extra, setExtra] = useState('');
  const [copied, setCopied] = useState(false);

  const promptText = useMemo(() => {
    const kindLabel = type === 'mcq' ? 'multiple-choice questions (MCQs)' : 'program output coding questions';
    const sample = type === 'mcq' ? MCQ_SAMPLE : PROGRAM_SAMPLE;
    const extraLine = extra.trim() ? `\nExtra instructions: ${extra.trim()}` : '';

    return (
      `Generate ${count} ${difficulty} ${kindLabel} on the topic "${topic}".${extraLine}\n\n` +
      `Return ONLY valid JSON in this exact format, with no explanation and no markdown:\n` +
      `${sample}`
    );
  }, [type, topic, count, difficulty, extra]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = promptText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-arena-card border border-arena-border rounded-lg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-arena-accent text-xs font-bold font-mono uppercase tracking-wider">
          AI Prompt Template (Copy &amp; Paste to ChatGPT / Gemini / Claude)
        </h3>
        <button
          type="button"
          onClick={handleCopy}
          className="px-3 py-1 bg-arena-accent text-arena-bg text-xs font-mono font-bold rounded hover:bg-arena-accent-dim transition-colors"
        >
          {copied ? 'Copied!' : 'Copy Prompt'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2.5">
          <div>
            <label className="block text-[11px] text-arena-muted font-mono mb-1">Topic</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Arrays, Recursion, Python"
              className="w-full bg-arena-bg border border-arena-border text-arena-text px-2.5 py-1.5 rounded font-mono text-xs focus:border-arena-accent focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-arena-muted font-mono mb-1">Number of questions</label>
              <input
                type="number"
                min="1"
                max="100"
                value={count}
                onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))}
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-2.5 py-1.5 rounded font-mono text-xs focus:border-arena-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-arena-muted font-mono mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full bg-arena-bg border border-arena-border text-arena-text px-2.5 py-1.5 rounded font-mono text-xs focus:border-arena-accent focus:outline-none"
              >
                <option value="easy">easy</option>
                <option value="medium">medium</option>
                <option value="hard">hard</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] text-arena-muted font-mono mb-1">Extra instructions (optional)</label>
            <input
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder="e.g. Focus on edge cases"
              className="w-full bg-arena-bg border border-arena-border text-arena-text px-2.5 py-1.5 rounded font-mono text-xs focus:border-arena-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <label className="block text-[11px] text-arena-muted font-mono mb-1">Live Prompt Preview</label>
          <pre className="bg-arena-bg border border-arena-border rounded p-3 text-xs text-arena-text font-mono whitespace-pre-wrap overflow-x-auto max-h-56 overflow-y-auto">
            {promptText}
          </pre>
        </div>
      </div>
    </div>
  );
}
