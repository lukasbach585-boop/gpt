import { describe, expect, it } from 'vitest';
import { guided, drills, stageFor, plannedDate, todayIndex, validatePack } from './interview';
describe('interview sprint',()=>{
  it('covers the 29 daily reminders and all four perspectives',()=>{
    expect(plannedDate(0).toISOString().slice(0,10)).toBe('2026-12-16');
    expect(plannedDate(28).toISOString().slice(0,10)).toBe('2027-01-13');
    expect(drills.length).toBe(29);
    expect(guided.length).toBe(drills.length);
    expect(new Set(guided).size).toBe(drills.length);
    expect(new Set(drills.map(x=>x.role)).size).toBe(4);
    expect([0,7,14,21,28].map(stageFor)).toEqual([0,1,2,3,3]);
  });
  it('switches days at Berlin midnight and clamps to the plan',()=>{
    expect(todayIndex(new Date('2026-12-16T22:59:59Z'))).toBe(0);
    expect(todayIndex(new Date('2026-12-16T23:00:00Z'))).toBe(1);
    expect(todayIndex(new Date('2027-02-01'))).toBe(28);
  });
  it('rejects malformed or out-of-range private data',()=>{
    const pack={version:1,title:'Example',brief:'Private practice',mapping:[],evidence:[],overrides:{'0':{model:'An answer'}}};
    expect(validatePack(pack)).toEqual(pack);
    expect(()=>validatePack(null)).toThrow();
    expect(()=>validatePack({...pack,overrides:{'29':{model:'invalid'}}})).toThrow();
    expect(()=>validatePack({...pack,overrides:{'1':'invalid'}})).toThrow();
  });
});
