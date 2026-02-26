import { formatDistanceToNow } from 'date-fns';

export interface ActivityEventRow {
  id: string;
  eventType: string;
  eventSource: string;
  occurredAt: Date;
  metadata?: unknown;
}

export interface MemberActivityLogProps {
  events: ActivityEventRow[];
}

function eventLabel(type: string): string {
  const labels: Record<string, string> = {
    'membership.went_valid': 'Membership started',
    'membership.went_invalid': 'Membership ended',
    'membership.cancel_at_period_end_changed': 'Cancel at period end changed',
    'payment.succeeded': 'Payment succeeded',
    'payment.failed': 'Payment failed',
    'payment.pending': 'Payment pending',
    'app.session_start': 'App session',
    'app.survey_response': 'Survey response',
    'manual.creator_note': 'Creator note',
  };
  return labels[type] ?? type;
}

export function MemberActivityLog({ events }: MemberActivityLogProps) {
  if (events.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">No activity yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {events.map((e) => (
        <li
          key={e.id}
          className="flex items-center gap-3 rounded-md border border-border/50 px-3 py-2 text-sm"
        >
          <span className="font-medium">{eventLabel(e.eventType)}</span>
          <span className="text-muted-foreground">
            {formatDistanceToNow(new Date(e.occurredAt), { addSuffix: true })}
          </span>
        </li>
      ))}
    </ul>
  );
}
