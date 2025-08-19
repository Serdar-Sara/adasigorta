import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminDashboard from './pages/AdminDashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import Navbar from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import theme from './theme';
import './index.css';
import CoveragesPage from './pages/CoveragesPage';

function PrivateRoute({ children, requiredRole }) {
  const { isAuthenticated, user } = useAuth();
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }
  
  return children;
}

function AppContent() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        {isAuthenticated && <Navbar />}
        <main className="container mx-auto px-4 py-8">
          <Routes>
            <Route path="/login" element={
              isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />
            } />
            <Route path="/register" element={
              isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />
            } />
            <Route path="/" element={
              isAuthenticated ? (
                user?.role === 'ROLE_ADMIN' ? 
                  <Navigate to="/admin" replace /> : 
                  <Navigate to="/customer" replace />
              ) : <Navigate to="/login" replace />
            } />
            <Route path="/admin" element={
              <PrivateRoute requiredRole="ROLE_ADMIN">
                <AdminDashboard />
              </PrivateRoute>
            } />
            <Route path="/admin/coverages" element={
              <PrivateRoute requiredRole="ROLE_ADMIN">
                <CoveragesPage />
              </PrivateRoute>
            } />
            <Route path="/customer" element={
              <PrivateRoute requiredRole="ROLE_CUSTOMER">
                <CustomerDashboard />
              </PrivateRoute>
            } />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
