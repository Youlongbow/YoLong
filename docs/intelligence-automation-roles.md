# RAVEN automation ownership

Updated 2026-12-02. This is operational configuration, not a completed acceptance claim.

| Component | Role | Writes |
| --- | --- | --- |
| GitHub intelligence-shadow.yml | Hourly global discovery, original-link discovery, durable snapshot, publisher dispatch | intelligence-data |
| GitHub publish-intelligence.yml | Merge pinned handoff, provenance gate, atomic bilingual archive, live verification | main content and intelligence-receipts |
| GitHub intelligence-watchdog.yml | Persistent recovery reconciliation, bounded retries and measured health | intelligence-operations |
| ChatGPT Automation_9e6a77def1188191a812314b1ee2d36e | Sole scheduled source verification and bilingual editorial task; hourly at minute 45 Asia/Shanghai | editor lease, inbox, editor-runs |
| ChatGPT 6b079f65e5f48191845a960073a74183 | Read-only operations and acceptance supervision | Chat report only |
| ChatGPT 6adef85762f48191b3ae1354e7918b49 | Independent coverage audit and morning/evening brief | Chat report only |
| ChatGPT 6b079eead1488191824b282f12bd9150 | Independent global intelligence Page | ChatGPT Space only |
| ChatGPT BLA fortnightly report | Separate research article | Existing research workflow; no automated news inbox ownership |

The former editor Automation_a2ed0971cf0481918669814231e00642 is paused. Its latest recorded run ended after tool discovery with zero source checks/submissions. The replacement was created in the engineering conversation; its real execution must be verified before attributing a fix to that change. Automations read/update/create calls succeeded; the earlier HTTP 404 was not reproduced, and its original cause is not established.

The lightweight collection workflow is manual-only. All old trial/development tasks remain paused. Scheduled GitHub runs have observed delays; a cron declaration is not evidence of hourly execution. Repository receipts and health-report.json record actual observation times.

No T05/T06/T07 window is currently authorized by a passing T01–T04 evidence set. New formal windows must remain blocked until the sole editor demonstrably produces durable source-reviewed output and isolated recovery plus actual delivery evidence have been assessed. Code/configuration are frozen only for a formally started window; all engineering observations remain labelled as engineering work.
