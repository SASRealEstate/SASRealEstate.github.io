# Security audit — 26 November 2026

## Changes implemented in the repository

- Removed the shared secret from dashboard source and sent Firebase ID tokens on all Apps Script requests. The old secret remains in Git history and must be treated as compromised.
- Added `security/AppsScriptGuard.gs` for server authorization, ownership checks for broker uploads, per-user request throttling, media signature and size checks, Google Maps redirect restrictions, and bank distribution using stored requests and active representatives. It must be installed in the existing Apps Script project.
- Escaped owner/broker document IDs and customer request counts in dashboard HTML.
- Unsubscribed data listeners and cleared dashboard forms, tables and cached records on sign-out. Added an account check after asynchronous role lookup.
- Added a Content Security Policy and no-referrer policy to HTML pages. Approved inline scripts and existing inline event handlers are hashed. Run `python security/refresh-csp.py` whenever inline scripts or event handlers change. Inline styles remain enabled for the existing UI.
- Added explicit `noopener noreferrer` to links opening a new tab.
- Added form length, numeric, Saudi mobile and identity-format checks and a duplicate-submit guard. Request and customer writes now commit together in a Firestore batch. These browser checks improve input handling; enforcement against direct API requests requires server-side validation.
- Updated Leaflet 1.9.3 to 1.9.4. Firebase compat 9.23.0 and Three.js 0.160.0 remain pinned pending a separately verified SDK migration.
- Disabled the experimental development overlay, removed references to missing `script.js`, and added noindex metadata to administration, request and experimental pages.
- Added ignore patterns for local configuration, credentials, databases and logs. Added Jekyll exclusions for the security directory and documentation. Verify these exclusions if deployment uses a custom publishing workflow.

## Required Apps Script deployment

For a complete replacement, use `security/AppsScriptComplete.gs` as the sole script instead of merging the guard. It includes all authentication, upload, address and email helpers, the existing Drive parent folder ID, and an `authorizeServices()` helper for granting permissions without sending email. Keep `GEOAPIFY_API_KEY` in Script Properties. Avoid installing both the complete file and the standalone guard because they define the same functions. The upload folder names preserve `شقة <number>` for rent and use `عقار <number>` and `أرض <number>` for the other categories.

1. Open the existing Apps Script project serving `PHOTO_UPLOAD_URL`.
2. Replace its existing `doPost(e)` with the `doPost(e)` in `security/AppsScriptGuard.gs`. Paste the other functions and constants from that file into the same project. Keep the existing `uploadPhotos`, `sendToBanks`, `extractCoords`, `buildFinancingEmailBody` and `jsonResponse` helpers. Remove the old shared-secret check.
3. Deploy a new version of the existing deployment. Install this update together with the updated dashboard. The updated dashboard omits the former secret, so an older deployment that requires it will reject uploads, geocoding and bank sends until updated.
4. Test an administrator upload, broker upload to their own property, broker denial for another property, map resolution, and bank distribution. A signed-out direct call must fail. Perform the email test only when you intend to send a real request.

The guard verifies credentials through Firebase Authentication and accesses Firestore as the caller. Database rules must protect administrator records, broker identity links and bank recipients against unauthorized writes. Rate limiting uses Apps Script CacheService and is best-effort because cache entries can be evicted. Internet-scale throttling and unauthenticated flood protection require an edge service or a dedicated backend.

## Firebase work pending access to deployed rules

No Firestore or Storage rules, service-account credentials, Firebase deployment configuration, or live Apps Script source were present in this checkout. Live authorization has therefore not been verified.

- Obtain the deployed Firestore rules before applying a replacement. Deny public reads of `propertyRequests`, `customers`, `owners`, `brokers`, `bankReps` and administrator records, except the narrow authenticated lookups required by the dashboard.
- Restrict administrator and broker identity-link changes to administrators. Broker writes must preserve ownership and protected fields.
- The public request form must remain available without sign-in. Public writes to phone-keyed customer records cannot establish that the submitter owns that phone number. Move customer matching/count updates behind a validated server submission endpoint. Apply request size, schema, financing-field and rate limits there, with App Check or CAPTCHA verified by the server. Keep request numbering and associated writes atomic there.
- Public listing pages currently load entire listing collections, then hide archived records in the browser. Archived documents and any sensitive fields in those collections may remain retrievable. Use a public projection containing approved listing fields if archived records or internal fields must be private.
- Restrict the Firebase API key to the Firebase APIs actually used. Firebase web configuration is public by design and does not authorize database access.
- Review Authentication authorized domains, password policy, account protections, quotas and App Check configuration in the console.

