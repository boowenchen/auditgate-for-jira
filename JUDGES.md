# AuditGate for Jira · Three-minute walkthrough

**Start with an empty sandbox project.** Use a Jira account with Browse Projects, Create Issues, Edit Issues and Delete Issues. A standard Task create screen with Summary, Description and Labels works. The timer starts once the site and app are available. Atlassian provisioning and deployment times vary.

## Coordinator setup

Skip this section on the installed demo site. For a fresh installation use Node 24, an authenticated Forge CLI and site admin access. From the repository root run

```sh
npm ci
npm test
npm run build
forge register "AuditGate for Jira"
forge lint
forge deploy -e development
forge install -e development --site YOUR-SITE.atlassian.net --product jira
```

Register only once. Confirm that registration replaced the all-zero UUID in `manifest.yml`. Use Jira as the only product.

**CLI compatibility** — CLI 16.1.0 bundles a schema that rejects `app.rovo`. If the CLI reports that additional property, use a CLI with [app.rovo support](https://developer.atlassian.com/platform/forge/manifest-reference/#rovo) before continuing. Keep the metadata for the January 5, 2027 requirement. The offline build checks the published metadata limits separately and fails on other schema errors. It cannot substitute for an authenticated installation test.

## 0:00–0:30 · See the exposure

1. Open the project → **AuditGate Control Room**. Click **Seed Demo Data** once. These are real Jira issues with fictional payment scenarios, reviews and evidence.
2. An empty project now has **12 issues, 50% compliance, 6 high-risk unattested changes**. The ledger starts empty. Look at **Incident · Duplicate ACH credits** to see incomplete sign-off and evidence. Use **Refresh & verify** if Jira is still indexing.

## 0:30–1:30 · Attest and export

1. Open **Rotate acquirer token keys** via its issue key in the table. In the issue's Apps menu open **AuditGate Compliance**. Expect four passes and a demo notice.
2. Click **Record attestation**. Check the sequence, UTC timestamp and hash. Click **Export Audit Packet**. Copy the summary or select all inside the JSON field and save it as `<issue-key>-audit.json`.
3. Return to the Control Room and click **Refresh & verify**. Expect **5** high-risk gaps, **1** attested change and a verified SHA-256 head matching the first entry. The score stays at 50% because it measures control readiness.

## 1:30–2:30 · Ask the agent

Open **AuditGate** in Rovo and substitute actual Jira keys in this prompt.

> Check PAY-1, list high-risk gaps for PAY, verify the project chain and generate the audit packet. Show the entry hash and any missing controls.

To try the write action, ask it to check **Route 3DS challenges to secondary ACS** by key and explicitly confirm an attestation. For the same five tools from Claude Code or Cursor, use [SKILL.md](SKILL.md). External tool access needs site admin enablement. The Jira UI works independently.

## 2:30–3:00 · Prove freshness and clean up

Edit the summary on the first attested demo issue. Refresh its panel. Prior approvals and the attestation no longer apply to the modified change. The original ledger still verifies. In Control Room click **Clean Demo Data**. This deletes tracked demo issues in this project with the demo label. It preserves the audit trail. On repeat runs expect the previous entry count plus any new entries.

If Jira refuses a write, check project permissions and mandatory fields. A partial seed retains the returned issue IDs for cleanup. For an offline tampering demonstration run `npm test -- -t "recomputes all entries"`.
