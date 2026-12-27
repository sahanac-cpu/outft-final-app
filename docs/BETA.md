# outft. beta (branch beta-dec22)

Run: `cd app && npm i --legacy-peer-deps && npx expo start` (press `w` for web, or scan with Expo Go).

## What the beta does (live Supabase project "outft.")
- Identity-first onboarding (name + username -> style personality -> goals -> email/password), Supabase Auth, log in / log out, delete account (`delete_my_account` RPC).
- Capture/upload an outfit -> photo to private Storage bucket `outfits` -> Claude Style DNA via edge function `analyze-outfit` -> saved with `log_outfit` RPC.
- Daily streaks (`user_streaks`): current + longest, resets after a missed day, shown on Home and Profile.
- Style DNA = average of your analyses (`get_my_dna`). Style twins = cosine similarity of DNA across public profiles (`get_style_twins`). Feed of published fits (`get_feed`). Recommendations: followed people + twins + sponsored brands matched on DNA (`get_recommendations`). Follow/unfollow (`toggle_follow`).

## Backend changes (additive only): `supabase/migrations/0008`, `0009`; edge function `supabase/functions/analyze-outfit`.
## Needs: edge secret `ANTHROPIC_API_KEY` (Supabase dashboard > Edge Functions > Secrets).
## Not in beta: messages, comments, activity, Wrapped, premium purchase (screens still exist but are unlinked or demo).

## Dec 27 polish
- Forgot password flow (sends Supabase reset email; Site URL / redirect must be set in Supabase Auth settings).
- Sign-up resumes if a prior attempt created the auth user but not the profile.
- Cached live data for fast first paint; no mock name flash.
- iOS widget (`app/targets/widget`, via @bacons/apple-targets): streak + 7 day dots, tap opens camera (`outft://camera`). Needs an EAS/Xcode build with App Group `group.app.outft.ios` enabled on the Apple account.
- Migration 0010 (additive, applied to the project): outfit_comments, outfit_likes, saved_outfits, messages (all RLS) + can_see_outfit, get_conversations, get_profile_card, get_outfit_social. Comments, likes, saved boards, follows, messages/chat, other profiles, activity, badges and wrapped now use real data; mock people/chats removed from screens.
- Log out / delete account moved out of the Backlog tab (they were hard to find). Note: delete_my_account only tombstones + queues a deletion request; no job finalizes it yet.