## Hosting and remaining checklist items

- GitHub Pages serves static files. Real HTTP security headers such as HSTS, `X-Content-Type-Options`, `Permissions-Policy`, and CSP `frame-ancestors` require hosting/edge configuration. HTML meta tags do not substitute for those headers. The implemented CSP and referrer meta policies are supported browser controls.
- CORS was not weakened or treated as authentication. Apps Script authorization must be enforced in `doPost` for every caller.
- Authentication passwords are handled by Firebase Authentication. The repository does not implement password storage or password hashing.
- No environment files, service-account files or database dumps were found among the tracked files. Git history was not rewritten. Existing copies of the former secret must be revoked by removing its authority in Apps Script.
- The legacy `login.html` page now redirects to the working administration sign-in in `sas-dashboard-x7k2.html`. Its obsolete phone-login UI depended on missing functions.
- Experimental editor pages are publicly addressable even though the dashboard link is hidden. No sensitive backend access was found in their code. UI visibility and noindex metadata do not provide access control.

## Verification completed

- Scanned 588 reachable Git blobs across 431 commits using patterns for private keys, GitHub tokens, AWS access keys, Google OAuth client secrets and literal passwords/shared secrets. The historical dashboard shared secret matched. No matches were found for the other named credential patterns. This pattern scan cannot establish that arbitrary secrets never appeared.
- Parsed inline JavaScript and the Apps Script guard with Node.
- Called the real Rent, Buildings and Lands render functions with HTML/attribute-breakout payloads and executable URLs. Checked escaped output and blocked executable links. Checked alternative rent pricing still renders.
- Exercised the server guard with mocked services to confirm rejection of missing identity, forbidden Maps hosts, off-host redirects and forged image types. Confirmed stored active recipients are used and name/phone fields are omitted.
- Checked the Firestore REST query endpoint, the dashboard request renderer against malicious customer fields, the CSP hashes on all nine HTML pages, and ran `git diff --check`.

Live Firebase permission tests, Apps Script deployment, browser CSP compatibility testing, CDN asset delivery and hosting headers remain unverified. Outbound CDN downloads were unavailable in the command environment.

## References

