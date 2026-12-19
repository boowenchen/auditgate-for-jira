# AuditGate for Jira

> **Forge App ID:** `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807`
> **Codegeist 2026:** Primary Category **Apps for Specialized Industries** · Bonus Category **Best app with Atlassian MCP** · Architecture **Runs on Atlassian Eligible** (`v2.2.0`, `nodejs24.x`, zero external egress)
> **Environment Prerequisite:** **Requires Jira Cloud site with Rovo enabled** for Rovo Chat & external `rovo:mcp` verification (Control Room & Issue Panel work on any Jira Cloud site).
>
> **Judges — Start Here:** [**3-Minute Judge Verification Pack (`JUDGES.md`)**](JUDGES.md) — 1-click production Forge install (`v2.2.0`), Update `#47935` checklist, Jira navigation tips, Atlassian Admin MCP prerequisite (`Enable tools`), live demo site (`one-atlas-mrmy`), 1-click 12-issue seed/reset, and end-to-end Rovo Chat + External MCP OAuth 2.1 proof.

A Jira-only Forge app for reviewing fintech payment changes and incidents before release (PCI DSS 6.5.1 / SOC 2 CC8.1 policy mapping). The **AuditGate Compliance** issue panel, **AuditGate Control Room** project page, **Rovo Agent + Skill**, and **`rovo:mcp` tools** share one deterministic control engine and SHA-256 hash-chained project ledger—with **zero external data egress**.

