import { Router } from 'express';
import crypto from 'crypto';
import {
  loadQuizDb,
  saveQuizDb,
  sanitizeText,
  createStudentAssignment,
  evaluateAndSaveSubmission,
} from './quizStore.js';

const TOKEN_SECRET = process.env.AUTH_SECRET || 'codearena-secret-key-change-in-prod';
const JUDGE0_URL = process.env.JUDGE0_API_URL || 'https://judge0-ce.p.rapidapi.com';
const JUDGE0_KEY = process.env.JUDGE0_API_KEY || '';
const JUDGE0_HOST = process.env.JUDGE0_HOST || 'judge0-ce.p.rapidapi.com';

const PISTON_LANGUAGES = {
  python: { language: 'python', version: '3.10.0', file: 'main.py' },
  c: { language: 'c', version: '10.2.0', file: 'main.c' },
  cpp: { language: 'c++', version: '10.2.0', file: 'main.cpp' },
  java: { language: 'java', version: '15.0.2', file: 'Main.java' },
};

const JUDGE0_LANG_IDS = {
  python: 71,
  c: 50,
  cpp: 54,
  java: 62,
};

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function getAuthUser(req) {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const token = bearer || req.query.token || '';
  return verifyToken(token);
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized: valid session token required' });
  req.authUser = user;
  next();
}

function requireTeacher(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });
  if (user.role !== 'admin' && user.role !== 'teacher') {
    return res.status(403).json({ error: 'Forbidden: teacher access only' });
  }
  req.authUser = user;
  next();
}

async function executeInSandbox(code, language = 'python') {
  const langKey = String(language || 'python').toLowerCase();

  // 1. Primary: Judge0 API when JUDGE0_API_KEY is configured (or custom self-hosted Judge0 URL)
  if (JUDGE0_KEY || !JUDGE0_URL.includes('rapidapi.com')) {
    const langId = JUDGE0_LANG_IDS[langKey] || 71;
    const headers = { 'Content-Type': 'application/json' };
    if (JUDGE0_KEY) {
      headers['X-RapidAPI-Key'] = JUDGE0_KEY;
      headers['X-RapidAPI-Host'] = JUDGE0_HOST;
    }

    const res = await fetch(`${JUDGE0_URL}/submissions?base64_encoded=true&wait=true`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        source_code: Buffer.from(code).toString('base64'),
        language_id: langId,
        stdin: '',
        cpu_time_limit: 5,
        memory_limit: 256000,
      }),
    });
    if (!res.ok) {
      throw new Error(`Sandbox execution failed (${res.status})`);
    }
    const data = await res.json();
    const stdout = data.stdout ? Buffer.from(data.stdout, 'base64').toString('utf8') : '';
    const stderr = data.stderr ? Buffer.from(data.stderr, 'base64').toString('utf8') : '';
    const compileOut = data.compile_output ? Buffer.from(data.compile_output, 'base64').toString('utf8') : '';
    return {
      output: stdout,
      error: compileOut || stderr || '',
    };
  }

  // 2. Fallback: Piston isolated sandbox API (no key required, never runs on main server)
  const pistonCfg = PISTON_LANGUAGES[langKey] || PISTON_LANGUAGES.python;
  const pistonRes = await fetch('https://emkc.org/api/v2/piston/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      language: pistonCfg.language,
      version: pistonCfg.version,
      files: [{ name: pistonCfg.file, content: code }],
      run_timeout: 5000,
      compile_timeout: 10000,
      run_memory_limit: 268435456,
    }),
  });
  if (!pistonRes.ok) {
    throw new Error(`Sandbox API error (${pistonRes.status})`);
  }
  const pistonData = await pistonRes.json();
  const compileErr = pistonData.compile?.stderr || '';
  const stdout = pistonData.run?.stdout || '';
  const stderr = pistonData.run?.stderr || '';
  return {
    output: stdout,
    error: compileErr || stderr || '',
  };
}

