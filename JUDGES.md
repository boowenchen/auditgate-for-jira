# AuditGate for Jira — 3-Minute Judge Verification Pack (`v2.2.0`)

> **Forge App ID:** `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807`
> **Atlassian Codegeist 2026** · Primary Category: **Apps for Specialized Industries** · Bonus Category: **Best app with Atlassian MCP** · Architecture: **Runs on Atlassian Eligible** (`v2.2.0`, `nodejs24.x`, zero external egress)
> **Environment Prerequisite:** **Requires Jira Cloud site with Rovo enabled** (for Rovo Chat agent and external `rovo:mcp` verification; Jira Control Room and Issue Panel work on any Jira Cloud site).
>
> - **1-Click Production Forge Install (Jira Cloud):** [Install AuditGate for Jira v2.2.0](https://developer.atlassian.com/console/install/0bd657bf-ee0a-4137-a459-be980dcfa807?signature=AYABeHjIkDxHra8XXbhrOk%2FI4%2FoAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBfEpAoqGJfh32BPvvOaFWiwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNvNhzfv64VtuBfoSwIBEIA7LSUAs1QtdQZ4OoucUso2lxI0DP1IJJCCd9WZxUy9fTIP%2BpnE6IHAD37n7bAlbvv9tPArKUC9OHNraMwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFLoLEZk74YGWBMylH1WKN4AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMD0HrSEDayxRrSfdYAgEQgDvza6sBLZRn2l7NZy3vrn%2FDN0pKlsZrax6JnET5tylXSJCq5cqaDySDnkBjT0ZEubIzktbeoGzc4mtjvwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATYY8GGWRPOclcqfjPAAlbcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzAHQb7IYoqO4SRDcECARCAO%2FYTqLvHobnJHrmAxCbiEFlJkp0v8LDaX16ebHaz2aT6rnQPdOrH38g3Yn%2BUQnRdK%2BvhOVJhSUJg6vxzAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJAcBhbUh9%2FBGT3nyb%2FIbWT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKtBzgkPpYaj3FEAh5KcqW4ZmdA7crSXAKov40Q4xi9kh9hNuJBSy7F1X%2FCZ8Hqry%2FEPcIEXdXB%2BOz11RMKwvUHlV8%3D&product=jira)
> - **Live Demo Site (`one-atlas-mrmy`, project `PLAT`):** [Open AuditGate Control Room](https://one-atlas-mrmy.atlassian.net/jira/software/projects/PLAT/apps/0bd657bf-ee0a-4137-a459-be980dcfa807/fa1c6154-08e2-491c-a709-f9252c53630b)
> - **Live `rovo:mcp` Edge Endpoint:** `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807` (**verified live end-to-end via OAuth 2.1 PKCE + RFC 7591 DCR** — see [`docs/mcp-live-proof.json`](docs/mcp-live-proof.json))
> - **Devpost Submission:** https://devpost.com/software/auditgate-for-jira

---

## Update `#47935` Judge Readiness Checklist

| Requirement | AuditGate for Jira `v2.2.0` Evidence |
| --- | --- |
| **Forge App ID** | `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807` |
| **Atlassian Product & Capabilities** | Jira Cloud (`jira:projectPage`, `jira:issuePanel`) + `rovo:agent` + `rovo:skill` + `rovo:mcp` (5 shared tools) |
| **Runs on Atlassian Eligible** | Live production `v2.2.0`, `nodejs24.x`, zero `permissions.external`, minimal 3 Jira-only scopes |
| **Environment Prerequisite (`#45901`)** | **Requires Jira Cloud site with Rovo enabled** (for Rovo Chat & external MCP steps) |
| **External MCP Admin Step (`#46161`)** | Enable **`Expose tools to MCP-compatible apps -> Enable tools`** in Atlassian Admin (steps below) |
| **Anti-Lost Jira UI Tips (`#46002`)** | Sidebar **`More` / `+ Add to navigation -> Apps -> AuditGate Control Room`**; Issue view top **Apps icon** to expand **`AuditGate Compliance`** |
| **Automated Test Coverage** | **`43/43` Vitest passing** + strict `tsc --noEmit` + `check-manifest.mjs` + zero `node:*` in `src/ui/*` + frozen `v2.1.0` ledger compatibility |

---

## Architecture Overview

Every surface—Jira UI Kit 2 (`v12.6.1`), Rovo Agent + Skill, and the external `rovo:mcp` endpoint—executes the same deterministic control engine and SHA-256 hash-chained ledger inside Atlassian Forge with zero third-party network calls.

```mermaid
flowchart TB
    subgraph Jira["Jira Cloud (User Context)"]
        Panel["Jira UI Kit 2<br/>AuditGate Compliance (jira:issuePanel)<br/>ProgressTracker · Drift Alert · Guided Remediation"]
        Room["Jira UI Kit 2<br/>AuditGate Control Room (jira:projectPage)<br/>3 Tabs · Charts · Ledger Explorer · Policy What-If"]
        RovoChat["Rovo Agent + Skill<br/>AuditGate (rovo:agent + skills/auditgate/SKILL.md)"]
    end

    subgraph External["External MCP Clients (OAuth 2.1)"]
        MCPClient["Claude Code / MCP Inspector / Cursor<br/>(SKILL.md)"]
    end

    subgraph Forge["Atlassian Forge Runtime (nodejs24.x · Runs on Atlassian Eligible · Zero External Egress)"]
        Resolver["Forge UI Resolver &amp; 5 Action Handlers<br/>(src/index.ts)"]
        Controls["Deterministic Control Engine<br/>4 Controls · Policy Presets · Revision Digest<br/>(src/controls.ts + src/policy-shared.ts)"]
        Ledger["SHA-256 Hash-Chained Attestation Ledger<br/>Project Lease · Drift Detection · Redaction<br/>(src/chain.ts)"]
        KVS["Forge Storage / KVS (@forge/kvs)<br/>Transactional Writes · Batched Verification · policy:<projectId><br/>(src/storage.ts)"]
        JiraAPI["@forge/api asUser() Jira REST<br/>Bounded 50-Issue Scan · Atomic Label Updates<br/>(src/jira.ts)"]
        MCP["Atlassian Edge rovo:mcp<br/>mcp.atlassian.com/forge/0bd657bf-..."]
    end

    Panel --> Resolver
    Room --> Resolver
    RovoChat --> Resolver
    MCPClient -->|"OAuth 2.1 Bearer"| MCP --> Resolver
    Resolver --> Controls
    Resolver --> Ledger
    Resolver --> JiraAPI
    Ledger --> KVS
    Controls --> KVS
```

---

## Required Admin Prerequisite Before Testing `rovo:mcp` (Important!)

> **Known Atlassian MCP Gateway behavior:** Even after installing a Forge app that declares `rovo:mcp`, the Atlassian MCP Gateway rejects external tool discovery/invocation (`"not allowed to expose its tools"` or an empty `tools/list` response; see Atlassian Developer Community `t/103670` and Devpost `#46161`) until a site administrator explicitly enables external MCP tool exposure for the app.

Before running the **External MCP Client** check below on a freshly installed Jira site:

1. Open **Atlassian Administration** (`admin.atlassian.com`) for your Jira site:
   - **Site Admin path:** `Admin -> Settings -> Atlassian Rovo / MCP -> Expose tools to MCP-compatible apps` -> toggle **`Enable tools`** ON for **AuditGate for Jira**.
   - **Connected Apps path (org/site view):** `Atlassian Administration -> Apps -> Sites -> <your Jira site> -> Connected apps -> AuditGate for Jira -> Details -> TOOLS -> Expose tools to MCP-compatible apps` -> **`Enable tools`**.
2. Confirm all 5 AuditGate tools (`audit_check_issue`, `audit_list_gaps`, `audit_record_attestation`, `audit_verify_chain`, `audit_generate_packet`) are enabled.
3. *Single-product stability note:* AuditGate is intentionally **Jira-only** (no Confluence install scope), which cleanly avoids the known Jira+Confluence cross-product `rovo:mcp` exposure bug reported in `t/103670`.

---

## 3-Minute Live Verification Walkthrough

**Fastest path:** Click the **1-Click Production Forge Install Link** above to install onto any Jira Cloud site (an empty sandbox project gives the cleanest 12-issue metrics), or inspect the pre-installed **Live Demo Site** (`one-atlas-mrmy`, project `PLAT`). Use a Jira account with *Browse Projects*, *Create Issues*, *Edit Issues*, and *Delete Issues* (plus *Administer Projects* if testing policy preset switching).

### 0:00–0:30 · 1-Click Seed 12 Fintech Issues & Explore 3-Tab Control Room
1. Open your Jira project → **AuditGate Control Room** in the left navigation bar.
   - **Jira navigation tip:** If **AuditGate Control Room** does not appear immediately in the project sidebar (common on Jira spaces with many tabs), click **`More`** or **`+ Add to navigation` → `Apps` → `AuditGate Control Room`**.
2. Click **`Seed Demo Data`** once (~4 seconds; creates 12 realistic PCI DSS / SOC 2 payment & incident issues in 3 parallel batches of 4).
3. On a clean sandbox project, verify the instant **Tab 1 (`Overview & Gaps`)** metrics and charts:
   - **12 evaluated issues**, **50% compliance score**, **6 high-risk unattested changes** (`6` passing/ready, `6` blocked on missing controls), plus the native ADS **Change readiness `DonutChart`** and **Control pass vs gap hotspot `HorizontalBarChart`**.
   - Use the status filter (`Select`) and keyword box (`Textfield`) to isolate **`Incident · Duplicate ACH credits`** or **`Raise instant payout limit`**.
   - *(On the live enterprise `one-atlas-mrmy` `PLAT` demo site, Control Room loads in **< 1 second** via a single bounded 50-issue page scan with an explicit scope banner, avoiding Forge's 25-second timeout.)*

![Tab 1 Overview & Gaps](docs/screenshots/01-control-room-overview.png)

4. Click **Tab 2 (`Attestation Ledger`)** to inspect the reverse-chronological SHA-256 block chain (`#Seq`, Issue link, `Current` / `Superseded` / `Restricted` state, actor, UTC timestamp, `previousHash → hash` — capped at the latest 50 blocks with fail-closed redaction for issues outside your visible Jira scope).

![Tab 2 Attestation Ledger](docs/screenshots/02-attestation-ledger.png)

5. Click **Tab 3 (`Policy & MCP Readiness`)** to inspect per-project policy presets (`Fintech PCI-DSS / SOC 2`, `Strict High-Assurance`, `Lightweight Dev Sandbox` — requires Jira `ADMINISTER_PROJECTS` to save), honest **Immediate post-switch** vs **Projected after re-approval** What-If simulation, and copy-ready MCP setup commands.

![Tab 3 Policy & MCP Readiness](docs/screenshots/03-policy-whatif-mcp.png)

### 0:30–1:30 · Issue Panel Closed Loop (`Guided Remediation` + `4/4` Pass + SHA-256 `Attestation #1`)
1. Open a blocked high-risk issue—for example **`PLAT-33517`** (*Raise instant payout limit*) on `one-atlas-mrmy`—and expand **Apps → AuditGate Compliance**.
   - **Issue panel tip:** Jira collapses app panels by default when opening an issue. Click the **Apps** icon near the top of the issue and choose **`AuditGate Compliance`** to expand it.
   - Verify `3 of 4 controls` (`Rollback plan` Fail) and click **`Insert remediation template`** to inspect the **Guided Remediation Modal**: it previews an honest `Rollback: TBD — …` placeholder (applied via `asUser()` with atomic `update.labels` for risk labels) so controls remain failed until real recovery steps are entered—never fabricating approvals or auto-passing checks.

![Blocked Issue Panel PLAT-33517](docs/screenshots/06-issue-panel-blocked.png)
![Guided Remediation Modal](docs/screenshots/07-guided-remediation-modal.png)

2. Next, open a passing high-risk issue—for example **`PLAT-33520`** on `one-atlas-mrmy` (live verified with **`4/4` controls passing** and **`Attestation #1`**, SHA-256 `b30fd1eecf290d97...`), or **`Rotate acquirer token keys`** / **`Route 3DS challenges to secondary ACS`** in your freshly seeded sandbox.
   - Expect the 4-stage **`ProgressTracker`** and all **4/4 deterministic controls** green:
     - `Dual reviewer sign-off` (two distinct Jira account IDs bound to the exact issue revision fingerprint; 1 reviewer under `Lightweight Dev Sandbox`)
     - `Risk tier` (`risk-low` / `risk-medium` / `risk-high`)
     - `Rollback plan` (`Rollback:` line >= 16 characters; >= 32 characters under `Strict High-Assurance`)
     - `Evidence` (attachment metadata or `Evidence: https://…` line; attachment required under `Strict`)

![Attested Issue Panel PLAT-33520](docs/screenshots/04-issue-panel-attested.png)

3. Click **`Record attestation`** to append **`Attestation #1`** into the project's SHA-256 hash chain (genesis predecessor: 64 zeroes), then click **`Export Audit Packet`** to inspect the syntax-highlighted `CodeBlock` JSON proof (`auditgate.packet.v1`) and copy the **3-line Entry SHA-256 Checksum & Binding Verifier** (`node -e` canonical SHA-256 + fingerprint match).

![Audit Packet JSON Export](docs/screenshots/05-audit-packet-export.png)

4. Return to **AuditGate Control Room** and click **`Refresh & verify`**. Confirm high-risk unattested exposure drops by 1, attested count increments, the chain badge reports **Verified**, and the new block appears in the **`Attestation Ledger`** tab with its `previousHash → hash` link.

### 1:30–2:30 · Verify Rovo Chat (`rovo:agent` + `rovo:skill`) AND External MCP Client (`rovo:mcp`)

> **Prerequisite:** **Requires Jira Cloud site with Rovo enabled** (plus the Admin `Enable tools` toggle above for external MCP clients).

All 5 shared Forge tools are exposed identically across **Rovo Chat** (`rovo:agent` + packaged `rovo:skill` [`skills/auditgate/SKILL.md`](skills/auditgate/SKILL.md)) and external MCP clients (`rovo:mcp` + [`SKILL.md`](SKILL.md)):

| Order | Tool Key | Verb | Purpose & Safety Guardrail |
| --- | --- | --- | --- |
| 1 | `audit_check_issue` | `GET` | Evaluates all 4 controls for an `issueKey`; returns `ready`, `missing`, `demo`, `attested`, `drifted`, `priorAttestation`, and revision `fingerprint`. |
| 2 | `audit_list_gaps` | `GET` | Scans up to 50 most recently updated issues (`truncated`, `scannedCount`) and isolates high-risk unattested exposure. |
| 3 | `audit_verify_chain` | `GET` | Recomputes every SHA-256 entry and `previousHash` link across the project ledger; fails closed with `brokenAt` on mismatch. |
| 4 | `audit_record_attestation` | `CREATE` | Appends a hash-chained attestation only when `4/4` pass, user explicitly confirms, and `fingerprint` matches the current revision. |
| 5 | `audit_generate_packet` | `GET` | Re-verifies the ledger and returns a portable JSON audit packet binding controls, evidence metadata, entry hash, drift state, and offline verifier. |

#### A. Rovo Chat Verification (`AuditGate` Agent inside Jira)
1. Open **Rovo Chat** in Jira Cloud and select the **AuditGate** agent (`rovo:agent`, backed by `skills/auditgate/SKILL.md`).
2. Send this prompt (substitute your project/issue key if testing on your own sandbox):
   > Check `PLAT-33520`, list high-risk gaps in project `PLAT`, verify the `PLAT` attestation chain, and generate the audit packet for `PLAT-33520`. Show the SHA-256 entry hash and any missing controls.
3. **Expected behavior:**
   - Calls `audit_check_issue`, `audit_list_gaps`, `audit_verify_chain`, and `audit_generate_packet` in read-only order (`GET`).
   - Reports `4/4` passing controls on `PLAT-33520`, `integrity.valid: true`, the live SHA-256 `headHash` / `attestation.hash`, and lists high-risk unattested gaps (`PLAT-33514`, `PLAT-33511`, `PLAT-33517`, `PLAT-33515`, `PLAT-33510`).
   - Does **not** call `audit_record_attestation` unless you explicitly confirm a write for a specific `issueKey`, and never attempts to edit or close Jira tickets.

![Live Rovo Agent AuditGate Triage](docs/screenshots/08-rovo-agent-live.png)

#### B. External MCP Client Verification (Claude Code / MCP Inspector OAuth → `tools/list` → Live Tool Call)
1. **Quick unauthenticated edge registration probe (2 seconds, any terminal):**
   ```sh
   curl -i -X POST https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807
   ```
   **Expected response:** `HTTP/2 401` with OAuth 2.1 Protected Resource discovery header:
   ```text
   www-authenticate: Bearer resource_metadata="https://mcp.atlassian.com/.well-known/oauth-protected-resource/forge/0bd657bf-ee0a-4137-a459-be980dcfa807"
   ```
2. **Ensure the Admin Prerequisite above is enabled** (`Expose tools to MCP-compatible apps: Enable tools` ON for **AuditGate for Jira**).
3. **Connect an OAuth 2.1 MCP client:**
   - **Claude Code:**
     ```sh
     claude mcp add --transport http auditgate https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807
     ```
     Then start Claude Code, run `/mcp` → select `auditgate` → complete Atlassian OAuth in your browser for your installed Jira site.
   - **MCP Inspector:**
     ```sh
     npx @modelcontextprotocol/inspector
     ```
     Select Transport Type **`Streamable HTTP`**, enter URL `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`, click **Connect**, and complete the Atlassian OAuth 2.1 flow for your Jira site.
4. **Call `tools/list`:** Verify all 5 AuditGate tools appear (`audit_check_issue`, `audit_list_gaps`, `audit_record_attestation`, `audit_verify_chain`, `audit_generate_packet`, optionally prefixed by the server/app namespace).
5. **Run live tool calls and verify the returned JSON payloads:**
   - **`audit_check_issue`** with `{"issueKey": "PLAT-33520"}`:
     ```json
     {
       "policy": "AuditGate / Fintech change control v1",
       "projectKey": "PLAT",
       "issueKey": "PLAT-33520",
       "risk": "high",
       "highRisk": true,
       "controls": [
         { "name": "Dual reviewer sign-off", "framework": "SOC 2 · CC8.1", "pass": true },
         { "name": "Risk tier", "framework": "Fintech change control", "pass": true },
         { "name": "Rollback plan", "framework": "PCI DSS · 6.5.1", "pass": true },
         { "name": "Evidence", "framework": "PCI DSS · 6.5.1 / SOC 2 · CC8.1", "pass": true }
       ],
       "missing": [],
       "ready": true,
       "attested": true,
       "drifted": false,
       "priorAttestation": null,
       "fingerprint": "<64-char sha256 hex>",
       "integrity": { "valid": true, "brokenAt": null, "count": 1, "headHash": "<64-char sha256 hex>" }
     }
     ```
   - **`audit_list_gaps`** with `{"projectKey": "PLAT"}`:
     ```json
     {
       "projectKey": "PLAT",
       "truncated": true,
       "scannedCount": 50,
       "highRiskUnattested": 5,
       "missingEvidence": ["PLAT-33514", "PLAT-33511"],
       "gaps": [
         { "issueKey": "PLAT-33517", "risk": "high", "ready": false, "missing": ["Rollback plan"], "highRisk": true, "demo": true, "attested": false, "drifted": false }
       ],
       "integrity": { "valid": true, "brokenAt": null, "count": 1, "headHash": "<64-char sha256 hex>" }
     }
     ```
   - **`audit_verify_chain`** with `{"projectKey": "PLAT"}`:
     ```json
     {
       "valid": true,
       "brokenAt": null,
       "count": 1,
       "headHash": "<64-char sha256 hex>"
     }
     ```
   - **`audit_record_attestation`** (only after explicit human confirmation on an unattested `ready: true` issue) with `{"issueKey": "<READY_KEY>", "fingerprint": "<fingerprint from audit_check_issue>"}`:
     ```json
     {
       "message": "Attestation recorded.",
       "entry": {
         "sequence": 2,
         "issueKey": "<READY_KEY>",
         "fingerprint": "<64-char sha256 hex>",
         "previousHash": "<prior headHash>",
         "hash": "<new 64-char sha256 hex>"
       }
     }
     ```

### Verified Live End-to-End `rovo:mcp` Proof (`one-atlas-mrmy`)

We enabled `Expose tools to MCP-compatible apps` in Atlassian Administration for **AuditGate for Jira** on `one-atlas-mrmy` (confirming the live **Runs on Atlassian** badge in Admin → Connected apps) and executed a full **OAuth 2.1 PKCE + RFC 7591 Dynamic Client Registration** session against production `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`. The complete sanitized JSON-RPC transcript is committed at [`docs/mcp-live-proof.json`](docs/mcp-live-proof.json):

| Live Production MCP Call | HTTP | Verified Result |
| --- | --- | --- |
| `initialize` | `200` | `protocolVersion: "2025-03-26"`, `serverInfo: integrations-service 1.0`, `tools` capability active |
| `tools/list` | `200` | All **5/5** Forge `rovo:mcp` tools returned with JSON Schemas & safety annotations (`readOnlyHint`, `destructiveHint`) |
| `tools/call` → `audit_check_issue({"issueKey":"PLAT-33520"})` | `200` | `ready: true`, `attested: true`, `4/4` controls `pass: true`, `integrity.valid: true`, `headHash: b30fd1eecf290d9764f3a2a8be18c3c67c1ab9b2470e8ea32061136979e6f263` |
| `tools/call` → `audit_list_gaps({"projectKey":"PLAT"})` | `200` | `scannedCount: 50`, `truncated: true`, `highRiskUnattested: 5`, exact missing controls per issue (`PLAT-33517`, `33515`, `33514`, `33511`, `33510`) |
| `tools/call` → `audit_verify_chain({"projectKey":"PLAT"})` | `200` | `{"valid": true, "count": 1, "headHash": "b30fd1eecf290d9764f3a2a8be18c3c67c1ab9b2470e8ea32061136979e6f263"}` |

### 2:30–3:00 · Prove Revision Freshness (Drift Alert) & 1-Click Reset
1. Edit the **Summary** of the attested demo issue and refresh the **AuditGate Compliance** panel. Confirm the amber **Revision drifted since Attestation `#N`** warning banner appears immediately—preserving the immutable prior block hash in the ledger (`Superseded` in the **Attestation Ledger** tab) while requiring renewed review and re-attestation for the edited revision.
2. In **AuditGate Control Room**, click **`Clean Demo Data`** (1-click reset). Confirm all 12 tracked demo issues are removed cleanly while the append-only SHA-256 audit ledger is preserved.

---

## "Runs on Atlassian" Architecture Eligibility & Zero External Egress Proof

AuditGate for Jira is built **100% natively on Atlassian Forge (`v2.2.0`)** and verified eligible for the **Runs on Atlassian** program:

- **Zero external egress (`manifest.yml`)**: No `permissions.external` (`fetch`, `images`, `scripts`, `styles`, `frames`) entries exist anywhere in [`manifest.yml`](manifest.yml). AuditGate never contacts third-party APIs and never fetches external evidence URLs (it inspects Jira attachment IDs/filenames and URL strings only).
- **Minimal Jira-only scopes**: Strictly `read:jira-work`, `write:jira-work`, and `storage:app` (`@forge/kvs`).
- **User-scoped Jira execution & fail-closed redaction**: All Jira REST calls execute via `@forge/api` `asUser()`. Ledger entries outside the caller's visible Jira scan are redacted (`Restricted`), policy mutations require Jira `ADMINISTER_PROJECTS`, and external MCP tools cannot invoke demo seeding, cleanup, policy mutation, or guided remediation.
- **Prompt-injection & tamper hardening**: Both `rovo:agent` and `SKILL.md` treat all Jira ticket text and links as untrusted data; `src/chain.ts` uses canonical recursively key-sorted UTF-8 JSON + SHA-256 chaining and refuses to append to a corrupted or partially verified ledger.

### Offline Automated Verification (`43/43 Vitest` + Manifest Validator)

```sh
npm ci
npm test
npm run build
# Offline SHA-256 tamper-detection & frozen v2.1.0 compatibility proof:
npm test -- -t "frozen v2.1.0"
npm test -- -t "recomputes all entries"
```

---

## Optional: Fresh Self-Hosted Install From Source

Skip this section when using the **1-Click Production Forge Install Link** above. To deploy your own copy from source (Node 24 + authenticated Forge CLI):

```sh
npm ci
npm test
npm run build
forge register "AuditGate for Jira"
forge lint
forge deploy -e development
forge install -e development --site YOUR-SITE.atlassian.net --product jira
```

*CLI compatibility note:* Forge CLI `16.1.0` bundles a local schema predating `app.rovo`; `npm run build` (`scripts/check-manifest.mjs`) validates the published `app.rovo` limits separately while enforcing all standard Forge manifest rules.
