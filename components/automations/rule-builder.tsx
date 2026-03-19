'use client';

import { useState } from 'react';
import { RuleCard } from './rule-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Plus, Zap } from 'lucide-react';
import { UpgradeButton } from '@/app/dashboard/[companyId]/settings/upgrade-button';
import { getNextPlan, type PlanKey } from '@/lib/plans';

export interface AutomationRow {
  id: string;
  name: string;
  isActive: boolean | null;
  triggerType: string;
  triggerValue: unknown;
  actionType: string;
  actionPayload: unknown;
}

export interface RuleBuilderProps {
  companyId: string;
  automations: AutomationRow[];
  ruleLimit: number;
  plan: PlanKey;
}

const TRIGGER_OPTIONS = [
  { value: 'score_below', label: 'Score drops below threshold' },
  { value: 'tier_change', label: 'Tier changes to' },
  { value: 'days_inactive', label: 'Inactive for X days' },
  { value: 'payment_failed', label: 'Payment failed' },
  { value: 'renewal_approaching', label: 'Renewal approaching' },
];

const ACTION_OPTIONS = [
  { value: 'creator_alert', label: 'Create dashboard alert' },
  { value: 'flag_member', label: 'Flag member' },
];

const TIER_OPTIONS = ['critical', 'high_risk', 'at_risk', 'stable', 'healthy'];

export function RuleBuilder({
  companyId,
  automations,
  ruleLimit,
  plan,
}: RuleBuilderProps) {
  const [rules, setRules] = useState(automations);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const canAdd = rules.length < ruleLimit;
  const atLimit = !canAdd && ruleLimit !== 999;
  const nextPlan = getNextPlan(plan);

  // New rule form state
  const [newName, setNewName] = useState('');
  const [newTrigger, setNewTrigger] = useState('score_below');
  const [newAction, setNewAction] = useState('creator_alert');
  const [triggerThreshold, setTriggerThreshold] = useState('40');
  const [triggerTier, setTriggerTier] = useState('at_risk');
  const [triggerDays, setTriggerDays] = useState('7');
  const resetForm = () => {
    setNewName('');
    setNewTrigger('score_below');
    setNewAction('creator_alert');
    setTriggerThreshold('40');
    setTriggerTier('at_risk');
    setTriggerDays('7');
  };

  const buildTriggerValue = () => {
    switch (newTrigger) {
      case 'score_below':
        return { threshold: Number(triggerThreshold) };
      case 'tier_change':
        return { tier: triggerTier };
      case 'days_inactive':
        return { days: Number(triggerDays) };
      case 'renewal_approaching':
        return { days: Number(triggerDays) };
      case 'payment_failed':
        return {};
      default:
        return {};
    }
  };

  const buildActionPayload = () => {
    return {};
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch(`/api/automations/${companyId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          triggerType: newTrigger,
          triggerValue: buildTriggerValue(),
          actionType: newAction,
          actionPayload: buildActionPayload(),
        }),
      });
      if (res.ok) {
        const { automation } = await res.json();
        setRules((prev) => [...prev, automation]);
        setShowCreate(false);
        resetForm();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (
    id: string,
    data: Partial<{ name: string; isActive: boolean }>
  ) => {
    const res = await fetch(`/api/automations/${companyId}/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      setRules((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...data } : r))
      );
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/automations/${companyId}/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) setRules((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="space-y-4">
      {rules.map((r) => (
        <RuleCard
          key={r.id}
          id={r.id}
          name={r.name}
          isActive={r.isActive ?? true}
          triggerType={r.triggerType}
          triggerValue={r.triggerValue}
          actionType={r.actionType}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      ))}
      {canAdd && (
        <Button
          variant="outline"
          className="w-full"
          aria-label="Add rule"
          onClick={() => setShowCreate(true)}
        >
          <Plus className="h-4 w-4 mr-2" />
          Add rule
        </Button>
      )}
      {atLimit && nextPlan && (
        <div className="flex items-center justify-between rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 shrink-0" />
            <span>You&apos;ve used all {ruleLimit} rules on your current plan.</span>
          </div>
          <UpgradeButton
            companyId={companyId}
            nextPlan={nextPlan}
            label="Upgrade for more"
            className="ml-4 shrink-0 h-8 text-xs px-3"
          />
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Automation Rule</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label htmlFor="rule-name">Rule name</Label>
              <Input
                id="rule-name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Alert on at-risk members"
                className="mt-1"
              />
            </div>

            <div>
              <Label>Trigger (IF)</Label>
              <Select value={newTrigger} onValueChange={setNewTrigger}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRIGGER_OPTIONS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {newTrigger === 'score_below' && (
              <div>
                <Label htmlFor="threshold">Score threshold</Label>
                <Input
                  id="threshold"
                  type="number"
                  min={0}
                  max={100}
                  value={triggerThreshold}
                  onChange={(e) => setTriggerThreshold(e.target.value)}
                  className="mt-1 max-w-[120px]"
                />
              </div>
            )}

            {newTrigger === 'tier_change' && (
              <div>
                <Label>Target tier</Label>
                <Select value={triggerTier} onValueChange={setTriggerTier}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIER_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.replace('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {(newTrigger === 'days_inactive' || newTrigger === 'renewal_approaching') && (
              <div>
                <Label htmlFor="days">Days</Label>
                <Input
                  id="days"
                  type="number"
                  min={1}
                  max={90}
                  value={triggerDays}
                  onChange={(e) => setTriggerDays(e.target.value)}
                  className="mt-1 max-w-[120px]"
                />
              </div>
            )}

            <div>
              <Label>Action (THEN)</Label>
              <Select value={newAction} onValueChange={setNewAction}>
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ACTION_OPTIONS.map((a) => (
                    <SelectItem key={a.value} value={a.value}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating || !newName.trim()}>
              {creating ? 'Creating...' : 'Create Rule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
