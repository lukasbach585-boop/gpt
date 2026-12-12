import D from "./missions.json";
import markup from "./markup.html?raw";
import { buildCoachMessage, coachTarget, transferCoach } from "../../lib/coach.js";

export function mountPraxisLab(host) {
  host.innerHTML=markup;
  const byId=id=>host.querySelector("#"+id);
const KEY="ki-kompass-praxis-v1", DAY=86400000;
const body=byId("kl-body"), nav=byId("kl-nav"), storageMsg=byId("kl-store-status");
const memoLabels=["Problem und betroffener Prozess","Baseline und Messmethode","Pilotumfang und Zuständigkeit","Risiko und Eskalationsregel","Erfolgskriterien und Stopp-Kriterium","Entscheidung und nächster Schritt"];
const memoModel=["Der manuelle Angebots-/Bestellabgleich kostet Zeit. Gleiche Summen verdecken Positionsabweichungen.","Repräsentative Fälle manuell und im Prüfmodus vergleichen. Zeit pro Fall, verpasste kritische Fehler und unnötige Eskalationen zählen.","Zunächst ein Dokumenttyp und ein Vertriebsteam. Eine Fachperson entscheidet Ausnahmen; IT betreibt die Anbindung.","Bei abweichender Menge/Einheit, fehlender Revision oder nicht belegter Umrechnung manuell prüfen. Nichts ungeprüft im ERP anlegen.","Beispiel: Zeitbedarf im Median mindestens 30 % niedriger, keine verpassten kritischen Fehler im Test und alle Pflichtausnahmen protokolliert.","Go für einen begrenzten, begleiteten Pilot. Kein automatischer Regelbetrieb vor Erfüllung der Kriterien."];
const terms=[["API","Eine definierte Schnittstelle zwischen Systemen. Ein Erfolgscode sagt nichts über die fachliche Qualität des Inhalts."],["RAG","Zu einer Frage passende Quellen suchen und dem Modell mitgeben. Antwort und Fundstelle müssen trotzdem zusammenpassen."],["Baseline","Der gemessene Ist-Zustand, etwa Minuten pro Vorgang vor der Änderung. Erst damit kannst du den Piloteffekt vergleichen."],["Shadow Mode","Mit echten Abläufen vergleichen, aber die Simulation nicht produktiv entscheiden oder buchen lassen."]];
let storageWorks=true, view="case", active=0, variant=0, hint=0, selected=-1, confidence="", evidence=new Set(), result=null, reason="", sequence=[], simulated={unit:"unit",amount:"4"};
const blank=()=>({version:1,history:D.map(()=>[]),memo:memoLabels.map(()=>""),tools:{sequence:[],scenario:{}},active:0,variant:0});
function normalize(x){
 if(!x||x.version!==1||!Array.isArray(x.history)||x.history.length!==D.length||!Array.isArray(x.memo)) throw Error("Keine passende Praxislabor-Sicherung.");
 const s=blank();
 s.history=x.history.map(a=>Array.isArray(a)?a.filter(t=>t&&Number.isInteger(t.v)&&t.v>=0&&t.v<3&&Number.isFinite(t.t)&&t.t>0&&typeof t.ok==="boolean"&&typeof t.help==="boolean"&&["low","high"].includes(t.c)).slice(-90).map(t=>({v:t.v,t:t.t,ok:t.ok,help:t.help,c:t.c})):[]);
 s.memo=s.memo.map((_,i)=>typeof x.memo[i]==="string"?x.memo[i].slice(0,3500):"");
 s.active=Number.isInteger(x.active)&&D[x.active]?x.active:0;
 s.variant=Number.isInteger(x.variant)&&D[s.active][3][x.variant]?x.variant:0;
 s.tools.sequence=Array.isArray(x.tools?.sequence)?[...new Set(x.tools.sequence.filter(n=>Number.isInteger(n)&&n>=0&&n<4))].slice(0,4):[];
 if(["unit","box","fixed"].includes(x.tools?.scenario?.unit)&&["4","8"].includes(x.tools?.scenario?.amount))s.tools.scenario={unit:x.tools.scenario.unit,amount:x.tools.scenario.amount};
 return s;
}
let state=blank();try{const raw=localStorage.getItem(KEY);if(raw)state=normalize(JSON.parse(raw));}catch(e){storageWorks=false;}
active=state.active;variant=state.variant;sequence=state.tools.sequence.slice();if(state.tools.scenario.unit)simulated=state.tools.scenario;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageWorks=true;}catch(e){storageWorks=false;}storageMsg.textContent=storageWorks?"Lernstand lokal gespeichert.":"Lokaler Speicher ist nicht verfügbar. Bitte Labor-Sicherung herunterladen.";}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function progress(i, now=Date.now()){
 const h=state.history[i]||[], good=h.filter(t=>t.ok&&!t.help);
 const robust=good.some((a,i)=>good.slice(i+1).some(b=>a.v!==b.v&&b.t-a.t>=DAY&&b.c==="high"));
 const last=h.at(-1), due=good.length>0&&now>=good[0].t+DAY&&!robust;
 if(!last)return {label:"Offen",rank:0,due:false};
 if(!last.ok)return {label:"Erneut testen",rank:1,due:due};
 if(robust&&last.c==="high"&&!last.help)return {label:"Sitzt",rank:3,due:false};
 return {label:due?"Transfer fällig":"Noch unsicher",rank:2,due};
}
function other(a,list){return list.find(v=>v!==a)??(a+1)%3;}
function route(){
 const h=state.history[active], last=h.at(-1);
 if(last&&!last.ok&&last.c==="high")return {i:active,v:other(variant,[1,2,0]),why:"Gegenprobe: Deine sichere Entscheidung hat einen wichtigen Beleg übergangen. Neuer Fall, gleicher Denkfehler."};
 if(last&&(last.help||!last.ok||last.c==="low"))return {i:active,v:other(variant,[2,0,1]),why:"Festigen: Teste dieselbe Fähigkeit ohne Hilfe in einem anderen Fall."};
 const due=D.findIndex((_,j)=>j!==active&&progress(j).due);
 if(due>=0)return {i:due,v:reviewVariant(due),why:"Dein zeitversetzter Transfer ist fällig. Prüfe, ob die Regel auch in anderer Form sitzt."};
 const fresh=D.findIndex((_,j)=>j>active&&!state.history[j].length);
 const next=fresh>=0?fresh:D.findIndex((_,j)=>!state.history[j].length);
 if(next>=0)return {i:next,v:0,why:"Erster Durchlauf: Nächster Schritt im Pilotprojekt."};
 if(progress(active).due)return {i:active,v:reviewVariant(active),why:"Wiederholung nach einer Pause: Gleiche Fähigkeit, neue Akte."};
 return null;
}
function reviewVariant(i){const h=state.history[i];const first=h.find(t=>t.ok&&!t.help),last=h.at(-1);return [0,1,2].find(v=>v!==first?.v&&v!==last?.v)??other(last?.v,[1,2,0]);}
function goto(i,v,why){active=i;variant=v;state.active=i;state.variant=v;view="case";hint=0;selected=-1;confidence="";evidence=new Set();result=null;reason=why||"";save();render(true);}
function switchView(v){if(view==="visual"&&v!=="visual")resetVisual();view=v;render(true);}
function syncNav(){
 let due=D.filter((_,i)=>progress(i).due).length, passed=D.filter((_,i)=>progress(i).rank===3).length;
 byId("kl-map-note").textContent=passed+" von 6 sitzen · "+(due?due+" zur Wiederholung":"keine Wiederholung fällig");
 nav.innerHTML=D.map((m,i)=>'<button type="button" class="kl-nav" data-mission="'+i+'" aria-current="'+(view==="case"&&i===active)+'"><b>'+escape(m[0])+'</b><span>'+progress(i).label+'</span></button>').join("")+
 '<button type="button" class="kl-nav" data-view="visual" aria-current="'+(view==="visual")+'"><b>Visuelle Lernstationen</b><span>3 Simulationen</span></button>'+
 '<button type="button" class="kl-nav" data-view="bench" aria-current="'+(view==="bench")+'"><b>Werkbank</b><span>2 Übungen</span></button>'+
 '<button type="button" class="kl-nav" data-view="memo" aria-current="'+(view==="memo")+'"><b>Entscheidungsvorlage</b><span>Abschluss</span></button>';
}
const b=(text,id,klass="kl-btn")=>'<button type="button" class="'+klass+'" id="'+id+'">'+escape(text)+'</button>';
function render(focus){
 syncNav();
 if(view==="memo")renderMemo(); else if(view==="bench")renderBench(); else if(view==="visual")renderVisual(); else renderCase();
 if(focus){body.focus({preventScroll:true});body.scrollIntoView({block:"start"});}
}
const coachLabel = () => coachTarget().includes('/dots?id=') ? 'Mit Rüdiger üben' : 'Mit ChatGPT üben';
function coachControls(){
 return '<div class="kl-coach">'+b(coachLabel(),"kl-coach")+'<span class="kl-muted">Fall kopieren und im Chat einfügen. Nichts wird automatisch gesendet.</span><div id="kl-coach-msg" role="status"></div></div>';
}
async function handoffCoach(){
 const panel=byId("kl-coach-msg");if(!panel)return;
 const d=D[active][3][variant], v=visualLabs[visualIndex];
 const opt=view==="visual" ? {
  title:v.name,task:v.intro, facts:visualInput<0?[]:[["Ausgangslage",v.factors[visualInput]]],
  decision:visualPrediction<0?undefined:v.answers[visualPrediction]
 } : {
  title:d[0],task:d[1], facts:d[2],decision:selected<0?undefined:d[3][selected],
  confidence:confidence==='high'?'sehr sicher':confidence==='low'?'noch unsicher':undefined,
  outcome:result?(result.ok?'Entscheidung nachvollziehbar':'Entscheidung noch nicht ausreichend belegt'):undefined
 };
 const message=buildCoachMessage(opt);
 panel.textContent="Fall wird kopiert …";
 const r=await transferCoach(message);
 if(!r.ok){
  panel.innerHTML='<label for="kl-coach-copy">Bitte kopiere den Fall manuell und öffne dann den Chat.</label><textarea id="kl-coach-copy" readonly rows="5">'+escape(message)+'</textarea><a class="kl-btn" href="'+escape(r.target)+'">Chat öffnen</a>';
  const copy=byId("kl-coach-copy");copy.focus();copy.select();
 }else panel.textContent="Fall kopiert. Im Chat einfügen.";
}
function renderCase(){
 const m=D[active], d=m[3][variant], prev=state.history[active-1]?.at(-1), due=D.findIndex((_,i)=>progress(i).due);
 const story=variant===0&&prev?(prev.ok?"Vorakte: Dein Prüfschritt hat den Fall sauber eingegrenzt. Das Team setzt den Pilot fort.":"Vorakte: Die Abweichung blieb ungeklärt. Das Team bleibt im Prüfmodus und prüft jetzt die nächste Schwachstelle."):"";
 body.innerHTML='<div class="kl-tagline"><strong class="kl-number">MISSION '+(active+1)+' / 6</strong><span class="kl-muted">'+escape(m[1])+'</span></div>'+
 '<h2>'+escape(d[0])+'</h2><p>'+escape(m[2])+'</p>'+
 '<div class="kl-track" aria-label="Pilotablauf">'+["Abgleich","Quellen","Ablauf","Datenschutz","Messung","Rollout"].map((x,i)=>'<span '+(i===active?'style="background:#006556;color:white" aria-current="step"':'')+'>'+x+'</span>').join("")+'</div>'+
 (reason||story?'<div class="kl-note">'+escape(reason||story)+'</div>':'')+
 (due>=0&&!result?b("Fällige Wiederholung starten","kl-due"):"")+
 '<p class="kl-question" id="kl-prompt">'+escape(d[1])+'</p>'+
 '<p class="kl-muted" id="kl-select-label">1. Markiere die Belege, die deine Entscheidung tragen ('+d[5].length+').</p>'+
 '<div class="kl-evidence" role="group" aria-labelledby="kl-select-label">'+d[2].map((x,j)=>'<button type="button" class="kl-chip" data-e="'+j+'" aria-pressed="'+evidence.has(j)+'" '+(result?'disabled':'')+'><small>'+escape(x[0])+'</small>'+escape(x[1])+'</button>').join("")+'</div>'+
 '<p class="kl-muted" id="kl-decision-label">2. Entscheide, was der Betrieb tun soll.</p><div class="kl-options" role="group" aria-labelledby="kl-decision-label">'+d[3].map((x,j)=>'<button type="button" class="kl-btn" data-o="'+j+'" aria-pressed="'+(selected===j)+'" '+(result?'disabled':'')+'>'+escape(x)+'</button>').join("")+'</div>'+
 '<p class="kl-muted" id="kl-confidence-label">3. Wie sicher bist du?</p><div class="kl-inline" role="group" aria-labelledby="kl-confidence-label">'+[["low","Noch unsicher"],["high","Sehr sicher"]].map(([k,x])=>'<button type="button" class="kl-btn" data-c="'+k+'" aria-pressed="'+(confidence===k)+'" '+(result?'disabled':'')+'>'+x+'</button>').join("")+'</div>'+
 (hint?'<div class="kl-note kl-tip">'+(hint===1?"Schau auf den Unterschied zwischen dem, was die Unterlagen zeigen, und dem, was dein Team daraus folgern darf.":escape(d[7]))+'</div>':"")+
 (result?feedback(): '<div class="kl-inline" style="margin-top:14px">'+b("Entscheidung prüfen","kl-check","kl-btn kl-primary")+(hint<2?b(hint?"Zweiter Hinweis":"Hinweis","kl-hint"):"")+'</div><p class="kl-status" id="kl-live" role="status"></p>')+coachControls();
}
function feedback(){
 const d=D[active][3][variant], next=route(), outcome=result.ok?"Der Vorgang geht mit belastbarer Begründung an die richtige Stelle.":"Die Folge: Der Vorgang bleibt offen. Ohne passende Belege wäre eine falsche Freigabe möglich.";
 return '<div class="kl-note '+(result.ok?"":"kl-error")+'" id="kl-feedback" tabindex="-1" style="margin-top:14px"><h3>'+
 (result.ok?"Entscheidung nachvollziehbar":result.answer?"Richtige Richtung, Belege fehlen":"Entscheidung nicht belastbar")+'</h3>'+
 '<p><strong>Was zählt:</strong> '+escape(d[6])+'</p><p><strong>Folge im Pilot:</strong> '+escape(outcome)+'</p><p><strong>Nächster Schritt:</strong> '+escape(next?.why||"Entscheidungsvorlage schreiben. Der spätere Transfer bleibt in der Kompetenzkarte sichtbar.")+'</p>'+
 (!result.proof?'<p><strong>Passende Belege:</strong> '+d[5].map(j=>escape(d[2][j][0])).join(", ")+'</p>':"")+'</div>'+
 '<div class="kl-inline">'+(next?b("Weiter zur empfohlenen Aufgabe","kl-next","kl-btn kl-primary"):b("Entscheidungsvorlage öffnen","kl-memo","kl-btn kl-primary"))+
 b("Werkbank öffnen","kl-bench")+b("Visuell üben","kl-visual")+'</div>';
}
const flow=["Ereignis-ID und Duplikate prüfen","Pflichtdaten auslesen","Pflichtdaten und Revision validieren","Freigeben oder zur Prüfung zuweisen"];
function renderBench(){
 const labels=["Stück","Kartons ohne Umrechnung","Pakete: 1 Paket = 2 Stück"];
 const unit=simulated.unit, n=Number(simulated.amount), effective=unit==="fixed"?2*n:n;
 const resolution=unit==="box"?"Manuell klären · Die Stückzahl ist nicht ableitbar.":effective===4?"Abgleich möglich · 4 Stück sind belegt.":"Sperren · Der Lieferumfang stimmt nicht.";
 body.innerHTML='<div class="kl-number">WERKBANK · SANDBOX</div><h2>Was ändert die Entscheidung?</h2>'+
 '<p>Der Preis bleibt gleich. Stell Menge und Einheit um und beobachte, was im Freigabeschritt passiert.</p>'+
 '<div class="kl-note">Angebot <strong>4 Stück · 960 €</strong> → Bestellung <strong>'+n+' '+escape(labels[["unit","box","fixed"].indexOf(unit)])+' · 960 €</strong> → <strong aria-live="polite">'+escape(resolution)+'</strong></div>'+
 '<div class="kl-inline">'+["4","8"].map(x=>'<button type="button" class="kl-btn" data-a="'+x+'" aria-pressed="'+(simulated.amount===x)+'">'+x+'</button>').join("")+'</div><div class="kl-inline" style="margin-top:7px">'+["unit","box","fixed"].map((x,j)=>'<button type="button" class="kl-btn" data-u="'+x+'" aria-pressed="'+(simulated.unit===x)+'">'+escape(labels[j])+'</button>').join("")+'</div>'+
 '<h3 style="margin-top:23px">Prozess reparieren</h3><p>Eine Bestellung darf erst nach Prüfung im ERP landen. Setz den Ablauf per Klick zusammen.</p>'+
 '<div class="kl-inline">'+[3,1,0,2].map(j=>'<button type="button" class="kl-btn" data-flow="'+j+'" '+(sequence.includes(j)?'disabled':'')+'>'+escape(flow[j])+'</button>').join("")+'</div>'+
 '<ol aria-label="Dein Ablauf">'+sequence.map(j=>'<li>'+escape(flow[j])+'</li>').join("")+'</ol>'+
 '<div class="kl-inline">'+b("Reihenfolge prüfen","kl-flow-check","kl-btn kl-primary")+b("Schritt zurück","kl-undo")+b("Zur Fallakte","kl-resume")+'</div><p id="kl-flow-status" class="kl-status" role="status"></p>'+
 '<details><summary>Werkzeugkasten: API, RAG, Baseline, Shadow Mode</summary>'+terms.map(([a,x])=>'<p><strong>'+a+':</strong> '+escape(x)+'</p>').join("")+'</details>';
}
function renderMemo(){
 body.innerHTML='<div class="kl-number">ABSCHLUSS · PRAXISTRANSFER</div><h2>Deine Entscheidungsvorlage</h2>'+
 '<p>Was empfiehlst du der Geschäftsführung? Halte deinen Vorschlag knapp und belegbar. Es gibt keine automatische Freitextbewertung.</p>'+
 memoLabels.map((a,i)=>'<label for="kl-m'+i+'"><strong>'+escape(a)+'</strong></label><textarea id="kl-m'+i+'" data-m="'+i+'" maxlength="3500">'+escape(state.memo[i])+'</textarea>').join("")+
 '<details><summary>Muster und Bewertungsraster</summary><p>Prüfe: Ist jeder Punkt konkret, messbar und mit Zuständigkeit benannt?</p><ol>'+memoModel.map(x=>'<li>'+escape(x)+'</li>').join("")+'</ol></details>'+
 '<div class="kl-inline" style="margin-top:14px">'+b("Vorlage herunterladen","kl-memo-export","kl-btn kl-primary")+b("Zur Fallakte","kl-resume")+'</div>';
}
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function choose(t,attr,fn){if(!t.hasAttribute(attr))return false;fn(t.getAttribute(attr));return true;}
function repaintFocus(t){const sel=t?.id?"#"+t.id:t?.hasAttribute("data-flow")?'[data-flow="'+t.dataset.flow+'"]:not(:disabled)':t?.hasAttribute("data-u")?'[data-u="'+t.dataset.u+'"]':t?.hasAttribute("data-a")?'[data-a="'+t.dataset.a+'"]':null;if(sel)body.querySelector(sel)?.focus();}
body.addEventListener("click",ev=>{
 const t=ev.target.closest("button");if(!t||t.disabled)return;
 for(const att of ["data-vtab","data-vfactor","data-vanswer"])if(choose(t,att,n=>visualChoose(att,+n)))return;
 if(choose(t,"data-e",a=>{const n=+a;if(evidence.has(n))evidence.delete(n);else evidence.add(n);t.setAttribute("aria-pressed",evidence.has(n));}))return;
 if(choose(t,"data-o",a=>{selected=+a;body.querySelectorAll("[data-o]").forEach(x=>x.setAttribute("aria-pressed",+x.dataset.o===selected));}))return;
 if(choose(t,"data-c",a=>{confidence=a;body.querySelectorAll("[data-c]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.c===a));}))return;
 if(choose(t,"data-flow",a=>{sequence.push(+a);state.tools.sequence=sequence.slice();save();render();(body.querySelector("[data-flow]:not(:disabled)")??body.querySelector("#kl-flow-check"))?.focus();}))return;
 if(choose(t,"data-u",a=>{simulated={...simulated,unit:a};state.tools.scenario=simulated;save();render();repaintFocus(t);}))return;
 if(choose(t,"data-a",a=>{simulated={...simulated,amount:a};state.tools.scenario=simulated;save();render();repaintFocus(t);}))return;
 switch(t.id){
  case "kl-coach":void handoffCoach();break;
  case "kv-run":runVisual();break;
  case "kl-visual":switchView("visual");break;
  case "kl-check":{
   const d=D[active][3][variant];if(selected<0||!confidence||!evidence.size){byId("kl-live").textContent="Markiere deine Belege, wähle eine Entscheidung und gib deine Sicherheit an.";return;}
   const answer=selected===d[4],proof=evidence.size===d[5].length&&d[5].every(n=>evidence.has(n));
   result={answer,proof,ok:answer&&proof};state.history[active].push({v:variant,t:Date.now(),ok:result.ok,c:confidence,help:hint>0});
   state.history[active]=state.history[active].slice(-90);save();render();byId("kl-feedback").focus();break;}
  case "kl-hint":hint++;render();(body.querySelector("#kl-hint")??body.querySelector("#kl-check")).focus();break;
  case "kl-next":{const n=route();if(n)goto(n.i,n.v,n.why);break;}
  case "kl-due":{const i=D.findIndex((_,j)=>progress(j).due);if(i>=0)goto(i,reviewVariant(i),"Wiederholung: Teste dieselbe Regel in einer anderen Akte.");break;}
  case "kl-bench":switchView("bench");break;
  case "kl-memo":switchView("memo");break;
  case "kl-resume":switchView("case");break;
  case "kl-undo":sequence.pop();state.tools.sequence=sequence.slice();save();render();repaintFocus(t);break;
  case "kl-flow-check":byId("kl-flow-status").textContent=sequence.join(",")==="0,1,2,3"?"Passt. Wiederholte Events werden abgefangen; unklare Fälle kommen nicht ungeprüft ins ERP.":"Noch nicht. Prüfe Duplikate vor der Verarbeitung und Pflichtdaten vor der Freigabe.";break;
  case "kl-memo-export":download("KI-Kompass_Entscheidungsvorlage.txt","KI-Kompass · Entscheidungsvorlage\n\n"+memoLabels.map((x,i)=>x+"\n"+(state.memo[i]||"[offen]")).join("\n\n"),"text/plain;charset=utf-8");break;
 }
});
body.addEventListener("input",ev=>{const i=ev.target.dataset.m;if(i!==undefined&&memoLabels[i]){state.memo[i]=ev.target.value;save();}});
nav.addEventListener("click",ev=>{const t=ev.target.closest("button");if(!t)return;if(t.dataset.view){switchView(t.dataset.view);return;}const i=+t.dataset.mission;if(!D[i])return;const h=state.history[i];goto(i,h.length?reviewVariant(i):0,h.length?"Selbst gewählter Transferfall.":"");});
byId("kl-export").onclick=()=>download("KI-Kompass_Praxislabor_Fortschritt.json",JSON.stringify(state,null,2),"application/json");
const file=byId("kl-file");
byId("kl-import").onclick=()=>file.click();
file.onchange=async()=>{const f=file.files?.[0];file.value="";if(!f)return;try{if(f.size>1000000)throw Error("Sicherung ist zu groß.");const fresh=normalize(JSON.parse(await f.text()));if((state.history.some(a=>a.length)||state.memo.some(Boolean))&&!confirm("Den aktuellen Laborstand durch diese Sicherung ersetzen?"))return;state=fresh;active=state.active;variant=state.variant;sequence=state.tools.sequence.slice();simulated=state.tools.scenario.unit?state.tools.scenario:{unit:"unit",amount:"4"};goto(active,variant,"Laborstand importiert.");storageMsg.textContent=storageWorks?"Laborstand importiert.":"Importiert, aber der Browser kann den Stand nicht dauerhaft speichern.";}catch(err){storageMsg.textContent="Import nicht möglich: "+err.message;}};
const visualLabs=[
 {name:"RAG · Quellen prüfen",intro:"Ein interner Assistent soll eine Frage zur Reisekostenfreigabe beantworten. Wähle eine Quelle. Sage voraus, ob sie für den Fall reicht, bevor du den Ablauf startest.",factors:["Richtlinie 2026 · gültig für Dienstreisen","Richtlinie 2024 · ersetzt","Richtlinie 2026 · nur für Pendelwege"],answers:["Antwort mit Quelle geben","An Fachperson weitergeben"],stages:["Frage","Quelle finden","Stand & Geltung prüfen","Antwort oder Rückfrage"],
 compute(i){return i===0?{id:0,headline:"Antwort mit Quelle",metrics:[["Freigegebene Quelle","Die Dienstreise-Richtlinie passt"],["Nachvollziehbarkeit","Titel, Stand und Abschnitt nennen"]],why:"Die Quelle ist aktuell und deckt die Art der Reise ab. Das Modell formuliert die Antwort; die Richtlinie liefert den Beleg."}: {id:1,headline:"Stopp: keine passende Quelle",metrics:[["Quelle","Gefunden"],["Wirksamkeit","Nicht ausreichend"]],why:i===1?"Die alte Fassung mag plausibel klingen, ist aber ersetzt. Die richtige Reaktion ist eine Rückfrage, keine alte Antwort.":"Die Revision stimmt, aber die Regel gilt nur für Pendelwege. Eine aktuelle Quelle kann trotzdem für den falschen Fall gelten."};}},
 {name:"API · Wiederholung abfangen",intro:"Dein Einkaufssystem nimmt eine Bestellung an, aber die Bestätigung geht verloren. Die Anfrage wird erneut gesendet. Wähle, wie der Ablauf Wiederholungen behandelt.",factors:["Keine feste Vorgangs-ID","Dieselbe Vorgangs-ID + Duplikatprüfung","Beim Wiederholen eine neue ID erzeugen"],answers:["Genau eine Bestellung","Zwei Bestellungen"],stages:["Anfrage","Bestellung anlegen","Bestätigung geht verloren","Wiederholung"],
 compute(i){return i===1?{id:0,headline:"Eine Bestellung",metrics:[["Anfragen","2"],["Bestellungen","1"]],why:"Der zweite Versuch trägt dieselbe Vorgangs-ID. Das System erkennt den bereits erledigten Vorgang und bucht ihn nicht erneut."}:{id:1,headline:"Doppelte Bestellung",metrics:[["Anfragen","2"],["Bestellungen","2"]],why:i===0?"Ohne stabile Kennung kann der Empfänger die Wiederholung nicht zuverlässig als denselben Vorgang erkennen.":"Eine neue ID macht aus der Wiederholung für den Empfänger einen neuen Vorgang. Eine Erfolgsbestätigung allein verhindert das nicht."};}},
 {name:"Pilot · Tempo gegen Fehler abwägen",intro:"Eine Personalabteilung testet die Vorsortierung interner Anfragen im Prüfmodus. Die Baseline über 20 Fälle sind 12 Minuten pro Fall im Median. Ziel: mindestens 30 % schneller und kein übersehener kritischer Fehler im Test.",factors:["6 Minuten · 1 kritischer Fehler übersehen","9 Minuten · kein kritischer Fehler","8 Minuten · kein kritischer Fehler"],answers:["Erfüllt die festgelegten Testziele","Nicht freigeben, nachbessern"],stages:["Baseline","Testdaten","Nutzen & Fehler messen","Go / No-Go"],
 compute(i){const minutes=[6,9,8][i],percent=Math.round((12-minutes)/12*100),miss=i===0?1:0,passed=minutes<=8.4&&!miss;return {id:Number(!passed),headline:passed?"Testziele erreicht":miss?"Stopp: kritischer Fehler":"Nachbessern: Zeit-Ziel verfehlt",metrics:[["Median vorher","12 min",100],["Median im Test",minutes+" min",minutes/12*100],["Zeitersparnis",percent+" %",percent],["Übersehene kritische Fehler",String(miss)]],why:passed?"8 statt 12 Minuten sind rund 33 % weniger. Beide Testziele sind erreicht. 20 Fälle sind aber keine Garantie für andere Dokumente oder künftige Fälle.":miss?"50 % Zeitersparnis wiegen einen kritischen Fehler nicht auf. Die vereinbarte Stopp-Regel gilt.":"9 statt 12 Minuten sind 25 % weniger. Die Qualität passt in diesem Test, aber das Ziel von mindestens 30 % wird verfehlt."};}}
];
let visualIndex=0,visualInput=-1,visualPrediction=-1,visualOutcome=null,visualStep=0,visualTimer=null;
function resetVisual(n=visualIndex){clearTimeout(visualTimer);visualIndex=n;visualInput=-1;visualPrediction=-1;visualOutcome=null;visualStep=0;}
function paintVisualFollow(searched){
 render();
 body.querySelector(searched)?.focus({preventScroll:true});
}
function renderVisual(){
 const x=visualLabs[visualIndex], y=visualOutcome;
 body.innerHTML='<div class="kl-number">VISUELLE LERNSTATIONEN · SIMULATION</div><h2>Vorhersagen. Ausprobieren. Verstehen.</h2><p>Wechsle die Ausgangslage und prüfe, ob deine Regel auch im nächsten Fall trägt.</p>'+
 '<div class="kl-inline" role="group" aria-label="Lernstationen">'+visualLabs.map((s,i)=>'<button type="button" class="kl-btn" data-vtab="'+i+'" aria-pressed="'+(i===visualIndex)+'">'+escape(s.name)+'</button>').join("")+'</div>'+
 '<h3 class="kv-title">'+escape(x.name)+'</h3><p>'+escape(x.intro)+'</p>'+
 '<div class="kv-rail" aria-label="Simulierter Ablauf">'+x.stages.map((s,i)=>'<div class="kv-stage '+(visualStep>i?"kv-done":"")+' '+(visualStep===i+1?"kv-active":"")+'"><span>'+(i+1)+'</span>'+escape(s)+'</div>').join("")+'</div>'+
 '<p class="kl-question" id="kv-factor-title">1. Ausgangslage wählen</p><div class="kl-options" role="group" aria-labelledby="kv-factor-title">'+x.factors.map((s,i)=>'<button type="button" class="kl-btn" data-vfactor="'+i+'" aria-pressed="'+(i===visualInput)+'">'+escape(s)+'</button>').join("")+'</div>'+
 '<p class="kl-question" id="kv-predict-title">2. Was erwartest du?</p><div class="kl-inline" role="group" aria-labelledby="kv-predict-title">'+x.answers.map((s,i)=>'<button type="button" class="kl-btn" data-vanswer="'+i+'" aria-pressed="'+(i===visualPrediction)+'">'+escape(s)+'</button>').join("")+'</div>'+
 '<div class="kl-inline" style="margin-top:12px">'+b("Ablauf starten","kv-run","kl-btn kl-primary")+b("Zur Fallakte","kl-resume")+'</div><p class="kl-status" id="kv-status" role="status">'+(visualStep>0&&!y?"Simulation läuft …":"")+'</p>'+
 (y?'<div class="kl-note '+(visualPrediction===y.id?"":"kl-error")+'" role="status" id="kv-result" tabindex="-1"><h3>'+escape(y.headline)+'</h3><p><strong>'+ (visualPrediction===y.id?"Deine Vorhersage passt.":"Deine Vorhersage weicht ab.") +'</strong> '+escape(y.why)+'</p><div class="kv-metrics">'+y.metrics.map(([label,value,pct])=>'<div class="kv-metric"><small>'+escape(label)+'</small><strong>'+escape(value)+'</strong>'+(typeof pct==="number"?'<div class="kv-meter" aria-hidden="true"><i style="width:'+pct+'%"></i></div>':"")+'</div>').join("")+'</div><p style="margin-top:10px">Teste eine andere Ausgangslage: Wann ändert sich die Entscheidung?</p></div>':"")+coachControls();
}
function runVisual(){
 if(visualInput<0||visualPrediction<0){byId("kv-status").textContent="Wähle zuerst Ausgangslage und Vorhersage.";return;}
 clearTimeout(visualTimer);visualOutcome=null;
 const x=visualLabs[visualIndex], outcome=x.compute(visualInput);
 const complete=()=>{visualOutcome=outcome;visualStep=4;render();body.querySelector("#kv-result")?.focus({preventScroll:true});};
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){complete();return;}
 visualStep=1;paintVisualFollow("#kv-run");
 const tick=()=>{if(view!=="visual")return;if(visualStep===4){complete();return;}visualStep++;paintVisualFollow("#kv-run");visualTimer=setTimeout(tick,280);};
 visualTimer=setTimeout(tick,280);
}
function visualChoose(attr,value){
 clearTimeout(visualTimer);
 if(attr==="data-vtab")resetVisual(value);
 else{visualOutcome=null;visualStep=0;if(attr==="data-vfactor")visualInput=value;else visualPrediction=value;}
 paintVisualFollow("["+attr+'="'+value+'"]');
}

byId("kl-visual-hero").onclick=()=>switchView("visual");
if(!storageWorks)storageMsg.textContent="Falls dein Browser nicht speichert, nutze „Labor sichern“.";
render();
return ()=>{ clearTimeout(visualTimer); host.replaceChildren(); };
}
