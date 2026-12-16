# 🔒 Privacy overview — pre-launch draft

Ultimate Migaku Exporter (UME) is an unofficial tool maintained by Armand3743. This overview describes the current release candidate and is not a finalized public privacy notice.

## Data processing

UME reads local Migaku Memory cards, vocabulary, review history and related metadata to produce export files. Preferences, export history, media cache and the optional frequency dictionary are stored locally where browser storage permits. The tool does not send its own usage telemetry or operate an account or payment server.

When media is requested, UME uses the existing signed-in Migaku Firebase session: refresh requests go to Google's Firebase token endpoint (securetoken.googleapis.com), and access tokens and media paths go to Migaku's media endpoint (file-sync-worker-api.migaku.com). The userscript loads pinned SQL.js and JSZip libraries from CDNJS. These external services have separate privacy practices.

Export files remain with you unless you choose to share or upload them. Removing browser site data may clear preferences, export ledgers and frequency dictionaries; downloaded files must be deleted separately.

## Optional support

Ko-fi handles donations and messages under its own privacy policy. The maintainer verifies donations manually and sends signed supporter codes to donors who request them. A code contains a random identifier and issuance timestamp, not a donor name, email or payment amount. UME verifies and stores the code locally, and users may remove it. Codes can be shared and cannot automatically be revoked following a refund.

## Contact

For project questions or bugs, use the repository issue tracker when it is publicly available. Do not post private learning data, exported decks, credentials, tokens or donor information in an issue. Final contact details, retention arrangements and public privacy notice will be reviewed before launch.
