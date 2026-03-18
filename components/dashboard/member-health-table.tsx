'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MoreHorizontal } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';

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
  if (!d) return '\u2014';
  const sec = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (sec < 3600) return 'Just now';
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  if (sec < 604800) return `${Math.floor(sec / 86400)}d ago`;
  return `${Math.floor(sec / 604800)}w ago`;
}

function formatRenewal(d: Date | null): string {
  if (!d) return '\u2014';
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
  const { toast } = useToast();
  const [noteDialog, setNoteDialog] = useState<{ memberId: string; name: string } | null>(null);
  const [noteText, setNoteText] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSendNote = async () => {
    if (!noteDialog || !noteText.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/members/${noteDialog.memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creatorNote: noteText.trim() }),
      });
      if (res.ok) {
        toast({ title: 'Note saved', description: `Note added for ${noteDialog.name}` });
        setNoteDialog(null);
        setNoteText('');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleFlag = async (memberId: string, name: string) => {
    const res = await fetch(`/api/members/${memberId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'flagged' }),
    });
    if (res.ok) {
      toast({ title: 'Member flagged', description: `${name} has been flagged for review.` });
    }
  };

  const handleMarkManaged = async (memberId: string, name: string) => {
    const res = await fetch(`/api/members/${memberId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ manualOverride: true }),
    });
    if (res.ok) {
      toast({ title: 'Marked as managed', description: `${name} is now manually managed.` });
    }
  };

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
    <>
      {/* ── Mobile card list (< md) ── */}
      <div className="block md:hidden divide-y divide-border -mx-5">
        {members.map((m) => {
          const displayName = m.name ?? m.username ?? m.email ?? 'Unknown';
          return (
            <div
              key={m.id}
              className="flex items-center gap-3 px-5 py-3 cursor-pointer active:bg-muted/50 transition-colors"
              onClick={() => router.push(`/dashboard/${companyId}/members/${m.id}`)}
            >
              <Avatar className="h-9 w-9 flex-shrink-0">
                <AvatarFallback className="text-sm">
                  {displayName.slice(0, 1).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{displayName}</p>
                <p className="text-xs text-muted-foreground">
                  {m.username ? `@${m.username}` : formatRelative(m.lastSeenAt)}
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <HealthScoreBadge score={m.score} size="sm" />
                <TierBadge tier={m.tier} />
              </div>
              <div onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Actions">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild>
                      <Link href={`/dashboard/${companyId}/members/${m.id}`}>View Profile</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => { setNoteDialog({ memberId: m.id, name: displayName }); setNoteText(''); }}
                    >
                      Send Note
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleFlag(m.id, displayName)}>Flag</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleMarkManaged(m.id, displayName)}>Mark Managed</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Desktop table (≥ md) ── */}
      <div className="hidden md:block">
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
            {members.map((m) => {
              const displayName = m.name ?? m.username ?? m.email ?? 'Unknown';
              return (
                <TableRow
                  key={m.id}
                  className="hover:bg-muted/50 transition-colors duration-100 cursor-pointer"
                  role="link"
                  tabIndex={0}
                  aria-label={`View details for ${displayName}`}
                  onClick={() => router.push(`/dashboard/${companyId}/members/${m.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      router.push(`/dashboard/${companyId}/members/${m.id}`);
                    }
                  }}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback>{displayName.slice(0, 1).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{displayName}</p>
                        {m.username && <p className="text-xs text-muted-foreground">@{m.username}</p>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><HealthScoreBadge score={m.score} size="md" /></TableCell>
                  <TableCell><TierBadge tier={m.tier} /></TableCell>
                  <TableCell className="text-muted-foreground">{formatRelative(m.lastSeenAt)}</TableCell>
                  <TableCell
                    className={
                      m.renewalDate && (m.renewalDate.getTime() - Date.now()) / 86400000 < 7
                        ? 'text-amber-600 dark:text-amber-500'
                        : 'text-muted-foreground'
                    }
                  >
                    {formatRenewal(m.renewalDate)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatTenure(m.tenureDays)}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/${companyId}/members/${m.id}`}>View Profile</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => { setNoteDialog({ memberId: m.id, name: displayName }); setNoteText(''); }}
                        >
                          Send Note
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFlag(m.id, displayName)}>Flag</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleMarkManaged(m.id, displayName)}>Mark Managed</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!noteDialog} onOpenChange={(open) => !open && setNoteDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add note for {noteDialog?.name}</DialogTitle>
          </DialogHeader>
          <Textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Write a note about this member..."
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNoteDialog(null)}>
              Cancel
            </Button>
            <Button onClick={handleSendNote} disabled={saving || !noteText.trim()}>
              {saving ? 'Saving...' : 'Save Note'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
