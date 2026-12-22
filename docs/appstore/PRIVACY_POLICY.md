# outft Privacy Policy

Version: 2026-11-15 (draft for App Store launch) | Effective date: November 15, 2026
Contact: sahana@outft.app

> LEGAL REVIEW: Entire document is a draft written from the app's actual data practices. A lawyer must review before publishing at https://outft.app/privacy. The source `lib/legal.ts` in /workspace/w/outft contains only version constants (no policy body), so this text is new. Keep PRIVACY_VERSION in sync when finalized.

## 1. Who we are
outft Inc, a Delaware corporation ("outft", "we", "us"), is the controller of personal data processed through the outft app.

> LEGAL REVIEW: Stripe Atlas incorporation is in progress. Confirm legal entity name, registered address, and that the entity exists before publishing. Add a postal address (required by several laws).

## 2. What we collect
- **Account data:** email address and authentication data, handled through Supabase Auth.
- **Profile data:** username, display name, bio, and optional avatar.
- **Style-personality answers:** your answers to onboarding/style quizzes.
- **Outfit photos:** images you upload, stored in private Supabase Storage buckets (not publicly accessible; accessed through short-lived signed links). We strip location (GPS) metadata from photos on your device before upload.
- **Outfit captions and categories** you add.
- **Style analysis:** results generated from your photos (your "Style DNA", style-twin matching signals, and recommendations).
- **Streak data:** daily logging activity and streak counts.
- **Social data:** who you follow / who follows you, and users you block.
- **Basic logs and diagnostics:** technical logs (such as request times, error reports, device/OS type). Logs are redacted so they do not contain photos, tokens, or email addresses.

We do not collect precise location, contacts, or advertising identifiers.

## 3. How we use it
- Provide the app: accounts, daily logging, streaks, follows.
- Generate your Style DNA breakdown, find style twins, and give recommendations.
- Keep the service secure, prevent abuse, and enforce our Terms.
- Respond to support requests and legal obligations.

We do not use your data for advertising and do not track you across other companies' apps or websites.

## 4. AI processing (Anthropic)
To analyze your outfit photos (and related captions/answers), we send them to Anthropic's Claude API through our servers. Photos are not sent directly from your device to Anthropic. Anthropic processes this data to return results to us. Per Anthropic's commercial terms, API inputs are not used to train its models by default.

> LEGAL REVIEW: Verify the current Anthropic commercial/API data-use and retention terms and sign any DPA. Confirm the "not used for training" statement is accurate for our account (including zero-data-retention status, if any) before publishing. Confirm whether analysis photos can contain biometric-like data (faces) and whether Illinois BIPA / Texas / Washington biometric laws or similar require specific notices or consent.

## 5. Sharing
We share data only with service providers who help us run outft, under contract:
- Supabase (database, authentication, file storage)
- Anthropic (AI analysis)
- Error monitoring / hosting providers as applicable (e.g., Sentry, Vercel)

Other users can see profile info and content you choose to make visible (e.g., username, display name, bio, streak, followers). Outfit photos and analyses are private unless you choose otherwise. We do not sell or share personal data for cross-context behavioral advertising. We may disclose data if required by law or to protect safety and rights.

> LEGAL REVIEW: Confirm the final list of subprocessors and what is visible to other users in the shipped version (the P0 spec keeps outfits private; follows/style twins imply some social visibility). Make section accurate to the shipped build.

## 6. Retention
We keep data while your account is active. When you delete your account, we delete your database records and stored photos, and revoke your sessions. Backups and logs may persist for a limited period before being overwritten.

> LEGAL REVIEW: State actual backup/log retention periods (TBD) and any legal-hold exceptions.

## 7. Your choices and rights
- **Delete your account:** in the app under Settings (Account deletion).
- **Export your data:** request in the app (Settings) or by emailing sahana@outft.app.
- **Access / correct:** edit your profile in the app, or email us.
- Depending on where you live (e.g., California, EEA/UK), you may have rights to access, correct, delete, port, restrict, or object to processing, and to withdraw consent. Email sahana@outft.app; we respond within 30 days (45 in some regions).
- You can remove photo/camera permission in iOS Settings at any time.

> LEGAL REVIEW: Add jurisdiction-specific sections (CCPA/CPRA, GDPR legal bases, UK GDPR, appeal rights for certain US states). Decide whether an EU/UK representative is required.

## 8. Children
outft is for users aged 13 and older. We do not knowingly collect data from children under 13. In the European Economic Area, users must be at least 16 (or the age of digital consent in their country).

> LEGAL REVIEW: COPPA compliance for a teen-oriented app, and age of digital consent per EU member state (13-16). Consider an in-app age gate and whether 16 in EEA is the right approach. Consider state teen-privacy/design-code laws (e.g., California, others).

## 9. Security
Private storage buckets, short-lived signed URLs, row-level security so users can only access their own data, encryption in transit, and log redaction. No system is perfectly secure.

## 10. International transfers
Our providers may process data in the United States and other countries.

> LEGAL REVIEW: Transfer mechanism (SCCs / DPF) for EEA/UK users and Supabase region selection.

## 11. Changes
We will update this policy as needed and post the new version with a new effective date; for material changes we will notify you in-app or by email.

## 12. Contact
outft Inc, sahana@outft.app
