# AuditGate for Jira — 3-Minute Judge Verification Pack

> **Atlassian Codegeist 2026** · Production **v2.1.0** · **Runs on Atlassian Eligible** (`nodejs24.x`, zero external egress)
>
> - **1-Click Production Forge Install (Jira Cloud):** [Install AuditGate for Jira v2.1.0](https://developer.atlassian.com/console/install/0bd657bf-ee0a-4137-a459-be980dcfa807?signature=AYABeHjIkDxHra8XXbhrOk%2FI4%2FoAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBfEpAoqGJfh32BPvvOaFWiwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNvNhzfv64VtuBfoSwIBEIA7LSUAs1QtdQZ4OoucUso2lxI0DP1IJJCCd9WZxUy9fTIP%2BpnE6IHAD37n7bAlbvv9tPArKUC9OHNraMwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFLoLEZk74YGWBMylH1WKN4AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMD0HrSEDayxRrSfdYAgEQgDvza6sBLZRn2l7NZy3vrn%2FDN0pKlsZrax6JnET5tylXSJCq5cqaDySDnkBjT0ZEubIzktbeoGzc4mtjvwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATYY8GGWRPOclcqfjPAAlbcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzAHQb7IYoqO4SRDcECARCAO%2FYTqLvHobnJHrmAxCbiEFlJkp0v8LDaX16ebHaz2aT6rnQPdOrH38g3Yn%2BUQnRdK%2BvhOVJhSUJg6vxzAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJAcBhbUh9%2FBGT3nyb%2FIbWT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKtBzgkPpYaj3FEAh5KcqW4ZmdA7crSXAKov40Q4xi9kh9hNuJBSy7F1X%2FCZ8Hqry%2FEPcIEXdXB%2BOz11RMKwvUHlV8%3D&product=jira)
> - **Live Demo Site (`one-atlas-mrmy`, project `PLAT`):** [Open AuditGate Control Room](https://one-atlas-mrmy.atlassian.net/jira/software/projects/PLAT/apps/0bd657bf-ee0a-4137-a459-be980dcfa807/fa1c6154-08e2-491c-a709-f9252c53630b)
> - **1080p Walkthrough Video (`2:12`):** https://youtu.be/6IS799EfRSM
> - **Live `rovo:mcp` Edge Endpoint:** `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`
> - **Forge App ID:** `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807`

---

## Architecture Overview

Every surface—Jira UI Kit 2, Rovo Agent + Skill, and the external `rovo:mcp` endpoint—executes the same deterministic control engine and SHA-256 hash-chained ledger inside Atlassian Forge with zero third-party network calls.

```mermaid
flowchart TB
    subgraph Jira["Jira Cloud (User Context)"]
        Panel["Jira UI Kit 2<br/>AuditGate Compliance (jira:issuePanel)"]
        Room["Jira UI Kit 2<br/>AuditGate Control Room (jira:projectPage)"]
        RovoChat["Rovo Agent + Skill<br/>AuditGate (rovo:agent + skills/auditgate/SKILL.md)"]
    end

    subgraph External["External MCP Clients (Optional OAuth)"]
        MCPClient["Claude Code / Cursor / MCP Host<br/>(SKILL.md)"]
    end

    subgraph Forge["Atlassian Forge Runtime (nodejs24.x · Runs on Atlassian · Zero External Egress)"]
        Resolver["Forge UI Resolver &amp; 5 Action Handlers<br/>(src/index.ts)"]
        Controls["Deterministic Control Engine<br/>4 Controls + Revision Fingerprint<br/>(src/controls.ts)"]
        Ledger["SHA-256 Hash-Chained Attestation Ledger<br/>Project Lease + Full Chain Verification<br/>(src/chain.ts)"]
        KVS["Forge Storage / KVS (@forge/kvs)<br/>Transactional Writes &amp; Batched Verification<br/>(src/storage.ts)"]
        JiraAPI["@forge/api asUser() Jira REST<br/>Bounded 50-Issue Page Scan<br/>(src/jira.ts)"]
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

## 3-Minute Live Verification Walkthrough

**Fastest path:** Click the **1-Click Production Forge Install Link** above to install onto any Jira Cloud site (an empty sandbox project gives the cleanest 12-issue metrics), or inspect the pre-installed **Live Demo Site** (`one-atlas-mrmy`, project `PLAT`). Use a Jira account with *Browse Projects*, *Create Issues*, *Edit Issues*, and *Delete Issues*.

### 0:00–0:30 · 1-Click Seed 12 Fintech Issues & Inspect Exposure
1. Open your Jira project → **AuditGate Control Room** in the left navigation bar.
2. Click **`Seed Demo Data`** once (~4 seconds; creates 12 realistic PCI-DSS / SOC 2 payment & incident issues in 3 parallel batches of 4).
3. On a clean sandbox project, verify the instant Control Room KPIs:
   - **12 evaluated issues**, **50% compliance score**, **6 high-risk unattested changes** (`6` passing/ready, `6` blocked on missing controls).
   - Inspect **`Incident · Duplicate ACH credits`** to confirm blocked controls (missing dual review / evidence remediation cues).
   - *(On the live enterprise `one-atlas-mrmy` `PLAT` demo site, Control Room loads in **< 1 second** via a single bounded 50-issue page scan with an explicit scope banner, avoiding Forge's 25-second timeout.)*

### 0:30–1:30 · Issue Panel `4/4` Pass + SHA-256 `Attestation #1` Chain Check
1. Open a passing high-risk issue—for example **`PLAT-33520`** on the live `one-atlas-mrmy` site (already verified live with **`4/4` controls passing** and **`Attestation #1`**, SHA-256 `b30fd1eecf290d97...`), or **`Rotate acquirer token keys`** / **`Route 3DS challenges to secondary ACS`** in your freshly seeded sandbox.
2. Open **Apps → AuditGate Compliance** inside the Jira issue panel. Expect all **4/4 deterministic controls** green:
   - `Dual reviewer sign-off` (two distinct Jira account IDs bound to the exact issue revision fingerprint)
   - `Risk tier` (`risk-low` / `risk-medium` / `risk-high`)
   - `Rollback plan` (`Rollback:` line >= 16 characters)
   - `Evidence` (attachment metadata or `Evidence: https://…` line)
3. Click **`Record attestation`** to append **`Attestation #1`** into the project's SHA-256 hash chain (genesis predecessor: 64 zeroes), then click **`Export Audit Packet`** to inspect the self-contained JSON proof + human-readable summary.
4. Return to **AuditGate Control Room** and click **`Refresh & verify`**. Confirm high-risk unattested exposure drops by 1, attested count increments, and the chain badge reports **Verified** with a matching SHA-256 head.

### 1:30–2:30 · Verify `rovo:mcp` Edge Endpoint & Rovo Agent / `SKILL.md` Tools
1. **Unauthenticated read-only edge check (takes 2 seconds from any terminal):**
   ```sh
   curl -i -X POST https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807
   ```
   **Expected response:** `HTTP/2 401` with OAuth 2.1 Protected Resource discovery header:
   ```text
   www-authenticate: Bearer resource_metadata="https://mcp.atlassian.com/.well-known/oauth-protected-resource/forge/0bd657bf-ee0a-4137-a459-be980dcfa807"
   ```
   Confirming the live Atlassian Edge `rovo:mcp` registration for app `0bd657bf-ee0a-4137-a459-be980dcfa807`.
2. **All 5 shared tools** (exposed identically to **Rovo Agent**, **Packaged Rovo Skill** [`skills/auditgate/SKILL.md`](skills/auditgate/SKILL.md), and external MCP clients via [`SKILL.md`](SKILL.md)):

| Order | Tool Key | Verb | Purpose & Safety Guardrail |
| --- | --- | --- | --- |
| 1 | `audit_check_issue` | `GET` | Evaluates all 4 controls for an `issueKey`; returns `ready`, `missing`, `demo`, `attested`, and revision `fingerprint`. |
| 2 | `audit_list_gaps` | `GET` | Scans up to 50 most recently updated issues (`truncated`, `scannedCount`) and isolates high-risk unattested exposure. |
| 3 | `audit_verify_chain` | `GET` | Recomputes every SHA-256 entry and `prevHash` link across the project ledger; fails closed with `brokenAt` on mismatch. |
| 4 | `audit_record_attestation` | `CREATE` | Appends a hash-chained attestation only when `4/4` pass, user explicitly confirms, and `fingerprint` matches the current revision. |
| 5 | `audit_generate_packet` | `GET` | Re-verifies the ledger and returns a portable JSON audit packet binding controls, evidence metadata, and entry hash. |

3. **Prompt to try in Rovo Chat (AuditGate agent):**
   > Check `PLAT-33520` (or your seeded key), list high-risk gaps for the project, verify the project chain, and generate the audit packet. Show the entry hash and any missing controls.

### 2:30–3:00 · Prove Revision Freshness & 1-Click Reset
1. Edit the **Summary** of the attested demo issue and refresh the **AuditGate Compliance** panel. Confirm prior approvals and the attestation immediately show as stale for the edited revision while the historical ledger remains cryptographically valid.
2. In **AuditGate Control Room**, click **`Clean Demo Data`** (1-click reset). Confirm all 12 tracked demo issues are removed cleanly while the append-only SHA-256 audit ledger is preserved.

---

## "Runs on Atlassian" Compliance & Zero External Data Egress Proof

AuditGate for Jira is built **100% natively on Atlassian Forge (`v2.1.0`)** and qualifies automatically for **Runs on Atlassian**:

- **Zero external egress (`manifest.yml`)**: No `permissions.external` (`fetch`, `images`, `scripts`, `styles`, `frames`) entries exist anywhere in [`manifest.yml`](manifest.yml). AuditGate never contacts third-party APIs and never fetches external evidence URLs (it inspects Jira attachment IDs/filenames and URL strings only).
- **Minimal Jira-only scopes**: Strictly `read:jira-work`, `write:jira-work` (for demo seed/cleanup), and `storage:app` (`@forge/kvs`).
- **User-scoped Jira execution**: All Jira REST calls execute via `@forge/api` `asUser()` so Jira project permissions are always honored; external MCP tools cannot invoke demo seeding or cleanup.
- **Prompt-injection & tamper hardening**: Both `rovo:agent` and `SKILL.md` treat all Jira ticket text and links as untrusted data; `src/chain.ts` uses canonical recursively key-sorted UTF-8 JSON + SHA-256 chaining and refuses to append to a corrupted or partially verified ledger.

### Offline Automated Verification (`25/25 Vitest` + Manifest Validator)

```sh
npm ci
npm test
npm run build
# Offline SHA-256 tamper-detection proof:
npm test -- -t "recomputes all entries"
```

---

## Optional: Fresh Self-Hosted Coordinator Install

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
