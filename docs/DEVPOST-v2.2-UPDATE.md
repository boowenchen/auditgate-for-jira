# Devpost Submission Update Pack — `AuditGate for Jira` (`v2.2.0`)

> **Ready-to-paste Devpost update aligned with Codegeist 2026 Update `#47935`, Forum `#45901`, and Forum `#46002`.**
> **Production Build Status:** Deployed live (`v2.2.0`, `[2.2.0] is eligible for the Runs on Atlassian program`, `43/43 Vitest` passing, zero `manifest.yml` scope changes).

---

## 1. Required Metadata Fields (Update `#47935`)

- **Developer Console Forge App ID:** `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807`
- **Project Name:** `AuditGate for Jira`
- **Tagline (78 chars):** `Native Forge + Rovo + MCP fintech change control with SHA-256 audit ledgers.`
- **Built With (Tags):** `atlassian-forge`, `jira`, `rovo`, `mcp`, `typescript`, `ui-kit-2`, `nodejs`, `vitest`, `sha256`
- **Live `rovo:mcp` Edge Endpoint:** `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`

### Category & Bonus Selection
- **Primary Category:** **Apps for Specialized Industries**
  - *Short rationale:* Built specifically for regulated fintech and payments engineering teams enforcing PCI DSS 6.5.1 and SOC 2 CC8.1 change controls inside Jira with zero third-party data egress (`Runs on Atlassian` eligible).
- **Bonus Prize Category:** **Best app with Atlassian MCP**
  - *Short rationale:* Exposes 5 shared Forge actions via `rovo:mcp` (`https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`) verified live end-to-end with OAuth 2.1 PKCE + RFC 7591 DCR (`docs/mcp-live-proof.json`), paired with `SKILL.md` plus a native `rovo:agent` and packaged `rovo:skill` (`skills/auditgate/SKILL.md`).

### Try It Out Links
1. **1-Click Production Forge Install Link (Jira Cloud, `v2.2.0`, Runs on Atlassian Eligible):**
   `https://developer.atlassian.com/console/install/0bd657bf-ee0a-4137-a459-be980dcfa807?signature=AYABeHjIkDxHra8XXbhrOk%2FI4%2FoAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBfEpAoqGJfh32BPvvOaFWiwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNvNhzfv64VtuBfoSwIBEIA7LSUAs1QtdQZ4OoucUso2lxI0DP1IJJCCd9WZxUy9fTIP%2BpnE6IHAD37n7bAlbvv9tPArKUC9OHNraMwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFLoLEZk74YGWBMylH1WKN4AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMD0HrSEDayxRrSfdYAgEQgDvza6sBLZRn2l7NZy3vrn%2FDN0pKlsZrax6JnET5tylXSJCq5cqaDySDnkBjT0ZEubIzktbeoGzc4mtjvwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEATYY8GGWRPOclcqfjPAAlbcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzAHQb7IYoqO4SRDcECARCAO%2FYTqLvHobnJHrmAxCbiEFlJkp0v8LDaX16ebHaz2aT6rnQPdOrH38g3Yn%2BUQnRdK%2BvhOVJhSUJg6vxzAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJAcBhbUh9%2FBGT3nyb%2FIbWT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKtBzgkPpYaj3FEAh5KcqW4ZmdA7crSXAKov40Q4xi9kh9hNuJBSy7F1X%2FCZ8Hqry%2FEPcIEXdXB%2BOz11RMKwvUHlV8%3D&product=jira`
2. **GitHub Repository:** `https://github.com/boowenchen/auditgate-for-jira`
3. **3-Minute Judge Verification Pack (`JUDGES.md`):** `https://github.com/boowenchen/auditgate-for-jira/blob/main/JUDGES.md`
4. **Live `rovo:mcp` OAuth 2.1 Transcript (`docs/mcp-live-proof.json`):** `https://github.com/boowenchen/auditgate-for-jira/blob/main/docs/mcp-live-proof.json`
5. **Demo Video (1080p YouTube, ~3:30):** `<REPLACE_WITH_UPLOADED_V2.2_YOUTUBE_URL>`

---

## 2. Gallery Screenshots Order & Captions (`docs/screenshots/`)

Upload all 8 screenshots in this exact story order:

