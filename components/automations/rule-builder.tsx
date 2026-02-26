'use client';

import { useState } from 'react';
import { RuleCard } from './rule-card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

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
}

export function RuleBuilder({
  companyId,
  automations,
  ruleLimit,
}: RuleBuilderProps) {
  const [rules, setRules] = useState(automations);
  const canAdd = rules.length < ruleLimit;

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
        <Button variant="outline" className="w-full" aria-label="Add rule">
          <Plus className="h-4 w-4 mr-2" />
          Add rule
        </Button>
      )}
    </div>
  );
}
