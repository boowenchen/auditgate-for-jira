# AuditGate for Jira

> **Forge App ID:** `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807`
> **Codegeist 2026:** Primary Category **Apps for Specialized Industries** · Bonus Category **Best app with Atlassian MCP** · Architecture **Runs on Atlassian Eligible** (`v2.1.0`, `nodejs24.x`, zero external egress)
>
> **Judges — Start Here:** [**3-Minute Judge Verification Pack (`JUDGES.md`)**](JUDGES.md) — 1-click production Forge install (`v2.1.0`), Atlassian Admin MCP prerequisite (`Enable tools`), live demo site (`one-atlas-mrmy`), 1-click 12-issue seed/reset, Rovo Chat + External MCP Client walkthrough, and architecture diagram.

A Jira-only Forge app for reviewing fintech payment changes and incidents before release (PCI-DSS 6.5.1 / SOC 2 CC8.1 policy mapping). The **AuditGate Compliance** issue panel, **AuditGate Control Room** project page, **Rovo Agent + Skill**, and **`rovo:mcp` tools** share one deterministic control engine and SHA-256 hash-chained project ledger—with **zero external data egress**.

[**3-Minute Judge Verification Pack (`JUDGES.md`)**](JUDGES.md) · [1-Click Forge Install (v2.1.0)](https://developer.atlassian.com/console/install/0bd657bf-ee0a-4137-a459-be980dcfa807?signature=AYABeHjIkDxHra8XXbhrOk%2FI4%2FoAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBfEpAoqGJfh32BPvvOaFWiwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNvNhzfv64VtuBfoSwIBEIA7LSUAs1QtdQZ4OoucUso2lxI0DP1IJJCCd9WZxUy9fTIP%2BpnE6IHAD37n7bAlbvv9tPArKUC9OHNraMwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFLoLEZk74YGWBMylH1WKN4AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMD0HrSEDayxRrSfdYAgEQgDvza6sBLZRn2l7NZy3vrn%2FDN0pKlsZrax6JnET5tylXSJCq5cqaDySDnkBjT0ZEubIzktbeoGzc4mtjvwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATYY8GGWRPOclcqfjPAAlbcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzAHQb7IYoqO4SRDcECARCAO%2FYTqLvHobnJHrmAxCbiEFlJkp0v8LDaX16ebHaz2aT6rnQPdOrH38g3Yn%2BUQnRdK%2BvhOVJhSUJg6vxzAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJAcBhbUh9%2FBGT3nyb%2FIbWT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKtBzgkPpYaj3FEAh5KcqW4ZmdA7crSXAKov40Q4xi9kh9hNuJBSy7F1X%2FCZ8Hqry%2FEPcIEXdXB%2BOz11RMKwvUHlV8%3D&product=jira) · [Demo video (1080p)](https://youtu.be/6IS799EfRSM) · [Devpost](https://devpost.com/software/auditgate-for-jira) · [External MCP skill](SKILL.md) · [Packaged Rovo skill](skills/auditgate/SKILL.md)

## Quick MCP & Rovo Verification

**Live `rovo:mcp` Edge Endpoint:** `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`

1. **Admin prerequisite (required before external MCP calls):** Open **Atlassian Administration** (`Admin -> Settings -> Atlassian Rovo / MCP -> Expose tools to MCP-compatible apps`, or `Apps -> Sites -> <your Jira site> -> Connected apps -> AuditGate for Jira -> Details -> TOOLS`) and turn **`Enable tools`** ON. If disabled, the Atlassian MCP Gateway rejects external tool requests (`not allowed to expose its tools`; see Atlassian Developer Community `t/103670` / Devpost `#46161`). Because AuditGate is Jira-only, it avoids the known Jira+Confluence cross-product MCP exposure bug.
2. **Rovo Chat (`AuditGate` agent):** In Jira Rovo Chat, select **AuditGate** and ask:
   > Check `PLAT-33520`, list high-risk gaps in `PLAT`, verify the attestation chain, and generate the audit packet.
3. **External MCP Client (Claude Code or MCP Inspector):**
   ```sh
   # Claude Code (complete Atlassian OAuth via /mcp -> auditgate)
   claude mcp add --transport http auditgate https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807

   # Or MCP Inspector (Streamable HTTP + OAuth 2.1)
   npx @modelcontextprotocol/inspector
   ```
   Call `tools/list` to confirm all 5 tools (`audit_check_issue`, `audit_list_gaps`, `audit_record_attestation`, `audit_verify_chain`, `audit_generate_packet`), then invoke `audit_check_issue` (`{"issueKey": "PLAT-33520"}`) or `audit_verify_chain` (`{"projectKey": "PLAT"}`). A full sanitized live production OAuth 2.1 JSON-RPC transcript (`initialize`, `tools/list`, `audit_check_issue`, `audit_list_gaps`, `audit_verify_chain` — all `HTTP 200` on `one-atlas-mrmy`) is committed in [`docs/mcp-live-proof.json`](docs/mcp-live-proof.json) and summarized in [`JUDGES.md`](JUDGES.md).

## Local checks

Use Node 24 and run `npm ci`, `npm test` and `npm run build`. Vitest exercises the rules, packets, chain, Jira actions and UI resolvers with in-memory substitutes for Jira and Forge KVS. The build runs strict TypeScript and the Forge manifest validator. It checks the [Rovo metadata limits](https://developer.atlassian.com/platform/forge/manifest-reference/#rovo) separately where CLI 16.1.0 lacks that property. See [`JUDGES.md`](JUDGES.md) for the deployment caveat.

## Review a real issue

1. Set one Jira label from `risk-low`, `risk-medium` or `risk-high`. A conflicting high-risk label keeps the issue in the high-risk queue.
2. Add a description line beginning with `Rollback:` and at least 16 characters of recovery instructions. Attach a report or add a separate `Evidence: https://…` line. Use durable links without secrets. AuditGate reads attachment identifiers and filenames and does not fetch linked content.
3. Two distinct Jira editors each select **Sign this review**. The backend uses the caller's account ID. Reviews cover the policy, project and issue IDs, summary, description, sorted labels and attachment metadata. A change to that content requires renewed approval. Demo approvals work only on registered demo issues.
4. An editor selects **Record attestation** after all four checks pass. **Export Audit Packet** exposes the JSON and a human-readable summary for copying. The packet may contain account IDs and internal URLs. Keep exports in an approved location.

Control Room and `audit_list_gaps` evaluate one page of up to 50 visible issues, ordered by most recent update. The score is the percentage of evaluated issues passing all four checks. When Jira has more results, Control Room shows a scope note and the action reports `truncated: true` and `scannedCount`. Older issues can still be checked individually. Readiness and attestation are independent. Reviewers must assess the substance of the evidence. The PCI DSS and SOC 2 references are policy mappings. AuditGate neither certifies compliance nor enforces Jira workflow transitions.

## Storage and integrity

All Jira calls use `@forge/api` as the current user. The [Forge KVS SDK](https://developer.atlassian.com/platform/forge/runtime-reference/storage-api-basic/) supplies transactional writes and conditional keys. The manifest uses `read:jira-work`, `write:jira-work` for demo operations and `storage:app`, with zero `permissions.external` egress (**Runs on Atlassian** architecture eligible). External clients see the five [Forge action modules](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/) through MCP. They cannot invoke demo seeding or cleanup through those actions.

A short-lived project lease serializes writers. Every attestation binds a policy and evidence fingerprint, issuer, timestamp, issue and project IDs, sequence number, demo flag and prior hash. Hash inputs are UTF-8 JSON with recursively sorted object keys and preserved array order. The genesis predecessor is 64 zeroes. A KVS transaction commits the entry with the new head. A repeat on the same current fingerprint returns the original entry.

Verification reads ordered records in batches, recomputes SHA-256 and checks sequence, project, predecessor and head. A mismatch blocks appends. An attacker able to rewrite the entire store and its head could replace history. Retain exported heads independently for stronger assurance. Cleanup preserves historical entries. Ledger verification reads up to four batches of 25 entries concurrently. After four seconds it stops scheduling additional batches and rejects incomplete verification. It never certifies a partial ledger.
