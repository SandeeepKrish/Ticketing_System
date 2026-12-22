import TicketsView from '../../components/TicketsView';

export default function AssignedTasks() {
  return (
    <TicketsView
      mode="assigned"
      title="Assigned Tasks"
      subtitle="Tickets assigned to you by an administrator or claimed when you replied or updated status first."
    />
  );
}
