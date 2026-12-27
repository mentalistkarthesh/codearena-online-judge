import express from 'express';
import cors from 'cors';
import { config } from 'dotenv';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createQuizRouter } from './quizRoutes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/api', createQuizRouter());

// Firebase Admin initialization
let db = null;
try {
  const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || resolve(__dirname, 'serviceAccountKey.json');
  if (existsSync(saPath)) {
    const sa = JSON.parse(readFileSync(saPath, 'utf8'));
    if (!getApps().length) {
      initializeApp({ credential: cert(sa) });
    }
  } else if (process.env.VITE_FIREBASE_PROJECT_ID) {
    if (!getApps().length) {
      initializeApp({ projectId: process.env.VITE_FIREBASE_PROJECT_ID });
    }
  }
  db = getFirestore();
  console.log('[CodeArena Server] Firestore initialized');
} catch (e) {
  console.warn('[CodeArena Server] Firebase Admin running in mock/offline mode:', e.message);
}

const JUDGE0_URL = process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_KEY = process.env.JUDGE0_API_KEY || '';
const JUDGE0_HOST = process.env.JUDGE0_HOST || 'judge0-ce.p.rapidapi.com';

// In-memory fallback if Firestore is not connected during development
const mockMemoryStore = {
  testcases: [
    { problemId: 'two-sum', input: '2 7 11 15\n9', expectedOutput: '2 7', hidden: false },
    { problemId: 'two-sum', input: '3 2 4\n6', expectedOutput: '2 4', hidden: false },
    { problemId: 'two-sum', input: '1 5 3 7 2\n8', expectedOutput: '1 7', hidden: true },
    { problemId: 'two-sum', input: '-1 -2 -3 -4\n-6', expectedOutput: '-2 -4', hidden: true },
    { problemId: 'reverse-string', input: 'hello', expectedOutput: 'olleh', hidden: false },
    { problemId: 'reverse-string', input: 'world', expectedOutput: 'dlrow', hidden: false },
    { problemId: 'reverse-string', input: 'abcdefghij', expectedOutput: 'jihgfedcba', hidden: true },
    { problemId: 'palindrome-check', input: 'racecar', expectedOutput: 'YES', hidden: false },
    { problemId: 'palindrome-check', input: 'hello', expectedOutput: 'NO', hidden: false },
    { problemId: 'palindrome-check', input: 'Madam', expectedOutput: 'YES', hidden: true },
    { problemId: 'fizzbuzz', input: '5', expectedOutput: '1\n2\nFizz\n4\nBuzz', hidden: false },
    { problemId: 'factorial', input: '5', expectedOutput: '120', hidden: false },
    { problemId: 'factorial', input: '0', expectedOutput: '1', hidden: false },
    { problemId: 'factorial', input: '10', expectedOutput: '3628800', hidden: true }
  ],
  submissions: []
};

async function executeCode(code, languageId, stdin, timeLimit = 5) {
  // If no JUDGE0_KEY or offline test, provide simulated execution if offline
  if (!JUDGE0_KEY && JUDGE0_URL.includes('rapidapi')) {
    console.log('[CodeArena Server] No RapidAPI key provided, executing simulated run');
    return {
      verdict: 'Accepted',
      stdout: stdin.trim(), // simple echo for verification when no key
      stderr: '',
      compileOutput: '',
      time: '0.012',
      memory: 2048,
      statusId: 3
    };
  }

  const headers = { 'Content-Type': 'application/json' };
  if (JUDGE0_KEY) {
    headers['X-RapidAPI-Key'] = JUDGE0_KEY;
    headers['X-RapidAPI-Host'] = JUDGE0_HOST;
  }

  const createRes = await fetch(`${JUDGE0_URL}/submissions?base64_encoded=true&wait=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      source_code: Buffer.from(code).toString('base64'),
      language_id: languageId,
      stdin: Buffer.from(stdin || '').toString('base64'),
      cpu_time_limit: timeLimit,
      memory_limit: 256000,
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Judge0 error (${createRes.status}): ${errText}`);
  }

  const result = await createRes.json();
  const stdout = result.stdout ? Buffer.from(result.stdout, 'base64').toString() : '';
  const stderr = result.stderr ? Buffer.from(result.stderr, 'base64').toString() : '';
  const compileOutput = result.compile_output ? Buffer.from(result.compile_output, 'base64').toString() : '';

  let verdict = 'Runtime Error';
  const statusId = result.status?.id;
  if (statusId === 3) verdict = 'Accepted';
  else if (statusId === 5) verdict = 'Time Limit Exceeded';
  else if (statusId === 6) verdict = 'Compilation Error';
  else if ([7, 8, 9, 10, 11, 12].includes(statusId)) verdict = 'Runtime Error';

  return {
    verdict,
    stdout: stdout.trim(),
    stderr,
    compileOutput,
    time: result.time || '0.05',
    memory: result.memory || 1024,
    statusId,
  };
}

function checkOutput(actual, expected) {
  const normA = (actual || '').trim().split('\n').map(s => s.trim()).filter(Boolean).join('\n');
  const normE = (expected || '').trim().split('\n').map(s => s.trim()).filter(Boolean).join('\n');
  return normA.toLowerCase() === normE.toLowerCase();
}

