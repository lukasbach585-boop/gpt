import { useState } from 'react';
import { ArrowRight, Check, Lightbulb, RotateCcw, ScanLine } from 'lucide-react';
import type { LearningVisual } from '../types';

function mixed(indices: number[]) {
  const result = [...indices];
  for (let n = result.length - 1; n > 0; n--) {
    const j = Math.floor(Math.random() * (n + 1));
    [result[n], result[j]] = [result[j], result[n]];
  }
  return result;
}

export function VisualPractice({ visual, solved, onSolve, onReset }: {
  visual: LearningVisual; solved: number[]; onSolve: (i: number) => void; onReset: () => void;
}) {
  const [order, setOrder] = useState(() => mixed(visual.steps.map((_, i) => i)));
  const [choices, setChoices] = useState(() => mixed(visual.steps.map((_, i) => i)));
  const [result, setResult] = useState<{ index: number; choice: number } | null>(null);
  const [hint, setHint] = useState(false);
  const remaining = order.filter(i => !solved.includes(i));
  const index = result?.index ?? remaining[0];
  const example = visual.steps[index];
  const correct = result?.choice === index;
  const count = order.length - remaining.length;
  function next() { setResult(null); setHint(false); }
  return <section className="visual-practice">
    <header className="workshop-title"><span className="workshop-icon"><ScanLine /></span><div><span className="eyebrow">BILDTRAINING</span><h2>Welcher Baustein passt?</h2></div></header>
    <div className="practice-meter" aria-label={count + ' von ' + order.length + ' Beispielen zugeordnet'}>{order.map(i => <span className={solved.includes(i) ? 'filled' : ''} key={i} />)}</div>
    {!example ? <><h3>Alle {order.length} Beispiele zugeordnet.</h3><p>{visual.takeaway}</p><button className="btn btn-secondary" onClick={() => { onReset(); setOrder(mixed(order)); setChoices(mixed(choices)); next(); }}><RotateCcw size={16}/>Neu mischen</button></> : <>
      <div className="case-excerpt"><small>BEISPIEL AUS DEM LERNBILD · {count} / {order.length} GELÖST</small><p>{example.example}</p></div>
      <div className="match-options">{choices.map(i => <button key={i} disabled={!!result && correct} className={result?.choice === i ? (correct ? 'match-right' : 'match-wrong') : ''} onClick={() => { setResult({ index, choice: i }); if (index === i) onSolve(index); }}>{visual.steps[i].title}{result?.choice === i && correct && <Check size={17}/>}</button>)}</div>
      <div aria-live="polite">{result && <p className="workshop-feedback"><strong>{correct ? 'Richtig zugeordnet. ' : 'Prüfe deine Zuordnung. '}</strong>{correct ? example.detail : '„' + visual.steps[result.choice].title + '“ bedeutet hier: ' + visual.steps[result.choice].detail + ' Wähle noch einmal.'}</p>}</div>
      {correct && result ? <button className="btn btn-primary" onClick={next}>{remaining.length ? 'Nächstes Beispiel' : 'Auswertung ansehen'}<ArrowRight size={16}/></button> : <button className="text-link" onClick={() => setHint(!hint)} aria-expanded={hint}><Lightbulb size={16}/>Denkhilfe {hint ? 'ausblenden' : 'anzeigen'}</button>}
      {hint && !correct && <p>{example.detail}</p>}
    </>}
  </section>;
}
