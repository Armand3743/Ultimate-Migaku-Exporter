# Ultimate Migaku Exporter v1.1.0

A compatibility update based on the corrected v1.0.0 build. Existing users should update to receive the latest Migaku Japanese Notes template.

## Changes
- Restored the official Migaku Japanese Notes renderer and removed the custom plain-text parser bypass.
- Use Migaku's native `{...}` syntax for plain-text notes and AI explanations. See the README for Notes-only batch repair instructions for existing unwrapped prose.
- Includes the previous launcher-width and translation-spacing corrections.
- Bumped the userscript metadata and visible version to 1.1.0 so compatible script managers can detect the update.
- All existing export features, review-history migration, card-front modes, translation reveal, and supporter features are unchanged.

## Updating
Use your userscript manager's update check, or reinstall the latest .user.js file over the existing installation. Manual TXT installations may need manual replacement. This update changes future exports; it does not automatically rewrite note types or fields already in Anki. Back up your collection before importing or batch-editing notes.

## Downloads
- **Ultimate-Migaku-Exporter.user.js** — install with a compatible userscript manager
- **Ultimate-Migaku-Exporter.txt** — identical source for manual copy/paste
- **SHA256SUMS.txt** — verify file integrity

Chrome and Firefox store extensions are planned. UME is unofficial and not affiliated with Migaku. See the repository's LICENSE and third-party credits for licensing scope and unresolved upstream permissions.
