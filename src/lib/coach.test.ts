import { describe, it, expect, vi } from 'vitest';
import { buildCoachMessage, configureCoachFromHash, dotChatUrl, transferCoach } from './coach.js';
const synthetic = 'a'.repeat(64) + '~' + 'b'.repeat(32);
describe('KI-Kompass Coach handoff', () => {
  it('only accepts a Dot identifier and fixed https origin', () => {
    expect(new URL(dotChatUrl(synthetic)).searchParams.get('id')).toBe(synthetic);
    expect(dotChatUrl('https://example.com/')).toBe('');
    expect(dotChatUrl(synthetic + '&redirect=evil')).toBe('');
  });
  it('stores the private setup locally and removes the identifier from the location bar', () => {
    const setItem=vi.fn(), replaceState=vi.fn();
    configureCoachFromHash({hash:'#praxislabor?coach='+encodeURIComponent(synthetic),pathname:'/gpt/',search:''},{setItem},{replaceState,state:null});
    expect(setItem).toHaveBeenCalledWith('ki-kompass-coach-target-v1', synthetic);
    expect(replaceState).toHaveBeenCalledWith(null,'','/gpt/#praxislabor');
  });
  it('copies just the current exercise and opens the chat without app state in URL', async () => {
    const writeText=vi.fn().mockResolvedValue(undefined),navigate=vi.fn();
    const text=buildCoachMessage({title:'Bestellung 041',task:'Was prüfst du?',facts:[['Menge','8 Stück']],decision:'Abweichung stoppen'});
    const target=dotChatUrl(synthetic);
    await expect(transferCoach(text,{target,clipboard:{writeText},navigate})).resolves.toEqual({ok:true,target});
    expect(text).toContain('Meine Entscheidung: Abweichung stoppen');
    expect(text).toContain('Verrate die Lösung noch nicht');
    expect(writeText).toHaveBeenCalledWith(text);
    expect(navigate).toHaveBeenCalledWith(target);
    expect(navigate.mock.calls[0][0]).not.toContain('Bestellung');
  });
  it('does not navigate on clipboard denial, so the learner can copy manually', async () => {
    const clipboard={writeText:vi.fn().mockRejectedValue(new Error('blocked'))}, navigate=vi.fn();
    const target=dotChatUrl(synthetic);
    await expect(transferCoach('Fall',{target,clipboard,navigate})).resolves.toEqual({ok:false,target});
    expect(navigate).not.toHaveBeenCalled();
  });
});
