import { Card, CardContent, CardHeader } from '@/components/ui/card';

export interface AtRiskMRRCardProps {
  atRiskMRR?: string;
  atRiskCount: number;
}

export function AtRiskMRRCard({ atRiskMRR, atRiskCount }: AtRiskMRRCardProps) {
  return (
    <Card className="rounded-lg shadow-sm p-4">
      <CardHeader className="p-0 pb-1">
        <p className="text-xs sm:text-sm text-muted-foreground">At-Risk MRR</p>
      </CardHeader>
      <CardContent className="p-0">
        <p className={`text-xl sm:text-2xl font-semibold ${atRiskCount > 0 ? 'text-amber-600 dark:text-amber-500' : ''}`}>
          {atRiskMRR ?? '$0'}
        </p>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {atRiskCount} at-risk member{atRiskCount !== 1 ? 's' : ''}
        </p>
      </CardContent>
    </Card>
  );
}