- [Firebase API keys](https://firebase.google.com/docs/projects/api-keys)
- [Firebase ID token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- [Firebase JavaScript release notes](https://firebase.google.com/support/release-notes/js)
- [GitHub Pages hosting](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

## Automatic rental addresses — 28 November 2026

The rental listing form fills editable `city` and `neighborhood` fields when the Maps URL changes. The public rental card and copy text display the saved address. The neighborhood filter uses a city/neighborhood pair so identically named neighborhoods in different cities remain separate. Existing listings without these fields continue to display normally. Edit an existing listing and use the address-fill button to populate it.

The Apps Script guard now accepts `includeAddress: true` on `resolveLocation` and calls Geoapify server-side. Set `GEOAPIFY_API_KEY` in the existing Apps Script project's **Project Settings → Script Properties**, then deploy a new version of the existing deployment using the updated guard functions. Keep the existing `extractCoords`, upload and bank-email helpers. A Geoapify key is separate from the public Firebase key. Keep it in Script Properties. Provider attribution is shown in the form and rental page, and lookups are cached for six hours.

Geoapify was selected to support saved addresses with the existing OpenStreetMap display. Its address-storage documentation is at https://www.geoapify.com/geocoding-api/ and the reverse-geocoding response documentation is at https://apidocs.geoapify.com/docs/geocoding/reverse-geocoding/.

If the provider is unconfigured, unavailable, or lacks neighborhood coverage, the form retains resolved coordinates and supports manual address entry. Browser-side lookup results are ignored after a URL change, form reset or listing switch. Manual edits made while a lookup is running are preserved. City and neighborhood values are escaped during display.

The integration requires the Script Properties key and Apps Script deployment before automatic lookup can operate live. Check any deployed Firestore field allowlists permit `city`, `neighborhood` and `addressSource` on rental listings. No bulk lookup or live deployment was performed from this checkout.

## Independent worker-room numbering

Worker rooms now use their own visible number sequence. New room documents use `listings/workers_<number>` and store the visible number in `id`. Apartments retain numeric document IDs. Existing records retain their identifiers and numbers. Number suggestions use each section's own maximum. Broker allocations use a separate `workersValue` field in the existing `counters/listings` document, preserving its apartment `value` field with merge writes. Room creation checks deterministic target IDs in a transaction to prevent overwrites.

Public cards and map pins use internal document IDs to distinguish apartment 1 from room 1. Displayed numbers and WhatsApp messages use the visible number. Uploads now send the document ID and use the `workers` category, whose Drive folder prefix is `غرفة عمال`. Install the updated `security/AppsScriptComplete.gs` before uploading worker-room media. The server checks both document ownership and that the requested folder number and section match the stored listing. Older uploads and their saved photo links remain unchanged. Verify deployed rules accept `workers_` document IDs and the `workersValue` counter field if those rules enforce field or identifier allowlists.

Focused local checks exercised the actual save function for apartment/room number coexistence, editing, room batch copies, independent counter updates, and upload mismatch rejection. Live Firebase writes and Apps Script deployment remain pending.

## Firestore rules review — 29 November 2026

Reviewed the supplied deployed rules. They allowed anonymous counter writes/deletes for `propertyRequests`, unrestricted public customer updates, unconstrained public lead creation, and listing-counter changes by any signed-in user. Existing reads of leads, customers, owners and bank representatives were already administrator-only.

The replacement is in the locally ignored `security/firestore.rules`. It preserves the public request form and existing listing collections. Public submissions must now write the sequential counter, new request and linked customer summary in the same transaction. Customer names and other existing identity fields cannot be changed by a public submission. Request names stay on the lead records. Broker numbering requires an administrator-linked broker identity, and ownership, owner links, listing numbers and creation timestamps are protected from broker changes. The worker numbering field and older worker documents are supported.

Publish the updated `RequestOffer.html` and `sas-dashboard-x7k2.html` before replacing the Firebase Console's Firestore Rules with the contents of `security/firestore.rules`. The old two-step public form is incompatible with the new atomic-write requirement. These changes have not been published automatically.

Validation used the official local Firestore emulator, Java 21, and a synthetic `demo-sas-security` project. All 31 allow/deny tests passed, including maximum supported public form sizes, twenty financing obligations, malformed obligations in each validation group, repeat leads, counter tampering, ownership enforcement, worker-room IDs and admin-only bank changes. The actual frontend submission function was also checked for one-transaction writes, and owner/broker property preview HTML was checked against breakout payloads and fixed.

Anonymous public submissions still do not prove ownership of a phone number or provide a hard anti-spam rate limit. App Check/CAPTCHA with server verification or a dedicated submission endpoint is still needed for stronger abuse protection. Public listing collections remain readable, including archived documents, matching the existing site architecture. Do not store private owner/customer details in those collections. Deployment in the production project remains the user's Firebase Console step.


## Manual apartment rental covers — 29 November 2026

Apartment rental covers are selected manually by administrators. There is no AI model, automatic batch selection, or additional provider key. Upload previews offer an optional cover radio button for apartment listings, active or archived. A selected cover is compressed in the browser, validated by MIME signature on the server, and committed with the saved media-folder link. Existing broker upload behavior is retained without the administrator cover selector.

The dashboard's apartment-cover screen has active/archived/all filters, a paged gallery of the saved public Drive folder, separate image upload, approval and removal. Supported video files can contribute the still generated by Drive (`File.getThumbnail()`); this does not decode videos or select arbitrary timestamps. If Drive has no thumbnail, the interface explains that a separate cover is needed or Drive processing must finish. Source files are not modified. All manual selections are available on active and archived apartments; worker rooms, land and sale buildings have no cover UI.

Private proposals are stored in `rentalThumbnailReviews`, with administrator-only reads/writes. Only approved, small raster image data is published in `rentalThumbnails`. Every Apps Script cover action verifies the Firebase administrator and rejects worker records. Upload and review use optimistic Firestore preconditions to avoid overwriting a changed listing or proposal. Public cards verify that the approved cover matches the current saved folder and never load proposals or fetch Drive folders. Only the current active apartment document IDs are queried for public covers; missing covers do not prevent listing display.

Deployment: upload the changed HTML and new `rental-thumbnail-*.js` / `rental-thumbnails.css` files; replace Apps Script with the complete locally ignored `security/AppsScriptComplete.gs` and redeploy a new version of the existing deployment; publish `security/firestore.rules`, which adds the two cover collection permissions without changing existing listing permissions. This deployment has not been performed automatically. No Gemini key is required.

Validation: 39 allow/deny tests passed against the official local Firestore emulator. Additional mocked service tests exercised manual image/video-still selection, archived offers, worker exclusion, private proposals, approved publication, upload payloads and atomic folder/cover writes. A 205-offer synthetic dashboard fixture verified the status filters, no automatic generation, and clearing review data on logout. Real Drive media and production Apps Script/browser rendering remain unverified.

References: https://developers.google.com/apps-script/reference/drive/file#getThumbnail()


### Gallery correction — 29 November 2026

The manual gallery now lists all image files through metadata paging and automatically loads every page. A missing, invalid or oversized Drive thumbnail never removes the image from this list. Visible previews load through an administrator-authenticated action with two concurrent requests, falling back to the original JPEG/PNG/WebP (up to 20 MiB) when Drive has no usable thumbnail. Original images are compressed in the browser before cover submission. Unpreviewable formats remain listed with a link to the original Drive file and the screenshot-upload alternative. Videos are excluded; users upload their own screenshots. No new Firestore permissions are needed for this correction, but the updated complete Apps Script must be redeployed with the frontend.


## OpenStreetMap tile policy correction — 29 November 2026

The public map layers explicitly use Leaflet's `referrerPolicy: 'origin'` so tile requests identify the website without sending page paths/query strings. The document-wide `no-referrer` policy remains for other requests. The layers now use the required canonical `https://tile.openstreetmap.org/{z}/{x}/{y}.png` endpoint and display linked OpenStreetMap copyright attribution. No proxy, alternate blocked hostname, cache bypass or bulk prefetch is introduced. One diagnostic request for the current office viewport tile, with the real website origin, returned HTTP 200 and a PNG. Browser rendering and provider/network-specific blocks are not guaranteed by that HTTP check.

Provider policy: https://operations.osmfoundation.org/policies/tiles/


## Manual covers for all offer categories — 29 November 2026

Each administration category now has Offers / Covers child tabs. Covers support apartments, worker rooms, sale properties and land, including archived offers and administrator media uploads. Existing apartment cover document IDs and data are retained. Worker covers use the actual `listings` document ID (including `workers_` IDs and older numeric room IDs); independent `buildings` and `lands` documents use `buildings_<docId>` and `lands_<docId>` cover keys. New proposals and published covers store their category. Public readers validate category and folder identity, while preserving legacy apartment covers without the category field. No records are migrated or deleted.

Apps Script resolves the submitted category through a fixed collection allowlist and verifies the stored rental section. It checks the actual source document version for every cover commit. The admin gallery requires the new authenticated `thumbnailCapabilities` handshake before allowing cover operations in non-apartment categories. This prevents a mixed deployment from treating a land/building/worker request as an apartment request on the older backend. Apartment operations remain compatible. Non-apartment thumbnail uploads on the old backend are rejected rather than misrouted. Publish the updated complete Apps Script before using the new category galleries; the frontend displays this requirement until the new backend is deployed. Existing cover collection rules already authorize public approved reads and admin-only proposal/write access, so no Firestore rule changes are needed.

Focused tests cover category-specific admin views and public rendering, equal offer numbers across sections, legacy apartment keys and worker IDs, rejection of mismatched sections and path injection, and source-document verification. No production covers were modified during tests.
