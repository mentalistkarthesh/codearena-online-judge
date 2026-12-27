import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { config } from 'dotenv';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../.env') });

const saPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || resolve(__dirname, 'serviceAccountKey.json');
if (existsSync(saPath)) {
  const sa = JSON.parse(readFileSync(saPath, 'utf8'));
  if (!getApps().length) initializeApp({ credential: cert(sa) });
} else {
  if (!getApps().length) initializeApp({ projectId: process.env.VITE_FIREBASE_PROJECT_ID || 'codearena-dev' });
}
const db = getFirestore();

const problems = [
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

const testcases = [
  // Two Sum
  { problemId: 'two-sum', input: '2 7 11 15\n9', expectedOutput: '2 7', hidden: false, explanation: '2 + 7 = 9' },
  { problemId: 'two-sum', input: '3 2 4\n6', expectedOutput: '2 4', hidden: false },
  { problemId: 'two-sum', input: '1 5 3 7 2\n8', expectedOutput: '1 7', hidden: true },
  { problemId: 'two-sum', input: '-1 -2 -3 -4\n-6', expectedOutput: '-2 -4', hidden: true },

  // Reverse String
  { problemId: 'reverse-string', input: 'hello', expectedOutput: 'olleh', hidden: false, explanation: 'hello reversed is olleh' },
  { problemId: 'reverse-string', input: 'world', expectedOutput: 'dlrow', hidden: false },
  { problemId: 'reverse-string', input: 'abcdefghij', expectedOutput: 'jihgfedcba', hidden: true },
  { problemId: 'reverse-string', input: 'a', expectedOutput: 'a', hidden: true },

  // Palindrome Check
  { problemId: 'palindrome-check', input: 'racecar', expectedOutput: 'YES', hidden: false, explanation: 'racecar reads the same forwards and backwards' },
  { problemId: 'palindrome-check', input: 'hello', expectedOutput: 'NO', hidden: false },
  { problemId: 'palindrome-check', input: 'Madam', expectedOutput: 'YES', hidden: true },
  { problemId: 'palindrome-check', input: 'abcba', expectedOutput: 'YES', hidden: true },
  { problemId: 'palindrome-check', input: 'abcde', expectedOutput: 'NO', hidden: true },

  // FizzBuzz
  { problemId: 'fizzbuzz', input: '5', expectedOutput: '1\n2\nFizz\n4\nBuzz', hidden: false },
  { problemId: 'fizzbuzz', input: '15', expectedOutput: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz', hidden: false },
  { problemId: 'fizzbuzz', input: '1', expectedOutput: '1', hidden: true },
  { problemId: 'fizzbuzz', input: '30', expectedOutput: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n16\n17\nFizz\n19\nBuzz\nFizz\n22\n23\nFizz\nBuzz\n26\nFizz\n28\n29\nFizzBuzz', hidden: true },

  // Factorial
  { problemId: 'factorial', input: '0', expectedOutput: '1', hidden: false, explanation: '0! = 1 by convention' },
  { problemId: 'factorial', input: '5', expectedOutput: '120', hidden: false, explanation: '5! = 5*4*3*2*1 = 120' },
  { problemId: 'factorial', input: '10', expectedOutput: '3628800', hidden: true },
  { problemId: 'factorial', input: '20', expectedOutput: '2432902008176640000', hidden: true },
  { problemId: 'factorial', input: '1', expectedOutput: '1', hidden: true },
];

const whitelist = [
  { rollNo: 'CS2024001', name: 'Alice Smith' },
  { rollNo: 'CS2024002', name: 'Bob Jones' },
  { rollNo: 'CS2024003', name: 'Charlie Brown' },
  { rollNo: 'CS2024004', name: 'Diana Prince' },
  { rollNo: 'CS2024005', name: 'Eve Johnson' },
];

async function seed() {
  console.log('Seeding problems...');
  for (const p of problems) {
    const { id, ...data } = p;
    await db.collection('problems').doc(id).set(data);
    console.log(`  ✓ ${p.title}`);
  }

  console.log('Seeding test cases...');
  for (const tc of testcases) {
    await db.collection('testcases').add(tc);
  }
  console.log(`  ✓ ${testcases.length} test cases added`);

  console.log('Seeding student whitelist...');
  for (const w of whitelist) {
    await db.collection('whitelist').doc(w.rollNo).set(w);
  }
  console.log(`  ✓ ${whitelist.length} students whitelisted`);

  console.log('Setting admin config...');
  await db.collection('config').doc('admin').set({ password: 'admin123' });
  console.log('  ✓ Admin password configured');

  console.log('\n[CodeArena] Seed complete successfully!');
}

seed().catch(err => {
  console.error('Seed error:', err);
});
