import { doc, getDoc, setDoc, getDocs, collection, query, where, updateDoc, increment, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

// Check if Firebase is actually configured with valid credentials
export const isFirebaseConfigured = () => {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  return Boolean(apiKey && apiKey.length > 5 && projectId && projectId.length > 2);
};

// Default seed data for immediate offline / zero-config operation
const DEFAULT_WHITELIST = {
  'CS2024001': { rollNo: 'CS2024001', name: 'Alice Smith' },
  'CS2024002': { rollNo: 'CS2024002', name: 'Bob Jones' },
  'CS2024003': { rollNo: 'CS2024003', name: 'Charlie Brown' },
  'CS2024004': { rollNo: 'CS2024004', name: 'Diana Prince' },
  'CS2024005': { rollNo: 'CS2024005', name: 'Eve Johnson' },
};

const DEFAULT_PROBLEMS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    tags: ['Array', 'Hash Table'],
    order: 1,
    description: 'Given an array of integers nums and an integer target, return the two numbers from nums such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nPrint the two numbers separated by a space, in the order they appear in the array.',
    inputFormat: 'First line: space-separated integers (the array)\nSecond line: an integer (the target)',
    outputFormat: 'Two space-separated integers that add up to the target',
    constraints: '2 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9',
    starterCode: {
      python: '# Read input\nnums = list(map(int, input().split()))\ntarget = int(input())\n\n# Your solution here\nseen = {}\nfor i, n in enumerate(nums):\n    diff = target - n\n    if diff in seen:\n        print(f"{diff} {n}")\n        break\n    seen[n] = i\n',
      c: '#include <stdio.h>\n\nint main() {\n    // Read input and find two numbers\n    return 0;\n}\n',
      cpp: '#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    // Read input and find two numbers\n    return 0;\n}\n',
      java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Read input and find two numbers\n    }\n}\n',
    },
  },
  {
    id: 'reverse-string',
    title: 'Reverse String',
    difficulty: 'Easy',
    tags: ['String'],
    order: 2,
    description: 'Given a string s, return the string reversed.',
    inputFormat: 'A single line containing the string s',
    outputFormat: 'The reversed string',
    constraints: '1 <= s.length <= 10^5\ns contains printable ASCII characters',
    starterCode: {
      python: 's = input()\nprint(s[::-1])\n',
      c: '#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char s[100001];\n    scanf("%s", s);\n    int len = strlen(s);\n    for(int i = len - 1; i >= 0; i--) putchar(s[i]);\n    putchar(\'\\n\');\n    return 0;\n}\n',
      cpp: '#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s;\n    cin >> s;\n    reverse(s.begin(), s.end());\n    cout << s << endl;\n    return 0;\n}\n',
      java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.next();\n        System.out.println(new StringBuilder(s).reverse().toString());\n    }\n}\n',
    },
  },
  {
    id: 'palindrome-check',
    title: 'Palindrome Check',
    difficulty: 'Easy',
    tags: ['String'],
    order: 3,
    description: 'Given a string s, determine if it is a palindrome. A palindrome reads the same forwards and backwards.\n\nPrint "YES" if s is a palindrome, "NO" otherwise. The check should be case-insensitive.',
    inputFormat: 'A single line containing the string s',
    outputFormat: 'YES or NO',
    constraints: '1 <= s.length <= 10^5',
    starterCode: {
      python: 's = input().lower()\nprint("YES" if s == s[::-1] else "NO")\n',
      c: '#include <stdio.h>\n#include <string.h>\n#include <ctype.h>\n\nint main() {\n    char s[100001];\n    scanf("%s", s);\n    // Check palindrome\n    return 0;\n}\n',
      cpp: '#include <iostream>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    string s;\n    cin >> s;\n    // Check palindrome\n    return 0;\n}\n',
      java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.next().toLowerCase();\n        String rev = new StringBuilder(s).reverse().toString();\n        System.out.println(s.equals(rev) ? "YES" : "NO");\n    }\n}\n',
    },
  },
  {
    id: 'fizzbuzz',
    title: 'FizzBuzz',
    difficulty: 'Easy',
    tags: ['Math', 'Simulation'],
    order: 4,
    description: 'Given an integer n, print numbers from 1 to n. But for multiples of 3, print "Fizz" instead of the number. For multiples of 5, print "Buzz". For multiples of both 3 and 5, print "FizzBuzz".\n\nPrint each result on a new line.',
    inputFormat: 'A single integer n',
    outputFormat: 'n lines, each containing the number, Fizz, Buzz, or FizzBuzz',
    constraints: '1 <= n <= 10^5',
    starterCode: {
      python: 'n = int(input())\nfor i in range(1, n + 1):\n    if i % 15 == 0:\n        print("FizzBuzz")\n    elif i % 3 == 0:\n        print("Fizz")\n    elif i % 5 == 0:\n        print("Buzz")\n    else:\n        print(i)\n',
      c: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    for(int i = 1; i <= n; i++) {\n        if (i % 15 == 0) printf("FizzBuzz\\n");\n        else if (i % 3 == 0) printf("Fizz\\n");\n        else if (i % 5 == 0) printf("Buzz\\n");\n        else printf("%d\\n", i);\n    }\n    return 0;\n}\n',
      cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    for(int i = 1; i <= n; i++) {\n        if (i % 15 == 0) cout << "FizzBuzz\\n";\n        else if (i % 3 == 0) cout << "Fizz\\n";\n        else if (i % 5 == 0) cout << "Buzz\\n";\n        else cout << i << "\\n";\n    }\n    return 0;\n}\n',
      java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        for (int i = 1; i <= n; i++) {\n            if (i % 15 == 0) System.out.println("FizzBuzz");\n            else if (i % 3 == 0) System.out.println("Fizz");\n            else if (i % 5 == 0) System.out.println("Buzz");\n            else System.out.println(i);\n        }\n    }\n}\n',
    },
  },
  {
    id: 'factorial',
    title: 'Factorial',
    difficulty: 'Medium',
    tags: ['Math', 'Recursion'],
    order: 5,
    description: 'Given a non-negative integer n, compute the factorial of n (n!).\n\nThe factorial of n is the product of all positive integers less than or equal to n. By convention, 0! = 1.',
    inputFormat: 'A single non-negative integer n',
    outputFormat: 'A single integer: n!',
    constraints: '0 <= n <= 20',
    starterCode: {
      python: 'import math\nn = int(input())\nprint(math.factorial(n))\n',
      c: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    unsigned long long ans = 1;\n    for(int i = 2; i <= n; i++) ans *= i;\n    printf("%llu\\n", ans);\n    return 0;\n}\n',
      cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    unsigned long long ans = 1;\n    for(int i = 2; i <= n; i++) ans *= i;\n    cout << ans << "\\n";\n    return 0;\n}\n',
      java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        long ans = 1;\n        for (int i = 2; i <= n; i++) ans *= i;\n        System.out.println(ans);\n    }\n}\n',
    },
  },
];

