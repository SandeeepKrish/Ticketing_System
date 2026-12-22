import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import { useAuth } from './store/AuthContext';
import Login from './pages/auth/Login';
import AdminDashboard from './pages/admin/Dashboard';
import { AllTickets, StatusTickets } from './pages/admin/Tickets';
import Users from './pages/admin/Users';
import Departments from './pages/admin/Departments';
import Reports from './pages/admin/Reports';
import Settings from './pages/admin/Settings';
import UserDashboard from './pages/user/Dashboard';
import MyTickets from './pages/user/MyTickets';
import AssignedTasks from './pages/user/AssignedTasks';
import DepartmentTickets from './pages/user/DepartmentTickets';
import Profile from './pages/user/Profile';
import TicketDetail from './pages/TicketDetail';
import ContactUs from './pages/ContactUs';

const Home = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={!user ? '/login' : user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
};

const NotFound = () => (
  <div className="grid min-h-[60vh] place-items-center text-center">
    <div><p className="text-5xl font-semibold text-brand-500">404</p><p className="mt-2 text-slate-600">This page does not exist.</p><Link to="/" className="btn-primary mt-4">Go to dashboard</Link></div>
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Home />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/tickets/:id" element={<TicketDetail />} />
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/tickets" element={<AllTickets />} />
            <Route path="/admin/tickets/:slug" element={<StatusTickets />} />
            <Route path="/admin/users" element={<Users />} />
            <Route path="/admin/departments" element={<Departments />} />
            <Route path="/admin/reports" element={<Reports />} />
            <Route path="/admin/settings" element={<Settings />} />
          </Route>
          <Route element={<ProtectedRoute roles={['user']} />}>
            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/my-tickets" element={<MyTickets />} />
            <Route path="/assigned-tasks" element={<AssignedTasks />} />
            <Route path="/department-tickets" element={<DepartmentTickets />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
