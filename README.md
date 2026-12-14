# AuditGate for Jira

A Jira-only Forge app for reviewing payment changes and incidents before release. The **AuditGate Compliance** issue panel, **AuditGate Control Room** project page, Rovo agent and MCP tools use the same control engine and project ledger.

[Demo video (1080p)](https://youtu.be/6IS799EfRSM) · [Devpost](https://devpost.com/software/auditgate-for-jira) · [Judge walkthrough](JUDGES.md) · [External MCP skill](SKILL.md) · [Packaged Rovo skill](skills/auditgate/SKILL.md)

## Local checks

Use Node 24 and run `npm ci`, `npm test` and `npm run build`. Vitest exercises the rules, packets, chain, Jira actions and UI resolvers with in-memory substitutes for Jira and Forge KVS. The build runs strict TypeScript and the Forge manifest validator. It checks the [Rovo metadata limits](https://developer.atlassian.com/platform/forge/manifest-reference/#rovo) separately where CLI 16.1.0 lacks that property. See JUDGES.md for the deployment caveat.

## Review a real issue

1. Set one Jira label from `risk-low`, `risk-medium` or `risk-high`. A conflicting high-risk label keeps the issue in the high-risk queue.
2. Add a description line beginning with `Rollback:` and at least 16 characters of recovery instructions. Attach a report or add a separate `Evidence: https://…` line. Use durable links without secrets. AuditGate reads attachment identifiers and filenames and does not fetch linked content.
3. Two distinct Jira editors each select **Sign this review**. The backend uses the caller's account ID. Reviews cover the policy, project and issue IDs, summary, description, sorted labels and attachment metadata. A change to that content requires renewed approval. Demo approvals work only on registered demo issues.
4. An editor selects **Record attestation** after all four checks pass. **Export Audit Packet** exposes the JSON and a human-readable summary for copying. The packet may contain account IDs and internal URLs. Keep exports in an approved location.

Control Room and `audit_list_gaps` evaluate one page of up to 50 visible issues, ordered by most recent update. The score is the percentage of evaluated issues passing all four checks. When Jira has more results, Control Room shows a scope note and the action reports `truncated: true` and `scannedCount`. Older issues can still be checked individually. Readiness and attestation are independent. Reviewers must assess the substance of the evidence. The PCI DSS and SOC 2 references are policy mappings. AuditGate neither certifies compliance nor enforces Jira workflow transitions.

## Storage and integrity

All Jira calls use `@forge/api` as the current user. The [Forge KVS SDK](https://developer.atlassian.com/platform/forge/runtime-reference/storage-api-basic/) supplies transactional writes and conditional keys. The manifest uses `read:jira-work`, `write:jira-work` for demo operations and `storage:app`. External clients see the five [Forge action modules](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/) through MCP. They cannot invoke demo seeding or cleanup through those actions.

A short-lived project lease serializes writers. Every attestation binds a policy and evidence fingerprint, issuer, timestamp, issue and project IDs, sequence number, demo flag and prior hash. Hash inputs are UTF-8 JSON with recursively sorted object keys and preserved array order. The genesis predecessor is 64 zeroes. A KVS transaction commits the entry with the new head. A repeat on the same current fingerprint returns the original entry.

Verification reads ordered records in batches, recomputes SHA-256 and checks sequence, project, predecessor and head. A mismatch blocks appends. An attacker able to rewrite the entire store and its head could replace history. Retain exported heads independently for stronger assurance. Cleanup preserves historical entries. Ledger verification reads up to four batches of 25 entries concurrently. After four seconds it stops scheduling additional batches and rejects incomplete verification. It never certifies a partial ledger.
