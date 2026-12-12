import { useState } from 'react';
import { buildCoachMessage, coachTarget, transferCoach, type CoachCase } from '../lib/coach.js';

export function CoachHandoff({ exercise }: { exercise: CoachCase }) {
  const [fallback, setFallback] = useState<{ text: string; target: string } | null>(null);
  const target = coachTarget();
  async function open() {
    const text = buildCoachMessage(exercise);
    const result = await transferCoach(text);
    if (!result.ok) setFallback({ text, target: result.target });
  }
  return <div style={{ marginTop: 16 }}>
    <button className="btn btn-secondary" type="button" onClick={() => void open()}>{target.includes('/dots?id=') ? 'Mit Rüdiger üben' : 'Mit ChatGPT üben'}</button>
    <p className="muted">Fall kopieren und im Chat einfügen. Nichts wird automatisch gesendet.</p>
    {fallback && <div className="callout" role="status">
      <label htmlFor="workshop-coach-copy">Bitte kopiere den Fall manuell und öffne dann den Chat.</label>
      <textarea id="workshop-coach-copy" rows={6} readOnly value={fallback.text} onFocus={e => e.currentTarget.select()} />
      <a href={fallback.target} className="btn btn-secondary">Chat öffnen</a>
    </div>}
  </div>;
}
