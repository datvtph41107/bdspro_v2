import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeWorkspace, decodeWorkspaceList } from '../../src/schemas/workspace.schema.ts';

const workspace = { id: '1', name: 'Workspace', kind: 'personal', tagline: '', logoColor: 'pink', ownerID: '2' };
const member = { userID: '2', username: '', displayName: 'Owner', role: 'owner' };
const expiresAt = '2026-12-03T00:00:00Z';
const detail = { workspace, role: 'owner', members: [member], invitations: [] };

test('personal workspace detail matches the Go and SQL response', () => {
  assert.deepEqual(decodeWorkspace(detail), detail);
  assert.throws(() => decodeWorkspace({ ...detail, members: null }), /unexpected_response/);
  assert.throws(() => decodeWorkspace({ ...detail, members: [{ ...member, userID: 2 }] }), /unexpected_response/);
  assert.throws(() => decodeWorkspace({ ...detail, invitations: undefined }), /unexpected_response/);
});
test('team detail requires the access deadline and complete invitation records', () => {
  const team = { ...detail, workspace: { ...workspace, kind: 'team' }, teamAccessExpiresAt: expiresAt };
  assert.deepEqual(decodeWorkspace(team), team);
  assert.throws(() => decodeWorkspace({ ...team, teamAccessExpiresAt: undefined }), /unexpected_response/);
  const invite = { id: '4', username: '', displayName: 'Member', role: 'viewer', expiresAt };
  assert.deepEqual(decodeWorkspace({ ...team, invitations: [invite] }).invitations[0], invite);
  assert.throws(() => decodeWorkspace({ ...team, invitations: [{ ...invite, role: 'owner' }] }), /unexpected_response/);
});
test('workspace list checks the records consumed by list views', () => {
  const { ownerID, ...summary } = workspace;
  const list = { workspaces: [{ ...summary, role: 'owner' }], invitations: [{ id: '4', workspaceID: '1', name: 'Team', role: 'viewer', expiresAt }] };
  assert.deepEqual(decodeWorkspaceList(list), list);
  assert.throws(() => decodeWorkspaceList({ ...list, workspaces: [{}] }), /unexpected_response/);
  assert.throws(() => decodeWorkspaceList({ ...list, invitations: [{ ...list.invitations[0], expiresAt: 'bad' }] }), /unexpected_response/);
});
