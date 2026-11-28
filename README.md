# HaqBol — Mera paisa kab aayega?

Voice-first diagnosis for welfare money that did not arrive in India.
Built for **India Runs on Voice** (Scaler × Wispr Flow), Round 2 — civic services track.

Speak for two minutes in your own language and hear exactly where your
money is stuck, and what to fix: pension, PM-KISAN, or wages.

## What it does

One core flow, end to end, voice-first. One thing at a time, one short
prompt each — name, village, payment type, last month — with a live
transcript line under the mic ("suna gaya: …"):

1. **Speak** your name, village, which payment stopped, and when it last came.
2. **Hear it read back** in short chunks, confirm with one tap or by saying *haan*, or correct it by speaking again.
3. **Answer every question** spoken aloud, chosen by payment type — starting
   with whether your name is even registered (with a "pata nahi" path that
   keeps going instead of blocking). The engine collects all answers before
   diagnosing, and never guesses when two causes are possible.
4. **Hear the diagnosis** — the one stage where the money is stuck, in one
   short sentence — and see one next-step card: which office, which paper,
   which day, a helpline number to call, the amount at stake, a "kab aayega"
   follow-up line, and any second cause worth checking ("aur ye bhi check
   karein"). Late wages also show the delay compensation owed
   (0.05% per day from day 16). Share the diagnosis on WhatsApp, or save it
   in the on-phone history and mark later whether the money came.
5. **Set a spoken reminder** before the next deadline (life certificate:
   next 30 November, weekday computed — never hardcoded).

Four seeded demo cases are built in, so the whole flow can be shown with
one tap, even if the microphone fails:

| Case | Payment | Diagnosis |
| --- | --- | --- |
| Kamla Devi, Rampur | Old-age pension, last paid Oct 2026 | Life certificate missed — CSC with Aadhaar + passbook before the next 30 Nov |
| Ramesh Kumar, Rampur | PM-KISAN, last paid Jun 2026 | Bank account not linked for DBT — bank/CSC with Aadhaar + passbook |
| Sunita Devi, Rampur | Wages, 20 days since work ended, ₹400/day × 20 days | 5 days late, ₹20 compensation owed (0.05%/day on ₹8,000) — gram panchayat with job card |
| Ramu Lal, Rampur | Old-age pension, life cert done, bank changed, biometric failed | Biometric fail (primary) — bank mismatch also listed as a second check |

## Honest limits

HaqBol diagnoses on seeded demo cases and on the answers you speak. It is
**not** connected live to any government treasury or bank, and it never
claims to be. It does not submit life certificates, look up bank balances,
find schemes, or move money. Diagnosis works offline; speech recognition
needs internet, and voice works in Chrome or Edge (other browsers get the
full tap path instead). All dates are computed from today — the life
certificate deadline is always the next 30 November, with its real weekday.

## Run it — one command

```bash
docker compose up
```

Then open <http://localhost:3000>. No secret keys, no `.env` file needed.

Or without Docker:

```bash
pip install -r requirements.txt
PORT=3000 python -m uvicorn app.main:app --host 0.0.0.0 --port 3000
```

## Tests

```bash
python -m pytest tests/ -q
```

The engine tests cover all four seeded cases (correct diagnosis and next
step), the compensation math (₹8,000 × 0.05% × 5 days = ₹20), the
not-enrolled branch, the full question paths, the rule that the engine asks
a separating question instead of guessing when two stages are possible,
and the dynamic dates (30 Nov 2026 is a Monday — computed, never
hardcoded). The flow test walks the whole voice journey through the real
API for every case and checks it fits the under-two-minutes target.

## How voice works

Voice uses the browser's built-in Web Speech API (speech recognition and
speech synthesis) in Hindi, Hinglish and English — no API keys, no paid
services, nothing leaves the device for speech. If the microphone is
unavailable, the demo cases and tap-to-choose flow still work end to end,
and the same decision tree runs locally in the browser.

## Tech

- Python 3.12 + FastAPI backend serving the static frontend and a small
  `/api/diagnose` decision-tree API (`app/engine.py`, `app/main.py`).
- Plain HTML/CSS/JS frontend (`app/static/`), mobile-first, large Hindi
  text, high contrast, every screen speakable by tapping it, helper mode
  switches the UI to English.
- Local storage keeps the last diagnosis and the reminder setting, so the
  demo works offline.

## Team

Aarambh Maan Shrestha (lead) + Shourya Pradhan — India Runs on Voice, Round 2.

## Languages

Three languages, same flow. The 🌐 button top-right cycles in order:

- **हिंदी (Devanagari)** — default. Proper Hindi, e.g. “मेरा पैसा कब आएगा?”
- **English**
- **Hinglish (Roman Hindi)** — e.g. “Mera paisa kab aayega?”

Voice works in all three: Hindi and Hinglish both listen and speak in
hi-IN; English in en-IN. Spoken “हाँ / नहीं”, Devanagari digits and
number words, and Devanagari month names are all understood.
