<div align="center">

# Ultimate Migaku Exporter

### Your learning data, your choice.

Export your Migaku Memory decks to Anki, take your vocabulary with you, and make the most of your immersion.

![Version](https://img.shields.io/badge/version-1.0.0-ff773b?style=flat-square)
![Userscript](https://img.shields.io/badge/userscript-v1.0.0-e91650?style=flat-square)
![Desktop and mobile](https://img.shields.io/badge/desktop%20%26%20mobile-8b5cf6?style=flat-square)
![Community project](https://img.shields.io/badge/community-project-2ea043?style=flat-square)
[![License](https://img.shields.io/badge/license-GPL--3.0-blue?style=flat-square)](LICENSE)

[✨ Features](#-features) · [📦 Installation](#-installation) · [🔁 Batch card fronts](#-change-card-fronts-in-bulk-in-anki) · [📊 Frequency order](#-frequency-order) · [❓ FAQ](#-faq) · [❤️ Support](#-support)

<img src="docs/screenshots/v1/deck-export.png" alt="Ultimate Migaku Exporter deck export interface" width="300">
<img src="docs/screenshots/v1/wordlists.png" alt="Wordlist exporter with light appearance" width="300">

**Made by Armand3743**

</div>

> **🎉 v1.0.0 is available.** UME is an independent personal project shared with the language-learning community. The userscript has been tested by the maintainer on desktop and mobile. Chrome and Firefox store extensions are planned.

<div align="center">

[**📥 Download userscript**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) · [**📄 TXT source**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) · [**📦 Releases**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases)

</div>

---

## ✨ Features

| | Feature | What it does |
| :--: | :-- | :-- |
| 🃏 | **Anki deck export** | Export your own Migaku Memory cards as Anki `.apkg` packages with supported fields, note types and media. |
| 📚 | **Multi-deck selection** | Search and filter decks by language, select multiple decks, export separately or merge into one package. |
| 🗂️ | **Custom destination** | Choose the destination Anki deck or a nested deck using `Parent::Child`. |
| 🔄 | **Incremental exports** | Export new or edited cards only, with a full-export option when needed. |
| 🧠 | **Review history & scheduling** | Transfer supported review events, due dates and intervals, with an audit report for verification. |
| 🇯🇵 | **Japanese card fronts** | Automatic mode or selectable sentence/vocabulary and reading/listening fronts. |
| 🖼️ | **Images & audio** | Include either independently, adjust conversion quality and file size, or choose presets. |
| ⚡ | **Performance modes** | Battery saver, Balanced, Turbo and Maximum; adaptive parallel retrieval and progress indicators. |
| 🚀 | **Quick Export** | Hold the main exporter button for half a second to reuse saved deck selections and export settings. |
| 🏷️ | **Anki tags** | Custom tags plus optional automatic source deck, language, card type and mining-date tags. |
| 📊 | **Frequency ordering** | Sort newly exported Anki cards and vocabulary from most common to least common. |
| 📁 | **Frequency dictionary ZIPs** | Import Yomitan/Yomichan frequency ZIPs directly, or use TXT, CSV and TSV. |
| 📝 | **Vocabulary export** | Export supported vocabulary categories and statuses as TXT, CSV or both. |
| 📋 | **Wordlist organization** | Language filters, combined/separate categories, deduplicated TXT, ZIP packaging and incremental export history. |
| 📥 | **Known Words import guide** | Step-by-step instructions for using Migaku's own bulk word-entry feature on mobile and desktop. |
| 🎨 | **Appearance** | Dark, Light and System themes, responsive layouts and remembered preferences. |
| 💾 | **Local persistence** | Keep export history, preferences and frequency lists locally when browser storage permits. |
| ✅ | **Ready notification** | A short notification confirms that UME has successfully loaded. |
| 🔔 | **Userscript updates** | Standard userscript-manager update metadata points to the latest stable GitHub release. |
| 💖 | **Donator badge** | Optional signed supporter codes unlock a cosmetic emblem with a thank-you tooltip. |

## 📦 Installation

### Userscript — v1.0.0

The first stable release is a userscript for compatible desktop and mobile browsers. Download it directly below, or find all release assets and checksums on the [Releases page](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest).

1. Install a compatible userscript manager, such as Violentmonkey or Tampermonkey.
2. Open the [**`.user.js` download**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) and confirm installation, or copy the [identical TXT source](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) into a new script and save.
3. Sign in at [study.migaku.com](https://study.migaku.com/) and open Memory.
4. After the readiness notification, press **Migaku Exporter** above your decks.

Disable older exporter copies to avoid conflicts. Start with a small sample and verify the imported cards before relying on migrated data.

### Browser extensions — coming soon

| Browser | Availability |
| :-- | :-- |
| 🟠 Firefox / Firefox for Android | Planned; testing and store approval pending |
| 🌐 Chrome / compatible Chromium browsers | Planned; testing and store approval pending |

Native extension packages are not distributed in this repository yet.

---

## 🃏 Decks & Anki exports

Select the decks you want, choose a destination, and customize the export to suit your study workflow.

<div align="center">

<img src="docs/screenshots/v1/deck-picker.png" alt="Search and select Migaku Memory decks" width="290">
<img src="docs/screenshots/v1/card-front.png" alt="Japanese card front settings" width="290">
<img src="docs/screenshots/v1/media-settings.png" alt="Media quality settings" width="290">

<sub>Deck selection · Japanese card fronts · Media settings</sub>

</div>

### 🇯🇵 Familiar Migaku Japanese Anki cards

UME exports Japanese cards using the official **Migaku Japanese** note type as its foundation, preserving the original field names and familiar card appearance, with UME-specific adjustments for card-front selection and a translation reveal button. Translation content and its original formatting are preserved without an automatically inserted blank line before literal glosses.

The note type is designed to work with the [official Migaku Anki Add-on](https://github.com/migaku-official/Migaku-Anki-Addon) ([AnkiWeb installation](https://ankiweb.net/shared/info/1846879528)), including its desktop note-type customization options. The add-on is optional for basic review. Add-on updates may replace customized templates, and compatibility with every Anki/add-on version has not yet been verified.

<div align="center">

| Sentence · front | Sentence · back |
| :---: | :---: |
| <img src="docs/screenshots/anki/sentence-front.png" alt="Sentence reading card front" width="300"> | <img src="docs/screenshots/anki/sentence-back.png" alt="Sentence reading card back" width="300"> |
| **Vocabulary · front** | **Vocabulary · back** |
| <img src="docs/screenshots/anki/vocabulary-front.png" alt="Vocabulary reading card front" width="300"> | <img src="docs/screenshots/anki/vocabulary-back.png" alt="Vocabulary reading card back" width="300"> |

</div>

<sub>Browser captures of the actual v1.0.0 bundled Anki template using synthetic Japanese examples, without personal data or media. These are template previews, not live Anki screenshots; rendering and add-on controls may differ by device.</sub>


### 🔁 Change card fronts in bulk in Anki

Already exported your cards? You can switch their reading/listening or sentence/vocabulary modes directly in Anki, **without re-exporting, creating new cards or resetting review history**. No additional add-on is required for this method.

The UME-bundled Migaku Japanese template uses two fields to control the card front:

| Card mode | `Is Vocabulary Card` | `Is Audio Card` |
| :-- | :--: | :--: |
| Sentence reading | Empty | Empty |
| Vocabulary reading | `1` | Empty |
| Sentence listening | Empty | `1` |
| Vocabulary listening | `1` | `1` |

**Example: change a whole deck to sentence listening cards**

1. On desktop Anki, open **Browse** and select your deck. Restrict the results to notes using the UME-customized Migaku Japanese note type (and the cards you actually want to change).
2. Select the desired rows with `Ctrl+A` (Windows/Linux) or `Cmd+A` (macOS), or select a smaller group.
3. Open **Notes → Find and Replace**.
4. **Check “Treat input as regular expression”** — it is unchecked by default in Anki. Also keep **Selected notes only** checked.
5. Apply these two Find and Replace operations separately:

| Setting | Operation 1: sentence mode | Operation 2: listening mode |
| :-- | :-- | :-- |
| Find | `^.*<div align="center">

# Ultimate Migaku Exporter

### Your learning data, your choice.

Export your Migaku Memory decks to Anki, take your vocabulary with you, and make the most of your immersion.

![Version](https://img.shields.io/badge/version-1.0.0-ff773b?style=flat-square)
![Userscript](https://img.shields.io/badge/userscript-v1.0.0-e91650?style=flat-square)
![Desktop and mobile](https://img.shields.io/badge/desktop%20%26%20mobile-8b5cf6?style=flat-square)
![Community project](https://img.shields.io/badge/community-project-2ea043?style=flat-square)
[![License](https://img.shields.io/badge/license-GPL--3.0-blue?style=flat-square)](LICENSE)

[✨ Features](#-features) · [📦 Installation](#-installation) · [📊 Frequency order](#-frequency-order) · [❓ FAQ](#-faq) · [❤️ Support](#-support)

<img src="docs/screenshots/v1/deck-export.png" alt="Ultimate Migaku Exporter deck export interface" width="300">
<img src="docs/screenshots/v1/wordlists.png" alt="Wordlist exporter with light appearance" width="300">

**Made by Armand3743**

</div>

> **🎉 v1.0.0 is available.** UME is an independent personal project shared with the language-learning community. The userscript has been tested by the maintainer on desktop and mobile. Chrome and Firefox store extensions are planned.

<div align="center">

[**📥 Download userscript**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) · [**📄 TXT source**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) · [**📦 Releases**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases)

</div>

---

## ✨ Features

| | Feature | What it does |
| :--: | :-- | :-- |
| 🃏 | **Anki deck export** | Export your own Migaku Memory cards as Anki `.apkg` packages with supported fields, note types and media. |
| 📚 | **Multi-deck selection** | Search and filter decks by language, select multiple decks, export separately or merge into one package. |
| 🗂️ | **Custom destination** | Choose the destination Anki deck or a nested deck using `Parent::Child`. |
| 🔄 | **Incremental exports** | Export new or edited cards only, with a full-export option when needed. |
| 🧠 | **Review history & scheduling** | Transfer supported review events, due dates and intervals, with an audit report for verification. |
| 🇯🇵 | **Japanese card fronts** | Automatic mode or selectable sentence/vocabulary and reading/listening fronts. |
| 🖼️ | **Images & audio** | Include either independently, adjust conversion quality and file size, or choose presets. |
| ⚡ | **Performance modes** | Battery saver, Balanced, Turbo and Maximum; adaptive parallel retrieval and progress indicators. |
| 🚀 | **Quick Export** | Hold the main exporter button for half a second to reuse saved deck selections and export settings. |
| 🏷️ | **Anki tags** | Custom tags plus optional automatic source deck, language, card type and mining-date tags. |
| 📊 | **Frequency ordering** | Sort newly exported Anki cards and vocabulary from most common to least common. |
| 📁 | **Frequency dictionary ZIPs** | Import Yomitan/Yomichan frequency ZIPs directly, or use TXT, CSV and TSV. |
| 📝 | **Vocabulary export** | Export supported vocabulary categories and statuses as TXT, CSV or both. |
| 📋 | **Wordlist organization** | Language filters, combined/separate categories, deduplicated TXT, ZIP packaging and incremental export history. |
| 📥 | **Known Words import guide** | Step-by-step instructions for using Migaku's own bulk word-entry feature on mobile and desktop. |
| 🎨 | **Appearance** | Dark, Light and System themes, responsive layouts and remembered preferences. |
| 💾 | **Local persistence** | Keep export history, preferences and frequency lists locally when browser storage permits. |
| ✅ | **Ready notification** | A short notification confirms that UME has successfully loaded. |
| 🔔 | **Userscript updates** | Standard userscript-manager update metadata points to the latest stable GitHub release. |
| 💖 | **Donator badge** | Optional signed supporter codes unlock a cosmetic emblem with a thank-you tooltip. |

## 📦 Installation

### Userscript — v1.0.0

The first stable release is a userscript for compatible desktop and mobile browsers. Download it directly below, or find all release assets and checksums on the [Releases page](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest).

1. Install a compatible userscript manager, such as Violentmonkey or Tampermonkey.
2. Open the [**`.user.js` download**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) and confirm installation, or copy the [identical TXT source](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) into a new script and save.
3. Sign in at [study.migaku.com](https://study.migaku.com/) and open Memory.
4. After the readiness notification, press **Migaku Exporter** above your decks.

Disable older exporter copies to avoid conflicts. Start with a small sample and verify the imported cards before relying on migrated data.

### Browser extensions — coming soon

| Browser | Availability |
| :-- | :-- |
| 🟠 Firefox / Firefox for Android | Planned; testing and store approval pending |
| 🌐 Chrome / compatible Chromium browsers | Planned; testing and store approval pending |

Native extension packages are not distributed in this repository yet.

---

## 🃏 Decks & Anki exports

Select the decks you want, choose a destination, and customize the export to suit your study workflow.

<div align="center">

<img src="docs/screenshots/v1/deck-picker.png" alt="Search and select Migaku Memory decks" width="290">
<img src="docs/screenshots/v1/card-front.png" alt="Japanese card front settings" width="290">
<img src="docs/screenshots/v1/media-settings.png" alt="Media quality settings" width="290">

<sub>Deck selection · Japanese card fronts · Media settings</sub>

</div>

### 🇯🇵 Familiar Migaku Japanese Anki cards

UME exports Japanese cards using the official **Migaku Japanese** note type as its foundation, preserving the original field names and familiar card appearance, with UME-specific adjustments for card-front selection and a translation reveal button. Translation content and its original formatting are preserved without an automatically inserted blank line before literal glosses.

The note type is designed to work with the [official Migaku Anki Add-on](https://github.com/migaku-official/Migaku-Anki-Addon) ([AnkiWeb installation](https://ankiweb.net/shared/info/1846879528)), including its desktop note-type customization options. The add-on is optional for basic review. Add-on updates may replace customized templates, and compatibility with every Anki/add-on version has not yet been verified.

<div align="center">

| Sentence · front | Sentence · back |
| :---: | :---: |
| <img src="docs/screenshots/anki/sentence-front.png" alt="Sentence reading card front" width="300"> | <img src="docs/screenshots/anki/sentence-back.png" alt="Sentence reading card back" width="300"> |
| **Vocabulary · front** | **Vocabulary · back** |
| <img src="docs/screenshots/anki/vocabulary-front.png" alt="Vocabulary reading card front" width="300"> | <img src="docs/screenshots/anki/vocabulary-back.png" alt="Vocabulary reading card back" width="300"> |

</div>

<sub>Browser captures of the actual v1.0.0 bundled Anki template using synthetic Japanese examples, without personal data or media. These are template previews, not live Anki screenshots; rendering and add-on controls may differ by device.</sub>


 | `^.*<div align="center">

# Ultimate Migaku Exporter

### Your learning data, your choice.

Export your Migaku Memory decks to Anki, take your vocabulary with you, and make the most of your immersion.

![Version](https://img.shields.io/badge/version-1.0.0-ff773b?style=flat-square)
![Userscript](https://img.shields.io/badge/userscript-v1.0.0-e91650?style=flat-square)
![Desktop and mobile](https://img.shields.io/badge/desktop%20%26%20mobile-8b5cf6?style=flat-square)
![Community project](https://img.shields.io/badge/community-project-2ea043?style=flat-square)
[![License](https://img.shields.io/badge/license-GPL--3.0-blue?style=flat-square)](LICENSE)

[✨ Features](#-features) · [📦 Installation](#-installation) · [📊 Frequency order](#-frequency-order) · [❓ FAQ](#-faq) · [❤️ Support](#-support)

<img src="docs/screenshots/v1/deck-export.png" alt="Ultimate Migaku Exporter deck export interface" width="300">
<img src="docs/screenshots/v1/wordlists.png" alt="Wordlist exporter with light appearance" width="300">

**Made by Armand3743**

</div>

> **🎉 v1.0.0 is available.** UME is an independent personal project shared with the language-learning community. The userscript has been tested by the maintainer on desktop and mobile. Chrome and Firefox store extensions are planned.

<div align="center">

[**📥 Download userscript**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) · [**📄 TXT source**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) · [**📦 Releases**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases)

</div>

---

## ✨ Features

| | Feature | What it does |
| :--: | :-- | :-- |
| 🃏 | **Anki deck export** | Export your own Migaku Memory cards as Anki `.apkg` packages with supported fields, note types and media. |
| 📚 | **Multi-deck selection** | Search and filter decks by language, select multiple decks, export separately or merge into one package. |
| 🗂️ | **Custom destination** | Choose the destination Anki deck or a nested deck using `Parent::Child`. |
| 🔄 | **Incremental exports** | Export new or edited cards only, with a full-export option when needed. |
| 🧠 | **Review history & scheduling** | Transfer supported review events, due dates and intervals, with an audit report for verification. |
| 🇯🇵 | **Japanese card fronts** | Automatic mode or selectable sentence/vocabulary and reading/listening fronts. |
| 🖼️ | **Images & audio** | Include either independently, adjust conversion quality and file size, or choose presets. |
| ⚡ | **Performance modes** | Battery saver, Balanced, Turbo and Maximum; adaptive parallel retrieval and progress indicators. |
| 🚀 | **Quick Export** | Hold the main exporter button for half a second to reuse saved deck selections and export settings. |
| 🏷️ | **Anki tags** | Custom tags plus optional automatic source deck, language, card type and mining-date tags. |
| 📊 | **Frequency ordering** | Sort newly exported Anki cards and vocabulary from most common to least common. |
| 📁 | **Frequency dictionary ZIPs** | Import Yomitan/Yomichan frequency ZIPs directly, or use TXT, CSV and TSV. |
| 📝 | **Vocabulary export** | Export supported vocabulary categories and statuses as TXT, CSV or both. |
| 📋 | **Wordlist organization** | Language filters, combined/separate categories, deduplicated TXT, ZIP packaging and incremental export history. |
| 📥 | **Known Words import guide** | Step-by-step instructions for using Migaku's own bulk word-entry feature on mobile and desktop. |
| 🎨 | **Appearance** | Dark, Light and System themes, responsive layouts and remembered preferences. |
| 💾 | **Local persistence** | Keep export history, preferences and frequency lists locally when browser storage permits. |
| ✅ | **Ready notification** | A short notification confirms that UME has successfully loaded. |
| 🔔 | **Userscript updates** | Standard userscript-manager update metadata points to the latest stable GitHub release. |
| 💖 | **Donator badge** | Optional signed supporter codes unlock a cosmetic emblem with a thank-you tooltip. |

## 📦 Installation

### Userscript — v1.0.0

The first stable release is a userscript for compatible desktop and mobile browsers. Download it directly below, or find all release assets and checksums on the [Releases page](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest).

1. Install a compatible userscript manager, such as Violentmonkey or Tampermonkey.
2. Open the [**`.user.js` download**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) and confirm installation, or copy the [identical TXT source](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) into a new script and save.
3. Sign in at [study.migaku.com](https://study.migaku.com/) and open Memory.
4. After the readiness notification, press **Migaku Exporter** above your decks.

Disable older exporter copies to avoid conflicts. Start with a small sample and verify the imported cards before relying on migrated data.

### Browser extensions — coming soon

| Browser | Availability |
| :-- | :-- |
| 🟠 Firefox / Firefox for Android | Planned; testing and store approval pending |
| 🌐 Chrome / compatible Chromium browsers | Planned; testing and store approval pending |

Native extension packages are not distributed in this repository yet.

---

## 🃏 Decks & Anki exports

Select the decks you want, choose a destination, and customize the export to suit your study workflow.

<div align="center">

<img src="docs/screenshots/v1/deck-picker.png" alt="Search and select Migaku Memory decks" width="290">
<img src="docs/screenshots/v1/card-front.png" alt="Japanese card front settings" width="290">
<img src="docs/screenshots/v1/media-settings.png" alt="Media quality settings" width="290">

<sub>Deck selection · Japanese card fronts · Media settings</sub>

</div>

### 🇯🇵 Familiar Migaku Japanese Anki cards

UME exports Japanese cards using the official **Migaku Japanese** note type as its foundation, preserving the original field names and familiar card appearance, with UME-specific adjustments for card-front selection and a translation reveal button. Translation content and its original formatting are preserved without an automatically inserted blank line before literal glosses.

The note type is designed to work with the [official Migaku Anki Add-on](https://github.com/migaku-official/Migaku-Anki-Addon) ([AnkiWeb installation](https://ankiweb.net/shared/info/1846879528)), including its desktop note-type customization options. The add-on is optional for basic review. Add-on updates may replace customized templates, and compatibility with every Anki/add-on version has not yet been verified.

<div align="center">

| Sentence · front | Sentence · back |
| :---: | :---: |
| <img src="docs/screenshots/anki/sentence-front.png" alt="Sentence reading card front" width="300"> | <img src="docs/screenshots/anki/sentence-back.png" alt="Sentence reading card back" width="300"> |
| **Vocabulary · front** | **Vocabulary · back** |
| <img src="docs/screenshots/anki/vocabulary-front.png" alt="Vocabulary reading card front" width="300"> | <img src="docs/screenshots/anki/vocabulary-back.png" alt="Vocabulary reading card back" width="300"> |

</div>

<sub>Browser captures of the actual v1.0.0 bundled Anki template using synthetic Japanese examples, without personal data or media. These are template previews, not live Anki screenshots; rendering and add-on controls may differ by device.</sub>


 |
| Replace with | Leave completely empty | `1` |
| In | Is Vocabulary Card | Is Audio Card |
| Treat input as regular expression | Checked | Checked |
| Selected notes only | Checked | Checked |

The regular expression `^.*<div align="center">

# Ultimate Migaku Exporter

### Your learning data, your choice.

Export your Migaku Memory decks to Anki, take your vocabulary with you, and make the most of your immersion.

![Version](https://img.shields.io/badge/version-1.0.0-ff773b?style=flat-square)
![Userscript](https://img.shields.io/badge/userscript-v1.0.0-e91650?style=flat-square)
![Desktop and mobile](https://img.shields.io/badge/desktop%20%26%20mobile-8b5cf6?style=flat-square)
![Community project](https://img.shields.io/badge/community-project-2ea043?style=flat-square)
[![License](https://img.shields.io/badge/license-GPL--3.0-blue?style=flat-square)](LICENSE)

[✨ Features](#-features) · [📦 Installation](#-installation) · [📊 Frequency order](#-frequency-order) · [❓ FAQ](#-faq) · [❤️ Support](#-support)

<img src="docs/screenshots/v1/deck-export.png" alt="Ultimate Migaku Exporter deck export interface" width="300">
<img src="docs/screenshots/v1/wordlists.png" alt="Wordlist exporter with light appearance" width="300">

**Made by Armand3743**

</div>

> **🎉 v1.0.0 is available.** UME is an independent personal project shared with the language-learning community. The userscript has been tested by the maintainer on desktop and mobile. Chrome and Firefox store extensions are planned.

<div align="center">

[**📥 Download userscript**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) · [**📄 TXT source**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) · [**📦 Releases**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases)

</div>

---

## ✨ Features

| | Feature | What it does |
| :--: | :-- | :-- |
| 🃏 | **Anki deck export** | Export your own Migaku Memory cards as Anki `.apkg` packages with supported fields, note types and media. |
| 📚 | **Multi-deck selection** | Search and filter decks by language, select multiple decks, export separately or merge into one package. |
| 🗂️ | **Custom destination** | Choose the destination Anki deck or a nested deck using `Parent::Child`. |
| 🔄 | **Incremental exports** | Export new or edited cards only, with a full-export option when needed. |
| 🧠 | **Review history & scheduling** | Transfer supported review events, due dates and intervals, with an audit report for verification. |
| 🇯🇵 | **Japanese card fronts** | Automatic mode or selectable sentence/vocabulary and reading/listening fronts. |
| 🖼️ | **Images & audio** | Include either independently, adjust conversion quality and file size, or choose presets. |
| ⚡ | **Performance modes** | Battery saver, Balanced, Turbo and Maximum; adaptive parallel retrieval and progress indicators. |
| 🚀 | **Quick Export** | Hold the main exporter button for half a second to reuse saved deck selections and export settings. |
| 🏷️ | **Anki tags** | Custom tags plus optional automatic source deck, language, card type and mining-date tags. |
| 📊 | **Frequency ordering** | Sort newly exported Anki cards and vocabulary from most common to least common. |
| 📁 | **Frequency dictionary ZIPs** | Import Yomitan/Yomichan frequency ZIPs directly, or use TXT, CSV and TSV. |
| 📝 | **Vocabulary export** | Export supported vocabulary categories and statuses as TXT, CSV or both. |
| 📋 | **Wordlist organization** | Language filters, combined/separate categories, deduplicated TXT, ZIP packaging and incremental export history. |
| 📥 | **Known Words import guide** | Step-by-step instructions for using Migaku's own bulk word-entry feature on mobile and desktop. |
| 🎨 | **Appearance** | Dark, Light and System themes, responsive layouts and remembered preferences. |
| 💾 | **Local persistence** | Keep export history, preferences and frequency lists locally when browser storage permits. |
| ✅ | **Ready notification** | A short notification confirms that UME has successfully loaded. |
| 🔔 | **Userscript updates** | Standard userscript-manager update metadata points to the latest stable GitHub release. |
| 💖 | **Donator badge** | Optional signed supporter codes unlock a cosmetic emblem with a thank-you tooltip. |

## 📦 Installation

### Userscript — v1.0.0

The first stable release is a userscript for compatible desktop and mobile browsers. Download it directly below, or find all release assets and checksums on the [Releases page](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest).

1. Install a compatible userscript manager, such as Violentmonkey or Tampermonkey.
2. Open the [**`.user.js` download**](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js) and confirm installation, or copy the [identical TXT source](https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.txt) into a new script and save.
3. Sign in at [study.migaku.com](https://study.migaku.com/) and open Memory.
4. After the readiness notification, press **Migaku Exporter** above your decks.

Disable older exporter copies to avoid conflicts. Start with a small sample and verify the imported cards before relying on migrated data.

### Browser extensions — coming soon

| Browser | Availability |
| :-- | :-- |
| 🟠 Firefox / Firefox for Android | Planned; testing and store approval pending |
| 🌐 Chrome / compatible Chromium browsers | Planned; testing and store approval pending |

Native extension packages are not distributed in this repository yet.

---

## 🃏 Decks & Anki exports

Select the decks you want, choose a destination, and customize the export to suit your study workflow.

<div align="center">

<img src="docs/screenshots/v1/deck-picker.png" alt="Search and select Migaku Memory decks" width="290">
<img src="docs/screenshots/v1/card-front.png" alt="Japanese card front settings" width="290">
<img src="docs/screenshots/v1/media-settings.png" alt="Media quality settings" width="290">

<sub>Deck selection · Japanese card fronts · Media settings</sub>

</div>

### 🇯🇵 Familiar Migaku Japanese Anki cards

UME exports Japanese cards using the official **Migaku Japanese** note type as its foundation, preserving the original field names and familiar card appearance, with UME-specific adjustments for card-front selection and a translation reveal button. Translation content and its original formatting are preserved without an automatically inserted blank line before literal glosses.

The note type is designed to work with the [official Migaku Anki Add-on](https://github.com/migaku-official/Migaku-Anki-Addon) ([AnkiWeb installation](https://ankiweb.net/shared/info/1846879528)), including its desktop note-type customization options. The add-on is optional for basic review. Add-on updates may replace customized templates, and compatibility with every Anki/add-on version has not yet been verified.

<div align="center">

| Sentence · front | Sentence · back |
| :---: | :---: |
| <img src="docs/screenshots/anki/sentence-front.png" alt="Sentence reading card front" width="300"> | <img src="docs/screenshots/anki/sentence-back.png" alt="Sentence reading card back" width="300"> |
| **Vocabulary · front** | **Vocabulary · back** |
| <img src="docs/screenshots/anki/vocabulary-front.png" alt="Vocabulary reading card front" width="300"> | <img src="docs/screenshots/anki/vocabulary-back.png" alt="Vocabulary reading card back" width="300"> |

</div>

<sub>Browser captures of the actual v1.0.0 bundled Anki template using synthetic Japanese examples, without personal data or media. These are template previews, not live Anki screenshots; rendering and add-on controls may differ by device.</sub>


 matches the entire field, including an empty field. Do not leave the **Find** box empty. Use the same expression for the other card modes, changing the replacement values according to the first table. Leave disabled fields empty, not `0`.

> **Tip:** Back up your collection and try this on a few notes first. Make sure the corresponding Sentence Audio or Word Audio field contains playable audio before switching to listening mode. Edits apply to notes, not individual card instances. Once verified, sync Anki to use your new card fronts on mobile as well.

This guide applies to the UME-customized note template. If another template or an add-on update replaces it, the two fields may behave differently. See [Anki's Find and Replace documentation](https://docs.ankiweb.net/browsing.html#find-and-replace).

### ⚡ Export the way you want

- **Full or incremental:** transfer everything, or just new and edited cards.
- **Separate or merged:** create individual APKGs or combine selected decks.
- **Media:** choose images, audio and conversion settings; use presets or custom quality.
- **Performance:** choose a mode appropriate for your device.
- **Delivery:** download APKGs or share/open them in Anki when supported.
- **Quick Export:** configure once, then hold the main button for 0.5 seconds.

### 🧠 Preserve your progress

UME migrates supported scheduling information and review history rather than treating every card as brand new. Each APKG includes a `migaku-srs.json` audit report. Migaku's proprietary memory state is not reconstructed; some historical intervals require approximation. Always verify imported cards and scheduling before deleting original data.

## 📊 Frequency order

Learn the most useful words first, even when your cards were mined in a different order.

<div align="center">
<img src="docs/screenshots/v1/frequency-order.png" alt="Frequency order controls with a small example list" width="360">
</div>

Upload a frequency dictionary directly. UME uses its ranks to order **new** Anki cards within each package and to sort TXT/CSV vocabulary exports. Previously reviewed cards retain their migrated schedules; unranked words go last.

| Format | How it is interpreted |
| :-- | :-- |
| `.zip` | Yomitan/Yomichan term frequency dictionary, including JPDB and Jiten formats |
| `.txt` | One word per line, most common first |
| `.csv` / `.tsv` | Header `word,rank` (lower rank first) or `word,count` (higher count first) |

The active list is shared between Decks, Wordlists and Quick Export. It is stored locally in IndexedDB when available, so you normally only need to upload it once. Limits: 32 MB ZIP, 128 MB expanded metadata, 8 MB text and one million distinct terms. Normalized exact matching is used, including simple Japanese reading annotations; homographs use the best available frequency rather than being distinguished by reading.

**Anki setup:** use Sequential insertion, Ascending position gathering and Order gathered sorting, and verify an import with scheduling retained. UME does not globally reorder cards already in your collection. See [Anki's display order guide](https://docs.ankiweb.net/deck-options.html#display-order).

### 🌍 Find a frequency dictionary

| Resource | Coverage |
| :-- | :-- |
| [Kuuuube's dictionaries](https://github.com/Kuuuube/yomitan-dictionaries) | Japanese / JPDB |
| [Jiten](https://jiten.moe/frequency-dictionaries) | Japanese |
| [MarvNC's dictionary collection](https://github.com/MarvNC/yomitan-dictionaries) | Mandarin and other languages |
| [Leipzig to Yomitan](https://github.com/StefanVukovic99/leipzig-to-yomitan) | Multilingual lists, including Spanish |

Choose a term-frequency dictionary appropriate to the language you're exporting. UME does not bundle third-party frequency lists.

## 📝 Wordlists & vocabulary

<div align="center">
<img src="docs/screenshots/v1/wordlists.png" alt="Vocabulary category selection" width="330">
<img src="docs/screenshots/v1/wordlist-format.png" alt="Wordlist format and organization" width="330">
</div>

Take your vocabulary wherever you need it.

- Filter by language and supported categories such as Known, Learning, Tracked and Ignored.
- **TXT:** plain words, one per line, deduplicated.
- **CSV:** dictionary form, secondary field, part of speech, language and status metadata.
- Choose one format or both; combine categories or keep them separate.
- Multiple output files are bundled into a ZIP.
- Choose incremental or full export, with independent vocabulary export history.
- Apply optional frequency sorting. Explicit Unknown and deleted entries are excluded.

## 📥 Import Known Words into Migaku

UME includes a guide to Migaku's native word-entry feature — no direct changes to your learning statuses.

<div align="center">
<img src="docs/screenshots/v1/guide-mobile.png" alt="Mobile Known Words import instructions" width="285">
<img src="docs/screenshots/v1/guide-desktop.png" alt="Desktop extension Known Words import instructions" width="540">
</div>

1. Copy your vocabulary as plain text, one word per line or comma-separated.
2. Open the official Migaku app or browser extension and select the target language.
3. Open the Word Browser.
4. Find **Manually enter words** under the More options icon (three dots).
5. Paste the words, review the list and confirm in Migaku.

If a large list fails, try smaller batches. Menu labels may differ by app or browser extension version.

## 🎨 Made for desktop & mobile

The responsive interface includes Dark, Light and System appearance settings. Switch themes at any time. Your preferences, export history and frequency list are kept locally when storage is available.

<sub>All screenshots in this README are actual v1.0.0 Chromium captures using synthetic demonstration data. The supporter badge and frequency list are demonstration states; they contain no personal Migaku data.</sub>

---

## ❓ FAQ

<details>
<summary><b>How do supporter badges work?</b></summary>

Supporters can request a signed Donator code from the maintainer. The code is verified locally and unlocks a cosmetic badge. See the Support section below.
</details>

<details>
<summary><b>Will UME change or delete my Migaku cards?</b></summary>

The exporter reads your data to create local files. The import guide uses Migaku's own controls. It does not automatically write learning statuses or delete your cards.
</details>

<details>
<summary><b>Do I have to upload my frequency dictionary every time?</b></summary>

No. It is saved locally in IndexedDB when browser storage permits. You can remove it whenever you want. Clearing site data or browser storage eviction may remove the saved list.
</details>

<details>
<summary><b>Can I export only new cards?</b></summary>

Yes. The incremental export ledger remembers exported content and changes locally. A requested download is not proof of a successful import; use a full export if the previous transfer failed.
</details>

<details>
<summary><b>Will review history and frequency ordering work exactly like Migaku?</b></summary>

Not necessarily. Anki and Migaku have different scheduling systems. UME preserves supported history and due information and ranks new-card positions, but does not recreate proprietary memory state or reorder existing Anki cards. Verify a sample import first.
</details>

<details>
<summary><b>Does UME send my information to its developer?</b></summary>

There is no UME-operated telemetry, payment or badge-verification server. The exporter reads local Migaku data and uses existing Migaku and Firebase endpoints to retrieve media. The userscript loads pinned SQL.js and JSZip from CDNJS. See the [privacy overview](docs/PRIVACY.md).
</details>

<details>
<summary><b>Is UME affiliated with Migaku?</b></summary>

No. UME is an independent, unofficial community project.
</details>

## ❤️ Support

<div align="center">
<img src="docs/screenshots/v1/donator-badge.png" alt="Custom Donator emblem and supporter controls" width="320">

**Enjoying UME? A small tip helps keep the project growing. Every bit of support means a lot! ❤️**
</div>

Optional Ko-fi supporters can request a signed Donator code from the maintainer. Redeem it inside UME to display the custom badge; tap the emblem for a thank-you message.

The badge recognizes your support. Supporter codes are verified locally.

[Ko-fi](https://ko-fi.com/armand3743#checkoutModal) · [Report a bug / request a feature](https://github.com/Armand3743/Ultimate-Migaku-Exporter/issues)

## 🤝 Development & contributions

UME began as a personal tool for my own Japanese studies. I decided to share it with the community so other learners could benefit, too. Bug reports, constructive feedback and contributions are welcome. This is a spare-time project, so updates and support are best-effort.

The editable userscript source is in [`src/`](src/). Rebuild it with Node.js 22 or later:

```sh
node scripts/build-userscript.mjs
node --check builds/Ultimate-Migaku-Exporter.user.js
```

The build generates identical JavaScript and TXT copies plus SHA-256 checksums. Please use synthetic examples in issue reports; never attach private decks, login tokens or personal data.

## 📄 License & credits

The author's original UME contributions are offered under the [GNU General Public License v3.0](LICENSE). Third-party copyright notices and applicable licenses are retained. The source includes contributions derived from [SirOlaf's exporter](https://github.com/SirOlaf/migaku-anki-exporter) (MIT), [wa-ra-ki's exporter](https://github.com/wa-ra-ki/Migaku-Exporter), and a customized Migaku Japanese note type. The exact redistribution rights for the inherited wa-ra-ki contributions and embedded note template have not been independently confirmed. The GPL notice does not grant rights over material the author does not own; see [third-party credits and licensing](docs/THIRD-PARTY.md).

UME is unofficial and not affiliated with or endorsed by Migaku. Verify exported data before relying on it; this is not a full account backup or restoration system.

---

<div align="center">

**Made with ❤️ by Armand3743**

</div>
