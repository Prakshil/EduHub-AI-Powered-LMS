import './App.css'
import React, { Suspense, lazy, useEffect } from 'react'
import { Toaster } from '@/components/ui/sonner';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { SignIn, SignUp, Show } from '@clerk/react'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error) {
    console.error('App render error:', error);
  }
  render() {
    if (this.state.hasError) {
      const message = this.state.error?.message || 'Unknown render error';
      const stack = this.state.error?.stack || '';
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
          <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-xl p-6">
            <h1 className="text-lg font-semibold text-slate-900">Something went wrong</h1>
            <p className="text-sm text-slate-600 mt-2">The page failed to load. Refresh, or share the error below.</p>
            <pre className="mt-4 text-xs text-red-700 bg-red-50 border border-red-100 rounded-md p-3 overflow-auto whitespace-pre-wrap">{message}{stack ? `\n\n${stack}` : ''}</pre>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Refresh page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Lazy-loaded pages
const LandingPage = lazy(() => import('./pages/LandingPage'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const EditProfile = lazy(() => import('./pages/EditProfile'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'))
const ExamGenerator = lazy(() => import('./components/ExamGenerator'))
const UserProfile = lazy(() => import('./pages/UserProfile'))
const CompleteProfile = lazy(() => import('./pages/CompleteProfile'))
const Courses = lazy(() => import('./pages/Courses'))
const CourseDetail = lazy(() => import('./pages/CourseDetail'))
const Assignments = lazy(() => import('./pages/Assignments'))
const Announcements = lazy(() => import('./pages/Announcements'))
const Notifications = lazy(() => import('./pages/Notifications'))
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
    <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-10 rounded-full border-2 border-slate-200 border-t-slate-800 animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading...</p>
      </div>
    </div>
  )
}

function RoleRedirect() {
  const { user, loading, isSignedIn, authError, refreshUser } = useAuth();
  const [slow, setSlow] = React.useState(false);

  React.useEffect(() => {
    if (!loading) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(t);
  }, [loading]);

  if (!isSignedIn) return <Navigate to="/sign-in" replace />;
  if (loading) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="h-10 w-10 rounded-full border-2 border-slate-200 border-t-slate-800 animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600 mt-4">Loading your account...</p>
          {slow && (
            <div className="mt-4">
              <p className="text-sm text-slate-500 mb-3">This is taking longer than usual. The backend may be waking up or CORS/env settings may be wrong.</p>
              <button onClick={() => refreshUser?.()} className="px-4 py-2 rounded-lg bg-black text-white text-sm">Retry</button>
            </div>
          )}
        </div>
      </div>
    );
  }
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

  if (user.profileCompleted === false) return <Navigate to="/complete-profile" replace />;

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
    <AppErrorBoundary>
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
            <Route path="/complete-profile" element={<ProtectedRoute allowIncomplete><CompleteProfile /></ProtectedRoute>} />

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
              <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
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
    </AppErrorBoundary>
  )
}

export default App
