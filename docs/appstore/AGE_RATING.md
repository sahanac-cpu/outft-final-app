# Age Rating Questionnaire

**Expected result: 12+** (4+ is not realistic because of UGC and open-ended AI output; consider 13+/16+ tiers under Apple's updated age-rating system, which adds 13+, 16+, 18+).

Note: Apple's updated questionnaire (2025+) asks about in-app controls, capabilities, medical/wellness, and content. Re-check the current form in App Store Connect; answers below are the intended ones.

| Question | Answer | Reason |
|---|---|---|
| Cartoon/fantasy violence, realistic violence, gun/weapon content | None | Fashion content |
| Sexual content or nudity | None | Prohibited by Terms; photos are clothed outfits. Moderation required |
| Profanity or crude humor | None | Possible in user captions/bios, moderated; if asked, "Infrequent/Mild" is the cautious answer |
| Alcohol, tobacco, drug references | None | |
| Mature/suggestive themes | None (Infrequent/Mild if UGC could include) | |
| Horror/fear themes | None | |
| Medical/treatment information | None | |
| Gambling / contests | None | Streaks are not gambling; no loot boxes |
| Unrestricted web access | No | |
| User-generated content | Yes | Usernames, bios, captions, photos, follows |
| Messaging / chat between users | No (confirm; spec excludes chat) | |
| Advertising | No | |
| Parental controls / age assurance | None in-app (13+ self-declared) | |
| Generative AI / chatbot features | Yes: photo analysis text produced by Claude; not an open chatbot | |

## Justification
- UGC with moderation: 12+ is typical for social/UGC apps with block/report/filter; set 13+ if available since our minimum age is 13.
- AI features: the model returns structured outfit analysis, not freeform chat; but output is generated and can be imperfect, so disclose in listing and Review Notes.
- Do NOT select a 4+ rating. It would contradict Guideline 1.2 UGC expectations.
- Region: EEA minimum age 16 in our Terms; Apple age rating is separate. Consider an in-app age gate.

> LEGAL REVIEW: Confirm the age-rating answers and in-app age gate for under-16 in the EEA and any state laws (e.g., Texas/Utah app store age laws) that may apply.
