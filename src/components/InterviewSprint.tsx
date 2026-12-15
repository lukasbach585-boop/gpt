import { useState } from 'react';
import { ArrowRight, CalendarDays, Clock3, Mic, Target } from 'lucide-react';
import { drills, roles, stages, stageFor, plannedDate, todayIndex, validatePack } from '../data/interview';
import { CoachHandoff } from './CoachHandoff';
import './interview.css';

const packKey = 'ki-kompass-interview-pack-v1';
const progressKey = 'ki-kompass-interview-progress-v1';
type Entry = { answer?: string; rating?: 'repeat'|'solid'; due?: number };
type Saved = Record<number,Entry>;
const dateFmt = new Intl.DateTimeFormat('de-DE',{timeZone:'UTC',day:'2-digit',month:'2-digit'});
function loadPack(){try {const s=localStorage.getItem(packKey);return s?validatePack(JSON.parse(s)):null;}catch{return null;}}
function loadSaved():Saved {try {return JSON.parse(localStorage.getItem(progressKey)||'{}')||{};}catch{return {};}}
export function InterviewSprint(){
  const today=todayIndex();
  const [day,setDay]=useState(today);
  const [mode,setMode]=useState<5|20>(20);
  const [saved,setSaved]=useState(loadSaved);
  const [pack,setPack]=useState(loadPack);
  const [review,setReview]=useState(false);
  const [error,setError]=useState('');
  const [panel,setPanel]=useState<number|null>(null);
  const [privateOpen,setPrivateOpen]=useState(false);
  const lesson=drills[day];
  const entry=saved[day]||{};
  const ready=Object.values(saved).filter(v=>v.rating).length;
  const recall=Object.keys(saved).map(Number).filter(i=>i!==day&&drills[i]&&saved[i].due!==undefined&&saved[i].due!<=today).sort((a,b)=>saved[a].due!-saved[b].due!)[0];
  function select(index:number){setDay(index);setReview(false);}
  function save(changes:Entry){
    const value={...saved,[day]:{...entry,...changes}};setSaved(value);
    try{localStorage.setItem(progressKey,JSON.stringify(value));}catch{setError('Der Browserspeicher ist nicht verfügbar. Deine Antwort bleibt nur in dieser Sitzung.');}
  }
  async function importPack(file:File){
    try{
      if(file.size>240000) throw new Error('Das Gesprächspaket ist zu groß.');
      const next=validatePack(JSON.parse(await file.text()));
      localStorage.setItem(packKey,JSON.stringify(next));setPack(next);setPrivateOpen(true);setError('');
    }catch(e){setError(e instanceof Error&&e.message.startsWith('Das ') ? e.message : 'Import fehlgeschlagen. Prüfe, ob du das JSON-Gesprächspaket gewählt hast und der lokale Speicher verfügbar ist.');}
  }
  function forgetPack(){
    try{localStorage.removeItem(packKey);setPack(null);setPrivateOpen(false);setError('');}
    catch{setError('Das Gesprächspaket konnte nicht gelöscht werden.');}
  }
  return <section className="isprint">
    <header className="is-hero"><span className="eyebrow"><Target size={17}/> BEWERBUNGSTRAINING</span><h1>Interview-Sprint</h1>
      <p>Übe Fachwissen und überzeugende Antworten in kleinen Etappen. Für die Bahn, die Mittagspause oder den Abend.</p>
      <div className="is-stat"><span><CalendarDays size={16}/>29 Tagesübungen</span><span>{ready} von 29 bearbeitet</span></div>
    </header>
    <div className="is-dashboard">
      <details className="card is-panel" open={privateOpen} onToggle={e=>setPrivateOpen(e.currentTarget.open)}>
        <summary>{pack ? pack.title : 'Privates Gesprächspaket laden'}</summary>
        <p>Die Datei und deine Antworten bleiben in diesem Browser. Keine Daten werden automatisch gesendet. Hier nur auf einem persönlichen Gerät importieren.</p>
        <label className="field"><span>Gesprächspaket (.json)</span><input aria-label="Gesprächspaket importieren" type="file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void importPack(file);}} /></label>
        {pack&&<><p>{pack.brief}</p><h3>Deine Praxisbelege</h3>{pack.evidence.map((c,i)=><details key={i}><summary>{c.title}</summary><p>{c.text}</p></details>)}<h3>Stellenanforderungen und Nachfragen</h3>{pack.mapping.map((c,i)=><details key={i}><summary>{c.title}</summary><p>{c.text}</p></details>)}<button type="button" className="btn btn-ghost" onClick={forgetPack}>Nur das private Paket entfernen</button></>}
      </details>
      <details className="card is-panel">
        <summary>Vier Gesprächsperspektiven</summary>
        <p>Wähle die Rolle, die dich am stärksten fordert. Die Fragen sind Trainingsfragen, keine Vorhersage.</p>
        <div className="is-controls">{roles.map((role,i)=><button key={role} aria-pressed={i===panel} className={'btn '+(i===panel?'btn-primary':'btn-secondary')} onClick={()=>setPanel(i===panel?null:i)}>{role}</button>)}</div>
        {panel!==null&&<div className="is-role">{drills.map((d,i)=>d.role===panel&&<button className="text-link" key={i} onClick={()=>select(i)}>{d.title}<ArrowRight size={14}/></button>)}</div>}
      </details>
    </div>
    {error&&<p role="alert" className="callout callout-warning">{error}</p>}
    <div className="is-plan card">
      <div className="is-controls"><button className="btn btn-secondary" onClick={()=>select(today)}>Heutige Übung</button>{recall!==undefined&&<button className="btn btn-secondary" onClick={()=>select(recall)}>Fällige Wiederholung</button>}</div>
      <label className="field"><span>Trainingstag auswählen</span><select value={day} onChange={e=>select(Number(e.target.value))}>{drills.map((d,i)=><option key={i} value={i}>{dateFmt.format(plannedDate(i))} · {d.title}{saved[i]?.rating?' ✓':''}</option>)}</select></label>
    </div>
    <article className="card is-drill" aria-labelledby="drill-title">
      <span className="eyebrow">{stages[stageFor(day)]} · TAG {day+1} / 29</span>
      <h2 id="drill-title">{lesson.title}</h2><p className="is-role-pill"><Mic size={16}/> {roles[lesson.role]}</p>
      <div className="is-controls" aria-label="Zeitbudget">{([5,20] as const).map(n=><button key={n} className={'btn '+(mode===n?'btn-primary':'btn-secondary')} aria-pressed={mode===n} onClick={()=>setMode(n)}><Clock3 size={15}/>{n===5?'5 Minuten · kurz':'20 Minuten · Bahn oder Feierabend'}</button>)}</div>
      <p className="is-question">{lesson.question}</p>
      <p>{mode===5?'1 Min. überlegen · 2 Min. frei antworten · 2 Min. vergleichen und einen Satz verbessern.':'3 Min. Begriff aus dem Kopf erklären · 7 Min. eigenes Beispiel skizzieren · 5 Min. frei antworten und Rückfrage üben · 5 Min. abgleichen und neu formulieren.'}</p>
      {mode===20&&<p><strong>Vertiefung:</strong> Welche Grenze oder welches Risiko könnte jemand aus einem anderen Bereich einwenden? Antworte mit einem konkreten Gegenbeispiel oder Test.</p>}
      <label className="field"><span>Deine Antwort (freiwillig, nur auf diesem Gerät)</span><textarea rows={mode===5?2:4} maxLength={3000} value={entry.answer||''} onChange={e=>save({answer:e.target.value})} placeholder="Antwort zuerst in eigenen Worten. Im Zug geht das auch leise als Stichpunkte." /></label>
      <button className="btn btn-primary" aria-expanded={review} onClick={()=>setReview(!review)}>{review?'Beispiel ausblenden':'Antwort abgleichen'}</button>
      {review&&<div className="is-answer callout">
        <p><strong>Darauf kommt es an:</strong> {lesson.criteria}</p><p><strong>Beispielantwort:</strong> {pack?.overrides[String(day)]?.model||lesson.model}</p>
        <p><strong>Kritische Rückfrage:</strong> {pack?.overrides[String(day)]?.follow||lesson.follow}</p>
        <div className="is-controls"><button className="btn btn-secondary" aria-pressed={entry.rating==='repeat'} onClick={()=>save({rating:'repeat',due:today+1})}>Morgen wiederholen</button><button className="btn btn-secondary" aria-pressed={entry.rating==='solid'} onClick={()=>save({rating:'solid',due:today+4})}>Antwort sitzt</button></div>
        {entry.rating&&<p role="status">{entry.rating==='repeat'?'Wiederholung für morgen vorgemerkt.':'Wiederholung in vier Tagen vorgemerkt.'}</p>}
      </div>}
      <CoachHandoff key={day} exercise={{title:'Interviewtraining · '+lesson.title,task:lesson.question+' Bewerte im Rollenspiel meine frei formulierte Antwort; stelle zunächst eine kritische Rückfrage.',facts:[['Gesprächsperspektive',roles[lesson.role]],['Übung','Eine Frage auf einmal. Keine vertraulichen Fälle oder Notizen übertragen.']]}}/>
      <div className="is-controls"><button className="btn btn-secondary" disabled={day===0} onClick={()=>select(day-1)}>Vorherige Übung</button><button className="btn btn-secondary" disabled={day===drills.length-1} onClick={()=>select(day+1)}>Nächste Übung</button></div>
    </article>
    <p className="is-note">Nach einer kurzen Runde darfst du aufhören. Versäumte Tage musst du nicht nachholen: Übe den heutigen Fall und greif später gezielt eine unsichere Antwort auf.</p>
  </section>;
}
