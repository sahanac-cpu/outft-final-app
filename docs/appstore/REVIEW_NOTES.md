# App Review Notes (paste into App Store Connect > App Review Information)

## Demo account
- Email: `TODO_DEMO_EMAIL` (to be filled)
- Password: `TODO_DEMO_PASSWORD` (to be filled)
- Pre-seeded with outfits, streak, follows, and Style DNA so every screen is populated. Do not use real user data.
- Contact for review: sahana@outft.app (phone: TODO)

## About
outft lets users log a daily outfit photo, see a Claude-generated "Style DNA" breakdown, match with style twins, and get recommendations. Daily streaks track logging.

## How to test
1. **Sign in / sign up:** email via Supabase Auth. Use the demo account above, or sign up and confirm the email/OTP (TODO: describe which method ships).
2. **Onboarding:** pick username, display name, bio; answer the style-personality questions.
3. **Log an outfit:** Home > Add/Camera. Grant camera or photo-library permission, select a photo, add caption and category, submit. A streak counter updates.
4. **Style DNA:** after analysis completes (a few seconds), open Style DNA to see the breakdown. Needs a few outfits for richer results; demo account has these.
5. **Style twins and follows:** open the Twins tab, follow a user.
6. **Recommendations:** open Recs.
7. **Block a user:** open another user's profile > Block. Blocked users disappear from the blocker's view.
8. **Delete account:** Settings > Account > Delete account (confirms, then removes data and signs out).
9. **Export:** Settings > Export my data (or email sahana@outft.app).

## AI and data disclosure
Outfit photos (and captions/answers) are sent from our server to Anthropic's Claude API to generate the analysis. This is disclosed in the Privacy Policy, listing, and (TODO: add in-app consent/notice before first analysis, per Guidelines 5.1.1/5.1.2(i) on sharing personal data with third-party AI). Photos are stored in private Supabase Storage; location metadata is stripped. No ads, no tracking, no data sale.

## Account deletion (Guideline 5.1.1(v))
Settings > Account > Delete account. Deletes database records and stored photos and revokes sessions. (TODO: confirm exact menu path in the final build.)

## UGC moderation (Guideline 1.2)
- Terms of Service prohibit objectionable content, accepted at signup.
- **Block:** users can block others (`user_blocks` table; block overrides all social visibility).
- **Report: TODO.** An in-app report content/user flow is not built yet (`reports` and `moderation_actions` tables are P1 in the schema). Must ship before submission, or describe exactly why not needed.
- Moderation contact and takedown: sahana@outft.app; we aim to act within 24 hours (TODO: confirm process/owner).
- Outfit photos are private by default; only content a user chooses to expose is visible to others (TODO: confirm in shipped build).

## Other
- No Sign in with Apple needed currently (email auth only, no third-party/social login). If Google/other login is added, add Sign in with Apple (Guideline 4.8).
- No in-app purchases. No ads. No tracking (no ATT prompt).
- Encryption: uses only standard HTTPS (exempt; `ITSAppUsesNonExemptEncryption` = false).
- Min age 13.
