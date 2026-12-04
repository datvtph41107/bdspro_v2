import { api } from '../core/http/api.js';
import { decodeWorkspaceList, decodeWorkspace, decodeCreatedWorkspace, decodeWorkspaceAccess, decodeWorkspaceChange, decodeInvitationResponse } from './contracts/workspace.contract.js';


export const workspaceService = {
  workspaces: (sessionId,options) => api.session(sessionId).get('/me/workspaces',options).then(decodeWorkspaceList),
  createWorkspace: (body,sessionId) => api.session(sessionId).post('/me/workspaces', body).then(decodeCreatedWorkspace),
  workspace: (id,sessionId,options) => api.session(sessionId).get('/me/workspaces/'+encodeURIComponent(id),options).then(data => decodeWorkspace(data, id)),
  enterWorkspace: (id,sessionId) => api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id)+'/access').then(decodeWorkspaceAccess),
  changeWorkspace: (id,body,sessionId) => {
    const { action } = body;
    return api.session(sessionId).post('/me/workspaces/'+encodeURIComponent(id), body)
      .then(data => decodeWorkspaceChange(data, action));
  },
  respondInvitation: (id,body,sessionId) => {
    const { action } = body;
    return api.session(sessionId).post('/me/workspace-invitations/'+encodeURIComponent(id), body)
      .then(data => decodeInvitationResponse(data, action));
  },
};