1. `01-control-room-overview.png` — **AuditGate Control Room (Tab 1):** 4 compliance KPIs, native ADS DonutChart & 4-control HorizontalBarChart, live gap filters, and 1-click demo seeding — zero external egress (`Runs on Atlassian`).
2. `02-attestation-ledger.png` — **SHA-256 Attestation Ledger Explorer (Tab 2):** Immutable per-project hash chain showing verified Block `#1` (`00000000 → b30fd1eecf29`), current/superseded state, and fail-closed redaction.
3. `03-policy-whatif-mcp.png` — **Per-Project Policy Presets & MCP Readiness (Tab 3):** Admin-gated presets (`Fintech PCI-DSS/SOC 2`, `Strict High-Assurance`, `Dev Sandbox`), honest Immediate vs Projected What-If simulation, and 5 shared Rovo/MCP tools.
4. `04-issue-panel-attested.png` — **Issue Panel (`PLAT-33520`, 4/4 Passing):** 4-stage `ProgressTracker`, structured regulatory evidence cards (`SOC 2 CC8.1`, `PCI DSS 6.5.1`), reviewer timestamps, and verified `Attested #1`.
5. `05-audit-packet-export.png` — **Self-Contained JSON Audit Packet:** Syntax-highlighted `auditgate.packet.v1` JSON export paired with a 3-line independent Node.js SHA-256 checksum & binding verifier.
6. `06-issue-panel-blocked.png` — **Blocked High-Risk Change (`PLAT-33517`):** Real-time gap diagnosis showing `3 of 4 controls` and the missing `Rollback plan` requirement.
7. `07-guided-remediation-modal.png` — **Guided Remediation Modal:** Transparent diff preview inserting an honest `TBD` rollback template via `asUser()` (`EDIT_ISSUES`) without ever fabricating approvals or auto-passing controls.
8. `08-rovo-agent-live.png` — **Live `AuditGate` Rovo Agent in Jira:** Real-time conversational triage across project `PLAT` surfacing missing evidence (`PLAT-33514`, `PLAT-33511`), missing rollback (`PLAT-33517`), and ready changes (`PLAT-33515`).

---

## 3. Project Story (Copy-Paste Markdown)

### Quick Judge Links
- **Forge App ID:** `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807`
- **Live `rovo:mcp` Edge Endpoint:** `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807`
- **3-Minute Judge Verification Pack (`JUDGES.md`):** https://github.com/boowenchen/auditgate-for-jira/blob/main/JUDGES.md
- **Live Demo Site (`one-atlas-mrmy`, project `PLAT`):** https://one-atlas-mrmy.atlassian.net/jira/software/projects/PLAT/apps/0bd657bf-ee0a-4137-a459-be980dcfa807/fa1c6154-08e2-491c-a709-f9252c53630b

### Inspiration
Fintech and payments engineering teams ship dozens of high-risk changes every week—3DS routing failovers, instant payout limit increases, acquirer key rotations, and fraud threshold adjustments. Under **PCI DSS 6.5.1** and **SOC 2 CC8.1**, every production change requires verifiable dual-reviewer sign-off, an explicit risk tier, a concrete rollback plan, and linked test evidence.

In practice, change controls live in brittle spreadsheets and painful quarterly audit scrambles—while forwarding sensitive Jira change tickets to third-party SaaS servers creates a brand-new compliance risk. We built **AuditGate for Jira** for **Apps for Specialized Industries** and **Best app with Atlassian MCP** so deterministic change gates, cryptographic SHA-256 attestations, and AI-assisted triage run **100% natively inside Atlassian Forge (`Runs on Atlassian` eligible)** with zero external data egress.

### What it does (`v2.2.0`)
- **3-Tab AuditGate Control Room (`jira:projectPage`, UI Kit 2):**
  - **Overview & Gaps:** Sub-second bounded compliance dashboard with 4 KPI cards, native ADS `DonutChart` (Attested / Ready / Blocked) and `HorizontalBarChart` (per-control pass vs gap hotspots), instant status/keyword filters, and a **1-click `Seed Demo Data` / `Clean Demo Data`** workflow (12 realistic fintech tickets).
  - **Attestation Ledger Explorer:** Reverse-chronological view of the project's append-only SHA-256 hash chain (`#Seq`, `previousHash → hash`, `Current` / `Superseded` / `Restricted` state) with fail-closed redaction for issues outside the caller's visible Jira scope.
  - **Policy & MCP Readiness:** Per-project policy presets (`Fintech PCI-DSS / SOC 2`, `Strict High-Assurance`, `Lightweight Dev Sandbox`) gated by Jira `ADMINISTER_PROJECTS`, honest **Immediate post-switch** vs **Projected after re-approval** What-If simulation, and copy-ready MCP CLI setup.
- **Closed-Loop AuditGate Compliance Issue Panel (`jira:issuePanel`, UI Kit 2):**
  - **4-Stage `ProgressTracker`** and structured regulatory evidence cards (`Dual reviewer sign-off`, `Risk tier`, `Rollback plan`, `Evidence`).
  - **Revision Drift Detection:** Any post-attestation edit preserves the immutable prior block in the ledger while displaying a prominent amber **`Revision drifted since Attestation #N`** warning banner requiring renewed approval.
  - **Guided Remediation Modal:** Lets authorized editors preview and atomically insert a risk label (`update.labels`) or honest `TBD` Rollback/Evidence templates via `asUser()` without ever fabricating approvals or auto-passing checks.
  - **Audit Packet + Offline Verifier:** Syntax-highlighted `CodeBlock` JSON (`auditgate.packet.v1`) paired with a 3-line independent Node.js SHA-256 checksum & binding verifier.
