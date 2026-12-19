# AsikaGo Translation Guide: English to Filipino

For anyone, human or AI, translating AsikaGo UI strings into Filipino. Target reader: a Pasig City micro-entrepreneur reading on a phone. Target language: everyday Filipino, the Taglish people actually speak and text, not textbook Tagalog.

Status: draft researched 2026-12-20. The team lead (a native speaker) settles the open questions at the end. Claims marked `[S#]` cite Section 6. Rules marked `[team rule]` are our own choices.

---

## 1. Voice and register

**Recommendation: write casual-polite Filipino. Use `ka`/`mo`/`iyo`, leave `po` out of UI chrome, and write the way a helpful neighbor at the barangay hall would text you.**

| Rule | Do | Don't |
|---|---|---|
| Second person | `ka`, `mo`, `iyo` (`Tapos ka na`, `roadmap mo`, `para sa iyo`) | `kayo`, `ninyo`, `inyo` |
| `po` / `opo` | Leave it out of buttons, labels, badges, errors and loaders | `I-save po`, `Subukan po ulit` |
| App as "we" | `namin`/`kami` when the app does something alone (`Hindi namin ma-save`) | Passive robot voice (`Ang roadmap ay hindi na-load`) |
| Piko guiding the user | `natin` is fine when doing it together (`Simulan natin`) | Overusing `natin` for app actions |
| Register | Short everyday words: `puwede`, `lang`, `ulit`, `pero`, `kapag` | `maaari`, `lamang`, `muli`, `ngunit/subalit`, `sa pamamagitan ng` |
| Polite asks | `paki-` or a plain imperative (`Pakitingnan`, `Pumili sa baba`) | `Mangyaring...` (stiff, translated from "please") |
| Sentence shape | Verb first, no `ay` (`Na-save ang profile mo`) | `Ang profile mo ay na-save` |

Reasoning:
- Microsoft's Filipino guide tells translators to "use language that resembles conversation observed in everyday settings as opposed to the formal, technical language", to use `ka`/`iyo`, and to "not use formal 'kayo' or 'inyo'" [S1 §3.1, §3.1.2].
- `po` is a respect particle. Its absence is the unmarked default, not rudeness [S6, S7]. Repeated on every button, it reads as an over-polite call-center script. The PH app and agency pages we checked address users with plain "you" and use no `po` [S9, S10].
- The users include older sari-sari store owners, so the copy must never sound slangy or rude. The polite tone comes from soft words (`paki-`, `lang`, `muna`) and clear help, not from `po`. Whether Piko's own speech bubbles use `po` is an open question (Section 7).
- Pure formal Filipino reads as unnatural to most speakers in most situations, and Taglish is the everyday lingua franca [S5].

---

## 2. When English stays

### Rules

1. **Keep official names exactly as the agency prints them.** Document names, office names and acronyms stay in English with their original capitalization. Proper nouns keep their original spelling [S3]. Microsoft treats feature and product names as proper nouns kept in English [S1 §4.1.4].
2. **Keep the English word when people say it in English.** Ask: "Would a Pasig tindera say this word in English when talking to a cousin?" If yes, keep it. Borrowing an English word "does not necessarily imply the lack of the native equivalent", it often "conveys the message even better" [S1 §4.1.4]. Do not translate technical terms or transliterate them [S2].
3. **Never respell English loanwords Filipino-style.** Write `requirements`, not `rekwayrments`, and `item`, not `aytem`. Mozilla: "DO NOT transliterate" [S2]. Exception: established Filipino spellings people already read daily: `opisina`, `dokumento`, `litrato`, `ruta`, `papeles`, `proseso`, `kategorya`.
4. **Attach Filipino affixes with a hyphen.** `i-register`, `mag-apply`, `na-save`, `ma-load`, `nire-record`, `sine-save`. "Always separate the borrowed words from the Filipino prefix using a hyphen" [S1 §4.1.4, §4.1.16]. Repeat the first syllable for the progressive aspect: `nagda-download`, `sine-save`, `naglo-load` [S1 §4.1.4].
5. **Do not italicize or quote English words in the UI.** They are normal words in Taglish. `[team rule]`
6. **Use one translation per English term.** Follow the glossary in Section 3. If a term isn't listed, add it before using it. Facebook's translation tool also checks glossary terms for this reason [S11]. `[team rule]`

