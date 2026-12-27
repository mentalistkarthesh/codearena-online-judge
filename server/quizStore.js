import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = resolve(__dirname, 'data');
const DB_FILE = resolve(DATA_DIR, 'quiz-db.json');

const DEFAULT_STATE = {
  mcqQuestions: [],
  programQuestions: [],
  quizSession: {
    id: 'session-1',
    status: 'idle', // 'idle' | 'active' | 'ended'
    totalMinutes: 30,
    mcqCount: 5,
    programCount: 2,
    startedAt: null,
    endTime: null,
  },
  waitingStudents: {}, // rollNo -> { rollNo, name, lastSeen }
  assignments: {},     // `${sessionId}_${rollNo}` -> { mcqs: [...], programs: [...], mcqAnswers: {}, mcqCompleted: false, programDrafts: {}, startedAt }
  submissions: {},     // `${sessionId}_${rollNo}` -> { rollNo, name, sessionId, mcqScore, programScore, totalScore, timeTakenSec, submittedAt, mcqDetails: [], programDetails: [] }
};

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadQuizDb() {
  ensureDataDir();
  if (!existsSync(DB_FILE)) {
    writeFileSync(DB_FILE, JSON.stringify(DEFAULT_STATE, null, 2), 'utf8');
    return structuredClone(DEFAULT_STATE);
  }
  try {
    const raw = readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      quizSession: { ...DEFAULT_STATE.quizSession, ...(parsed.quizSession || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveQuizDb(state) {
  ensureDataDir();
  writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf8');
}

export function sanitizeText(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

export function normalizeOutput(str) {
  return String(str ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/g, ''))
    .join('\n')
    .trimEnd();
}

export function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createStudentAssignment(state, rollNo) {
  const sessionId = state.quizSession.id;
  const key = `${sessionId}_${rollNo}`;
  if (state.assignments[key]) return state.assignments[key];

  const mcqLimit = Math.min(state.quizSession.mcqCount || 0, state.mcqQuestions.length);
  const progLimit = Math.min(state.quizSession.programCount || 0, state.programQuestions.length);

  const selectedMcqs = shuffleArray(state.mcqQuestions).slice(0, mcqLimit).map((q) => ({
    id: q.id,
    question: q.question,
    options: shuffleArray(q.options),
  }));

  const selectedPrograms = shuffleArray(state.programQuestions).slice(0, progLimit).map((q) => ({
    id: q.id,
    question: q.question,
    language: q.language || 'python',
  }));

  const assignment = {
    sessionId,
    rollNo,
    mcqs: selectedMcqs,
    programs: selectedPrograms,
    mcqAnswers: {},
    mcqCompleted: mcqLimit === 0,
    programDrafts: {},
    assignedAt: Date.now(),
  };
  state.assignments[key] = assignment;
  return assignment;
}

export function evaluateAndSaveSubmission(state, rollNo, studentName, payload = {}) {
  const sessionId = state.quizSession.id;
  const key = `${sessionId}_${rollNo}`;
  if (state.submissions[key]) return state.submissions[key];

  const assignment = state.assignments[key] || createStudentAssignment(state, rollNo);
  const mcqAnswers = payload.mcqAnswers || assignment.mcqAnswers || {};
  const programSubmissions = payload.programSubmissions || assignment.programDrafts || {};

  let mcqScore = 0;
  const mcqDetails = assignment.mcqs.map((assignedQ) => {
    const original = state.mcqQuestions.find((q) => q.id === assignedQ.id);
    const studentAnswer = mcqAnswers[assignedQ.id] ?? null;
    const correctAnswer = original ? original.answer : '';
    const isCorrect = Boolean(studentAnswer && original && studentAnswer === correctAnswer);
    if (isCorrect) mcqScore += 1;
    return {
      questionId: assignedQ.id,
      question: assignedQ.question,
      options: assignedQ.options,
      studentAnswer,
      correctAnswer,
      isCorrect,
    };
  });

  let programScore = 0;
  const programDetails = assignment.programs.map((assignedP) => {
    const original = state.programQuestions.find((q) => q.id === assignedP.id);
    const subData = programSubmissions[assignedP.id] || {};
    const code = typeof subData.code === 'string' ? subData.code : '';
    const studentOutput = typeof subData.output === 'string' ? subData.output : '';
    const expectedOutput = original ? original.expected_output : '';
    const matched = Boolean(
      original &&
      code.trim().length > 0 &&
      normalizeOutput(studentOutput) === normalizeOutput(expectedOutput)
    );
    const marks = matched ? 1 : 0;
    programScore += marks;
    return {
      questionId: assignedP.id,
      question: assignedP.question,
      language: subData.language || assignedP.language || 'python',
      code,
      studentOutput,
      expectedOutput,
      matched,
      marks,
      overridden: false,
    };
  });

  const submittedAt = Date.now();
  const startedAt = state.quizSession.startedAt || submittedAt;
  const timeTakenSec = Math.max(0, Math.round((submittedAt - startedAt) / 1000));

  const submission = {
    rollNo,
    name: studentName || rollNo,
    sessionId,
    mcqScore,
    mcqTotal: assignment.mcqs.length,
    programScore,
    programTotal: assignment.programs.length,
    totalScore: mcqScore + programScore,
    maxScore: assignment.mcqs.length + assignment.programs.length,
    timeTakenSec,
    submittedAt: new Date(submittedAt).toISOString(),
    mcqDetails,
    programDetails,
  };

  state.submissions[key] = submission;
  return submission;
}
