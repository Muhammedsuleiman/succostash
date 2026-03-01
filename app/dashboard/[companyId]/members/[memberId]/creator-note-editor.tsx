'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';

export function CreatorNoteEditor({
  memberId,
  initialNote,
}: {
  memberId: string;
  initialNote: string;
}) {
  const [note, setNote] = useState(initialNote);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creatorNote: note }),
      });
      if (res.ok) {
        toast({ title: 'Note saved' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Add a note about this member..."
        rows={3}
      />
      <Button size="sm" onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : 'Save Note'}
      </Button>
    </div>
  );
}
