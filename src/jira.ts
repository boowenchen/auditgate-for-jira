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
  const response = await api
    .asUser()
    .requestJira(path, {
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

type Page = { issues: Issue[]; nextPageToken?: string; isLast?: boolean };
export async function projectIssues(project: Project, reconcile: string[] = []) {
  const issues: Issue[] = [];
  let nextPageToken: string | undefined;
  const tokens = new Set<string>();
  do {
    const page: Page = await jira<Page>(route`/rest/api/3/search/jql`, 'POST', {
      jql: `project = ${project.id} ORDER BY key ASC`,
      maxResults: 100,
      fields,
      nextPageToken,
      ...(reconcile.length ? { reconcileIssues: reconcile.map(Number) } : {}),
    });
    issues.push(...page.issues);
    nextPageToken = page.nextPageToken;
    if ((!nextPageToken && page.isLast === false) || (nextPageToken && tokens.has(nextPageToken)))
      throw new Error('Jira returned an incomplete search. Retry to calculate the score.');
    if (nextPageToken) tokens.add(nextPageToken);
  } while (nextPageToken);
  return issues;
}
