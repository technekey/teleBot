import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Subscribers from './pages/Subscribers';
import Broadcast from './pages/Broadcast';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Setup from './pages/Setup';
import Automation from './pages/Automation';
import History from './pages/History';
import Keyboards from './pages/Keyboards';
import { Menu, SendHorizontal } from 'lucide-react';
import clsx from 'clsx';

const ProtectedRoute = ({ children }) => {
  const { token, isConfigured, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) return <div className="h-screen bg-slate-900 flex items-center justify-center text-slate-500">Loading...</div>;

  // If not configured, force Setup
  if (isConfigured === false) return <Navigate to="/setup" />;

  // If configured but no token, force Login
  if (!token) return <Navigate to="/login" />;

  return (
    <div className="flex h-screen bg-slate-900 text-slate-100 overflow-hidden relative">
      {/* Sidebar Container */}
      <div className={clsx(
        "fixed inset-y-0 left-0 z-50 w-64 transform bg-slate-800 transition-transform duration-300 md:relative md:translate-x-0 border-r border-slate-700 flex flex-col",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <Sidebar onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80 backdrop-blur-md sticky top-0 z-30">
           <div className="flex items-center space-x-3">
              <div className="p-1.5 bg-telegram-primary rounded-lg shadow-lg shadow-telegram-primary/20">
                <SendHorizontal className="w-5 h-5 text-white" />
              </div>
              <h1 className="font-bold text-lg tracking-tight">TeleBot</h1>
           </div>
           <button 
              onClick={() => setSidebarOpen(true)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              aria-label="Open Menu"
           >
              <Menu className="w-6 h-6" />
           </button>
        </header>

        <div className="p-4 md:p-8 flex-1">
          <div className="max-w-5xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
};

const PublicRoute = ({ children }) => {
  const { token, isConfigured, loading } = useAuth();
  
  if (loading) return null;

  // If configured and logged in, go to Dashboard
  if (isConfigured && token) return <Navigate to="/" />;

  // If trying to access Login but Setup needed
  if (isConfigured === false && window.location.pathname !== '/setup') return <Navigate to="/setup" />;

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/setup" element={<PublicRoute><Setup /></PublicRoute>} />

          {/* Protected Routes */}
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/subscribers" element={<ProtectedRoute><Subscribers /></ProtectedRoute>} />
          <Route path="/broadcast" element={<ProtectedRoute><Broadcast /></ProtectedRoute>} />
          <Route path="/automation" element={<ProtectedRoute><Automation /></ProtectedRoute>} />
          <Route path="/keyboards" element={<ProtectedRoute><Keyboards /></ProtectedRoute>} />
          <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
