import { request } from '../core/http/request.js';


export const workspaceService = {
  workspaces: sessionId => request('/api/v1/me/workspaces', { sessionId }),
  createWorkspace: (body,sessionId) => request('/api/v1/me/workspaces',{method:'POST',body,sessionId}),
  workspace: (id,sessionId) => request('/api/v1/me/workspaces/'+encodeURIComponent(id),{sessionId}),
  enterWorkspace: (id,sessionId) => request('/api/v1/me/workspaces/'+encodeURIComponent(id)+'/access',{method:'POST',sessionId}),
  changeWorkspace: (id,body,sessionId) => request('/api/v1/me/workspaces/'+encodeURIComponent(id),{method:'POST',body,sessionId}),
  respondInvitation: (id,body,sessionId) => request('/api/v1/me/workspace-invitations/'+encodeURIComponent(id),{method:'POST',body,sessionId}),
};