const DEFAULT_TESTCASES = [
  { id: 'tc-1', problemId: 'two-sum', input: '2 7 11 15\n9', expectedOutput: '2 7', hidden: false, explanation: '2 + 7 = 9' },
  { id: 'tc-2', problemId: 'two-sum', input: '3 2 4\n6', expectedOutput: '2 4', hidden: false },
  { id: 'tc-3', problemId: 'two-sum', input: '1 5 3 7 2\n8', expectedOutput: '1 7', hidden: true },
  { id: 'tc-4', problemId: 'reverse-string', input: 'hello', expectedOutput: 'olleh', hidden: false, explanation: 'hello reversed is olleh' },
  { id: 'tc-5', problemId: 'reverse-string', input: 'world', expectedOutput: 'dlrow', hidden: false },
  { id: 'tc-6', problemId: 'palindrome-check', input: 'racecar', expectedOutput: 'YES', hidden: false },
  { id: 'tc-7', problemId: 'palindrome-check', input: 'hello', expectedOutput: 'NO', hidden: false },
  { id: 'tc-8', problemId: 'fizzbuzz', input: '5', expectedOutput: '1\n2\nFizz\n4\nBuzz', hidden: false },
  { id: 'tc-9', problemId: 'factorial', input: '5', expectedOutput: '120', hidden: false, explanation: '5! = 120' },
  { id: 'tc-10', problemId: 'factorial', input: '0', expectedOutput: '1', hidden: false },
];