- **Rovo Agent + Packaged Skill + Live `rovo:mcp` Server:**
  - Exposes 5 shared Forge actions (`audit_check_issue`, `audit_list_gaps`, `audit_record_attestation`, `audit_verify_chain`, `audit_generate_packet`) identically across **Rovo Chat** (`rovo:agent` + `skills/auditgate/SKILL.md`) and external OAuth 2.1 MCP clients (`rovo:mcp` + `SKILL.md`). Prompt-injection guardrails treat all Jira text as untrusted data and require explicit human confirmation plus a matching revision fingerprint before appending any attestation.

### How we built it
- **100% Native Atlassian Forge (`nodejs24.x`, UI Kit 2 `v12.6.1`, `@forge/kvs`)**: Minimal Jira-only scopes (`read:jira-work`, `write:jira-work`, `storage:app`), **zero `permissions.external` egress** (verified eligible for **Runs on Atlassian** on live production `v2.2.0`), and `app.rovo` metadata compliant with Atlassian's January 5, 2027 rules.
- **Browser-Safe Shared Policy Layer (`src/policy-shared.ts`)**: Cleanly splits browser-safe policy presets, remediation templates, and progress-tracker invariants from `node:crypto` server hashing so UI Kit 2 bundles contain zero `node:*` imports (enforced by automated transitive import tests).
- **Tamper-Evident SHA-256 Hash Chain (`src/chain.ts`, `src/storage.ts`)**: Canonical recursively key-sorted UTF-8 JSON hashing, `FAIL_IF_EXISTS` project write leases, transactional `kvs.transact()` writes, 4-second bounded verification budget (fail-closed), and backward compatibility verified against frozen `v2.1.0` production hashes.
- **Automated Verification (`43/43 Vitest`)**: Covers all 4 controls, 3 policy presets, frozen `v2.1.0` compatibility, Revision Drift, Guided Remediation race-condition & safety guards, ledger cross-permission redaction, 50-block ledger capping, and bounded 50-issue scanning.

### Challenges we ran into
1. **Enterprise Pagination Timeouts:** On a real high-volume Jira workspace (`one-atlas-mrmy`, project `PLAT`), unbounded JQL scanning hit Forge's 25-second timeout. Refactoring to a single bounded 50-issue scan (`ORDER BY updated DESC`), parallel KVS batch reads with a 4-second verification budget, and 3×4 parallel demo seeding cut Control Room load time to **< 1 second**.
2. **Cross-Permission Ledger Privacy & UI Bundling Hygiene:** Adding a Ledger Explorer and per-project policies in `v2.2.0` required ensuring KVS entries outside the caller's Jira visibility are fail-closed redacted (`Restricted`), policy mutations require `ADMINISTER_PROJECTS`, remediation re-fetches inside the write lease using atomic `update.labels`, and UI Kit 2 views never transitively import `node:crypto`.

### Accomplishments that we're proud of
- Live production `v2.2.0` deployment verified **eligible for the Runs on Atlassian program** with zero external egress and `forge lint: 0 issues`.
- Verified live end-to-end **OAuth 2.1 PKCE + RFC 7591 DCR `rovo:mcp`** calls returning HTTP 200 and matching the exact `PLAT` SHA-256 `headHash` (`b30fd1eecf290d97...`) shown in Jira UI (`docs/mcp-live-proof.json`).
- Unified Jira-only codebase serving UI Kit 2, Rovo Chat (`AuditGate` agent), and External MCP—cleanly avoiding the known Jira+Confluence cross-product MCP exposure bug (`t/103670`).

### What we learned
Adversarial self-review catches subtle security and platform pitfalls before production: separating browser-safe policy definitions from `node:crypto`, redacting out-of-scope ledger metadata, and showing honest immediate vs post-reapproval What-If impacts turned a good prototype into a production-ready governance module.

### What's next
- Signed export webhooks or Atlassian Teamwork Graph links for multi-project release trains (opt-in while keeping the core app zero-egress).
- Scheduled compliance digest summaries via Forge triggers for weekly audit committee packets.

---

## 4. Judge Testing Instructions (Copy-Paste into Devpost Testing Field)

- **Environment Prerequisite (`#45901`):** **Requires a Jira Cloud site with Rovo enabled** for Rovo Chat & external `rovo:mcp` verification (Control Room and Issue Panel work on any Jira Cloud site).
- **Forge App ID:** `ari:cloud:ecosystem::app/0bd657bf-ee0a-4137-a459-be980dcfa807`
- **Full 3-Minute Walkthrough & Expected JSON:** `https://github.com/boowenchen/auditgate-for-jira/blob/main/JUDGES.md`

