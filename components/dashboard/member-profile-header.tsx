import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { HealthScoreBadge } from './health-score-badge';
import { TierBadge } from './tier-badge';

export interface MemberProfileHeaderProps {
  member: {
    name: string | null;
    username: string | null;
    email: string | null;
    joinedAt: Date;
    renewalDate: Date | null;
    tenureDays: number;
  };
  health: {
    score: number;
    tier: string;
    scoreDelta: number | null;
  } | null;
  displayName: string;
}

export function MemberProfileHeader({
  member,
  health,
  displayName,
}: MemberProfileHeaderProps) {
  const renewalDiff = member.renewalDate
    ? Math.ceil((member.renewalDate.getTime() - Date.now()) / 86400000)
    : null;
  const tenureMonths = Math.floor(member.tenureDays / 30);

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <Avatar className="h-16 w-16">
        <AvatarFallback className="text-lg">
          {displayName.slice(0, 1).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 space-y-1">
        <h1 className="text-2xl font-semibold">{displayName}</h1>
        {member.username && (
          <p className="text-muted-foreground">@{member.username}</p>
        )}
        {member.email && (
          <p className="text-sm text-muted-foreground">{member.email}</p>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {health && (
            <>
              <HealthScoreBadge score={health.score} size="lg" />
              <TierBadge tier={health.tier} />
              {health.scoreDelta != null && health.scoreDelta !== 0 && (
                <span className="text-sm text-muted-foreground">
                  {health.scoreDelta > 0 ? '↑' : '↓'} {Math.abs(health.scoreDelta).toFixed(1)} points
                </span>
              )}
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground pt-2">
          <span>Joined {member.tenureDays} days ago</span>
          {member.renewalDate && (
            <span>Renews in {renewalDiff} days</span>
          )}
          <span>Tenure: {tenureMonths} mo</span>
        </div>
      </div>
    </div>
  );
}
