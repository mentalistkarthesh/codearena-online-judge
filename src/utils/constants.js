export const LANGUAGES = [
  { id: 71, name: 'Python', value: 'python', monacoLang: 'python' },
  { id: 50, name: 'C', value: 'c', monacoLang: 'c' },
  { id: 54, name: 'C++', value: 'cpp', monacoLang: 'cpp' },
  { id: 62, name: 'Java', value: 'java', monacoLang: 'java' },
];

export const VERDICT_COLORS = {
  'Accepted': 'text-arena-accent',
  'Wrong Answer': 'text-arena-warn',
  'Time Limit Exceeded': 'text-yellow-500',
  'Runtime Error': 'text-orange-500',
  'Compilation Error': 'text-purple-400',
  'Pending': 'text-arena-muted',
};

export const DIFFICULTY_COLORS = {
  Easy: 'text-green-400',
  Medium: 'text-yellow-400',
  Hard: 'text-red-400',
};

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
