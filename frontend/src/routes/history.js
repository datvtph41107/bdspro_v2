import { pagePaths, protectedPages } from './pages.js';
export { protectedPages };
export const validTeamId = id => typeof id==='string' && /^[1-9][0-9]{0,18}$/.test(id);
// Public IDs are navigation parameters, never credentials or proof state.
export function readRoute(pathname=location.pathname) {
  if(pathname==='/account/data')return {page:'account',teamId:null};
  if(pathname==='/account/sign-in-methods')return {page:'authorized-apps',teamId:null};
  for(const [page,path] of Object.entries(pagePaths)){
    if(!path.includes(':teamId')&&path===pathname)return {page,teamId:null};
    if(path.includes(':teamId')){
      const [prefix,suffix]=path.split(':teamId');
      if(pathname.startsWith(prefix)&&pathname.endsWith(suffix)){
        const teamId=pathname.slice(prefix.length,pathname.length-suffix.length);
        if(validTeamId(teamId))return {page,teamId};
      }
    }
  }
  return {page:null,teamId:null};
}
export function readPage(){return readRoute().page}
export function pagePath(page,teamId=null){
  const path=pagePaths[page]||'/';
  if(!path.includes(':teamId'))return path;
  return validTeamId(teamId)?path.replace(':teamId',teamId):pagePaths.workspaces;
}
export function writePage(page,replace=false,teamId=null){
  const path=pagePath(page,teamId);
  if(location.pathname===path&&!location.search&&!location.hash)return;
  history[replace?'replaceState':'pushState'](null,'',path);
}
