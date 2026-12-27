# CodeArena ⚔️

A LeetCode / HackerRank-style coding practice platform designed for college department labs and contests.

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Monaco Editor](https://img.shields.io/badge/Monaco-Code_Editor-007ACC?style=for-the-badge&logo=visualstudiocode&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Express](https://img.shields.io/badge/Express-Backend-000000?style=for-the-badge&logo=express&logoColor=white)

**Theme**: Dark hacker / terminal aesthetic  
**Tech Stack**: React 19 + Vite + Tailwind CSS v4 + Monaco Editor + Firebase Firestore + Judge0 API + Express.js backend

## 📸 Screenshot / Demo

| Split-Screen IDE | Leaderboard |
| :---: | :---: |
| ![CodeArena IDE Placeholder](https://placehold.co/600x360/0f172a/34d399?text=CodeArena+Split+IDE) | ![CodeArena Leaderboard Placeholder](https://placehold.co/600x360/0f172a/38bdf8?text=CodeArena+Leaderboard) |

---

## 🚀 Features

1. **Student Login**: Roll number & Name authentication against an admin-uploaded whitelist in Firestore.
2. **Admin Portal**: Dedicated admin login (`admin123` default) with problem editor, CSV whitelist uploader, student submissions viewer, and integrity flag monitor.
3. **Problem List**: Interactive problem table with search, difficulty filters (Easy/Medium/Hard), tags, and solve status (Solved ✓ / Attempted ● / Unsolved —).
4. **Split-Screen Problem IDE**:
   - **Left**: Problem description, input/output format, constraints, sample test cases, submission history tab.
   - **Right**: Monaco Editor with language selector (Python, C, C++, Java), syntax highlighting, and starter templates.
   - **Bottom Console**: Expandable console with **Run** (evaluates against sample cases) and **Submit** (evaluates all test cases, including hidden backend-only cases).
5. **Leaderboard**: Real-time ranking based on problems solved (primary) and total runtime (secondary).
6. **My Submissions**: Historical submission log with timestamp, verdict badges, runtime, and expandable code view.
7. **Anti-AI & Integrity System**:
   - Monaco autocomplete, quick suggestions, inline suggestions, hover, parameter hints, and snippet suggestions are strictly disabled.
   - Paste, drop, and right-click context menus are blocked inside the editor. Every paste attempt is counted and logged.
   - Page Visibility API monitors tab switches and window blur. Displays a warning dialog at 3 events and logs student flags in Firestore.
   - Hidden test cases never leave the backend layer.

---

## 📁 Project Structure

```
codearena/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── IntegrityWarningModal.jsx   # Tab-switch warning modal
│   │   ├── Navbar.jsx                  # Terminal-style top navigation
│   │   └── ProtectedRoute.jsx          # Auth guard (student/admin)
│   ├── contexts/
│   │   └── AuthContext.jsx             # Whitelist & admin session auth
│   ├── hooks/
│   │   └── useIntegrity.js             # Tab switch & paste event tracker
│   ├── pages/
│   │   ├── admin/
│   │   │   ├── AdminDashboard.jsx      # Admin tab router
│   │   │   ├── IntegrityFlags.jsx      # Cheating / tab-switch monitor
│   │   │   ├── ProblemEditor.jsx       # Problem CRUD + test case editor
│   │   │   ├── StudentSubmissions.jsx  # All student submission stream
│   │   │   └── WhitelistUpload.jsx     # CSV uploader & manual roll list
│   │   ├── Leaderboard.jsx             # Department rank list
│   │   ├── Login.jsx                   # Student & Admin login tabs
│   │   ├── MySubmissions.jsx           # Student submission history
│   │   ├── ProblemList.jsx             # Problem directory
│   │   └── ProblemPage.jsx             # Split IDE + Monaco + Console
│   ├── utils/
│   │   └── constants.js                # Languages, verdict styles, API URL
│   ├── App.jsx
│   ├── firebase.js                     # Client Firestore configuration
│   ├── index.css                       # Tailwind v4 theme & terminal styles
│   └── main.jsx
├── server/
│   ├── index.js                        # Express server (Judge0 proxy & hidden tests)
│   ├── package.json                    # Backend dependencies
│   └── seed.js                         # Seeds 5 starter problems & test cases
├── .env                                # Environment variables (client & server)
├── package.json
└── vite.config.js
```

---

## ⚙️ Setup and Installation

### 1. Configure `.env`
Edit `codearena/.env`:
```env
# Firebase Client
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Backend URL
VITE_API_URL=http://localhost:3001

# Judge0 Execution API
JUDGE0_API_KEY=your_rapidapi_judge0_key
JUDGE0_API_URL=https://judge0-ce.p.rapidapi.com
```

### 2. Install & Start Backend
```bash
cd server
npm install
npm run dev
```

### 3. Install & Start Frontend
```bash
# In the root `codearena` directory:
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🔑 Default Credentials
- **Admin**: Select the "Admin" tab on Login, password `admin123`
- **Sample Students**: `CS2024001` through `CS2024005` (Names: Alice, Bob, Charlie, Diana, Eve)

---

## 🧪 Seed Problems Included
1. **Two Sum** (Easy) — Array / Hash Table
2. **Reverse String** (Easy) — String manipulation
3. **Palindrome Check** (Easy) — Case-insensitive palindrome validation
4. **FizzBuzz** (Easy) — Multiples condition check
5. **Factorial** (Medium) — Math / Recursion with large integer handling

---

## 📄 License

This project is licensed under the **MIT License**.
