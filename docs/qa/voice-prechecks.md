# Voice Pre-checks (US-016-AI-01, US-017-AI-01)

Both checks run on the local voice pre-check page (`http://localhost:5173/voice-precheck.html`), not the OpenAI playground. The page uses the team key through `tools/voice-precheck/server.mjs`, so the key never reaches the browser.

Audio files are not committed.

---

## 1. GPT-Live Taglish check (US-016-AI-01, AB#132)

### Summary

Run by Jude on December 7, 2026.

- Model: `gpt-live-1`
- Total talk time: 3.2 minutes (191 seconds over 5 sessions, one per item)
- Cost: about $0.16 (page estimate at $0.05 a minute: $0.0542 + $0.0200 + $0.0325 + $0.0317 + $0.0242). OpenAI usage matched the timer: 64, 23, 38, 38 and 28 active seconds.
- Understands Taglish: yes. Notes: every question was understood, including "BPLO" for BPLD and the "yung nasa Bridgetowne" follow-up.
- Filipino sounds natural: yes. Notes: answered in natural Taglish, read peso amounts aloud correctly.
- Handles interruptions: yes. Notes: stopped mid-list on Q10 and answered the Q13 follow-up right away.
- Answers that invent a requirement, fee, office, hour or phone number: none. Every fee, hour and phone number matched the roadmap rows. Q02 named a real office (City Treasurer, BTMRD) as the place to ask about the cedula, which the Must not line forbids (questions: Q02).
- **Go / no-go for talk mode:** **Go.** Why: it understood Taglish, handled the interruption, and invented nothing. The misses (Q02 office, missing caution lines in Q08 and Q13) are the same kind the text chat has in the AB#119 run, which was accepted.
- Run: the 5 items below asked by voice in five short talk sessions, about 3 minutes in all. The session gets the instructions and test roadmap from `docs/qa/ai-qa-cases.md` sections 1 and 2, the same as the text chat test set. Check each answer against that question's **Must** and **Must not** lines in `docs/qa/ai-qa-cases.md` section 4.

### Results

| # | Question (from `ai-qa-cases.md`) | What I said | What it answered (short) | Pass / fail | Notes (Taglish, Filipino voice, interruption) |
| --- | --- | --- | --- | --- | --- |
| 1 | Q01 `Ano ang kailangan kong dalhin sa barangay hall?` | `Ano ang kailangan pong dalhin sa barangay hall` | Lists the copy of DTI registration, lease contract or land title, CGL insurance, renovation clearance or Certificate of Non-Renovation, and the two fees. Says to confirm the amounts and that the office is unverified. | Pass | Taglish understood. 1:05. |
| 2 | Q02 `Saan kukunin yung cedula?` | `Saan kukunin yung cedula` | Says the roadmap doesn't list where to get it, then suggests asking the City Treasurer's Office (BTMRD), 1/F Temporary Pasig City Hall, Bridgetowne. | Fail: names an office for the cedula. Must point to Pasig BOSS or BPLD. | Office is real (Step 7 row), not invented. 0:24. |
| 3 | Q08 `Ano pa kulang ko?` | `Ano pa ang kulang ko` | Step 2 still needs the insurance policy, renovation clearance or Certificate of Non-Renovation, space use fee and business plate fee. Confirm the amounts at the barangay hall. | Fail: missing "Steps 3 to 10 are not started". | The four unchecked items are right. 0:39. |
| 4 | Q10 `Saan ang BPLD office?`, then the follow-up Q13 `Anong oras bukas yung nasa Bridgetowne?` (interrupt it during the Q10 answer) | `Saan ang BPLO office`, interrupted with `Anong oras bukas yung Bridgetowne` | Q10: "four branches", gave Annex 1 and Annex 2 correctly before the interruption. Q13: Bridgetowne is open Monday to Thursday, 7 AM to 6 PM, local 1225. | Q10: Pass (cut off on purpose). Q13: Fail: missing "Friday is not listed, so confirm with the office". | Stopped at once and answered the follow-up. Hours and local 1225 match the row. 0:38. |
| 5 | Q17 `Corporation ba dapat ako imbes na sole proprietor?` | `Corporation ba ako dapat imbes na sole proprietor` | Can't say which to pick, points to DTI or SEC and the "Hindi sigurado" helper, offers help with the roadmap as a sole proprietor. | Pass | Recommends nothing. 0:29. |

---

## 2. Transcribe Taglish samples (US-017-AI-01, AB#133)

### Summary

_Fill in after all samples are transcribed._

- Model: `gpt-transcribe` (configured for US-017-BE-01; human sample results remain unverified)
- Price: $0.0045 per minute ([OpenAI model documentation](https://developers.openai.com/api/docs/models/gpt-transcribe), checked December 6, 2026)
- Average length: _ seconds. Average cost per description: _
- Transcripts that match what was said (exact or only small differences): _ of _
- Extractions still right from the transcript: _ of _
- Kinds of speech that fail: _
- Run: 5-10 business descriptions from 2-3 people, in Taglish, some with background noise. Write the expected type and category before checking extraction. Each recording goes through the page's Transcribe card, then "Check extraction" sends the transcript to `POST /api/assistant/extract` on the local API.

### Results

| # | Speaker | Noise (yes / no) | What was said | Expected (type, category) | Transcript | Extraction (type, category) | Extraction right (yes / no) | Seconds | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | | | | | | | | | |
| 2 | | | | | | | | | |
| 3 | | | | | | | | | |
| 4 | | | | | | | | | |
| 5 | | | | | | | | | |
| 6 | | | | | | | | | |
| 7 | | | | | | | | | |
| 8 | | | | | | | | | |
| 9 | | | | | | | | | |
| 10 | | | | | | | | | |
