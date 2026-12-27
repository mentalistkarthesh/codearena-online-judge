import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import IntegrityWarningModal from './components/IntegrityWarningModal';
import Login from './pages/Login';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherResults from './pages/teacher/TeacherResults';
import StudentLobby from './pages/student/StudentLobby';
import StudentQuiz from './pages/student/StudentQuiz';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-arena-bg flex flex-col">
          <Navbar />
          <IntegrityWarningModal />
          <main className="flex-1 flex flex-col">
            <Routes>
              <Route path="/" element={<Login />} />
              <Route path="/teacher" element={<ProtectedRoute adminOnly><TeacherDashboard /></ProtectedRoute>} />
              <Route path="/teacher/results" element={<ProtectedRoute adminOnly><TeacherResults /></ProtectedRoute>} />
              <Route path="/admin/*" element={<Navigate to="/teacher" replace />} />
              <Route path="/lobby" element={<ProtectedRoute studentOnly><StudentLobby /></ProtectedRoute>} />
              <Route path="/quiz" element={<ProtectedRoute studentOnly><StudentQuiz /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