export function createQuizRouter() {
  const router = Router();
  const sseClients = new Set();

  function getActiveWaitingCount(state) {
    const now = Date.now();
    let count = 0;
    let changed = false;
    for (const [rollNo, info] of Object.entries(state.waitingStudents)) {
      if (now - info.lastSeen > 30000) {
        delete state.waitingStudents[rollNo];
        changed = true;
      } else {
        count++;
      }
    }
    if (changed) saveQuizDb(state);
    return count;
  }

  function broadcastEvent(eventName, payload) {
    const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      try {
        client.res.write(msg);
      } catch {
        sseClients.delete(client);
      }
    }
  }

  // Auto-finalize quiz if endTime has elapsed
  function checkAndFinalizeExpiredQuiz(state) {
    if (
      state.quizSession.status === 'active' &&
      state.quizSession.endTime &&
      Date.now() >= state.quizSession.endTime
    ) {
      state.quizSession.status = 'ended';
      for (const [key, assignment] of Object.entries(state.assignments)) {
        if (assignment.sessionId === state.quizSession.id && !state.submissions[key]) {
          const waitingInfo = state.waitingStudents[assignment.rollNo];
          evaluateAndSaveSubmission(state, assignment.rollNo, waitingInfo?.name || assignment.rollNo);
        }
      }
      saveQuizDb(state);
      broadcastEvent('quiz_ended', {
        status: 'ended',
        sessionId: state.quizSession.id,
        serverTime: Date.now(),
      });
    }
  }

  // ── Auth token endpoints ──
  router.post('/auth/student', (req, res) => {
    const rollNo = sanitizeText(req.body?.rollNo || '').toUpperCase();
    const name = sanitizeText(req.body?.name || '');
    if (!rollNo) return res.status(400).json({ error: 'Roll number is required' });
    const token = signToken({ rollNo, name: name || rollNo, role: 'student', iat: Date.now() });
    res.json({ token, role: 'student', rollNo, name: name || rollNo });
  });

  router.post('/auth/teacher', (req, res) => {
    const token = signToken({ rollNo: 'ADMIN', name: 'Teacher', role: 'admin', iat: Date.now() });
    res.json({ token, role: 'admin', rollNo: 'ADMIN', name: 'Teacher' });
  });

  // ── Real-time SSE stream ──
  router.get('/quiz/events', requireAuth, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const client = { res, user: req.authUser };
    sseClients.add(client);

    const state = loadQuizDb();
    checkAndFinalizeExpiredQuiz(state);
    res.write(
      `event: state\ndata: ${JSON.stringify({
        status: state.quizSession.status,
        sessionId: state.quizSession.id,
        endTime: state.quizSession.endTime,
        serverTime: Date.now(),
        waitingCount: getActiveWaitingCount(state),
      })}\n\n`
    );

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(client);
    });
  });

  // ── Teacher Question Bank APIs ──
  router.get('/teacher/questions/:type', requireTeacher, (req, res) => {
    const { type } = req.params;
    const state = loadQuizDb();
    if (type === 'mcq') return res.json({ questions: state.mcqQuestions });
    if (type === 'program') return res.json({ questions: state.programQuestions });
    return res.status(400).json({ error: 'Invalid question type' });
  });

  router.post('/teacher/questions/:type', requireTeacher, (req, res) => {
    const { type } = req.params;
    const incoming = req.body?.questions;
    if (!Array.isArray(incoming) || incoming.length === 0) {
      return res.status(400).json({ error: 'questions array is required' });
    }
    if (incoming.length > 500) {
      return res.status(400).json({ error: 'Maximum 500 questions per upload' });
    }

    const state = loadQuizDb();
    const added = [];

    if (type === 'mcq') {
      for (let i = 0; i < incoming.length; i++) {
        const q = incoming[i];
        const question = sanitizeText(q?.question || '');
        const options = Array.isArray(q?.options) ? q.options.map((o) => sanitizeText(String(o))).filter(Boolean) : [];
        const answer = sanitizeText(String(q?.answer ?? ''));
        if (!question || options.length < 2 || !options.includes(answer)) {
          return res.status(400).json({ error: `Invalid MCQ at index ${i + 1}` });
        }
        const item = {
          id: `mcq_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          question,
          options,
          answer,
          createdAt: new Date().toISOString(),
        };
        state.mcqQuestions.push(item);
        added.push(item);
      }
    } else if (type === 'program') {
      for (let i = 0; i < incoming.length; i++) {
        const q = incoming[i];
        const question = sanitizeText(q?.question || '');
        const expected_output = String(q?.expected_output ?? '').replace(/\r\n/g, '\n');
        const language = sanitizeText(q?.language || 'python').toLowerCase() || 'python';
        if (!question || !expected_output.trim()) {
          return res.status(400).json({ error: `Invalid program question at index ${i + 1}` });
        }
        const item = {
          id: `prog_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
          question,
          expected_output,
          language,
          createdAt: new Date().toISOString(),
        };
        state.programQuestions.push(item);
        added.push(item);
      }
    } else {
      return res.status(400).json({ error: 'Invalid question type' });
    }

    saveQuizDb(state);
    res.json({ addedCount: added.length, questions: type === 'mcq' ? state.mcqQuestions : state.programQuestions });
  });

  router.put('/teacher/questions/:type/:id', requireTeacher, (req, res) => {
    const { type, id } = req.params;
    const state = loadQuizDb();

    if (type === 'mcq') {
      const idx = state.mcqQuestions.findIndex((q) => q.id === id);
      if (idx === -1) return res.status(404).json({ error: 'MCQ not found' });
      const question = sanitizeText(req.body?.question || '');
      const options = Array.isArray(req.body?.options)
        ? req.body.options.map((o) => sanitizeText(String(o))).filter(Boolean)
        : [];
      const answer = sanitizeText(String(req.body?.answer ?? ''));
      if (!question || options.length < 2 || !options.includes(answer)) {
        return res.status(400).json({ error: 'Invalid MCQ fields: answer must match one of the options' });
      }
      state.mcqQuestions[idx] = { ...state.mcqQuestions[idx], question, options, answer };
      saveQuizDb(state);
      return res.json({ question: state.mcqQuestions[idx] });
    }

    if (type === 'program') {
      const idx = state.programQuestions.findIndex((q) => q.id === id);
      if (idx === -1) return res.status(404).json({ error: 'Program question not found' });
      const question = sanitizeText(req.body?.question || '');
      const expected_output = String(req.body?.expected_output ?? '').replace(/\r\n/g, '\n');
      const language = sanitizeText(req.body?.language || 'python').toLowerCase() || 'python';
      if (!question || !expected_output.trim()) {
        return res.status(400).json({ error: 'Question and expected_output are required' });
      }
      state.programQuestions[idx] = { ...state.programQuestions[idx], question, expected_output, language };
      saveQuizDb(state);
      return res.json({ question: state.programQuestions[idx] });
    }

    return res.status(400).json({ error: 'Invalid question type' });
  });

  router.delete('/teacher/questions/:type/:id', requireTeacher, (req, res) => {
    const { type, id } = req.params;
    const state = loadQuizDb();
    if (type === 'mcq') {
      state.mcqQuestions = state.mcqQuestions.filter((q) => q.id !== id);
    } else if (type === 'program') {
      state.programQuestions = state.programQuestions.filter((q) => q.id !== id);
    } else {
      return res.status(400).json({ error: 'Invalid question type' });
    }
    saveQuizDb(state);
    res.json({ ok: true });
  });

  // ── Teacher Quiz Control APIs ──
  router.get('/teacher/quiz/status', requireTeacher, (req, res) => {
    const state = loadQuizDb();
    checkAndFinalizeExpiredQuiz(state);
    const waitingList = Object.values(state.waitingStudents);
    res.json({
      quizSession: state.quizSession,
      waitingCount: getActiveWaitingCount(state),
      waitingStudents: waitingList,
      mcqPoolSize: state.mcqQuestions.length,
      programPoolSize: state.programQuestions.length,
      serverTime: Date.now(),
    });
  });

  router.post('/teacher/quiz/start', requireTeacher, (req, res) => {
    const state = loadQuizDb();
    const totalMinutes = Math.max(1, Math.min(300, Number(req.body?.totalMinutes) || 30));
    const mcqCount = Math.max(0, Number(req.body?.mcqCount) || 0);
    const programCount = Math.max(0, Number(req.body?.programCount) || 0);

    if (mcqCount === 0 && programCount === 0) {
      return res.status(400).json({ error: 'Select at least 1 MCQ or 1 Program question' });
    }
    if (mcqCount > state.mcqQuestions.length) {
      return res.status(400).json({ error: `Only ${state.mcqQuestions.length} MCQ(s) available in pool` });
    }
    if (programCount > state.programQuestions.length) {
      return res.status(400).json({ error: `Only ${state.programQuestions.length} Program question(s) available in pool` });
    }

    const now = Date.now();
    const sessionId = `session-${now}`;
    state.quizSession = {
      id: sessionId,
      status: 'active',
      totalMinutes,
      mcqCount,
      programCount,
      startedAt: now,
      endTime: now + totalMinutes * 60 * 1000,
    };

    // Pre-assign randomized questions for all currently waiting students
    for (const rollNo of Object.keys(state.waitingStudents)) {
      createStudentAssignment(state, rollNo);
    }

    saveQuizDb(state);
    broadcastEvent('quiz_started', {
      status: 'active',
      sessionId,
      endTime: state.quizSession.endTime,
      serverTime: Date.now(),
    });

    res.json({ quizSession: state.quizSession, serverTime: Date.now() });
  });

  router.post('/teacher/quiz/end', requireTeacher, (req, res) => {
    const state = loadQuizDb();
    if (state.quizSession.status !== 'active') {
      return res.status(400).json({ error: 'No active quiz to end' });
    }
    state.quizSession.status = 'ended';
    state.quizSession.endTime = Date.now();

    // Auto-submit all students with assignments who haven't submitted yet
    for (const [key, assignment] of Object.entries(state.assignments)) {
      if (assignment.sessionId === state.quizSession.id && !state.submissions[key]) {
        const waitingInfo = state.waitingStudents[assignment.rollNo];
        evaluateAndSaveSubmission(state, assignment.rollNo, waitingInfo?.name || assignment.rollNo);
      }
    }

    saveQuizDb(state);
    broadcastEvent('quiz_ended', {
      status: 'ended',
      sessionId: state.quizSession.id,
      serverTime: Date.now(),
    });

    res.json({ quizSession: state.quizSession });
  });

  router.post('/teacher/quiz/reset', requireTeacher, (req, res) => {
    const state = loadQuizDb();
    state.quizSession = {
      id: `session-${Date.now()}`,
      status: 'idle',
      totalMinutes: state.quizSession.totalMinutes || 30,
      mcqCount: state.quizSession.mcqCount || 5,
      programCount: state.quizSession.programCount || 2,
      startedAt: null,
      endTime: null,
    };
    saveQuizDb(state);
    broadcastEvent('quiz_reset', {
      status: 'idle',
      sessionId: state.quizSession.id,
      serverTime: Date.now(),
    });
    res.json({ quizSession: state.quizSession });
  });

  // ── Teacher Results APIs ──
  router.get('/teacher/results', requireTeacher, (req, res) => {
    const state = loadQuizDb();
    checkAndFinalizeExpiredQuiz(state);
    const list = Object.values(state.submissions);
    list.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
    res.json({ results: list, sessionId: state.quizSession.id });
  });

  router.post('/teacher/results/:rollNo/override', requireTeacher, (req, res) => {
    const { rollNo } = req.params;
    const { sessionId, questionId, marks } = req.body || {};
    const state = loadQuizDb();
    const targetSessionId = sessionId || state.quizSession.id;
    const key = `${targetSessionId}_${rollNo.toUpperCase()}`;
    const sub = state.submissions[key];
    if (!sub) return res.status(404).json({ error: 'Submission not found' });

    const progDetail = sub.programDetails.find((p) => p.questionId === questionId);
    if (!progDetail) return res.status(404).json({ error: 'Program question not found in submission' });

    const numericMarks = Math.max(0, Math.min(1, Number(marks) || 0));
    progDetail.marks = numericMarks;
    progDetail.overridden = true;
    sub.programScore = sub.programDetails.reduce((sum, p) => sum + (Number(p.marks) || 0), 0);
    sub.totalScore = sub.mcqScore + sub.programScore;

    saveQuizDb(state);
    res.json({ submission: sub });
  });

  // ── Student Lobby & Quiz APIs (NEVER return answers, expected_output, or scores!) ──
  router.post('/quiz/lobby/join', requireAuth, (req, res) => {
    const user = req.authUser;
    const state = loadQuizDb();
    checkAndFinalizeExpiredQuiz(state);

    if (user.role === 'student') {
      state.waitingStudents[user.rollNo] = {
        rollNo: user.rollNo,
        name: user.name || user.rollNo,
        lastSeen: Date.now(),
      };
      saveQuizDb(state);
      broadcastEvent('waiting_count', { waitingCount: getActiveWaitingCount(state) });
    }

    const subKey = `${state.quizSession.id}_${user.rollNo}`;
    const alreadySubmitted = Boolean(state.submissions[subKey]);

    res.json({
      status: state.quizSession.status,
      sessionId: state.quizSession.id,
      endTime: state.quizSession.endTime,
      serverTime: Date.now(),
      alreadySubmitted,
    });
  });

  router.get('/quiz/state', requireAuth, (req, res) => {
    const user = req.authUser;
    const state = loadQuizDb();
    checkAndFinalizeExpiredQuiz(state);

    const subKey = `${state.quizSession.id}_${user.rollNo}`;
    if (state.submissions[subKey]) {
      return res.json({
        status: 'submitted',
        submitted: true,
        serverTime: Date.now(),
      });
    }

    if (state.quizSession.status !== 'active') {
      return res.json({
        status: state.quizSession.status,
        submitted: false,
        serverTime: Date.now(),
      });
    }

    const assignment = createStudentAssignment(state, user.rollNo);
    saveQuizDb(state);

    // Explicitly strip all answers / expected_output before sending to student
    res.json({
      status: 'active',
      submitted: false,
      sessionId: state.quizSession.id,
      endTime: state.quizSession.endTime,
      serverTime: Date.now(),
      mcqCompleted: assignment.mcqCompleted,
      mcqs: assignment.mcqs.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
      })),
      mcqAnswers: assignment.mcqAnswers,
      programs: assignment.mcqCompleted
        ? assignment.programs.map((p) => ({
            id: p.id,
            question: p.question,
            language: p.language || 'python',
          }))
        : [],
      programCount: assignment.programs.length,
      programDrafts: assignment.programDrafts,
    });
  });

  router.post('/quiz/mcq-answer', requireAuth, (req, res) => {
    const user = req.authUser;
    const { questionId, answer } = req.body || {};
    const state = loadQuizDb();
    checkAndFinalizeExpiredQuiz(state);

    if (state.quizSession.status !== 'active') {
      return res.status(400).json({ error: 'Quiz is not active' });
    }
    const key = `${state.quizSession.id}_${user.rollNo}`;
    if (state.submissions[key]) {
      return res.status(400).json({ error: 'Quiz already submitted' });
    }

    const assignment = createStudentAssignment(state, user.rollNo);
    if (!assignment.mcqCompleted) {
      assignment.mcqAnswers[questionId] = answer;
      saveQuizDb(state);
    }
    res.json({ saved: true });
  });

  router.post('/quiz/complete-mcq', requireAuth, (req, res) => {
    const user = req.authUser;
    const state = loadQuizDb();
    checkAndFinalizeExpiredQuiz(state);

    if (state.quizSession.status !== 'active') {
      return res.status(400).json({ error: 'Quiz is not active' });
    }
    const key = `${state.quizSession.id}_${user.rollNo}`;
    if (state.submissions[key]) {
      return res.status(400).json({ error: 'Quiz already submitted' });
    }

    const assignment = createStudentAssignment(state, user.rollNo);
    if (req.body?.mcqAnswers && typeof req.body.mcqAnswers === 'object') {
      assignment.mcqAnswers = { ...assignment.mcqAnswers, ...req.body.mcqAnswers };
    }
    assignment.mcqCompleted = true;
    saveQuizDb(state);

    res.json({
      mcqCompleted: true,
      programs: assignment.programs.map((p) => ({
        id: p.id,
        question: p.question,
        language: p.language || 'python',
      })),
    });
  });

  router.post('/quiz/program-draft', requireAuth, (req, res) => {
    const user = req.authUser;
    const { questionId, code, language, output } = req.body || {};
    const state = loadQuizDb();
    const key = `${state.quizSession.id}_${user.rollNo}`;
    if (state.submissions[key] || state.quizSession.status !== 'active') {
      return res.json({ saved: false });
    }
    const assignment = createStudentAssignment(state, user.rollNo);
    assignment.programDrafts[questionId] = {
      code: typeof code === 'string' ? code : '',
      language: sanitizeText(language || 'python'),
      output: typeof output === 'string' ? output : (assignment.programDrafts[questionId]?.output || ''),
    };
    saveQuizDb(state);
    res.json({ saved: true });
  });

  // Student "Run" code — returns ONLY student's own program output/error. NEVER returns expected_output or match status!
  router.post('/quiz/run', requireAuth, async (req, res) => {
    try {
      const user = req.authUser;
      const { questionId, code, language } = req.body || {};
      if (!code || typeof code !== 'string') {
        return res.status(400).json({ error: 'Code is required' });
      }
      if (code.length > 50000) {
        return res.status(400).json({ error: 'Code exceeds maximum size limit (50KB)' });
      }

      const state = loadQuizDb();
      checkAndFinalizeExpiredQuiz(state);
      if (state.quizSession.status !== 'active') {
        return res.status(400).json({ error: 'Quiz is no longer active' });
      }

      const execResult = await executeInSandbox(code, language);

      // Persist latest draft + output silently
      if (questionId) {
        const assignment = createStudentAssignment(state, user.rollNo);
        assignment.programDrafts[questionId] = {
          code,
          language: sanitizeText(language || 'python'),
          output: execResult.output || '',
        };
        saveQuizDb(state);
      }

      // Return ONLY the student's own output and stderr
      res.json({
        output: execResult.output || '',
        error: execResult.error || '',
      });
    } catch (err) {
      res.status(500).json({ error: err.message || 'Execution failed' });
    }
  });

  // Student final Submit — evaluates silently on backend, returns ONLY confirmation
  router.post('/quiz/submit', requireAuth, async (req, res) => {
    try {
      const user = req.authUser;
      const state = loadQuizDb();
      const key = `${state.quizSession.id}_${user.rollNo}`;

      if (state.submissions[key]) {
        return res.json({ submitted: true, message: 'Your quiz has been submitted successfully.' });
      }

      const assignment = createStudentAssignment(state, user.rollNo);
      const mcqAnswers = req.body?.mcqAnswers || assignment.mcqAnswers || {};
      const programSubmissions = req.body?.programSubmissions || assignment.programDrafts || {};

      // If a program has code but hasn't been run yet, execute it silently in sandbox so output is captured
      for (const prog of assignment.programs) {
        const sub = programSubmissions[prog.id];
        if (sub && sub.code && sub.code.trim() && !sub.output) {
          try {
            const execRes = await executeInSandbox(sub.code, sub.language || prog.language);
            sub.output = execRes.output || '';
          } catch {
            // Keep existing output if sandbox fails during auto-submit
          }
        }
      }

      evaluateAndSaveSubmission(state, user.rollNo, user.name, {
        mcqAnswers,
        programSubmissions,
      });
      saveQuizDb(state);

      // Return NO score, NO answers, NO review
      res.json({
        submitted: true,
        message: 'Your quiz has been submitted successfully.',
      });
    } catch (err) {
      res.status(500).json({ error: err.message || 'Submit failed' });
    }
  });

  return router;
}
