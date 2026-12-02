import { api } from '../core/http/api.js';
import { decodeWorkspaceList, decodeWorkspace } from './contracts/workspace.contract.js';


export const workspaceService = {
  workspaces: sessionId => api.session(sessionId).get('/me/workspaces').then(decodeWorkspaceList),
  createWorkspace: (body,sessionId) => api.session(sessionId).post('/me/workspaces', body),
  workspace: (id,sessionId) => api.session(sessionId).get('/me/workspaces/'+encodeURIComponent(id)).then(decodeWorkspace),
  enterWorkspace: (id,sessionId) => api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id)+'/access'),
  changeWorkspace: (id,body,sessionId) => api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id), body),
  respondInvitation: (id,body,sessionId) => api.session(sessionId).post('/me/workspace-invitations/'+encodeURIComponent(id), body),
};
