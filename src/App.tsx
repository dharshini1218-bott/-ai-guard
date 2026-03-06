import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import { useApp } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DoctorDashboard from './pages/DoctorDashboard';
import PatientDashboard from './pages/PatientDashboard';
import PatientsPage from './pages/PatientsPage';
import MedicationsPage from './pages/MedicationsPage';
import AlertsPage from './pages/AlertsPage';
import SMSLogsPage from './pages/SMSLogsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdherencePage from './pages/AdherencePage';
import ChatPage from './pages/ChatPage'; // Feature 6 – Chat
import PatientChat from './pages/PatientChat'; // Patient-side chat
import AIAssistantPage from './pages/AIAssistantPage'; // AI Assistant
import MedicalRecordPage from './pages/MedicalRecordPage'; // Medical Record Report

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, authState } = useAuth();
  if (authState.isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center animate-pulse">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <p className="text-slate-400 text-sm">Loading MedGuard AI...</p>
        </div>
      </div>
    );
  }
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}

// Doctor-only route
function DoctorRoute({ children }: { children: React.ReactNode }) {
  const { isDoctor, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isDoctor) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

// Role-based dashboard redirect
function DashboardRouter() {
  const { isDoctor, isPatient } = useAuth();
  if (isDoctor) return <DoctorDashboard />;
  if (isPatient) return <PatientDashboard />;
  return <Navigate to="/login" replace />;
}

// Settings placeholder
function SettingsPage() {
  const { currentUser } = useAuth();
  const { theme, toggleTheme } = useApp();
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700/50 rounded-2xl p-8">
        <h2 className="text-white font-bold text-xl mb-6">Settings</h2>
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/30">
            <p className="text-slate-400 text-xs mb-1">Name</p>
            <p className="text-white">{currentUser?.name}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/30">
            <p className="text-slate-400 text-xs mb-1">Email</p>
            <p className="text-white">{currentUser?.email}</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/30">
            <p className="text-slate-400 text-xs mb-1">Role</p>
            <p className="text-white capitalize">{currentUser?.role}</p>
          </div>
          <button onClick={toggleTheme} className="w-full py-3 rounded-xl border border-slate-600/50 text-slate-300 hover:bg-slate-800/50 transition-all">
            Toggle {theme === 'dark' ? 'Light' : 'Dark'} Mode
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />

            {/* Protected */}
            <Route path="/dashboard" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />
            <Route path="/medications" element={<ProtectedRoute><MedicationsPage /></ProtectedRoute>} />
            <Route path="/my-medications" element={<ProtectedRoute><MedicationsPage /></ProtectedRoute>} />
            <Route path="/adherence" element={<ProtectedRoute><AdherencePage /></ProtectedRoute>} />

            {/* Doctor only */}
            <Route path="/patients" element={<ProtectedRoute><DoctorRoute><PatientsPage /></DoctorRoute></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><DoctorRoute><AnalyticsPage /></DoctorRoute></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute><DoctorRoute><AlertsPage /></DoctorRoute></ProtectedRoute>} />
            <Route path="/sms-logs" element={<ProtectedRoute><DoctorRoute><SMSLogsPage /></DoctorRoute></ProtectedRoute>} />
            <Route path="/medical-record/:patientId" element={<ProtectedRoute><DoctorRoute><MedicalRecordPage /></DoctorRoute></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

            {/* Feature 6 – Chat */}
            <Route path="/chat" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />
            <Route path="/chat/:patientId" element={<ProtectedRoute><ChatPage /></ProtectedRoute>} />

            {/* Patient chat with doctor */}
            <Route path="/patient-chat" element={<ProtectedRoute><PatientChat /></ProtectedRoute>} />

            {/* AI Assistant */}
            <Route path="/ai-assistant" element={<ProtectedRoute><AIAssistantPage /></ProtectedRoute>} />

            {/* Default */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}