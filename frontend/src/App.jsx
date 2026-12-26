import { Link, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import { useAuth } from './store/AuthContext';
import { firstAllowedUserRoute } from './utils/constants';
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
import UtkplSop from './pages/UtkplSop';
import SopViewer from './pages/user/SopViewer';
import SopFullView from './pages/SopFullView';
import Eesb from './pages/Eesb';

const Home = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={firstAllowedUserRoute(user) || '/no-access'} replace />;
};

const SopEntry = () => {
  const { user } = useAuth();
  return user?.role === 'admin' ? <UtkplSop /> : <SopViewer />;
};

const NoAccess = () => (
  <div className="card mx-auto mt-12 max-w-md p-8 text-center">
    <p className="text-lg font-semibold text-slate-800">No menu access enabled</p>
    <p className="mt-2 text-sm text-slate-500">Your administrator has not enabled any menus for your account yet. Please contact the administrator.</p>
  </div>
);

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
        <Route element={<ProtectedRoute menu="utkpl_sop" />}>
          <Route path="/sop/view/:docId" element={<SopFullView />} />
        </Route>
        <Route element={<DashboardLayout />}>
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/tickets/:id" element={<TicketDetail />} />
          <Route element={<ProtectedRoute menu="utkpl_sop" />}>
            <Route path="/sop" element={<SopEntry />} />
            <Route path="/sop/:categoryId" element={<SopViewer />} />
          </Route>
          <Route element={<ProtectedRoute menu="eesb" />}>
            <Route path="/eesb" element={<Eesb />} />
          </Route>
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
            <Route path="/no-access" element={<NoAccess />} />
            <Route element={<ProtectedRoute menu="dashboard" />}>
              <Route path="/dashboard" element={<UserDashboard />} />
            </Route>
            <Route element={<ProtectedRoute menu="my_tickets" />}>
              <Route path="/my-tickets" element={<MyTickets />} />
            </Route>
            <Route element={<ProtectedRoute menu="assigned_tasks" />}>
              <Route path="/assigned-tasks" element={<AssignedTasks />} />
            </Route>
            <Route element={<ProtectedRoute menu="department_tickets" />}>
              <Route path="/department-tickets" element={<DepartmentTickets />} />
            </Route>
            <Route element={<ProtectedRoute menu="profile" />}>
              <Route path="/profile" element={<Profile />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
