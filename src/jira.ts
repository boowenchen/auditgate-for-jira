import api, { route, type Route } from '@forge/api';
import type { Issue, Project } from './controls';

export class JiraError extends Error {
  constructor(
    public readonly status: number,
    detail: string,
  ) {
    super(`Jira ${status} — ${detail}`);
  }
}

export async function jira<T>(path: Route, method = 'GET', body?: unknown): Promise<T> {
  const response = await api.asUser().requestJira(path, {
    method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    const reason =
      problem?.errorMessages?.[0] ?? Object.values(problem?.errors ?? {})[0] ?? response.statusText;
    throw new JiraError(response.status, String(reason).slice(0, 250));
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function key(input: unknown, kind: 'project' | 'issue') {
  const value = typeof input === 'string' ? input.trim().toUpperCase() : '';
  const format = kind === 'project' ? /^[A-Z][A-Z0-9_]*$/ : /^[A-Z][A-Z0-9_]*-[1-9]\d*$/;
  if (!format.test(value)) throw new Error(`Invalid Jira ${kind} key.`);
  return value;
}

const fields = ['project', 'summary', 'description', 'labels', 'attachment'];
export function getIssue(issueKey: unknown) {
  return jira<Issue>(route`/rest/api/3/issue/${key(issueKey, 'issue')}?fields=${fields.join(',')}`);
}

export function getProject(projectKey: unknown) {
  return jira<Project>(route`/rest/api/3/project/${key(projectKey, 'project')}`);
}

export async function requireEditor(id: string) {
  const access = await jira<{ permissions: { EDIT_ISSUES: { havePermission: boolean } } }>(
    route`/rest/api/3/mypermissions?issueId=${id}&permissions=EDIT_ISSUES`,
  );
  if (!access.permissions.EDIT_ISSUES?.havePermission)
    throw new Error('Edit Issues permission is required to sign or attest.');
}

export async function requireProjectAdmin(projectId: string) {
  const access = await jira<{ permissions: { ADMINISTER_PROJECTS?: { havePermission: boolean } } }>(
    route`/rest/api/3/mypermissions?projectId=${projectId}&permissions=ADMINISTER_PROJECTS`,
  );
  if (!access.permissions.ADMINISTER_PROJECTS?.havePermission)
    throw new Error('Administer Projects permission is required to update project policy.');
}

export function updateIssue(
  issueKey: unknown,
  payload: { fields?: Record<string, unknown>; update?: Record<string, unknown> },
) {
  return jira<void>(route`/rest/api/3/issue/${key(issueKey, 'issue')}`, 'PUT', payload);
}

const scanLimit = 50;
type Page = { issues: Issue[]; nextPageToken?: string; isLast?: boolean };

export async function projectIssues(project: Project, reconcile: string[] = []) {
  // One page per invocation. The evidence and revision checks need all five fields.
  const page = await jira<Page>(route`/rest/api/3/search/jql`, 'POST', {
    jql: `project = ${project.id} ORDER BY updated DESC`,
    maxResults: scanLimit,
    fields,
    ...(reconcile.length ? { reconcileIssues: reconcile.map(Number) } : {}),
  });
  const issues = page.issues.slice(0, scanLimit);
  return {
    issues,
    truncated: Boolean(page.nextPageToken) || page.isLast === false || page.issues.length > scanLimit,
    scannedCount: issues.length,
  };
}
