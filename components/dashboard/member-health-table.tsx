'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { HealthScoreBadge } from './health-score-badge';
import { TierBadge } from './tier-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export interface MemberRow {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  score: number;
  tier: string;
  lastSeenAt: Date | null;
  renewalDate: Date | null;
  tenureDays: number;
}

export interface MemberHealthTableProps {
  companyId: string;
  members: MemberRow[];
  isLoading?: boolean;
}

function formatRelative(d: Date | null): string {
  if (!d) return '—';
  const sec = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (sec < 3600) return 'Just now';
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  if (sec < 604800) return `${Math.floor(sec / 86400)}d ago`;
  return `${Math.floor(sec / 604800)}w ago`;
}

function formatRenewal(d: Date | null): string {
  if (!d) return '—';
  const date = new Date(d);
  const diff = Math.ceil((date.getTime() - Date.now()) / 86400000);
  if (diff < 0) return `${date.toLocaleDateString()} (past)`;
  if (diff <= 7) return `${date.toLocaleDateString()} (in ${diff}d)`;
  return date.toLocaleDateString();
}

function formatTenure(days: number): string {
  if (days < 30) return `${days} days`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} mo`;
  return `${Math.floor(months / 12)}y ${months % 12}mo`;
}

export function MemberHealthTable({
  companyId,
  members,
  isLoading,
}: MemberHealthTableProps) {
  const router = useRouter();
  if (isLoading) {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>Score</TableHead>
            <TableHead>Tier</TableHead>
            <TableHead>Last Active</TableHead>
            <TableHead>Renewal</TableHead>
            <TableHead>Tenure</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[1, 2, 3, 4, 5].map((i) => (
            <TableRow key={i}>
              <TableCell><Skeleton className="h-8 w-32" /></TableCell>
              <TableCell><Skeleton className="h-6 w-10" /></TableCell>
              <TableCell><Skeleton className="h-6 w-16" /></TableCell>
              <TableCell><Skeleton className="h-6 w-20" /></TableCell>
              <TableCell><Skeleton className="h-6 w-24" /></TableCell>
              <TableCell><Skeleton className="h-6 w-16" /></TableCell>
              <TableCell></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Member</TableHead>
          <TableHead>Score</TableHead>
          <TableHead>Tier</TableHead>
          <TableHead>Last Active</TableHead>
          <TableHead>Renewal</TableHead>
          <TableHead>Tenure</TableHead>
          <TableHead className="w-10"></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((m) => (
          <TableRow
            key={m.id}
            className="hover:bg-muted/50 transition-colors duration-100 cursor-pointer"
            onClick={() => router.push(`/dashboard/${companyId}/members/${m.id}`)}
          >
            <TableCell>
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {(m.name ?? m.username ?? m.email ?? '?').slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{m.name ?? m.username ?? m.email ?? 'Unknown'}</p>
                    {m.username && (
                      <p className="text-xs text-muted-foreground">@{m.username}</p>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <HealthScoreBadge score={m.score} size="md" />
              </TableCell>
              <TableCell>
                <TierBadge tier={m.tier} />
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatRelative(m.lastSeenAt)}
              </TableCell>
              <TableCell
                className={
                  m.renewalDate &&
                  (m.renewalDate.getTime() - Date.now()) / 86400000 < 7
                    ? 'text-amber-600 dark:text-amber-500'
                    : 'text-muted-foreground'
                }
              >
                {formatRenewal(m.renewalDate)}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatTenure(m.tenureDays)}
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Actions">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/dashboard/${companyId}/members/${m.id}`}>
                        View Profile
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem>Send Note</DropdownMenuItem>
                    <DropdownMenuItem>Flag</DropdownMenuItem>
                    <DropdownMenuItem>Mark Managed</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
