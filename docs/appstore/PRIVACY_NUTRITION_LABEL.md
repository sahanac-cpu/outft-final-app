# Apple App Privacy ("Nutrition Label") Answers

Tracking: **No.** outft does not use data to track users across other companies' apps/websites, has no ad SDKs, and shares nothing with data brokers. (Answer "No" to "Do you or your third-party partners use data for tracking?")

All collected data is **linked to the user** (tied to account), **not used for tracking**.
Third-party SDKs/providers (Supabase, Anthropic via our server, crash reporting) act as service providers; their collection must be declared by us.

| Apple data type | Collected? | Linked to user | Tracking | Purposes |
|---|---|---|---|---|
| Contact Info: Email Address | Yes | Yes | No | App Functionality (account/login), Customer Support |
| Contact Info: Name (display name) | Yes | Yes | No | App Functionality (profile) |
| Contact Info: Phone, Address | No | | | |
| Health & Fitness | No | | | |
| Financial Info | No | | | |
| Location (precise/coarse) | No (GPS stripped from photos) | | | |
| Sensitive Info | No | | | See note on photos below |
| Contacts | No | | | |
| User Content: Photos or Videos | Yes (outfit photos, avatar) | Yes | No | App Functionality (storage, AI analysis, matching, recs) |
| User Content: Other User Content | Yes (bio, captions, categories, style-personality answers) | Yes | No | App Functionality, Personalization |
| User Content: Customer Support | Only if users email us | Yes | No | Customer Support |
| Browsing History | No | | | |
| Search History | No (confirm if in-app search is logged) | | | |
| Identifiers: User ID | Yes (Supabase user ID, username) | Yes | No | App Functionality, Analytics (if analytics added) |
| Identifiers: Device ID | No (no IDFA/IDFV collected; confirm with SDK audit) | | | |
| Purchases | No (no IAP yet) | | | |
| Usage Data: Product Interaction | Yes (streaks, follows, blocks, logging activity) | Yes | No | App Functionality, Personalization |
| Usage Data: Advertising Data | No | | | |
| Usage Data: Other Usage Data | Only if analytics added | Yes | No | Analytics |
| Diagnostics: Crash Data / Performance Data | Yes if Sentry/logs are enabled | Not linked (strip user ID) or Linked (if user ID attached) | No | App Functionality / Analytics |
| Other Data Types | Style analysis results (Style DNA) derived from photos | Yes | No | Personalization, App Functionality |

## Notes
- Anthropic receives photos/captions through our servers purely to provide analysis (service provider); this is part of "collected" data, not a separate data-sharing for ads.
- Photos of faces: Apple's "Sensitive Info" and "Photos or Videos" categories; we do not infer race, orientation, or health. Keep the Claude prompt from inferring sensitive traits. Photos or Videos is the right declaration.
- Verify against final build: run an SDK audit (`npx expo-doctor`, review package.json dependencies, Sentry/analytics config) before submitting.
- Keep this table consistent with PRIVACY_POLICY.md.

> LEGAL REVIEW: Lawyer/privacy owner to confirm the labels match actual data flows; inaccurate labels are a rejection and compliance risk.