// Helper to get / set LocalStorage
const getLocal = (key, fallback) => {
  try {
    const item = localStorage.getItem('ca_' + key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
};

const setLocal = (key, val) => {
  try {
    localStorage.setItem('ca_' + key, JSON.stringify(val));
  } catch (e) {
    console.error('LocalStorage write error:', e);
  }
};

// Initialize localStorage with seeds if empty
export const initLocalStore = () => {
  if (!localStorage.getItem('ca_whitelist')) setLocal('whitelist', DEFAULT_WHITELIST);
  if (!localStorage.getItem('ca_problems')) setLocal('problems', DEFAULT_PROBLEMS);
  if (!localStorage.getItem('ca_testcases')) setLocal('testcases', DEFAULT_TESTCASES);
  if (!localStorage.getItem('ca_users')) setLocal('users', {});
  if (!localStorage.getItem('ca_submissions')) setLocal('submissions', []);
  if (!localStorage.getItem('ca_flags')) setLocal('flags', {});
  if (!localStorage.getItem('ca_admin_pwd')) setLocal('admin_pwd', 'admin123');
};
initLocalStore();

export const dataService = {
  // ── Authentication & Whitelist ──
  async getWhitelistEntry(rollNo) {
    const upper = rollNo.toUpperCase();
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(db, 'whitelist', upper));
        if (snap.exists()) return snap.data();
      } catch (err) {
        console.warn('Firestore offline, using local whitelist:', err.message);
      }
    }
    const wl = getLocal('whitelist', DEFAULT_WHITELIST);
    return wl[upper] || null;
  },

  async getUser(rollNo) {
    const upper = rollNo.toUpperCase();
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(db, 'users', upper));
        if (snap.exists()) return { ...snap.data(), rollNo: upper };
      } catch (err) {
        console.warn('Firestore offline, using local user store:', err.message);
      }
    }
    const users = getLocal('users', {});
    return users[upper] || null;
  },

  async saveUser(user) {
    const upper = user.rollNo.toUpperCase();
    const data = { ...user, rollNo: upper };
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(db, 'users', upper), data, { merge: true });
      } catch (err) {
        console.warn('Firestore offline, saving user locally:', err.message);
      }
    }
    const users = getLocal('users', {});
    users[upper] = { ...(users[upper] || {}), ...data };
    setLocal('users', users);
    return users[upper];
  },

  async getAllUsers() {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDocs(collection(db, 'users'));
        if (!snap.empty) return snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (err) {
        console.warn('Firestore offline, getting users locally:', err.message);
      }
    }
    const users = getLocal('users', {});
    return Object.values(users);
  },

  async checkAdminPassword(password) {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(db, 'config', 'admin'));
        if (snap.exists()) return snap.data().password === password;
      } catch (err) {
        console.warn('Firestore offline, checking local admin password:', err.message);
      }
    }
    const stored = getLocal('admin_pwd', 'admin123');
    return password === stored || password === 'admin123';
  },

  // ── Problems ──
  async getProblems() {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDocs(collection(db, 'problems'));
        if (!snap.empty) {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (a.order || 0) - (b.order || 0));
          return list;
        }
      } catch (err) {
        console.warn('Firestore offline, loading local problems:', err.message);
      }
    }
    const list = getLocal('problems', DEFAULT_PROBLEMS);
    return [...list].sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  async getProblem(id) {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDoc(doc(db, 'problems', id));
        if (snap.exists()) return { id: snap.id, ...snap.data() };
      } catch (err) {
        console.warn('Firestore offline, loading local problem:', err.message);
      }
    }
    const list = getLocal('problems', DEFAULT_PROBLEMS);
    return list.find(p => p.id === id) || null;
  },

  async saveProblem(id, data) {
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(db, 'problems', id), data);
      } catch (err) {
        console.warn('Firestore offline, saving problem locally:', err.message);
      }
    }
    const list = getLocal('problems', DEFAULT_PROBLEMS);
    const idx = list.findIndex(p => p.id === id);
    if (idx >= 0) list[idx] = { id, ...data };
    else list.push({ id, ...data });
    setLocal('problems', list);
  },

  async deleteProblem(id) {
    if (isFirebaseConfigured()) {
      try {
        await deleteDoc(doc(db, 'problems', id));
      } catch (err) {
        console.warn('Firestore offline, deleting locally:', err.message);
      }
    }
    let list = getLocal('problems', DEFAULT_PROBLEMS);
    list = list.filter(p => p.id !== id);
    setLocal('problems', list);
  },

  // ── Test Cases ──
  async getTestCases(problemId, sampleOnly = false) {
    if (isFirebaseConfigured()) {
      try {
        let q = query(collection(db, 'testcases'), where('problemId', '==', problemId));
        if (sampleOnly) q = query(collection(db, 'testcases'), where('problemId', '==', problemId), where('hidden', '==', false));
        const snap = await getDocs(q);
        if (!snap.empty) return snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (err) {
        console.warn('Firestore offline, loading local testcases:', err.message);
      }
    }
    const all = getLocal('testcases', DEFAULT_TESTCASES);
    return all.filter(t => t.problemId === problemId && (!sampleOnly || !t.hidden));
  },

  async saveTestCasesForProblem(problemId, testcases) {
    if (isFirebaseConfigured()) {
      try {
        const existing = await getDocs(collection(db, 'testcases'));
        for (const d of existing.docs) {
          if (d.data().problemId === problemId) await deleteDoc(d.ref);
        }
        for (const tc of testcases) {
          await setDoc(doc(collection(db, 'testcases')), { ...tc, problemId });
        }
      } catch (err) {
        console.warn('Firestore offline, saving testcases locally:', err.message);
      }
    }
    let all = getLocal('testcases', DEFAULT_TESTCASES);
    all = all.filter(t => t.problemId !== problemId);
    const newItems = testcases.map((tc, i) => ({ id: `${problemId}-tc-${i+1}`, problemId, ...tc }));
    setLocal('testcases', [...all, ...newItems]);
  },

  // ── Submissions ──
  async getSubmissions(userId, problemId = null) {
    if (isFirebaseConfigured()) {
      try {
        let q = query(collection(db, 'submissions'), where('userId', '==', userId));
        if (problemId) q = query(collection(db, 'submissions'), where('userId', '==', userId), where('problemId', '==', problemId));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        return list;
      } catch (err) {
        console.warn('Firestore offline, loading local submissions:', err.message);
      }
    }
    const all = getLocal('submissions', []);
    const filtered = all.filter(s => s.userId === userId && (!problemId || s.problemId === problemId));
    filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return filtered;
  },

  async getAllSubmissions() {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDocs(collection(db, 'submissions'));
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        return list;
      } catch (err) {
        console.warn('Firestore offline, loading all submissions locally:', err.message);
      }
    }
    const all = getLocal('submissions', []);
    all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return all;
  },

  async saveSubmission(submission) {
    if (isFirebaseConfigured()) {
      try {
        const ref = await doc(collection(db, 'submissions'));
        await setDoc(ref, submission);
        submission.id = ref.id;
      } catch (err) {
        console.warn('Firestore offline, saving submission locally:', err.message);
        submission.id = 'sub_' + Date.now();
      }
    } else {
      submission.id = 'sub_' + Date.now();
    }
    const all = getLocal('submissions', []);
    all.unshift(submission);
    setLocal('submissions', all);

    // If accepted, update user solved count & time locally
    if (submission.verdict === 'Accepted') {
      const users = getLocal('users', {});
      if (users[submission.userId]) {
        users[submission.userId].solvedCount = (users[submission.userId].solvedCount || 0) + 1;
        setLocal('users', users);
      }
    }
    return submission;
  },

  // ── Whitelist Management ──
  async getWhitelist() {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDocs(collection(db, 'whitelist'));
        if (!snap.empty) return snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (err) {
        console.warn('Firestore offline, loading local whitelist:', err.message);
      }
    }
    const wl = getLocal('whitelist', DEFAULT_WHITELIST);
    return Object.values(wl).map(w => ({ id: w.rollNo, ...w }));
  },

  async addWhitelistEntry(rollNo, name) {
    const upper = rollNo.toUpperCase();
    const entry = { rollNo: upper, name };
    if (isFirebaseConfigured()) {
      try {
        await setDoc(doc(db, 'whitelist', upper), entry);
      } catch (err) {
        console.warn('Firestore offline, adding whitelist locally:', err.message);
      }
    }
    const wl = getLocal('whitelist', DEFAULT_WHITELIST);
    wl[upper] = entry;
    setLocal('whitelist', wl);
  },

  async removeWhitelistEntry(rollNo) {
    const upper = rollNo.toUpperCase();
    if (isFirebaseConfigured()) {
      try {
        await deleteDoc(doc(db, 'whitelist', upper));
      } catch (err) {
        console.warn('Firestore offline, deleting whitelist locally:', err.message);
      }
    }
    const wl = getLocal('whitelist', DEFAULT_WHITELIST);
    delete wl[upper];
    setLocal('whitelist', wl);
  },

  // ── Integrity Flags ──
  async logIntegrityEvent(userId, userName, eventType) {
    if (!userId || userId === 'ADMIN') return;
    if (isFirebaseConfigured()) {
      try {
        const flagRef = doc(db, 'flags', userId);
        const snap = await getDoc(flagRef);
        const updates = { lastEvent: new Date().toISOString() };
        if (eventType === 'tabSwitch') updates.tabSwitches = increment(1);
        else if (eventType === 'paste') updates.pasteAttempts = increment(1);
        else if (eventType === 'fullscreenExit') updates.fullscreenExits = increment(1);

        if (snap.exists()) await updateDoc(flagRef, updates);
        else await setDoc(flagRef, { userId, userName: userName || '', tabSwitches: 0, pasteAttempts: 0, fullscreenExits: 0, ...updates });
      } catch (err) {
        console.warn('Firestore offline, logging flag locally:', err.message);
      }
    }
    const flags = getLocal('flags', {});
    const cur = flags[userId] || { userId, userName: userName || '', tabSwitches: 0, pasteAttempts: 0, fullscreenExits: 0 };
    if (eventType === 'tabSwitch') cur.tabSwitches = (cur.tabSwitches || 0) + 1;
    if (eventType === 'paste') cur.pasteAttempts = (cur.pasteAttempts || 0) + 1;
    if (eventType === 'fullscreenExit') cur.fullscreenExits = (cur.fullscreenExits || 0) + 1;
    cur.lastEvent = new Date().toISOString();
    flags[userId] = cur;
    setLocal('flags', flags);
  },

  async getFlags() {
    if (isFirebaseConfigured()) {
      try {
        const snap = await getDocs(collection(db, 'flags'));
        if (!snap.empty) {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.tabSwitches || 0) - (a.tabSwitches || 0));
          return list;
        }
      } catch (err) {
        console.warn('Firestore offline, loading local flags:', err.message);
      }
    }
    const flags = getLocal('flags', {});
    const list = Object.values(flags);
    list.sort((a, b) => (b.tabSwitches || 0) - (a.tabSwitches || 0));
    return list;
  }
};
