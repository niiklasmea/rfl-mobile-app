# Release versions

For each public update, include one concise German and English notice with emojis in release-groups.json. Use a stable ID for the release and the matching action. Verify the generated and live release-notes.json feed contains the notice exactly once. The scheduled push worker uses the same feed for opted-in phones. Avoid sending a second broadcast.

Use 0–9 for the minor and patch components. After 1.4.9 comes 1.5.0; after 1.9.9 comes 2.0.0.
Use `node scripts/release-version.cjs --dry-run` to preview the next version, then `node scripts/release-version.cjs` to update package.json and the app footer together. Run it once per release, before the release commit.
Run `node scripts/release-version.cjs --check` before publishing. Keep the Git release tag equal to `v` plus the package version. Do not rename existing historical releases.

The Discord bot uses the English bell text with one @everyone, a prominent version and # on each line. After a release, verify one sent row in rfl_discord_outbox and the live feed. Never manually duplicate an announcement.
