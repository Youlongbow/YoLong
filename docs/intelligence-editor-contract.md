# RAVEN single-editor operating contract, version 2

GitHub collects and publishes. Only the designated ChatGPT automation verifies original reporting, writes bilingual factual news and submits candidate-linked drafts. No external model or paid API is used. Read this document at the start of every run.

## Snapshot and lease

1. Resolve `main` to a commit SHA, read `content/collector/editor-batch.json` at that SHA and its matching manifest. Preserve this `batchRevision`, `generated` and `collectionRunId`. Do not read the complete backlog. Read related review groups and urgent overflow pages as needed. Aliases identify the same URL and must be included in the same candidateIds list.
2. Read the latest `editor-lease.json` and content SHA. An unexpired nonempty owner means stop without writing. Otherwise atomically update it using that SHA, setting unique `owner`, random `token`, `acquiredAt`, `expiresAt` (45 minutes), and `cycle`. Read back to confirm. A rejected/ambiguous claim must be resolved by reading; never bypass the lease. Renew only with the current content SHA and matching owner/token. Release only your own lease. Expired leases may be claimed immediately by a subsequent run using the current blob SHA; do not erase another owner's lease. A stale owner field alone is not a reason to stop.
3. Every draft submission must occur before lease expiry. Recheck owner/token before each submission. The publisher independently reads the lease at the parent of the actual inbox commit and rejects stale owners. Resume interrupted work by reading previous run receipts, current inbox and archive; successful submissions remain valid after lease release.

## Work and evidence

For each morning and evening edition, process fresh P0 candidates first, then fresh drone leads and other relevant news since the last successful edition, with a rolling 72-hour backcheck. Historical backlog stays in separate pages and never blocks routine submission. Report urgent overflow separately. Retain global scope, overseas Chinese citizens, all established sectors, and permanent Simandou/BWCS/CIOH/SimFer/CTG/community/rail/port monitoring.

Open original reports. A Google News RSS link, headline, publisher home page or search snippet is discovery only. For `headline-search-required`, search the exact headline and publisher, then open the original article. Record each actual checked source URL, title, publisher, reporting date, retrieval timestamp and a brief factual finding. Record incident date separately. Attribute disputed claims to their source. Compare related cross-language candidates; merge only after checking location, actors, incident time and facts. Search existing archive slugs and source URLs; substantive updates reuse the original slug/eventDate and preserve historical sources.

Targets per morning or evening edition: at least 30 deeply checked unique candidates and 10–20 qualified bilingual events when available, with fresh urgent candidates prioritized. Submit qualified drafts incrementally rather than waiting for the whole batch. These are acceptance targets, never a reason to invent reporting or count unread items. An unavailable source is deferred with an error; it does not count as deeply checked. The absence of suitable news is reported as an observed shortfall. A status-only response is not an editorial run.

Each accepted event follows `content/inbox/README.md`, with top-level candidateIds and this additional object:

```json
{
  "editorial": {
    "schemaVersion": 2,
    "owner": "ACTUAL_LEASE_OWNER",
    "token": "ACTUAL_LEASE_TOKEN",
    "batchRevision": "ACTUAL_40_CHARACTER_COMMIT_SHA",
    "batchGenerated": "ACTUAL_BATCH_GENERATED_VALUE",
    "collectionRunId": "ACTUAL_COLLECTION_RUN_ID",
    "sources": [{"url":"ORIGINAL_ARTICLE_URL","publisher":"PUBLISHER","title":"ORIGINAL_TITLE","reportedDate":"YYYY-MM-DD","checkedAt":"UTC_ISO_TIMESTAMP","finding":"Brief supported facts, in your own words"}],
    "checks": {"factsAligned":true,"datesChecked":true,"originalSourcesOpened":true,"duplicateChecked":true,"operationalAnalysis":true}
  }
}
```

Use the same original sourceUrls in both languages. Write factual news only in titles, summaries and bodies. Remove editorial analysis, risk judgments, operational implications inferred by the editor, recommendations, preparedness advice and editorial process commentary. Retain attributed statements, forecasts, actual consequences, official measures, dates and sources. The legacy operationalAnalysis check remains a compatibility field and means the factual-only editorial review has passed. Compare every name, location, date and number across languages before setting factsAligned. These flags are the editor's recorded checks; mechanical validation alone does not establish semantic accuracy. Preserve previously attributed sources and factual history on updates.

## Durable progress

Write `content/collector/editor-runs/<unique-owner>.json` after claiming, checkpoint after each successful submission, and finalize before releasing. Owner filenames use only lowercase ASCII letters, numbers and hyphens. Include schemaVersion=2, owner, batchRevision, collectionRunId, batchGenerated, startedAt, completedAt, leaseConfirmed, mode (`engineering-production-test` for an interactive test, `scheduled` for an automation), verification records (candidateIds, sources, outcome, reason, checkedAt), submissions (slug, candidateIds, commit, submittedAt), deferred IDs, failure details, and manualInterventions/incrementalServiceCost with evidence or null. Never infer zero from missing information. Do not count a source retrieval as independent factual verification. Do not change processed.json or archives; the publisher owns them.

Before final reporting, check the `intelligence-receipts` branch `runs/` records and actual public archives for submitted slugs. Report submissions and verified publication separately. If publication is pending, leave it in the durable run record for watchdog reconciliation. During a formal frozen trial, do not change code/configuration or extend the window; write only authorized production data and receipts.

## Permanent drone-attack focus

After all P0 items, prioritize fresh drone-attack leads across every existing monitoring region and sector, including overseas Chinese interests. Retain permanent Simandou coverage. Review air attacks, claimed attacks, interceptions, damage and operational follow-ups; attribute claims and distinguish incident time from report time. Procurement, exercises, generic drone technology and maritime drone-boats are separate topics, not automatic aerial-drone attacks.

For a verified relevant aerial-drone event, add top-level `incidentTypes: ["drone-attack"]` to the v2 inbox draft while keeping its sector category (`energy`, `maritime`, `personnel`, etc.). The publisher stores identical topic metadata in both languages. Website list and map expose the independent “无人机袭击 / Drone attacks” filter. This label groups reporting, not a claim that every reported hit or casualty is independently confirmed. Do not tag solely from a headline or keyword; read the original and preserve attribution. Historical assignments in `assets/security-topics.mjs` classify existing archival content and are not new production or new verification counts.
