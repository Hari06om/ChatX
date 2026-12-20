import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './components/common/ProtectedRoute';
import { SocketProvider } from './context/SocketContext';
import { ChatProvider } from './context/ChatContext';
import { CallProvider } from './context/CallContext';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import CallHistoryPage from './pages/CallHistoryPage';
import NotFoundPage from './pages/NotFoundPage';

function AuthenticatedApp() {
  return (
    <ProtectedRoute>
      <SocketProvider>
        <ChatProvider>
          <CallProvider>
            <AppLayout />
          </CallProvider>
        </ChatProvider>
      </SocketProvider>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
      <Route element={<AuthenticatedApp />}>
        <Route index element={<DashboardPage />} />
        <Route path="chat/:conversationId" element={<ChatPage />} />
        <Route path="calls" element={<CallHistoryPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
