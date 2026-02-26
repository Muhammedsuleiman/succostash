'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Trash2 } from 'lucide-react';

export interface RuleCardProps {
  id: string;
  name: string;
  isActive: boolean;
  triggerType: string;
  triggerValue: unknown;
  actionType: string;
  onUpdate?: (id: string, data: Partial<{ name: string; isActive: boolean }>) => void;
  onDelete?: (id: string) => void;
}

export function RuleCard({
  id,
  name,
  isActive,
  triggerType,
  actionType,
  onUpdate,
  onDelete,
}: RuleCardProps) {
  return (
    <Card className="rounded-lg border">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <Input
          value={name}
          onChange={(e) => onUpdate?.(id, { name: e.target.value })}
          placeholder="Rule name"
          className="max-w-[200px]"
        />
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => onUpdate?.(id, { isActive: e.target.checked })}
            />
            Enable
          </label>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete?.(id)}
            aria-label="Delete rule"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>
          <span className="font-medium">IF</span> {triggerType.replace('_', ' ')}
        </p>
        <p>
          <span className="font-medium">THEN</span> {actionType.replace('_', ' ')}
        </p>
      </CardContent>
    </Card>
  );
}
