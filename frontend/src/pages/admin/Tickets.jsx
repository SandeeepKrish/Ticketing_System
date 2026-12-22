import { Navigate, useParams } from 'react-router-dom';
import TicketsView from '../../components/TicketsView';
import { SLUG_TO_STATUS } from '../../utils/constants';

export function AllTickets() {
  return <TicketsView mode="admin" title="All Tickets" subtitle="Every ticket across all departments" />;
}

export function StatusTickets() {
  const { slug } = useParams();
  const status = SLUG_TO_STATUS[slug];
  if (!status) return <Navigate to="/admin/tickets" replace />;
  return <TicketsView key={slug} mode="admin" fixedStatus={status} title={`${status} Tickets`} subtitle={`Tickets currently marked "${status}"`} />;
}
