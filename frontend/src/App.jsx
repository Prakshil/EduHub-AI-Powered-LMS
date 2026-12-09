import './App.css'
import React, { Suspense, lazy, useEffect } from 'react'
import { Toaster } from '@/components/ui/sonner';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { SignIn, SignUp, Show } from '@clerk/react'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import { LoaderTwo } from '@/components/ui/loader'

// Lazy-loaded pages
const LandingPage = lazy(() => import('./pages/LandingPage'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const EditProfile = lazy(() => import('./pages/EditProfile'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'))
const ExamGenerator = lazy(() => import('./components/ExamGenerator'))
const UserProfile = lazy(() => import('./pages/UserProfile'))
const Courses = lazy(() => import('./pages/Courses'))
const CourseDetail = lazy(() => import('./pages/CourseDetail'))
const Assignments = lazy(() => import('./pages/Assignments'))
const Announcements = lazy(() => import('./pages/Announcements'))
const CreateAnnouncement = lazy(() => import('./pages/CreateAnnouncement'))
const TakeExam = lazy(() => import('./pages/TakeExam'))
const ExamResults = lazy(() => import('./pages/ExamResults'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function PageLoader() {
  return (
    <div className="min-h-screen w-full bg-white flex items-center justify-center">
      <div className="text-center">
        <div className="scale-150"><LoaderTwo /></div>
        <p className="text-gray-400 mt-4">Loading...</p>
      </div>
    </div>
  )
}

function RoleRedirect() {
  const { user, loading, isSignedIn, authError, refreshUser } = useAuth();

  if (!isSignedIn) return <Navigate to="/sign-in" replace />;
  if (loading) return <PageLoader />;
  if (!user) {
    return (
      <div className="min-h-screen w-full bg-white flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <p className="text-red-600 font-medium mb-2">Could not load your account</p>
          <p className="text-neutral-500 text-sm mb-4">{authError || 'Please retry.'}</p>
          <button onClick={() => refreshUser?.()} className="px-4 py-2 rounded-lg bg-black text-white text-sm">Retry</button>
        </div>
      </div>
    );
  }

  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
  return <Navigate to="/dashboard" replace />;
}

function ClerkAuthPage({ mode }) {
  return (
    <div className="min-h-screen w-full bg-white relative overflow-hidden flex items-center justify-center px-4">
      <div className="fixed inset-0 z-0" style={{ backgroundImage: 'linear-gradient(to right, #e5e7eb 1px, transparent 1px), linear-gradient(to bottom, #e5e7eb 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="relative z-10">
        <Show when="signed-in">
          <Navigate to="/home" replace />
        </Show>
        <Show when="signed-out">
          {mode === 'sign-up' ? (
            <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl="/home" />
          ) : (
            <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" fallbackRedirectUrl="/home" />
          )}
        </Show>
      </div>
    </div>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <ScrollToTop />
        <Toaster position="top-right" richColors />
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/sign-in/*" element={<ClerkAuthPage mode="sign-in" />} />
            <Route path="/sign-up/*" element={<ClerkAuthPage mode="sign-up" />} />
            {/* Legacy routes -> Clerk */}
            <Route path="/login" element={<Navigate to="/sign-in" replace />} />
            <Route path="/signup" element={<Navigate to="/sign-up" replace />} />
            <Route path="/verify-otp" element={<Navigate to="/sign-in" replace />} />

            {/* Role-aware post-login redirect */}
            <Route path="/home" element={<RoleRedirect />} />

            {/* Student */}
            <Route path="/dashboard" element={<ProtectedRoute roles={['user']}><Dashboard /></ProtectedRoute>} />

            {/* Profile (any authenticated role) */}
            <Route path="/profile/edit" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
            <Route path="/users/:id" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />

            {/* Admin */}
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />

            {/* Teacher */}
            <Route path="/teacher" element={<ProtectedRoute roles={['teacher', 'admin']}><TeacherDashboard /></ProtectedRoute>} />
            <Route path="/teacher/exam-generator" element={<ProtectedRoute roles={['teacher', 'admin']}><ExamGenerator /></ProtectedRoute>} />

            {/* Courses */}
            <Route path="/courses" element={<ProtectedRoute><Courses /></ProtectedRoute>} />
            <Route path="/courses/:id" element={<ProtectedRoute><CourseDetail /></ProtectedRoute>} />

            {/* Assignments */}
            <Route path="/assignments" element={<ProtectedRoute><Assignments /></ProtectedRoute>} />
            <Route path="/courses/:courseId/assignments" element={<ProtectedRoute><Assignments /></ProtectedRoute>} />

            {/* Announcements */}
            <Route path="/announcements" element={<ProtectedRoute><Announcements /></ProtectedRoute>} />
            <Route path="/announcements/create" element={<ProtectedRoute roles={['teacher', 'admin']}><CreateAnnouncement /></ProtectedRoute>} />
            <Route path="/announcements/:id" element={<ProtectedRoute><Announcements /></ProtectedRoute>} />

            {/* Exams */}
            <Route path="/exam/:examId/take" element={<ProtectedRoute roles={['user']}><TakeExam /></ProtectedRoute>} />
            <Route path="/exam/:examId/results" element={<ProtectedRoute><ExamResults /></ProtectedRoute>} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </Router>
  )
}

export default App
