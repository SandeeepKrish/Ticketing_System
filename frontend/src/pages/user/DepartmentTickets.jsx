import { Link } from 'react-router-dom';
import TicketsView from '../../components/TicketsView';
import { Empty } from '../../components/ui';
import { useAuth } from '../../store/AuthContext';

export default function DepartmentTickets() {
  const { user } = useAuth();
  if (!user?.department) {
    return (
      <div className="card">
        <Empty
          title="No department linked"
          hint="Ask your administrator to link your account to a department so you can manage its tickets."
          action={<Link to="/my-tickets" className="btn-secondary mt-2">Go to My Tickets</Link>}
        />
      </div>
    );
  }
  const deptName = user.department.name || 'Department';
  return (
    <TicketsView
      mode="department"
      title={`${deptName} Tickets`}
      subtitle={`Tickets submitted for ${deptName}. Update status or move them across tabs anytime.`}
    />
  );
}
