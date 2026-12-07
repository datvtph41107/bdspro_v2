// A tab-local UI preference, scoped to a verified account session.
// Never grants access. Every team operation still goes through the server.
const key = (sessionId: string) => 'bdspro.team.selection.'+sessionId;
export function readTeamSelection(sessionId: string): string | null{
  try{return sessionStorage.getItem(key(sessionId))||null}catch{return null}
}
export function writeTeamSelection(sessionId: string, teamId: string | null){
  try{
    const name=key(sessionId);
    if(sessionStorage.getItem(name)===teamId)return;
    if(teamId)sessionStorage.setItem(name,teamId);else sessionStorage.removeItem(name);
  }catch{}
}
