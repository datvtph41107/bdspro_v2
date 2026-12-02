import { api } from '../core/http/api.js';


export const workspaceService = {
  workspaces: sessionId => api.session(sessionId).get('/me/workspaces'),
  createWorkspace: (body,sessionId) => api.session(sessionId).post('/me/workspaces', body),
  workspace: (id,sessionId) => api.session(sessionId).get('/me/workspaces/'+encodeURIComponent(id)),
  enterWorkspace: (id,sessionId) => api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id)+'/access'),
  changeWorkspace: (id,body,sessionId) => api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id), body),
  respondInvitation: (id,body,sessionId) => api.session(sessionId).post('/me/workspace-invitations/'+encodeURIComponent(id), body),
};
