import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import ConsumerApp from './pages/ConsumerApp';
import OperatorDashboard from './pages/OperatorDashboard';
import CityDashboard from './pages/CityDashboard';
import AIVisionPage from './pages/AIVisionPage';
import HistoryPage from './pages/HistoryPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import VehiclesPage from './pages/VehiclesPage';
import BookingsPage from './pages/BookingsPage';
import { ProfilePage, SettingsPage, SavedParkingPage, MyReportsPage, NotificationsPage, RewardsPage, HelpPage } from './pages/UserPages';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<LandingPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            
            {/* Protected Customer Routes */}
            <Route path="driver" element={
              <ProtectedRoute>
                <ConsumerApp />
              </ProtectedRoute>
            } />
            <Route path="vehicles" element={
              <ProtectedRoute>
                <VehiclesPage />
              </ProtectedRoute>
            } />
            <Route path="bookings" element={
              <ProtectedRoute>
                <BookingsPage />
              </ProtectedRoute>
            } />
            <Route path="history" element={
              <ProtectedRoute>
                <HistoryPage />
              </ProtectedRoute>
            } />
            <Route path="saved" element={
              <ProtectedRoute>
                <SavedParkingPage />
              </ProtectedRoute>
            } />
            <Route path="reports" element={
              <ProtectedRoute>
                <MyReportsPage />
              </ProtectedRoute>
            } />
            <Route path="notifications" element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            } />
            <Route path="rewards" element={
              <ProtectedRoute>
                <RewardsPage />
              </ProtectedRoute>
            } />
            <Route path="profile" element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } />
            <Route path="settings" element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            } />
            <Route path="help" element={
              <ProtectedRoute>
                <HelpPage />
              </ProtectedRoute>
            } />

            {/* Public/City Insights Route */}
            <Route path="city" element={<CityDashboard />} />
            
            {/* Restricted Operator / AI Console Routes */}
            <Route path="ai-command" element={
              <ProtectedRoute allowedRoles={['OPERATOR', 'AI_OPERATOR', 'ADMIN']}>
                <AIVisionPage />
              </ProtectedRoute>
            } />
            <Route path="operator" element={
              <ProtectedRoute allowedRoles={['OPERATOR', 'AI_OPERATOR', 'ADMIN']}>
                <OperatorDashboard />
              </ProtectedRoute>
            } />

            {/* Legacy redirects & Aliases */}
            <Route path="app" element={<Navigate to="/driver" replace />} />
            <Route path="demo" element={<Navigate to="/ai-command" replace />} />
            <Route path="authority" element={<Navigate to="/city" replace />} />
            <Route path="predictions" element={<Navigate to="/ai-command" replace />} />
            <Route path="violations" element={<Navigate to="/ai-command" replace />} />
            <Route path="parking" element={<Navigate to="/driver" replace />} />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
