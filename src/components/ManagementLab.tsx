import { useState } from 'react';
import { ArrowRight, Check, ClipboardList, Flag, FlaskConical, Gauge, RotateCcw } from 'lucide-react';
import { useLearning } from '../context';
import { CoachHandoff } from './CoachHandoff';
import type { CoachCase } from '../lib/coach.js';

const stations = ['Pilot auswählen', 'Nutzen rechnen', 'Freigabe entscheiden'];
const options = [
  { title: 'Reklamationen bündeln', volume: '400', value: 'Ähnliche Vorgänge gruppieren', data: 'Freitexte mit Kundendaten, Zugriff ungeklärt', review: 'Referenzgruppen fehlen', consequence: 'Das Volumen ist attraktiv. Kläre zuerst den Datenzugriff und bilde mit dem Service ein bewertetes Vergleichsset.' },
  { title: 'Handbuchstellen finden', volume: '120', value: 'Suchzeit verkürzen', data: 'Freigegebene interne Handbücher mit Versionsstand', review: 'Fachteam prüft die Fundstelle', consequence: 'Dokumentbestand und Prüfer stehen fest. Die Suchzeit lässt sich vor und nach dem Pilot messen.' },
  { title: 'Angebotspositionen freigeben', volume: '80', value: 'Freigaben beschleunigen', data: 'Historische Angebote in mehreren Versionen', review: 'Keine zweite Prüfung vorgesehen', consequence: 'Ein Fehler würde unmittelbar in ein Angebot übernommen. Begrenze den Pilot zunächst auf Vorschläge und kläre die Verantwortung für die Freigabe.' },
];
const batches = [
  { label: 'Erster Test', valid: 47, absent: 8, critical: 2, unauthorized: 0, expected: 0, feedback: 'Zwei unbelegte Antworten wären im Fachprozess kritisch. Prüfe, wann der Assistent eine Rückfrage stellen muss. Überarbeite ihn und teste erneut.' },
  { label: 'Nach Korrektur', valid: 48, absent: 10, critical: 0, unauthorized: 0, expected: 1, feedback: 'Alle vereinbarten Schwellen sind erreicht. Ein begrenzter Pilot mit Fachprüfung ist im Beispielszenario vertretbar.' },
  { label: 'Neue Nutzergruppe', valid: 49, absent: 10, critical: 0, unauthorized: 1, expected: 0, feedback: 'Eine Quelle war für die Nutzergruppe gesperrt. Berechtigungen müssen schon bei der Suche greifen. Korrigiere den Zugriff und prüfe mit getrennten Testkonten.' },
];
const decisions = ['Anhalten und nachbessern', 'Begrenzten Pilot starten'];
const money = (n: number) => new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0, style: 'currency', currency: 'EUR' }).format(n);
function Range({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  return <label className="lab-range"><span>{label} <strong>{value} {unit}</strong></span><input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))}/></label>;
}
export function ManagementLab() {
  const { progress, updateProgress, navigate } = useLearning();
  const saved = progress.practice['manager-lab-v1']?.checked || [];
  const [station, setStation] = useState(() => { const i = stations.findIndex((_, n) => !saved.includes(n)); return i < 0 ? 0 : i; });
  const [chosen, setChosen] = useState<number | null>(null);
  const [post, setPost] = useState(8);
  const [review, setReview] = useState(3);
  const [submitted, setSubmitted] = useState(false);
  const [batch, setBatch] = useState(0);
  const [decision, setDecision] = useState<number | null>(null);
  const passedBatches = saved.filter(i => i >= 3 && i <= 5);
  const data = batches[batch];
  const netMinutes = 15 - post - review;
  const benefit = 120 * netMinutes / 60 * 45;
  const balance = benefit - 450;
  function mark(...ids: number[]) {
    updateProgress(p => ({ ...p, practice: { ...p.practice, 'manager-lab-v1': { text: '', checked: [...new Set([...(p.practice['manager-lab-v1']?.checked || []), ...ids])] } } }));
  }
  function assess(i: number) {
    setDecision(i);
    if (i !== data.expected) return;
    if (new Set([...passedBatches, batch + 3]).size === batches.length) mark(batch + 3, 2);
    else mark(batch + 3);
  }
  const coachCase: CoachCase = station === 0 ? {
    title: 'Welcher Pilot ist in vier Wochen prüfbar?',
    task: 'Wähle einen Einstieg. Du hast Zugang zu freigegebenen Handbüchern und eine Fachprüferin.',
    facts: options.map(o => [o.title, o.data + '; ' + o.review]),
    decision: chosen === null ? undefined : options[chosen].title,
  } : station === 1 ? {
    title: 'Ab wann trägt sich die Dokumentensuche?',
    task: 'Erreiche einen positiven monatlichen Saldo und plane mindestens zwei Minuten Fachprüfung pro Fall ein.',
    facts: [['Ausgangslage', '15 Minuten Suche, 120 Fälle im Monat, 45 € je Stunde, 450 € Betriebskosten pro Monat']],
    decision: post + ' Minuten Suche und ' + review + ' Minuten Fachprüfung',
  } : {
    title: 'Reicht die Qualität für den Pilot? · ' + data.label,
    task: 'Entscheide über die Freigabe. Ziele: mindestens 46 korrekte Fundstellen, 10 Rückfragen, keine kritischen Fehler und keine unberechtigten Zugriffe.',
    facts: [['Testlauf', data.valid + ' von 50 korrekte Fundstellen; ' + data.absent + ' von 10 Rückfragen; ' + data.critical + ' kritische Fehler; ' + data.unauthorized + ' unberechtigte Zugriffe']],
    decision: decision === null ? undefined : decisions[decision],
  };
  return <div className="manager-lab">
    <header className="lab-heading"><div className="eyebrow"><FlaskConical size={16}/> FALLWERKSTATT</div><h1>Ein KI-Pilot im Fachbereich</h1><p>Du verantwortest einen vierwöchigen Pilot. Wähle einen geeigneten Prozess, rechne den Nutzen durch und entscheide anhand der Testergebnisse. Alle Zahlen gehören zum Übungsfall.</p></header>
    <nav className="station-list" aria-label="Station wählen">{stations.map((s, i) => <button key={s} onClick={() => setStation(i)} aria-current={i === station ? 'step' : undefined}><span>{saved.includes(i) ? <Check size={18} aria-label="Gelöst"/> : '0' + (i + 1)}</span>{s}</button>)}</nav>
    <section className="lab-panel">
      {station === 0 && <><header className="workshop-title"><span className="workshop-icon"><ClipboardList/></span><div><span className="eyebrow">ENTSCHEIDUNGSMATRIX</span><h2>Welcher Pilot ist in vier Wochen prüfbar?</h2></div></header><p>Du hast eine Fachprüferin und Zugang zu freigegebenen Handbüchern. Für weitere Datenbestände fehlt die Freigabe. Vergleiche die drei Vorschläge.</p>
        <div className="process-options">{options.map((o, i) => <article key={o.title}><h3>{o.title}</h3><dl><dt>Fälle im Monat</dt><dd>{o.volume}</dd><dt>Nutzen</dt><dd>{o.value}</dd><dt>Datenlage</dt><dd>{o.data}</dd><dt>Erfolgskontrolle</dt><dd>{o.review}</dd></dl><button className="btn btn-secondary" aria-pressed={i === chosen} onClick={() => { setChosen(i); if (i === 1) mark(0); }}>{chosen === i ? 'Ausgewählt' : 'Auswählen'}<ArrowRight size={15}/></button></article>)}</div>
        {chosen !== null && <div className="workshop-feedback" role="status"><strong>{chosen === 1 ? 'Für diesen Pilot geeignet.' : 'Hier fehlt eine Voraussetzung.'}</strong><p>{options[chosen].consequence}</p>{chosen === 1 && <button className="btn btn-primary" onClick={() => setStation(1)}>Nutzen berechnen <ArrowRight size={16}/></button>}</div>}</>}
      {station === 1 && <><header className="workshop-title"><span className="workshop-icon"><Gauge/></span><div><span className="eyebrow">WIRTSCHAFTLICHKEIT</span><h2>Ab wann trägt sich die Dokumentensuche?</h2></div></header><p>Bisher dauert die Suche 15 Minuten. Bei 120 Fällen im Monat bewertest du eine eingesparte Arbeitsstunde mit 45 €. Der laufende Betrieb kostet monatlich 450 €. Einführungskosten bleiben in dieser Übung außen vor.</p>
        <div className="case-excerpt"><strong>Dein Auftrag</strong><p>Erreiche einen positiven monatlichen Saldo. Plane für die fachliche Prüfung mindestens zwei Minuten je Fall ein.</p></div>
        <Range label="Suche mit Assistent" value={post} min={1} max={15} unit="Min." onChange={v => { setPost(v); setSubmitted(false); }}/>
        <Range label="Anschließende Fachprüfung" value={review} min={0} max={8} unit="Min." onChange={v => { setReview(v); setSubmitted(false); }}/>
        <div className="time-chart" aria-label="Zeitvergleich je Fall"><div><b>Bisher</b><span><i style={{width: '65.22%'}}/></span><strong>15 min</strong></div><div><b>Mit KI</b><span><i style={{width: post / 23 * 100 + '%'}}/><i className="review-bar" style={{width: review / 23 * 100 + '%'}}/></span><strong>{post + review} min</strong></div></div>
        <div className="lab-result"><span>Rechnerischer Monatssaldo</span><strong>{money(balance)}</strong><small>120 × (15 − {post} − {review}) / 60 × 45 € − 450 €</small></div>
        <button className="btn btn-primary" onClick={() => { setSubmitted(true); if (balance > 0 && review >= 2) mark(1); }}>Annahmen prüfen</button>
        {submitted && <div className="workshop-feedback" role="status">{review < 2 ? 'Für die Qualitätsprüfung fehlt Zeit. Plane mindestens zwei Minuten ein und rechne erneut.' : balance <= 0 ? 'Der Zeitgewinn deckt die laufenden Kosten noch nicht mit Überschuss. Du brauchst mehr als fünf Minuten Nettoersparnis je Fall.' : <><strong>Beide Ziele erreicht.</strong><p>Die gewonnene Zeit entspricht {money(benefit)} im Monat. Ob daraus eine tatsächliche Einsparung wird, muss der Fachbereich im Pilot prüfen.</p><button className="btn btn-secondary" onClick={() => setStation(2)}>Testläufe beurteilen <ArrowRight size={16}/></button></>}</div>}</>}
      {station === 2 && <><header className="workshop-title"><span className="workshop-icon"><Flag/></span><div><span className="eyebrow">TESTPROTOKOLL</span><h2>Reicht die Qualität für den Pilot?</h2></div></header><p>Die Fachabteilung fordert mindestens 46 korrekte Fundstellen in 50 beantwortbaren Fällen. In zehn Fällen ohne Beleg muss das System zehnmal nachfragen. Kritische Fehler und unberechtigte Zugriffe stoppen die Freigabe jeweils schon beim ersten Fall.</p>
        <div className="batch-tabs" aria-label="Testlauf wählen">{batches.map((b,i) => <button key={b.label} aria-pressed={batch === i} onClick={() => { setBatch(i); setDecision(null); }}>{b.label}{passedBatches.includes(i + 3) && <Check size={15} aria-label="Gelöst"/>}</button>)}</div>
        <dl className="metrics">{[['Korrekte Fundstellen',data.valid + ' / 50'],['Rückfragen ohne Beleg',data.absent + ' / 10'],['Kritische Fehler',data.critical],['Unberechtigte Zugriffe',data.unauthorized]].map(([label,v]) => <div key={label}><dt>{label}</dt><dd>{v}</dd></div>)}</dl>
        <div className="match-options">{decisions.map((d,i) => <button key={d} onClick={() => assess(i)}>{d}</button>)}</div>
        {decision !== null && <div className="workshop-feedback" role="status"><strong>{decision === data.expected ? 'Entscheidung passt.' : 'Überprüfe deine Entscheidung.'}</strong><p>{data.feedback}</p></div>}
        <p>{passedBatches.length} von 3 Testläufen richtig beurteilt.</p></>}
      <CoachHandoff key={station + ":" + batch} exercise={coachCase} />
    </section>
    <footer className="lab-foot"><span>{stations.filter((_, i) => saved.includes(i)).length} von 3 Stationen gelöst</span>{stations.every((_, i) => saved.includes(i)) && <button className="text-link" onClick={() => navigate('portfolio')}>Zum Praxistransfer ins Portfolio <ArrowRight size={16}/></button>}{saved.length > 0 && <button className="text-link" onClick={() => { updateProgress(p => ({ ...p, practice: { ...p.practice, 'manager-lab-v1': {text:'', checked:[]} } })); setStation(0); setChosen(null); setPost(8); setReview(3); setSubmitted(false); setDecision(null); setBatch(0); }}><RotateCcw size={15}/>Fall erneut üben</button>}</footer>
  </div>;
}
