import { useRef,useState,useEffect } from 'react';
import { readRoute,writePage } from './history.js';
import { pagePaths } from './pages.js';
import { validTeamId } from './history.js';
export function usePage(initialPage,prepare){
  const [route,setState]=useState(()=>({page:initialPage,teamId:pagePaths[initialPage]?.includes(':teamId')?readRoute().teamId:null}));
  const pageRef=useRef(route.page),teamIdRef=useRef(route.teamId),onBack=useRef(null);
  function setPage(next,replace=false,teamId=null){
    const needsTeam=pagePaths[next]?.includes(':teamId');
    if(needsTeam&&!validTeamId(teamId)){next='workspaces';teamId=null}
    if(!needsTeam)teamId=null;
    const changed=next!==pageRef.current||teamId!==teamIdRef.current;
    if(changed){
      prepare(next);
      pageRef.current=next;teamIdRef.current=teamId;
      setState({page:next,teamId});
    }
    writePage(next,replace,teamId);
  }
  useEffect(()=>{
    if(pageRef.current!=='loading')writePage(pageRef.current,true,teamIdRef.current);
    function pop(){const next=readRoute();onBack.current?.(next.page,next.teamId)}
    window.addEventListener('popstate',pop);
    return()=>window.removeEventListener('popstate',pop);
  },[]);
  return {...route,pageRef,teamIdRef,setPage,onBack};
}