### Keep in English (never translate)

| Group | Terms |
|---|---|
| Agencies and offices | DTI, BIR, SEC, BPLO, BFP, CENRO, City Health Office, PhilSys, Pasig City Hall, barangay |
| Official documents | Barangay Business Clearance, Certificate of Business Name Registration, Business Permit (Mayor's Permit), Tax Order of Payment, Certificate of Conformance, Fire Safety Inspection Certificate, Sanitary Permit, Certificate of Registration (BIR Form 2303), Official Receipt, Occupancy Permit, Community Tax Certificate (cedula) |
| Business types | Sole Proprietorship, Partnership, Corporation, One Person Corporation, sari-sari store |
| Process words people use in English | requirements, permit, register, apply, claim (when it's the counter's word), online, upload, ID, TIN, form, fee, status, optional, certificate, confirmation, business name |
| App and tech words | account, guest, sign in, sign out, roadmap, step, save, load, edit, undo, upload, tab, link, mic, record, internet, Wi-Fi, OTP |
| Product names | AsikaGo, Piko |

---

## 3. Glossary

Built from the strings in `RoadmapPage.tsx`, `RoadmapNextStepAction.tsx`, `nextStepAction.ts`, `StepDetailPage.tsx`, `DocumentsPage.tsx`, `DocumentRow.tsx`, `AppLayout.tsx` and `AssessmentPage.tsx`. "Keep" means keep the English word and use it inside Filipino grammar.

### App and navigation

| # | English | Filipino | Note |
|---|---|---|---|
| 1 | My Roadmap | Roadmap Ko | Nav label |
| 2 | My Business | Negosyo Ko | Nav label |
| 3 | Account | Account | Keep |
| 4 | Account menu | Menu ng account | aria-label |
| 5 | Guest | Guest | Keep. Not `panauhin` |
| 6 | Sign out | Mag-sign out | |
| 7 | Sign out anyway | Mag-sign out pa rin | |
| 8 | Account created {date} | Ginawa ang account noong {date} | |
| 9 | roadmap | roadmap | Keep |
| 10 | route | ruta | `Hinahanap ang ruta mo…` |
| 11 | step | step | Keep. Not `hakbang` (open question, Section 7) |
| 12 | Step {n} | Step {n} | |
| 13 | Steps done | Tapos na mga step | Progress label |
| 14 | Next (badge, card) | Susunod | |
| 15 | Next (button) | Next | Keep on buttons (short, familiar). `Susunod` as a status label |
| 16 | Done / Completed | Tapos na | Status badge |
| 17 | Started / In progress | Nasimulan na | Status badge |
| 18 | Back to my roadmap | Balik sa roadmap ko | |
| 19 | Open step guide | Buksan ang gabay | |
| 20 | View all documents | Tingnan lahat ng dokumento | |
| 21 | Your destination. | Ang finish line mo. | Route art. Avoid `destinasyon` |
| 22 | Point A – Profile saved | Point A – Na-save ang profile | |

### Status, actions and system messages

| # | English | Filipino | Note |
|---|---|---|---|
| 23 | Try again | Subukan ulit | |
| 24 | Saving… | Sine-save… | |
| 25 | Loading form… | Naglo-load ang form… | |
| 26 | Finding your {thing}… | Hinahanap ang {thing} mo… | |
| 27 | We couldn't save this. | Hindi ito na-save. | |
| 28 | We couldn't load {x}. | Hindi ma-load ang {x}. | |
| 29 | Check your connection | Tingnan ang internet mo | People say internet or signal, not `koneksyon` |
| 30 | Mark this step as done | Tapos na ako sa step na ito | Button speaks for the user |
| 31 | Mark as not done | Hindi pa pala tapos | Undo button |
| 32 | undo | i-undo | |
| 33 | Done with this step? | Tapos ka na ba sa step na ito? | |
| 34 | Edit {field} | I-edit ang {field} | |
| 35 | Save | I-save | |
| 36 | (opens in a new tab) | (bubukas sa bagong tab) | Screen-reader text |
| 37 | Source for {name} | Source ng {name} | aria-label |

### Documents and requirements

| # | English | Filipino | Note |
|---|---|---|---|
| 38 | document(s) | dokumento | No `mga` after a number (Section 4) |
| 39 | papers | papeles | Spoken word for documents |
| 40 | requirements | requirements | Keep |
| 41 | What to bring | Mga dadalhin | Heading |
| 42 | Nothing to bring for this step. | Walang kailangang dalhin sa step na ito. | |
| 43 | Ready (group) | Handa na | |
| 44 | All ready | Kumpleto na | |
| 45 | Documents ready | Mga handang dokumento | aria-label |
| 46 | Optional | Optional | Keep |
| 47 | Doesn't apply to you | Hindi para sa iyo | Not `hindi naaangkop` |
| 48 | Doesn't apply to me? | Hindi para sa akin? | |
| 49 | Only for some businesses | Para lang sa ilang negosyo | |
| 50 | items left | kulang pa | `2 pa ang kulang` |
| 51 | certificate | certificate | Keep |
| 52 | confirmation | confirmation | Keep |
| 53 | office | opisina | Not `tanggapan` |
| 54 | photo | picture | Open question (Section 7) |
| 55 | upload | i-upload | |

### Registration actions (`nextStepAction.ts`)

| # | English | Filipino | Note |
|---|---|---|---|
| 56 | Register your business name | I-register ang business name mo | DTI |
| 57 | Register your company with SEC | I-register ang company mo sa SEC | |
| 58 | Get your barangay clearance | Kumuha ng barangay clearance | |
| 59 | Check Certificate of Conformance | I-check ang Certificate of Conformance | |
| 60 | Check fire safety for occupancy | I-check ang fire safety ng puwesto mo | `occupancy` = the space you occupy |
| 61 | Apply for your business permit | Mag-apply ng business permit | |
| 62 | Get your Tax Order of Payment | Kunin ang Tax Order of Payment mo | |
| 63 | Pay your local taxes and fees | Bayaran ang local taxes at fees mo | |
| 64 | Get health, environment, and fire permits | Kumuha ng health, environmental at fire permits | |
| 65 | Claim your business permit | Kunin ang business permit mo | Never `angkinin` |
| 66 | Register your business with BIR | I-register ang negosyo mo sa BIR | |

### Assessment (`AssessmentPage.tsx`)

| # | English | Filipino | Note |
|---|---|---|---|
| 67 | business | negosyo | |
| 68 | Business name | Pangalan ng negosyo | Form field. `business name` when talking about DTI registration |
| 69 | Business type | Uri ng negosyo | Options stay English (Section 2) |
| 70 | Category | Kategorya | |
| 71 | Status / Registration status | Status | Keep |
| 72 | Review (stepper) | I-check | |
| 73 | Not sure | Hindi sigurado | |
| 74 | Suggested | Suggested | Keep. Open question: `Mungkahi` |
| 75 | Planning | Nagpaplano pa | |
| 76 | description (what the user typed) | ang sinulat mo | Don't use `paglalarawan`. Rephrase |
| 77 | Recording… | Nire-record… | |
| 78 | Speak instead / Speak again | Magsalita na lang / Magsalita ulit | |
| 79 | Pasig City only | Pasig City lang | |
| 80 | About 1 minute | Mga 1 minuto | |

---

## 4. UI patterns

### Buttons
- Use a short imperative, verb first: `I-save`, `Subukan ulit`, `Mag-sign out`, `Kumuha ng barangay clearance`. Start buttons with a capital letter, and keep them to one or two words where possible [S2].
- A button that confirms something the user did can speak as the user: `Tapos na ako sa step na ito`, `Hindi pa pala tapos`. `[team rule]`
- No `po`, no `Mangyaring`, no `Pindutin dito`.
- Use the `i-` / `mag-` + English verb pattern for app actions (`i-Bookmark`, `I-update ang {0}`) [S1 §4.1.4, S2].

### Headings and labels
- Use sentence case and no final period, unless the English source has one. Match the capitalization of the source's first word [S1 §4.1.5].
- Turn noun headings into the shortest natural phrase: `What to bring` → `Mga dadalhin`, not `Ang mga bagay na dadalhin`.
- Questions stay questions: `What's your business called?` → `Ano'ng pangalan ng negosyo mo?`

### Empty states
- Say what is true, then the next action: `Wala pang dadalhin.` + `Balik sa roadmap ko`.
- Use `Wala pang...` (none yet) when something may appear later, and `Walang...` when nothing will.

### Errors
- Use the pattern **what happened + what to do**, both short: `Hindi ito na-save. Tingnan ang internet mo at subukan ulit.`
- Microsoft asks for error messages that are "natural, empathetic and not robot-like". For "Cannot/Could not..." it lists `Hindi maka-…` / `Hindi ma-…` first [S1 §5.5.2]. Prefer those over `Nabigong…`, which sounds like a news report. `[team rule]`
- Never blame the user (`Mali ka`). Name the thing instead (`Mali ang password`) [S1 §3.2.1].

### Counts and plurals
- Filipino nouns don't change form for plural. Write one string, not singular and plural variants: `1 dokumento`, `3 dokumento`.
- **Never put `mga` after a number:** `3 dokumento`, not `3 mga dokumento`. Use `mga` only when there is no number: `Mga dadalhin` [S1 §4.1.12, S2]. `[team rule]` for the number case.
- Put the count first and say what's missing: `2 pa ang kulang sa step na ito`. For zero, use a positive line: `Kumpleto na ang kailangan sa step na ito`.
- **Code gotcha:** `Intl.PluralRules('fil')` returns `"one"` for 2 (CLDR's Filipino rule follows the final digit, verified in Node 2026-12-20). Do not use it to pick singular or plural forms. Use the single string above.
- `about` + number → `mga`: `Mga 1 minuto`. This `mga` means "around", not plural.

### Dates
- Format with `toLocaleDateString('fil-PH', …)` when the locale is Filipino. It gives `Dis 20, 2026` (short) and `Disyembre 20, 2026` (long), verified in Node 2026-12-20. This matches the Microsoft example `Enero 1, 2013` [S1 §4.1.16].
- Capitalize month and day names [S3].
- Do not use numeric formats like `12/20/2026` in body copy. `[team rule]`
- Use `noong` for past dates and `sa` for future ones: `Ginawa noong Disyembre 20, 2026`, `Balik sa Enero 5`.

### Money
- Write `₱1,500.00` with the peso sign, no space, comma thousands separator, period decimal [S1 §4.1.16, S8]. `Intl.NumberFormat('fil-PH', {style:'currency', currency:'PHP'})` produces exactly this (verified in Node 2026-12-20).
- Agencies are inconsistent (`PhP 500` on DTI BNRS, `Php 1,000.00` on Maya) [S9, S10]. Quote an amount exactly when it is copied from an official fee table. Otherwise use `₱`.
- For whole-peso fees in plain sentences, drop `.00`: `₱500 ang fee`. `[team rule]`

### Punctuation and particles
- Use `nang` (conjunction or adverb marker) versus `ng` (case marker) correctly [S3]: `Kumukonekta nang mabilis` but `pangalan ng negosyo`.
- Use `rin`/`raw` after vowels and `din`/`daw` after consonants [S3]: `Ikaw rin`, `Pasig din`.
- Use the ellipsis character `…` in loaders, as the source does.
- Keep `lang`, `muna`, `na`, `pa` and `pala`. These particles make the text sound human. Drop them and it sounds machine-made.

---

## 5. Before and after (20 real strings)

| # | English (source) | Bad (stiff or literal) | Good | Why |
|---|---|---|---|---|
| 1 | We couldn't load your roadmap. Check your connection and try again. | Hindi namin nagawang i-load ang inyong roadmap. Mangyaring suriin ang inyong koneksyon at subukang muli. | Hindi ma-load ang roadmap mo. Tingnan ang internet mo at subukan ulit. | `inyong` and `Mangyaring` are formal [S1 §3.1.2]. `internet` is the word people use |
| 2 | We couldn't save this. Check your connection and try again. | Nabigo ang pag-save nito. Pakisuri ang iyong koneksyon. | Hindi ito na-save. Tingnan ang internet mo at subukan ulit. | `Nabigo` sounds like a news report. Say what happened and what to do |
| 3 | Finding your route… | Paghahanap ng iyong ruta… | Hinahanap ang ruta mo… | Gerund nouns are unnatural in Filipino UI. Use a verb [S4] |
| 4 | Mark this step as done | Markahan ang hakbang na ito bilang tapos | Tapos na ako sa step na ito | `bilang` + `markahan` is word-for-word. The user says it in their own voice |
| 5 | Mark as not done | Markahan bilang hindi tapos | Hindi pa pala tapos | `pala` carries "oops, not yet" in two words |
| 6 | Tapped it by mistake? You can undo it. | Natapik mo ba ito nang hindi sinasadya? Maaari mo itong bawiin. | Napindot mo lang? Puwede mo itong i-undo. | `napindot` is the everyday verb. `maaari` → `puwede` [S1 §3.1.3] |
| 7 | Mark it as done after you finish at the office. | Markahan ito bilang tapos pagkatapos mong matapos sa tanggapan. | Pindutin ito kapag tapos ka na sa opisina. | `tanggapan` is deep Tagalog. `pagkatapos mong matapos` repeats itself |
| 8 | Nothing to bring for this step. | Walang anumang bagay na dadalhin para sa hakbang na ito. | Walang kailangang dalhin sa step na ito. | `anumang bagay` pads the line |
| 9 | 3 items left for this step | 3 mga aytem ang natitira para sa hakbang na ito | 3 pa ang kulang sa step na ito | No `mga` after a number. `aytem` is a respelled loanword [S2] |
| 10 | No items left for this step | Walang natitirang mga aytem para sa hakbang na ito | Kumpleto na ang kailangan sa step na ito | State zero as good news |
| 11 | You're done. Every step is marked as done. | Ikaw ay tapos na. Ang bawat hakbang ay minarkahan bilang tapos na. | Tapos ka na. Lahat ng step, tapos na. | `ay` inversion sounds formal. Verb first [S1 §4.1.15] |
| 12 | Already done some steps? Open a step and mark it as done. | Nakagawa ka na ba ng ilang mga hakbang? Buksan ang isang hakbang at markahan ito bilang tapos. | May natapos ka na bang step? Buksan ito at pindutin ang "Tapos na ako". | Point to the real button label |
| 13 | Register your business name | Irehistro ang pangalan ng iyong kalakalan | I-register ang business name mo | `business name` is the DTI term. `kalakalan` means trade or commerce |
| 14 | Claim your business permit | Angkinin ang iyong pahintulot sa negosyo | Kunin ang business permit mo | Classic MT error: `claim` here means pick up, not take ownership. Keep `permit` |
| 15 | Pay your local taxes and fees | Bayaran ang iyong mga lokal na buwis at mga bayarin | Bayaran ang local taxes at fees mo | People and the City Hall counter say it in English. One `mo` at the end |
| 16 | Doesn't apply to you | Hindi naaangkop sa iyo | Hindi para sa iyo | `naaangkop` is correct but bookish |
| 17 | Only for some businesses | Para lamang sa ilang mga negosyo | Para lang sa ilang negosyo | `lamang` → `lang`. `ilang` already plural |
| 18 | Sign out as a guest? / Sign out anyway | Lumabas bilang panauhin? / Lumabas pa rin | Mag-sign out bilang guest? / Mag-sign out pa rin | `panauhin` sounds like a wedding invitation. `Lumabas` means leave the room |
| 19 | We couldn't tell from your description. Please choose below. | Hindi namin matukoy mula sa iyong paglalarawan. Mangyaring pumili sa ibaba. | Hindi namin makuha mula sa sinulat mo. Pumili na lang sa baba. | Rephrase `description` as what the user did. `baba` not `ibaba` |
| 20 | Started — I've done some papers already | Nagsimula na — Nakagawa na ako ng ilang mga papel | Nasimulan na: may naayos na akong ilang papeles | `papel` means sheet of paper, `papeles` means documents. `naayos` fits paperwork |

---

## 6. Sources

All accessed 2026-12-20.

| ID | Source | Used for |
|---|---|---|
| S1 | Microsoft, *Filipino Style Guide* (Microsoft Localization Style Guides), https://download.microsoft.com/download/25b05cb0-c8ad-41f0-be2e-30335c6ceb6a/fil-fil-StyleGuide.pdf (linked from https://learn.microsoft.com/en-us/globalization/reference/microsoft-style-guides via https://aka.ms/filipino-styleguide) | Conversational register, `ka/iyo` not `kayo/inyo`, words to avoid, hyphenated loan verbs, error messages, numbers and dates |
| S2 | Mozilla L10n, *Tagalog (tl) Style Guide*, https://mozilla-l10n.github.io/styleguides/tl/ | Keep technical terms in English, no transliteration, `i-` verbs, `mga` plurals, button capitalization. Note: Mozilla chooses a formal register, which we do not follow |
| S3 | Wikipedia, *Filipino orthography* (secondary summary of KWF *Ortograpiyang Pambansa*, 2013), https://en.wikipedia.org/wiki/Filipino_orthography | Native word before loanword, proper nouns keep spelling, added letters for loanwords, `ng/nang`, `din/rin`, capitalized months. The KWF primary text (kwf.gov.ph) blocked automated access, so we could not check it directly |
| S4 | Unbabel, *Language Guidelines: Filipino*, https://help.unbabel.com/hc/en-us/articles/16440565287447-Language-Guidelines-Filipino | Gerunds sound unnatural in Filipino translation. Taken from a search-result excerpt, because the page blocked automated access |
| S5 | *Batayan: A Filipino NLP benchmark* paper (arXiv 2502.14911v2), https://arxiv.org/html/2502.14911v2 | Formal Filipino reads as unnatural, translationese bias, Taglish as the everyday lingua franca |
| S6 | Kess (1982), paper on Tagalog respect particles, via https://journals.uvic.ca/index.php/WPLC/article/view/5039/1946 | `po/ho` as respect particles contrasted with zero |
| S7 | Preprint on `po`/`opo` use (2026, not peer reviewed), https://www.preprints.org/manuscript/202609.1782/v1 | Leaving out `po` is not in itself disrespect. Weak source |
| S8 | Wikipedia, *Philippine peso sign*, https://en.wikipedia.org/wiki/Philippine_peso_sign | ₱ is U+20B1, ISO code PHP, other written forms |
| S9 | DTI Business Name Registration System, FAQ, https://bnrs.dti.gov.ph/faq | Agency copy uses plain "you", English process terms, `PhP 500` money format |
| S10 | Maya, Cash In guide, https://www.maya.ph/cashin | Taglish in a PH consumer app (`Libre lang mag-cash in…`), no `po`, `Php` money format |
| S11 | Meta Engineering, *Language packs: Meta's mobile localization solution* (2022), https://engineering.fb.com/2022/05/09/android/language-packs/ | Glossary-term checks in Facebook's translation workflow |

**Research gaps.** GCash Help Center, PhilSys and the Pasig City site refused or failed automated fetches. BIR's site returned no readable text. So this guide has no verbatim Filipino copy from GCash, Shopee, Lazada, PhilSys, BIR or Pasig LGU advisories. The KWF rules come from a secondary summary. A native speaker should spot-check Section 5 against real Pasig City Hall signage or Facebook posts.

---

## 7. Open questions for the team lead

1. **`po` in Piko's speech bubbles.** Recommendation: no `po` anywhere. Alternative: Piko uses `po` only in the greeting (`Hi po, ako si Piko.`), which shows respect to older owners. UI chrome stays without `po` either way.
2. **`step` or `hakbang`.** The glossary keeps `step` (`Step 3`, `step na ito`). `hakbang` is correct but rarer in Taglish speech. Pick one, used everywhere.
3. **`picture` or `litrato`** for the document photo feature (Kei's photo UI). Microsoft uses `litrato`. Speech leans `picture`.
4. **`Suggested` or `Mungkahi`** for the AI-suggested badge in the assessment.
5. **Category names** such as "Food and Beverage": keep the English names (they match the backend categories and permits), or translate them (`Pagkain at Inumin`)?
