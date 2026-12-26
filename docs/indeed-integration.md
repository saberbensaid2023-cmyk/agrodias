# Indeed integration status

AgroDías does not currently import Indeed job records into its own cache.

## Available implementation

The job-search page provides a localized outbound link to Indeed Spain. It carries the worker's current keyword, selected sector, city, and province into an Indeed search URL. The user opens Indeed directly and applies or reviews jobs there.

## Official integration route

Indeed's current partner documentation identifies the **Publisher JavaScript Plugin** as the integration for publishing partners that want to show Indeed jobs on their own job-board pages. It is a front-end integration and requires Indeed partner access. The general employer/ATS APIs are not a public feed for importing arbitrary Indeed search results.

Before enabling an embedded Indeed widget or importing any Indeed records, AgroDías must:
1. Apply through https://partners.indeed.com/?becomePartner= or contact marketplacesupport@indeed.com; ask explicitly whether Publisher Plugin inventory can be served to users in Spain.
2. Confirm eligibility, permitted display, attribution, geographic coverage, and any fees or traffic requirements in writing.
3. Obtain the official integration instructions and credentials from Indeed.
4. Obtain the partner app ID, placement ID, and approved production/test domains from Indeed; implement only the approved front-end plugin and follow its 16px layout spacing, search criteria, attribution, and load-event guidance.
5. Keep Indeed-origin listings separate from other providers, retain Indeed's required attribution and application links, and follow its cache/retention rules.

## Explicit non-goals

- Do not scrape Indeed search pages or job-detail pages.
- Do not use third-party scraping services as a workaround for Indeed permission.
- Do not fabricate Indeed listings or mix Indeed results into AgroDías' verified source cache.
- Do not store credentials in browser code or commit them to GitHub.

Official documentation:
- https://docs.indeed.com/indeed-plus/publisher-js-plugin
- https://docs.indeed.com/support/glossary (Indeed PLUS is documented as the Japan multi-site distribution platform)
- https://partners.indeed.com/?becomePartner=
- https://docs.indeed.com/job-postings
- https://docs.indeed.com/getstarted
- https://www.indeed.com/legal