[**3-Minute Judge Verification Pack (`JUDGES.md`)**](JUDGES.md) · [1-Click Forge Install (v2.2.0)](https://developer.atlassian.com/console/install/0bd657bf-ee0a-4137-a459-be980dcfa807?signature=AYABeHjIkDxHra8XXbhrOk%2FI4%2FoAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBfEpAoqGJfh32BPvvOaFWiwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNvNhzfv64VtuBfoSwIBEIA7LSUAs1QtdQZ4OoucUso2lxI0DP1IJJCCd9WZxUy9fTIP%2BpnE6IHAD37n7bAlbvv9tPArKUC9OHNraMwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFLoLEZk74YGWBMylH1WKN4AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMD0HrSEDayxRrSfdYAgEQgDvza6sBLZRn2l7NZy3vrn%2FDN0pKlsZrax6JnET5tylXSJCq5cqaDySDnkBjT0ZEubIzktbeoGzc4mtjvwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATYY8GGWRPOclcqfjPAAlbcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzAHQb7IYoqO4SRDcECARCAO%2FYTqLvHobnJHrmAxCbiEFlJkp0v8LDaX16ebHaz2aT6rnQPdOrH38g3Yn%2BUQnRdK%2BvhOVJhSUJg6vxzAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJAcBhbUh9%2FBGT3nyb%2FIbWT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKtBzgkPpYaj3FEAh5KcqW4ZmdA7crSXAKov40Q4xi9kh9hNuJBSy7F1X%2FCZ8Hqry%2FEPcIEXdXB%2BOz11RMKwvUHlV8%3D&product=jira) · [Devpost](https://devpost.com/software/auditgate-for-jira) · [Devpost v2.2 Draft](docs/DEVPOST-v2.2-UPDATE.md) · [External MCP skill](SKILL.md) · [Packaged Rovo skill](skills/auditgate/SKILL.md)

---

## What's New in `v2.2.0` (Live Production, Runs on Atlassian Eligible)

- **3-Tab Enterprise Control Room (`jira:projectPage`, UI Kit 2):**
  - **Tab 1 — `Overview & Gaps`:** Trust badges (`Runs on Atlassian`, `Zero External Egress`, active policy), 4 KPI cards, native ADS `DonutChart` (Attested / Ready / Blocked) + `HorizontalBarChart` (per-control Pass vs Missing hotspots), instant status filter + search, and 1-click `Seed Demo Data` / `Clean Demo Data`.
  - **Tab 2 — `Attestation Ledger`:** Reverse-chronological SHA-256 block explorer (`#Seq`, Issue link, `Current` / `Superseded` / `Restricted` state, actor, UTC timestamp, `previousHash → hash`), capped at the latest 50 blocks with total count and fail-closed redaction for issues outside the caller's visible Jira scope.
  - **Tab 3 — `Policy & MCP Readiness`:** Per-project policy presets (`Fintech PCI-DSS / SOC 2`, `Strict High-Assurance`, `Lightweight Dev Sandbox`) stored in `policy:<projectId>` (gated by Jira `ADMINISTER_PROJECTS`), honest **Immediate post-switch** vs **Projected after re-approval** What-If simulation, 5 shared Rovo/MCP tools table, and copy-ready MCP CLI setup.
- **Closed-Loop Issue Panel (`jira:issuePanel`, UI Kit 2):**
  - 4-stage `ProgressTracker` (`Policy metadata → Review → Ready → SHA-256 attested`) with strictly one active stage.
  - **Revision Drift Detection:** Editing an attested issue preserves the immutable prior block in the ledger while surfacing an amber `Revision drifted since Attestation #N` warning banner (`priorAttestation`) requiring renewed review.
  - **Guided Remediation Modal:** Preview and apply atomic Jira label additions (`update.labels`) or honest `TBD` Rollback/Evidence placeholders using the caller's own `EDIT_ISSUES` permissions (`asUser()`). Templates remain failed until real recovery steps/evidence are entered, and reviewer sign-offs are never fabricated.
  - **Audit Packet + Offline Verifier:** Syntax-highlighted JSON `CodeBlock` (`auditgate.packet.v1`) plus a 3-line **Entry SHA-256 Checksum & Binding Verifier** (`node -e` canonical SHA-256 + fingerprint match).

---

## Live Production Screenshots (`v2.2.0` on `one-atlas-mrmy.atlassian.net`)

![AuditGate Control Room Overview & Charts](docs/screenshots/01-control-room-overview.png)
*1. **Control Room — Overview & Gaps:** Sub-second bounded scan on enterprise project `PLAT` with 4 KPI cards, native ADS `DonutChart`, 4-control `HorizontalBarChart`, and instant status/keyword filters.*

| # | Screenshot | Highlight |
| --- | --- | --- |
| 1 | [`01-control-room-overview.png`](docs/screenshots/01-control-room-overview.png) | Control Room Tab 1: Trust tags, 4 KPI cards, `DonutChart`, `HorizontalBarChart`, and live gap table. |
| 2 | [`02-attestation-ledger.png`](docs/screenshots/02-attestation-ledger.png) | Control Room Tab 2: SHA-256 Attestation Ledger Explorer showing verified Block `#1` (`00000000 → b30fd1eecf29`). |
| 3 | [`03-policy-whatif-mcp.png`](docs/screenshots/03-policy-whatif-mcp.png) | Control Room Tab 3: Per-project policy presets (`ADMINISTER_PROJECTS`), Immediate vs Projected What-If simulation, and 5 Rovo/MCP tools. |
| 4 | [`04-issue-panel-attested.png`](docs/screenshots/04-issue-panel-attested.png) | Issue Panel (`PLAT-33520`): 4-stage `ProgressTracker`, `4/4` green evidence cards, reviewer timestamps, and `Attested #1`. |
| 5 | [`05-audit-packet-export.png`](docs/screenshots/05-audit-packet-export.png) | Audit Packet Export: Syntax-highlighted `auditgate.packet.v1` JSON `CodeBlock` + 3-line offline SHA-256 verifier. |
| 6 | [`06-issue-panel-blocked.png`](docs/screenshots/06-issue-panel-blocked.png) | Blocked Issue (`PLAT-33517`): `3/4` Action needed state highlighting the missing `Rollback plan` control. |
| 7 | [`07-guided-remediation-modal.png`](docs/screenshots/07-guided-remediation-modal.png) | Guided Remediation Modal: Transparent diff preview inserting an honest `TBD` Rollback template via `asUser()`. |
| 8 | [`08-rovo-agent-live.png`](docs/screenshots/08-rovo-agent-live.png) | Live `AuditGate` Rovo Agent: Real-time gap triage identifying `PLAT-33514`, `PLAT-33511`, `PLAT-33517`, and `PLAT-33515`. |

![Live AuditGate Rovo Agent Triage](docs/screenshots/08-rovo-agent-live.png)
*8. **Live Rovo Agent (`AuditGate`) + Issue Panel:** Split view showing `PLAT-33517` controls alongside the live Rovo Agent triaging project-wide missing evidence and ready-to-attest changes.*

---

## Quick MCP & Rovo Verification

> **Jira Navigation Tips (avoiding collapsed UI):**
> - If **AuditGate Control Room** is not visible in the left project sidebar, click **`More`** or **`+ Add to navigation` → `Apps` → `AuditGate Control Room`**.
> - Inside a Jira issue, app panels start collapsed by default—click the **Apps** icon near the top of the issue and select **`AuditGate Compliance`**.

**Live `rovo:mcp` Edge Endpoint:** `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`

1. **Admin prerequisite (required before external MCP calls):** Open **Atlassian Administration** (`Admin -> Settings -> Atlassian Rovo / MCP -> Expose tools to MCP-compatible apps`, or `Apps -> Sites -> <your Jira site> -> Connected apps -> AuditGate for Jira -> Details -> TOOLS`) and turn **`Enable tools`** ON. If disabled, the Atlassian MCP Gateway rejects external tool requests (`not allowed to expose its tools`; see Atlassian Developer Community `t/103670` / Devpost `#46161`). Because AuditGate is Jira-only, it avoids the known Jira+Confluence cross-product MCP exposure bug.
2. **Rovo Chat (`AuditGate` agent — requires Jira Cloud site with Rovo enabled):** In Jira Rovo Chat, select **AuditGate** and ask:
   > Check `PLAT-33520`, list high-risk gaps in `PLAT`, verify the attestation chain, and generate the audit packet.
3. **External MCP Client (Claude Code or MCP Inspector):**
   ```sh
   # Claude Code (complete Atlassian OAuth via /mcp -> auditgate)
   claude mcp add --transport http auditgate https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807

   # Or MCP Inspector (Streamable HTTP + OAuth 2.1)
   npx @modelcontextprotocol/inspector
   ```
   Call `tools/list` to confirm all 5 tools (`audit_check_issue`, `audit_list_gaps`, `audit_record_attestation`, `audit_verify_chain`, `audit_generate_packet`), then invoke `audit_check_issue` (`{"issueKey": "PLAT-33520"}`) or `audit_verify_chain` (`{"projectKey": "PLAT"}`). A full sanitized live production OAuth 2.1 JSON-RPC transcript (`initialize`, `tools/list`, `audit_check_issue`, `audit_list_gaps`, `audit_verify_chain` — all `HTTP 200` on `one-atlas-mrmy`) is committed in [`docs/mcp-live-proof.json`](docs/mcp-live-proof.json) and summarized in [`JUDGES.md`](JUDGES.md).

---

## Local Checks (`43/43 Vitest` + Manifest Validator)

Use Node 24 and run `npm ci`, `npm test` and `npm run build`. Vitest (`43/43` passing) exercises all control rules, policy presets, frozen `v2.1.0` hash compatibility, Revision Drift detection, Guided Remediation safety boundaries, ledger fail-closed redaction, UI zero-`node:*` bundle hygiene, and Jira/KVS resolvers with in-memory substitutes. The build runs strict TypeScript (`tsc --noEmit`) and `scripts/check-manifest.mjs`, checking the [Rovo metadata limits](https://developer.atlassian.com/platform/forge/manifest-reference/#rovo) separately where CLI 16.1.0 predates `app.rovo`.

## Review a Real Issue

1. Set one Jira label from `risk-low`, `risk-medium` or `risk-high` (or insert one safely via **Guided Remediation**). Conflicting risk labels fail closed and keep `risk-high` issues in the high-risk queue.
2. Add a description line beginning with `Rollback:` and at least 16 characters of recovery instructions (32 characters under `Strict High-Assurance`). Attach a report or add a separate `Evidence: https://…` line (`Strict` requires a direct Jira file attachment). AuditGate reads attachment identifiers and filenames and never fetches linked URLs.
3. Required distinct Jira editors (2 by default; 1 in `Lightweight Dev Sandbox`) each select **Sign this review**. Reviews bind to the policy version, project/issue IDs, summary, description, sorted labels, and attachment metadata. Any content or policy change triggers **Revision Drift** and requires renewed approval.
4. An editor selects **Record attestation** after all four checks pass. **Export Audit Packet** exposes the JSON `CodeBlock` and 3-line offline Node.js SHA-256 checksum & binding verifier.

Control Room and `audit_list_gaps` evaluate one page of up to 50 visible issues ordered by most recent update. Readiness and attestation are independent; PCI DSS and SOC 2 references are policy mappings. AuditGate neither certifies compliance nor enforces Jira workflow transitions.

## Storage and Integrity

All Jira calls use `@forge/api` `asUser()`. The [Forge KVS SDK](https://developer.atlassian.com/platform/forge/runtime-reference/storage-api-basic/) supplies transactional writes and conditional write leases (`FAIL_IF_EXISTS`). The manifest declares strictly `read:jira-work`, `write:jira-work`, and `storage:app`, with zero `permissions.external` egress (**Runs on Atlassian** eligible). External MCP clients see only the five [Forge action modules](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-action/) and cannot invoke demo seeding, cleanup, policy mutation, or guided remediation.

Every attestation binds canonical recursively key-sorted UTF-8 JSON with SHA-256 chaining (genesis predecessor: 64 zeroes). Ledger verification reads up to four batches of 25 entries concurrently within a 4-second budget and fails closed on any mismatch or timeout—never certifying a partial ledger. Cleanup removes tracked demo issues while preserving append-only audit history.
