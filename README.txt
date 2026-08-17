GOLDZILLA NETLIFY CLOUD JOURNAL

IMPORTANT:
This version stores TRADES + SCREENSHOTS online using Netlify Blobs.
It is NOT browser-only storage.

DEPLOY METHOD:
For Functions + Blobs, deploy this project through Netlify's build pipeline.
Recommended:
1. Put this folder in a GitHub repository.
2. In Netlify: Add new project > Import an existing project.
3. Select the repository.
4. Netlify detects netlify.toml and deploys it.
5. No database keys are required; Netlify Blobs is integrated automatically.

A simple static Netlify Drop is NOT the recommended method for this version,
because the project contains serverless functions and an npm dependency.

TEST AFTER DEPLOY:
1. Open website.
2. Add trade with screenshot.
3. Save.
4. Refresh page.
5. Trade + screenshot should still appear.
6. Open the same site in another browser/device to verify cloud persistence.

SECURITY NOTE:
This build has no login. Anyone who knows the website URL can access the journal.
For private use, add authentication/PIN before sharing the URL.
