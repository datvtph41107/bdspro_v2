// A tab-local UI preference, scoped to a verified account session.
// Never grants access. Every team operation still goes through the server.
const key = (sessionId: string) => 'bdspro.team.selection.'+sessionId;
export function readTeamSelection(sessionId: string): string | null{
  try{return sessionStorage.getItem(key(sessionId))||null}catch{return null}
}
export function writeTeamSelection(sessionId: string, teamId: string | null){
  try{if(teamId)sessionStorage.setItem(key(sessionId),teamId);else sessionStorage.removeItem(key(sessionId))}catch{}
}
