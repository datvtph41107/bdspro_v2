import { api } from '../core/http/api.js';
import { decodeWorkspaceList, decodeWorkspace, decodeCreatedWorkspace } from './contracts/workspace.contract.js';


export const workspaceService = {
  workspaces: (sessionId,options) => api.session(sessionId).get('/me/workspaces',options).then(decodeWorkspaceList),
  createWorkspace: (body,sessionId) => api.session(sessionId).post('/me/workspaces', body).then(decodeCreatedWorkspace),
  workspace: (id,sessionId,options) => api.session(sessionId).get('/me/workspaces/'+encodeURIComponent(id),options).then(decodeWorkspace),
  enterWorkspace: (id,sessionId) => api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id)+'/access'),
  changeWorkspace: (id,body,sessionId) => api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id), body),
  respondInvitation: (id,body,sessionId) => api.session(sessionId).post('/me/workspace-invitations/'+encodeURIComponent(id), body),
};
