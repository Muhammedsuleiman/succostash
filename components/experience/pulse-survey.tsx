'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export interface PulseSurveyProps {
  memberId: string;
  companyId: string;
}

const EMOJI_SCALE = ['😞', '😕', '😐', '🙂', '😊'];

export function PulseSurvey({ memberId, companyId }: PulseSurveyProps) {
  const [score, setScore] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (score == null) return;
    const res = await fetch('/api/survey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId, companyId, score }),
    });
    if (res.ok) setSubmitted(true);
  };

  if (submitted) {
    return (
      <Card className="rounded-lg shadow-sm p-6">
        <CardContent className="p-0">
          <p className="text-sm text-muted-foreground">Thanks for your feedback!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-lg shadow-sm p-6">
      <CardContent className="p-0 space-y-4">
        <p className="font-medium">Tell us how we can help</p>
        <p className="text-sm text-muted-foreground">
          How happy are you with your membership this month?
        </p>
        <div className="flex gap-2 justify-between">
          {EMOJI_SCALE.map((emoji, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setScore(i + 1)}
              className={`rounded-lg border p-2 text-2xl transition-colors ${
                score === i + 1 ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/50'
              }`}
              aria-label={`Rate ${i + 1} out of 5`}
            >
              {emoji}
            </button>
          ))}
        </div>
        <Button onClick={handleSubmit} disabled={score == null}>
          Submit
        </Button>
      </CardContent>
    </Card>
  );
}
