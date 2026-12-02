// A tab-local UI preference, scoped to a verified account session.
// Never grants access. Every team operation still goes through the server.
const key=sessionId=>'bdspro.team.selection.'+sessionId;
export function readTeamSelection(sessionId){
  try{return sessionStorage.getItem(key(sessionId))||null}catch{return null}
}
export function writeTeamSelection(sessionId,teamId){
  try{if(teamId)sessionStorage.setItem(key(sessionId),teamId);else sessionStorage.removeItem(key(sessionId))}catch{}
}
