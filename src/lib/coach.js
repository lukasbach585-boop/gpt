const KEY = 'ki-kompass-coach-target-v1';
const DEFAULT_CHAT = 'https://chatgpt.com/';
const DOT_ID = /^[a-f0-9]{64}~[a-f0-9]{32}$/;
let current = '';
export function dotChatUrl(id) {
  return typeof id === 'string' && DOT_ID.test(id)
    ? 'https://chatgpt.com/dots?id=' + encodeURIComponent(id) : '';
}

export function configureCoachFromHash(location = window.location, storage, history = window.history) {
  const match = /^#praxislabor\?(.+)$/.exec(location.hash);
  if (!match) return;
  const candidate = new URLSearchParams(match[1]).get('coach');
  if (dotChatUrl(candidate)) {
    current = candidate;
    try { (storage ?? window.localStorage).setItem(KEY, candidate); } catch { /* still available until this tab closes */ }
  }
  history.replaceState(history.state, '', location.pathname + location.search + '#praxislabor');
}

export function coachTarget(storage) {
  if (dotChatUrl(current)) return dotChatUrl(current);
  try { return dotChatUrl((storage ?? window.localStorage).getItem(KEY)) || DEFAULT_CHAT; }
  catch { return DEFAULT_CHAT; }
}

export function buildCoachMessage({ title, task, facts = [], decision, confidence, outcome }) {
  const lines = [
    'KI-Kompass · Lerncoach',
    'Übe diesen Fall mit mir. Stelle mir zuerst genau eine kurze Rückfrage, die prüft, warum ich so entscheiden würde. Verrate die Lösung noch nicht. Gib mir erst nach meiner Antwort Feedback und dann einen ähnlichen Fall aus einem anderen Arbeitsbereich.',
    'Fall: ' + title,
    'Aufgabe: ' + task
  ];
  if (facts.length) lines.push('Akte: ' + facts.map(([key, value]) => key + ': ' + value).join(' · '));
  if (decision) lines.push('Meine Entscheidung: ' + decision);
  if (confidence) lines.push('Meine Sicherheit: ' + confidence);
  if (outcome) lines.push('Rückmeldung der App: ' + outcome);
  return lines.join('\n\n');
}

export async function transferCoach(text, deps = {}) {
  const target = deps.target ?? coachTarget();
  try {
    await (deps.clipboard ?? navigator.clipboard).writeText(text);
  } catch {
    return { ok: false, target };
  }
  (deps.navigate ?? (url => window.location.assign(url)))(target);
  return { ok: true, target };
}
