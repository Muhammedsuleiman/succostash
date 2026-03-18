'use client';

import { useState } from 'react';
import { Info, Zap, RefreshCw, BarChart2, ChevronRight } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const steps = [
  {
    icon: Zap,
    title: 'Real-time webhook sync',
    description:
      'Keepr is connected to Whop via webhooks. The moment a member joins, renews, cancels, or has a payment event, Whop notifies keepr instantly.',
  },
  {
    icon: RefreshCw,
    title: 'Existing members appear after first activity',
    description:
      "When the first event arrives for your community, keepr pulls in all of your existing members at once. You don't need to do anything — it's automatic.",
  },
  {
    icon: BarChart2,
    title: 'Health scores update daily',
    description:
      'Once your members are synced, keepr calculates a health score for each one based on login activity, tenure, payment history, and engagement. Scores refresh every day.',
  },
];

export function SyncInfoDialog() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        aria-label="How does member sync work?"
      >
        <Info className="h-3.5 w-3.5" />
        How does sync work?
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">How member sync works</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            {steps.map((step, i) => {
              const Icon = step.icon;
              return (
                <div key={i} className="flex gap-3">
                  <div className="mt-0.5 flex-shrink-0 w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{step.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground border-t border-border pt-4 mt-2">
            If you have existing members and want to trigger an immediate import, ask one of them to re-authenticate on Whop — that will fire a webhook and pull everyone in.
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
