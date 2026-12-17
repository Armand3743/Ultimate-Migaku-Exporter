# Ultimate Migaku Exporter v1.0.0

The first stable userscript release of UME, an independent personal project shared with the language-learning community.

## What's included
- Anki APKG deck export with media, supported scheduling and review history
- Multiple deck selection, merged or separate packages, destination decks and incremental exports
- Customizable Japanese card fronts, media settings, tags and Quick Export
- TXT/CSV vocabulary exports with language and status filters
- Frequency ordering using Yomitan ZIP, TXT, CSV or TSV dictionaries, saved locally when available
- Mobile and desktop import guides, themes and optional Donator badges

## v1.0.0 maintenance update
- The main exporter launcher now fills the native deck column on desktop and mobile, without widening on hover. No version-number change.

- Removed the automatic extra blank line before bracketed literal glosses in Japanese card translations. Original translation content and formatting are retained; the reveal button is unchanged.
- Restored the official Japanese Notes field renderer and removed UME’s plain-text parser bypass. Use Migaku’s native `{...}` raw-text syntax for prose and AI notes. Existing unwrapped prose may require the Notes-only Find and Replace described in the README. Card-front modes, translation reveal, and export behavior are unchanged.

## Downloads
- **Ultimate-Migaku-Exporter.user.js** — install with a compatible userscript manager
- **Ultimate-Migaku-Exporter.txt** — identical source for manual copy/paste
- **SHA256SUMS.txt** — verify file integrity

Chrome and Firefox store extensions are coming soon. Native browser packages are not part of this release.

## Important
The maintainer has tested deck and wordlist exports on desktop and mobile. Exact scheduling and frequency order can vary with Anki settings; test a small import before relying on migrated data. The author's original contributions are licensed under GPL-3.0; see the repository's LICENSE and third-party credits for scope and unresolved upstream permissions. UME is unofficial and not affiliated with Migaku.
