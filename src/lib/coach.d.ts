export type CoachCase = { title: string; task: string; facts?: ReadonlyArray<readonly [string,string]>; decision?: string; confidence?: string; outcome?: string };
export function dotChatUrl(id: unknown): string;
export function configureCoachFromHash(location?: Pick<Location, 'hash' | 'pathname' | 'search'>, storage?: Pick<Storage, 'setItem'>, history?: Pick<History,'replaceState'|'state'>): void;
export function coachTarget(storage?: Pick<Storage,'getItem'>): string;
export function buildCoachMessage(data: CoachCase): string;
export function transferCoach(text: string, deps?: { target?: string; clipboard?: { writeText(text:string):Promise<void> }; navigate?: (target:string)=>void }): Promise<{ok:boolean;target:string}>;