// POST /run — run against sample test cases (hidden = false)
app.post('/run', async (req, res) => {
  try {
    const { code, languageId, problemId } = req.body;
    if (!code || !languageId || !problemId) {
      return res.status(400).json({ error: 'Missing code, languageId, or problemId' });
    }

    let sampleCases = [];
    if (db) {
      try {
        const snap = await db.collection('testcases')
          .where('problemId', '==', problemId)
          .where('hidden', '==', false)
          .get();
        sampleCases = snap.docs.map(d => d.data());
      } catch (err) {
        console.warn('Firestore read error in /run, falling back to mock store:', err.message);
      }
    }
    if (!sampleCases.length) {
      sampleCases = mockMemoryStore.testcases.filter(tc => tc.problemId === problemId && !tc.hidden);
    }

    if (!sampleCases.length) {
      return res.json({
        results: [{ testCase: 1, verdict: 'Error', output: 'No sample test cases configured for this problem.' }]
      });
    }

    const results = [];
    let caseNum = 1;
    for (const tc of sampleCases) {
      try {
        const result = await executeCode(code, languageId, tc.input);
        if (result.verdict === 'Accepted') {
          if (checkOutput(result.stdout, tc.expectedOutput)) {
            results.push({ testCase: caseNum, verdict: 'Accepted', runtime: `${result.time}s`, output: result.stdout });
          } else {
            results.push({
              testCase: caseNum,
              verdict: 'Wrong Answer',
              runtime: `${result.time}s`,
              output: `Expected:\n${tc.expectedOutput}\n\nGot:\n${result.stdout}`
            });
          }
        } else {
          results.push({
            testCase: caseNum,
            verdict: result.verdict,
            runtime: result.time ? `${result.time}s` : '',
            output: result.stderr || result.compileOutput || 'Execution failed'
          });
        }
      } catch (err) {
        results.push({ testCase: caseNum, verdict: 'Error', output: err.message });
      }
      caseNum++;
    }

    res.json({ results });
  } catch (err) {
    console.error('Run endpoint error:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /submit — run against ALL test cases including hidden, persist submission
app.post('/submit', async (req, res) => {
  try {
    const { code, languageId, problemId, userId, pasteAttempts = 0 } = req.body;
    if (!code || !languageId || !problemId || !userId) {
      return res.status(400).json({ error: 'Missing code, languageId, problemId, or userId' });
    }

    let allCases = [];
    if (db) {
      try {
        const snap = await db.collection('testcases').where('problemId', '==', problemId).get();
        allCases = snap.docs.map(d => d.data());
      } catch (err) {
        console.warn('Firestore read error in /submit, using mock store:', err.message);
      }
    }
    if (!allCases.length) {
      allCases = mockMemoryStore.testcases.filter(tc => tc.problemId === problemId);
    }

    if (!allCases.length) {
      return res.status(400).json({ error: 'No test cases found for problem ' + problemId });
    }

    const results = [];
    let allPassed = true;
    let totalTime = 0;
    let caseNum = 1;
    let finalVerdict = 'Accepted';

    for (const tc of allCases) {
      try {
        const result = await executeCode(code, languageId, tc.input);
        if (result.time) totalTime += parseFloat(result.time) * 1000;

        if (result.verdict === 'Accepted') {
          if (checkOutput(result.stdout, tc.expectedOutput)) {
            results.push({ testCase: caseNum, verdict: 'Accepted', runtime: `${result.time}s` });
          } else {
            allPassed = false;
            finalVerdict = 'Wrong Answer';
            results.push({
              testCase: caseNum,
              verdict: 'Wrong Answer',
              runtime: `${result.time}s`,
              output: tc.hidden ? '[Hidden Test Case]' : `Expected:\n${tc.expectedOutput}\nGot:\n${result.stdout}`
            });
          }
        } else {
          allPassed = false;
          finalVerdict = result.verdict;
          results.push({
            testCase: caseNum,
            verdict: result.verdict,
            runtime: result.time ? `${result.time}s` : '',
            output: tc.hidden ? '[Hidden Test Case]' : (result.stderr || result.compileOutput || '')
          });
        }
      } catch (err) {
        allPassed = false;
        finalVerdict = 'Error';
        results.push({ testCase: caseNum, verdict: 'Error', output: err.message });
      }
      caseNum++;
    }

    const langMap = { 71: 'Python', 50: 'C', 54: 'C++', 62: 'Java' };
    const languageName = langMap[languageId] || `Language (${languageId})`;

    const submission = {
      userId,
      problemId,
      code,
      language: languageName,
      languageId,
      verdict: finalVerdict,
      runtime: `${(totalTime / 1000).toFixed(3)}s`,
      pasteAttempts: Number(pasteAttempts) || 0,
      timestamp: new Date().toISOString(),
      passedCases: results.filter(r => r.verdict === 'Accepted').length,
      totalCases: results.length,
    };

    if (db) {
      try {
        const docRef = await db.collection('submissions').add(submission);
        submission.id = docRef.id;

        if (allPassed) {
          const userRef = db.collection('users').doc(userId);
          await userRef.set({
            solvedCount: FieldValue.increment(1),
            totalTime: FieldValue.increment(totalTime)
          }, { merge: true });
        }
      } catch (err) {
        console.warn('Could not persist submission to Firestore:', err.message);
        submission.id = 'sub_' + Date.now();
      }
    } else {
      submission.id = 'sub_' + Date.now();
      mockMemoryStore.submissions.push(submission);
    }

    res.json({ results, submission });
  } catch (err) {
    console.error('Submit endpoint error:', err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`[CodeArena Backend] Listening on http://localhost:${PORT}`);
});
