# Launch Checklist

Owners: **Sahana** (founder), **Victoria**, **Lawyer**.

## Accounts and enrollment
- [ ] Obtain D-U-N-S number for outft Inc (free, ~1-2 weeks via Dun & Bradstreet; Apple looks it up). Owner: Sahana
- [ ] Finish Stripe Atlas incorporation (Delaware), EIN, business bank account (needed for D-U-N-S/enrollment legitimacy). Owner: Sahana
- [ ] Enroll in Apple Developer Program as an Organization ($99/yr; needs D-U-N-S, legal entity status, website with matching domain, authority to bind). Owner: Sahana (Victoria as additional team member/admin if applicable)
- [ ] (Fallback) Enroll as Individual to move faster; app is then listed under personal name, and transfer later is possible. Owner: Sahana
- [ ] Create a domain email address on outft.app for the Apple ID/support. Owner: Sahana

## App setup
- [x] Bundle ID `app.outft.ios` set in `app/app.json` (done in beta-dec22). Owner: Victoria
- [x] `supportsTablet` set to false (done). Owner: Victoria
- [ ] Set `ios.infoPlist.ITSAppUsesNonExemptEncryption=false` (export compliance; HTTPS only). Owner: Victoria
- [ ] Add camera/photo permission strings (camera string missing; only photosPermission exists in app.json). Owner: Victoria
- [ ] Rename `slug` ("outft-test") and name to production values; add version/buildNumber. Owner: Victoria
- [ ] Create App Store Connect app record (name "outft", bundle ID, SKU, primary language). Owner: Sahana
- [x] `app/eas.json` created (add ascAppId + appleTeamId under submit.production.ios). Owner: Victoria
- [ ] `eas build --platform ios --profile production`; `eas submit --platform ios`. Owner: Victoria
- [ ] Production env vars via EAS secrets. Confirm no `EXPO_PUBLIC_ANTHROPIC_API_KEY` in app/.env or bundle, and the key is rotated (SECURITY.md Release Blocker #1). Owner: Sahana (rotate) / Victoria (verify)

## Testing
- [ ] TestFlight internal testing (up to 100 internal testers, no review). Owner: Victoria
- [ ] TestFlight external testing (requires Beta App Review; add test info and demo account). Owner: Sahana
- [ ] Verify on physical iPhone; run SECURITY.md release blockers (RLS matrix, private buckets, EXIF strip, deletion job). Owner: Victoria

## Policy and compliance
- [ ] Lawyer review of PRIVACY_POLICY.md and TERMS_OF_SERVICE.md (all `> LEGAL REVIEW:` items). Owner: Lawyer
- [ ] Publish live URLs: https://outft.app/privacy, /terms, /support, and marketing page (must load without login). Owner: Victoria / Sahana
- [ ] Support email monitored: sahana@outft.app (or support@). Owner: Sahana
- [ ] Complete App Privacy answers (PRIVACY_NUTRITION_LABEL.md) and age rating (AGE_RATING.md). Owner: Sahana (Lawyer to confirm)
- [ ] **Account deletion in-app** (Guideline 5.1.1(v)): easy to find, deletes data not just deactivates; web deletion link or email option. Owner: Victoria
- [ ] **UGC (Guideline 1.2):** ToS acceptance, content filtering, **in-app report** (TODO, not built), block (exists in schema; verify UI), published contact, timely action on reports. Owner: Victoria / Sahana
- [ ] In-app AI data-sharing disclosure and consent before sending photos to Anthropic (5.1.1/5.1.2). Owner: Victoria / Lawyer
- [ ] If third-party login (Google etc.) is added: add Sign in with Apple (4.8). Owner: Victoria
- [ ] Export compliance: answer encryption questions (exempt, HTTPS only); no annual self-classification beyond standard. Owner: Sahana
- [ ] Age gate / 16+ in EEA decision. Owner: Lawyer / Sahana
- [ ] Copyright/DMCA agent registration (if hosting UGC publicly). Owner: Lawyer

## Store listing
- [ ] Finalize LISTING.md copy, icon (1024x1024, no alpha), screenshots (SCREENSHOT_CHECKLIST.md). Owner: Sahana
- [ ] Fill demo account in REVIEW_NOTES.md, seed demo data, verify login works. Owner: Victoria
- [ ] Submit for review; choose release manually. Owner: Sahana (note: agents may not submit to Apple without owner approval; PRODUCT_SPEC REQ-PRIN-010)
- [ ] Post-launch: monitor Sentry/logs, review reports daily, respond to reviews. Owner: Sahana
