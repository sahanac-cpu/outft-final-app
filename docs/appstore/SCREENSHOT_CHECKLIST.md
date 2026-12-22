# Screenshot Checklist

## Required sizes (App Store Connect, 2026)
Apple requires 1-10 screenshots in PNG/JPEG, no alpha. Provide the largest size; smaller sizes scale down when accepted.

| Device class | Size (portrait px) | Required? |
|---|---|---|
| iPhone 6.9" (16/17 Pro Max) | 1320 x 2868 (also 1290 x 2796) | **Required** |
| iPhone 6.5" (11 Pro Max, XS Max) | 1284 x 2778 (or 1242 x 2688) | Required only if 6.9" not provided; provide as fallback |
| iPad 13" | 2064 x 2752 (or 2048 x 2732) | **Required if the app supports iPad** |

Current status: `app/app.json` has `"ios": { "supportsTablet": true }`. Either (a) set `supportsTablet: false` (recommended for v1, since the UI is portrait phone-only) to skip iPad screenshots, or (b) leave true and capture iPad 13" screenshots. Decide before the first build. With supportsTablet=false, no iPad screenshots are needed.

## Screens to capture (6)
1. **Home / daily log** with streak counter (hook: "Keep your streak").
2. **Capture / upload outfit** with caption and category.
3. **Style DNA breakdown** (the hero; show colors, aesthetic, silhouettes).
4. **Style twins match** screen.
5. **Recommendations** screen.
6. **Profile / archive** (outfit grid, streak, followers).

## Tips
- Use demo account data with good-looking, rights-cleared photos (no real users' photos, no minors, no third-party brands/logos prominently).
- Add short headline captions over the device frame (e.g., "Snap your fit", "Get your Style DNA", "Find your style twins").
- No status-bar clutter: 9:41, full battery, no notifications.
- Capture from the iOS Simulator (iPhone 17 Pro Max) via `xcrun simctl io booted screenshot`.
- Optional: 15-30s app preview video (same device sizes).
