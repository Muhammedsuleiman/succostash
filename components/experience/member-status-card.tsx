import { Card, CardContent } from '@/components/ui/card';

export interface MemberStatusCardProps {
  score: number;
  tenureDays: number;
}

function getEngagementLevel(score: number): string {
  if (score >= 70) return 'Active';
  if (score >= 50) return 'Building momentum';
  return "Let's reconnect";
}

export function MemberStatusCard({ score, tenureDays }: MemberStatusCardProps) {
  const level = getEngagementLevel(score);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const daysInMonth = Math.ceil(
    (now.getTime() - startOfMonth.getTime()) / 86400000
  );

  return (
    <Card className="rounded-lg shadow-sm p-6">
      <CardContent className="p-0 space-y-4">
        <p className="text-lg font-medium">{level}</p>
        <p className="text-sm text-muted-foreground">
          You&apos;ve been active {Math.min(tenureDays, daysInMonth)} days this month.
        </p>
      </CardContent>
    </Card>
  );
}
