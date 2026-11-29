# RAVEN careers migration

Source of truth: original public careers site, four static files, 241 unique records. The import workflow must pass before a deployment is configured. Original files are archived in Git before the detailed description patch is applied.

## Cloudflare preview configuration

- Repository: Youlongbow/YoLong
- Branch: main
- Worker name: ravenlong-careers
- Root directory: repository root
- Static assets configuration: wrangler.careers.jsonc
- Build command: node --check careers/app.js
- Deploy command: npx wrangler deploy --config wrangler.careers.jsonc
- No backend, environment variables, or private database required.
- Do not associate the careers custom domain until preview validation has passed.

## Acceptance

Check original index.html, style.css and app.js match the imported snapshot; jobs.json must retain all 241 unique IDs and include the 16 revised role descriptions. Test search, all four filters, role details and application links, industry terminology and mobile layout. Compare the rendered preview with the original site. Validate that the home link still points to the primary site.

## Cutover

After successful import and preview review, add careers.ravenlong.com as the new Worker's custom domain in the Cloudflare dashboard. Resolve only the existing careers DNS record if Cloudflare reports a conflict. Do not modify the main-site or operations-workbench DNS. Verify HTTPS, the public page and jobs.json, and repeat acceptance tests on the production hostname. Retain the old Vercel project and its original deployment as rollback material; do not delete it during migration.

Current source deployment before migration: dpl_FBg2B9JXr6B8VmS8NynbUtSPuMEw. If cutover fails, restore the previous careers DNS routing. No other hostname is involved.
