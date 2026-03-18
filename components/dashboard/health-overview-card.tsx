import { Card, CardContent, CardHeader } from '@/components/ui/card';

export interface HealthOverviewCardProps {
  totalMembers: number;
  changeThisWeek?: number;
  atRiskMRR?: string;
  atRiskCount?: number;
  avgHealthScore?: number;
  scoreDelta?: number;
  alertsToday?: number;
  unreadAlerts?: number;
}

export function HealthOverviewCard({
  totalMembers,
  changeThisWeek,
}: Pick<HealthOverviewCardProps, 'totalMembers' | 'changeThisWeek'>) {
  return (
    <Card className="rounded-lg shadow-sm p-4">
      <CardHeader className="p-0 pb-1">
        <p className="text-xs sm:text-sm text-muted-foreground">Total Members</p>
      </CardHeader>
      <CardContent className="p-0">
        <p className="text-xl sm:text-2xl font-semibold">{totalMembers}</p>
        {changeThisWeek != null && (
          <p className="text-xs sm:text-sm text-muted-foreground">
            {changeThisWeek >= 0 ? '+' : ''}{changeThisWeek} this week
          </p>
        )}
      </CardContent>
    </Card>
  );
}
