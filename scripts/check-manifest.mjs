import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { validate } from '@forge/manifest';
import schema from '@forge/manifest/schema.json' with { type: 'json' };
import { parse } from 'yaml';

const read = (file) => readFileSync(file, 'utf8');
const manifest = parse(read('manifest.yml'));
// CLI 16.1.0 predates app.rovo. Validate this one property separately per
// https://developer.atlassian.com/platform/forge/manifest-reference/#rovo
const rovo = manifest.app.rovo;
assert.deepEqual(Object.keys(rovo).sort(), ['description', 'keywords', 'tag']);
const nonempty = (x) => typeof x === 'string' && x.trim().length > 0;
assert(nonempty(rovo.tag) && rovo.tag.length <= 8);
assert(nonempty(rovo.description) && rovo.description.length <= 100);
assert(
  Array.isArray(rovo.keywords) &&
    rovo.keywords.length &&
    rovo.keywords.every(nonempty) &&
    rovo.keywords.join('').length <= 50,
);
const validation = await validate();
const problems = validation.errors ?? [];
for (const problem of problems) {
  const legacyMetadataError =
    !schema.definitions.AppSchema.properties.rovo &&
    problem.reference === 'valid-document-required' &&
    problem.message === "app should NOT have additional property 'rovo'";
  if (!legacyMetadataError) throw new Error(problem.message);
  console.log('CLI schema predates app.rovo. Checked this property separately.');
}
assert(validation.success || problems.length > 0);
const m = manifest.modules;
const tools = [
  'audit_check_issue',
  'audit_list_gaps',
  'audit_record_attestation',
  'audit_verify_chain',
  'audit_generate_packet',
].sort();
const keys = (rows) => rows.map((r) => r.key).sort();
assert.deepEqual(keys(m.action), tools);
assert.deepEqual(m['rovo:mcp'][0].tools.sort(), tools);
assert.deepEqual(m['rovo:agent'][0].actions.sort(), tools);
assert.deepEqual(m['rovo:agent'][0].skills.sort(), keys(m['rovo:skill']));
for (const s of m['rovo:skill']) {
  assert.deepEqual(s.dependencies.tools.sort(), tools);
  const { name, description } = parse(read(s.source.dir + '/SKILL.md').split('---')[1]);
  assert(name.length <= 55 && name === s.source.dir.split('/').pop() && nonempty(description));
}
assert.deepEqual(manifest.permissions.scopes.sort(), [
  'read:jira-work',
  'storage:app',
  'write:jira-work',
]);
assert.deepEqual(Object.keys(m).sort(), [
  'action',
  'function',
  'jira:issuePanel',
  'jira:projectPage',
  'rovo:agent',
  'rovo:mcp',
  'rovo:skill',
]);
for (const resource of manifest.resources) assert(existsSync(resource.path));
for (const a of m.action)
  assert.equal(m.function.find((f) => f.key === a.function)?.handler, 'index.' + a.key);
console.log(
  'PASS Forge schema + separate app.rovo limits, Jira-only scopes, UI resources and 5 shared tools',
);