### Important Navigation & Admin Prerequisites
1. **Finding Control Room in Jira (`#46002`):** If **AuditGate Control Room** does not appear in the left project sidebar, click **`More`** or **`+ Add to navigation` → `Apps` → `AuditGate Control Room`**.
2. **Expanding the Issue Panel (`#46002`):** Jira collapses app panels by default—open any issue, click the **Apps** icon near the top, and select **`AuditGate Compliance`**.
3. **Enabling External `rovo:mcp` Tools (`#46161`):** Before connecting Claude Code or MCP Inspector on a newly installed site, open Atlassian Admin → **`Admin -> Settings -> Atlassian Rovo / MCP -> Expose tools to MCP-compatible apps`** (or `Connected apps -> AuditGate for Jira -> Details -> TOOLS`) and toggle **`Enable tools`** ON.

### 3-Minute Test Path
1. **Install (`v2.2.0`):** Use the 1-click Forge Install Link above (or visit our live demo site `one-atlas-mrmy`, project `PLAT`).
2. **Seed & Explore Control Room:** Open **AuditGate Control Room** → click **`Seed Demo Data`** (~4s, 12 fintech issues) → inspect **Overview & Gaps** charts & filters, **Attestation Ledger** SHA-256 block list, and **Policy & MCP Readiness** What-If simulation (`ADMINISTER_PROJECTS` required to apply policy presets).
3. **Issue Panel Loop + Drift:** Open a blocked issue (e.g., `PLAT-33517`) → try **`Insert remediation template`** (previews honest `TBD` template via `asUser()`). Then open a `4/4` ready issue (e.g., `PLAT-33520` or *Rotate acquirer token keys*) → click **`Record attestation`** → **`Export Audit Packet`** (JSON + 3-line Node.js SHA-256 verifier). Edit the issue Summary and refresh to see the amber **Revision drifted** alert.
4. **Rovo Chat:** Open **Rovo Chat** → select **`AuditGate`** → ask: *"Check PLAT-33520, list high-risk gaps in PLAT, verify the PLAT attestation chain, and generate the audit packet."*
5. **External MCP Client:** Connect `https://mcp.atlassian.com/forge/0bd657bf-ee0a-4137-a459-be980dcfa807` via Claude Code (`claude mcp add --transport http auditgate ...`) or `npx @modelcontextprotocol/inspector` (Streamable HTTP + OAuth 2.1) → verify `tools/list` returns all 5 tools → call `audit_verify_chain({"projectKey":"PLAT"})` and verify the 64-char SHA-256 `headHash` matches Jira UI.
6. **Reset:** Click **`Clean Demo Data`** in Control Room to remove the 12 demo issues while preserving the append-only SHA-256 ledger.

---

## 5. Additional Update `#47935` Form Answers Draft

- **AI Tools Disclosure:**
  > We used AI coding assistants (Claude Code, Codex, and Antigravity/Gemini) for TypeScript scaffolding, UI Kit 2 layout refinement, Vitest test expansion, adversarial security review, and documentation editing. All architecture decisions, Forge production deployments, live Jira Cloud testing (`one-atlas-mrmy`), OAuth 2.1 `rovo:mcp` verification (`docs/mcp-live-proof.json`), and final code reviews were performed and verified by the team.
- **Forge Platform Feedback (if requested):**
  > UI Kit 2 (`@forge/react` v12.6.1) with native ADS charts (`DonutChart`, `HorizontalBarChart`), `ProgressTracker`, `Tabs`, `Modal`, and `CodeBlock` made building a zero-egress Runs on Atlassian enterprise UI fast and theme-consistent. Two areas that could be smoother: (1) bundling `app.rovo` schema validation directly into Forge CLI `16.1.0` so custom manifest checks aren't needed, and (2) surfacing a clearer admin onboarding prompt when `rovo:mcp` tools are installed but `Expose tools to MCP-compatible apps` is still toggled off.
- **Submission Eligibility Pre-Flight:**
  - [x] Forge app built during Codegeist 2026 submission period
  - [x] Production `v2.2.0` live deployed & verified `Runs on Atlassian` eligible
  - [x] Forge App ID included in both dedicated field and project story
  - [x] Primary Category (`Apps for Specialized Industries`) + Bonus (`Best app with Atlassian MCP`) selected with rationale
  - [x] 8 live 1080p/4K screenshots uploaded in story order
  - [ ] Upload newly generated `auditgate-v22-demo-1080p.mp4` (`~3:30`) to YouTube (Public) and update Video URL in Devpost before `2026-12-22 12:00 TPE`
