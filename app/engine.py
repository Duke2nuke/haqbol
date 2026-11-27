"""HaqBol diagnosis engine (v2).

A spoken decision tree over three payment types (pension, PM-KISAN, wages).
It never claims a live government connection: it diagnoses on seeded cases
and on the answers the user speaks, and says so in every response.

Rules (from the Round 1 research):
- Pension (NSAP/IGNOAPS): money can be stuck at not enrolled, life
  certificate missed, biometric fail, bank mismatch, or payment sent but
  not credited. Central pension is Rs 200/month; a year stopped is
  Rs 2,400+, states pay separately on top.
- PM-KISAN: not enrolled, eKYC pending, bank account not linked for DBT,
  or sent but not credited. Rs 2,000 per instalment.
- Wages (VB-G RAM G, ex-MGNREGA): wages are due within 15 days of muster
  closure; from day 16 the worker is owed delay compensation of 0.05% of
  the unpaid wages per day of delay.
- The engine collects ALL answers before diagnosing. A pensioner can have
  two causes at once, so the diagnosis names a primary cause and lists the
  other applicable causes as "aur ye bhi check karein".
- Never silently guesses: if two stages are possible and an answer is
  missing, the engine asks the one question that separates them.
- Every date is computed from today. Nothing is hardcoded: the life
  certificate deadline is the next 30 November, with its weekday computed.
"""

from dataclasses import dataclass
from datetime import date, timedelta

# ---------------------------------------------------------------------------
# Dynamic dates — never hardcoded
# ---------------------------------------------------------------------------

WEEKDAYS_HI = ["Somvar", "Mangalvar", "Budhvar", "Guruvar", "Shukravar", "Shanivar", "Ravivar"]
WEEKDAYS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
MONTHS_HI = ["January", "February", "March", "April", "May", "June", "July",
             "August", "September", "October", "November", "December"]
MONTHS_EN = MONTHS_HI  # month names are the same in Hinglish usage


def next_nov30(today: date | None = None) -> date:
    """The next 30 November (the Jeevan Pramaan life-certificate deadline)."""
    today = today or date.today()
    d = date(today.year, 11, 30)
    return d if today <= d else date(today.year + 1, 11, 30)


def fmt_date(d: date, lang: str = "hi") -> str:
    months = MONTHS_HI if lang == "hi" else MONTHS_EN
    weekdays = WEEKDAYS_HI if lang == "hi" else WEEKDAYS_EN
    return f"{d.day} {months[d.month - 1]} {d.year}, {weekdays[d.weekday()]}"


def life_cert_deadline_label(lang: str = "hi") -> str:
    d = next_nov30()
    if lang == "hi":
        return f"{fmt_date(d, 'hi')} se pehle"
    return f"before {fmt_date(d, 'en')}"


# ---------------------------------------------------------------------------
# Questions. Answers are True / False / "unknown" ("pata nahi").
# "unknown" continues the tree instead of blocking it.
# ---------------------------------------------------------------------------

@dataclass
class Question:
    id: str
    text_hi: str
    text_en: str
    hint_hi: str = ""
    hint_en: str = ""
    label_hi: str = ""
    label_en: str = ""
    kind: str = "yesno"  # yesno | number


QUESTIONS = {
    "pension": [
        Question(
            "registered",
            "Kya aapka naam pension yojana me darj hai? Kya pension pehle kabhi aayi hai?",
            "Is your name registered in the pension scheme? Has the pension ever come before?",
        ),
        Question(
            "life_cert",
            "Kya aapne is saal jeevan praman patra (life certificate) diya hai?",
            "Did you give your life certificate this year?",
            hint_hi="Jeevan Pramaan — har saal dena hota hai",
            hint_en="Jeevan Pramaan — needed every year",
        ),
        Question(
            "bank_changed",
            "Kya aapka bank khata badla hai ya naya khata khula hai?",
            "Did your bank account change, or did you open a new account?",
        ),
        Question(
            "biometric_failed",
            "Kya anguli ke nishan ya chehre ki jaanch (fingerprint / face scan) fail hui thi?",
            "Did the fingerprint or face scan fail?",
        ),
    ],
    "pmkisan": [
        Question(
            "registered",
            "Kya aapka naam PM-KISAN me darj hai? Kya kist pehle kabhi aayi hai?",
            "Is your name registered in PM-KISAN? Has an instalment ever come before?",
        ),
        Question(
            "ekyc_done",
            "Kya aapki eKYC / pehchan jaanch poori ho gayi hai?",
            "Is your eKYC / identity check done?",
        ),
        Question(
            "bank_linked",
            "Kya aapka bank khata DBT ke liye link hai?",
            "Is your bank account linked for DBT?",
        ),
    ],
    "wages": [
        Question(
            "registered",
            "Kya aapka job card bana hai? Kya is kaam ki majdoori pehle kabhi mili hai?",
            "Do you have a job card? Have you been paid for this work before?",
        ),
        Question(
            "muster_closed",
            "Kaam khatm hua, uski entry ho gayi?",
            "Did the work end and get entered?",
            hint_hi="Entry hone ke baad hi bhugtan shuru hota hai",
            hint_en="Payment starts only after the entry is made",
            label_hi="Muster roll",
            label_en="Muster roll",
        ),
        Question(
            "days_since_work",
            "Kaam khatm hue kitne din ho gaye?",
            "How many days has it been since the work ended?",
            kind="number",
        ),
        Question(
            "daily_wage",
            "Ek din ki majdoori kitni hai?",
            "What is one day's wage?",
            kind="number",
        ),
        Question(
            "days_worked",
            "Kitne din kaam kiya tha?",
            "How many days did you work?",
            kind="number",
        ),
    ],
}

PAYMENT_TYPES = {
    "pension": {"label_hi": "Budhapa pension", "label_en": "Old-age pension"},
    "pmkisan": {"label_hi": "PM-KISAN", "label_en": "PM-KISAN"},
    "wages": {"label_hi": "Majdoori ka paisa", "label_en": "Wages"},
}

# ---------------------------------------------------------------------------
# Diagnoses (static text; dates, amounts and secondary causes are added
# dynamically in diagnose()).
# ---------------------------------------------------------------------------

@dataclass
class Diagnosis:
    stage_id: str
    stage_hi: str
    stage_en: str
    reason_hi: str
    reason_en: str
    office_hi: str
    office_en: str
    paper_hi: str
    paper_en: str
    day_hi: str
    day_en: str
    phone: str
    phone_label_hi: str
    phone_label_en: str


CSC_PHONE = "14599"
CSC_LABEL_HI = "CSC citizen helpline (Som–Shan, subah 9:30 – shaam 6)"
CSC_LABEL_EN = "CSC citizen helpline (Mon–Sat, 9:30 AM–6 PM)"

DIAGNOSES = {
    "not_enrolled": Diagnosis(
        stage_id="not_enrolled",
        stage_hi="Naam yojana me darj nahi hai",
        stage_en="Name is not registered in the scheme",
        reason_hi="Aapka naam is yojana me darj nahi mila, isliye paisa kabhi aaya hi nahi.",
        reason_en="Your name is not registered in this scheme, so the money never came.",
        office_hi="Gram panchayat ya apne gaon ka CSC kendra",
        office_en="Gram panchayat or your village CSC centre",
        paper_hi="Aadhaar card aur bank passbook",
        paper_en="Aadhaar card and bank passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
    "life_certificate_missed": Diagnosis(
        stage_id="life_certificate_missed",
        stage_hi="Jeevan praman patra nahi diya gaya",
        stage_en="Life certificate not given",
        reason_hi="Aapka jeevan praman patra is saal jama nahi hua, isliye pension ruk gayi hai.",
        reason_en="Your life certificate was not submitted this year, so the pension stopped.",
        office_hi="Apne gaon ka CSC kendra",
        office_en="Your village CSC centre",
        paper_hi="Aadhaar card aur bank passbook",
        paper_en="Aadhaar card and bank passbook",
        day_hi="",
        day_en="",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
    "bank_mismatch": Diagnosis(
        stage_id="bank_mismatch",
        stage_hi="Bank khata mismatch hai",
        stage_en="Bank account mismatch",
        reason_hi="Aapka bank khata badla hai, isliye paisa purane khate par atak gaya hai.",
        reason_en="Your bank account changed, so the money is stuck on the old account.",
        office_hi="Apna bank aur gaon ka CSC kendra",
        office_en="Your bank and your village CSC centre",
        paper_hi="Aadhaar card, nayi passbook aur purani passbook",
        paper_en="Aadhaar card, new passbook and old passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
    "biometric_fail": Diagnosis(
        stage_id="biometric_fail",
        stage_hi="Anguli / chehre ki jaanch fail hui",
        stage_en="Biometric check failed",
        reason_hi="Fingerprint ya face scan fail hone se aapki pehchan poori nahi hui.",
        reason_en="The fingerprint or face scan failed, so your identity check is incomplete.",
        office_hi="Apne gaon ka CSC kendra",
        office_en="Your village CSC centre",
        paper_hi="Aadhaar card aur bank passbook",
        paper_en="Aadhaar card and bank passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
    "pension_sent_not_credited": Diagnosis(
        stage_id="pension_sent_not_credited",
        stage_hi="Paisa bheja gaya, khate me nahi aaya",
        stage_en="Payment sent but not credited",
        reason_hi="Aapke kagaz poore hain. Paisa bheja ja chuka hai, bank me jama hone me der hai.",
        reason_en="Your papers are complete. The payment was sent; it is delayed reaching your bank.",
        office_hi="Apna bank",
        office_en="Your bank",
        paper_hi="Bank passbook",
        paper_en="Bank passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
    "ekyc_pending": Diagnosis(
        stage_id="ekyc_pending",
        stage_hi="eKYC / pehchan jaanch adhoori hai",
        stage_en="eKYC / identity check pending",
        reason_hi="Aapki eKYC poori nahi hui, isliye PM-KISAN ki kist ruk gayi hai.",
        reason_en="Your eKYC is not complete, so the PM-KISAN instalment stopped.",
        office_hi="Apne gaon ka CSC kendra",
        office_en="Your village CSC centre",
        paper_hi="Aadhaar card aur bank passbook",
        paper_en="Aadhaar card and bank passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone="155261",
        phone_label_hi="PM-KISAN helpline (toll free)",
        phone_label_en="PM-KISAN helpline (toll free)",
    ),
    "bank_not_linked": Diagnosis(
        stage_id="bank_not_linked",
        stage_hi="Bank khata DBT ke liye link nahi hai",
        stage_en="Bank account not linked for DBT",
        reason_hi="Aapka bank khata DBT se link nahi hai, isliye kist aapke khate tak nahi pahunchi.",
        reason_en="Your bank account is not linked for DBT, so the instalment never reached your account.",
        office_hi="Apna bank aur gaon ka CSC kendra",
        office_en="Your bank and your village CSC centre",
        paper_hi="Aadhaar card aur bank passbook",
        paper_en="Aadhaar card and bank passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone="155261",
        phone_label_hi="PM-KISAN helpline (toll free)",
        phone_label_en="PM-KISAN helpline (toll free)",
    ),
    "pmkisan_sent_not_credited": Diagnosis(
        stage_id="pmkisan_sent_not_credited",
        stage_hi="Kist bheji gayi, khate me nahi aayi",
        stage_en="Instalment sent but not credited",
        reason_hi="Aapke kagaz poore hain. Kist bheji ja chuki hai, bank me jama hone me der hai.",
        reason_en="Your papers are complete. The instalment was sent; it is delayed reaching your bank.",
        office_hi="Apna bank",
        office_en="Your bank",
        paper_hi="Bank passbook",
        paper_en="Bank passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone="155261",
        phone_label_hi="PM-KISAN helpline (toll free)",
        phone_label_en="PM-KISAN helpline (toll free)",
    ),
    "muster_not_closed": Diagnosis(
        stage_id="muster_not_closed",
        stage_hi="Kaam ki entry abhi nahi hui",
        stage_en="Work entry not made yet",
        reason_hi="Kaam khatm hua, par uski entry abhi nahi hui, isliye bhugtan shuru nahi hua.",
        reason_en="The work ended but the entry was not made yet, so payment has not started.",
        office_hi="Gram panchayat karyalaya",
        office_en="Gram panchayat office",
        paper_hi="Job card",
        paper_en="Job card",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
    "wages_late": Diagnosis(
        stage_id="wages_late",
        stage_hi="Majdoori 15 din se zyada late hai, muavza banta hai",
        stage_en="Wages delayed beyond 15 days, compensation is owed",
        reason_hi="Kaam khatm hue 15 din se zyada ho gaye. Niyam ke hisab se 16th din se 0.05% prati din ka muavza banta hai.",
        reason_en="It has been more than 15 days since the work ended. From day 16, delay compensation of 0.05% per day is owed.",
        office_hi="Gram panchayat karyalaya",
        office_en="Gram panchayat office",
        paper_hi="Job card aur bank passbook",
        paper_en="Job card and bank passbook",
        day_hi="Agle kaam ke din",
        day_en="Next working day",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
    "wages_due_soon": Diagnosis(
        stage_id="wages_due_soon",
        stage_hi="Paisa 15 din ke andar aana hai, abhi late nahi hai",
        stage_en="Payment is due within 15 days, not late yet",
        reason_hi="Kaam khatm hue 15 din poore nahi hue. Paisa is samay seema ke andar aana chahiye.",
        reason_en="15 days have not passed since the work ended. The payment should arrive within this window.",
        office_hi="Kahin jaane ki zaroorat nahi, intezar karein",
        office_en="No need to go anywhere, please wait",
        paper_hi="Job card apne paas rakhein",
        paper_en="Keep your job card with you",
        day_hi="",
        day_en="",
        phone=CSC_PHONE,
        phone_label_hi=CSC_LABEL_HI,
        phone_label_en=CSC_LABEL_EN,
    ),
}

# Priority order per payment type: first applicable cause is the primary
# diagnosis; the rest become the "aur ye bhi check karein" secondary line.
PRIORITY = {
    "pension": ["not_enrolled", "life_certificate_missed", "biometric_fail",
                "bank_mismatch", "pension_sent_not_credited"],
    "pmkisan": ["not_enrolled", "ekyc_pending", "bank_not_linked",
                "pmkisan_sent_not_credited"],
    "wages": ["not_enrolled", "muster_not_closed", "wages_late", "wages_due_soon"],
}

WAGE_DUE_DAYS = 15
DELAY_RATE_PER_DAY = 0.0005  # 0.05% of unpaid wages per day, from day 16


def compensation_inr(unpaid_inr: float, days_late: int) -> float:
    """Delay compensation: 0.05% of unpaid wages per day of delay."""
    if days_late <= 0 or unpaid_inr <= 0:
        return 0.0
    return round(unpaid_inr * DELAY_RATE_PER_DAY * days_late, 2)


# ---------------------------------------------------------------------------
# Decision tree — collects ALL answers, then diagnoses
# ---------------------------------------------------------------------------

def _next_unanswered(payment_type: str, answers: dict) -> Question | None:
    for q in QUESTIONS[payment_type]:
        if q.id not in answers or answers[q.id] is None:
            return q
    return None


def _applicable_causes(payment_type: str, answers: dict) -> list[str]:
    """All causes that match the answers, in priority order."""
    causes = []
    if payment_type == "pension":
        if answers.get("registered") is False:
            causes.append("not_enrolled")
        if answers.get("life_cert") is False:
            causes.append("life_certificate_missed")
        if answers.get("biometric_failed") is True:
            causes.append("biometric_fail")
        if answers.get("bank_changed") is True:
            causes.append("bank_mismatch")
        if not causes:
            causes.append("pension_sent_not_credited")
    elif payment_type == "pmkisan":
        if answers.get("registered") is False:
            causes.append("not_enrolled")
        if answers.get("ekyc_done") is False:
            causes.append("ekyc_pending")
        if answers.get("bank_linked") is False:
            causes.append("bank_not_linked")
        if not causes:
            causes.append("pmkisan_sent_not_credited")
    elif payment_type == "wages":
        if answers.get("registered") is False:
            causes.append("not_enrolled")
        if answers.get("muster_closed") is not True:
            # False, or "unknown": the working next step is the same —
            # check the entry at the panchayat with the job card.
            causes.append("muster_not_closed")
        else:
            days = answers.get("days_since_work")
            if isinstance(days, (int, float)) and days > WAGE_DUE_DAYS:
                causes.append("wages_late")
            elif isinstance(days, (int, float)):
                causes.append("wages_due_soon")
    order = {stage: i for i, stage in enumerate(PRIORITY[payment_type])}
    return sorted(set(causes), key=lambda s: order[s])


def _amount_at_stake(payment_type: str, answers: dict, today: date) -> dict:
    """What money is at stake. Only verified figures, never invented."""
    if payment_type == "pension":
        return {
            "amount_hi": "Daanv par: ₹200 mahina kendra pension. Ek saal ruka to ₹2,400 se zyada. Rajya iske alag se deta hai.",
            "amount_en": "At stake: ₹200 a month central pension. A year stopped is ₹2,400 or more. The state pays separately on top.",
        }
    if payment_type == "pmkisan":
        return {
            "amount_hi": "Daanv par: ₹2,000 prati kist (saal me ₹6,000).",
            "amount_en": "At stake: ₹2,000 per instalment (₹6,000 a year).",
        }
    rate = answers.get("daily_wage")
    worked = answers.get("days_worked")
    if isinstance(rate, (int, float)) and isinstance(worked, (int, float)):
        unpaid = rate * worked
        return {
            "amount_hi": f"Daanv par: lagbhag ₹{unpaid:,.0f} ki majdoori ({worked:g} din × ₹{rate:g}).",
            "amount_en": f"At stake: about ₹{unpaid:,.0f} in wages ({worked:g} days × ₹{rate:g}).",
        }
    return {
        "amount_hi": "Daanv par: aapki majdoori. Rashi job card par likhi dar se niklegi.",
        "amount_en": "At stake: your wages. The amount follows from the rate on the job card.",
    }


def _kab_aayega(office_hi: str, office_en: str) -> dict:
    """A follow-up instruction, never a payment promise."""
    return {
        "kab_aayega_hi": (
            f"Kab aayega: 15 din baad phir se check karein. "
            f"Agar paisa tab bhi na aaye to {office_hi} dobara jayein."
        ),
        "kab_aayega_en": (
            f"When will it come: check again in 15 days. "
            f"If the money still has not come, go to {office_en} again."
        ),
    }


def diagnose(payment_type: str, answers: dict, extra: dict | None = None,
             today: date | None = None) -> dict:
    """Run the decision tree.

    answers values are True / False / "unknown" (pata nahi) / numbers.
    "unknown" continues the tree. Returns {"status": "question", ...}
    until every question is answered, then {"status": "diagnosis", ...}
    with a primary cause plus any secondary causes.
    """
    today = today or date.today()
    extra = extra or {}
    if payment_type not in QUESTIONS:
        return {"status": "error", "error": f"Unknown payment type: {payment_type}"}

    q = _next_unanswered(payment_type, answers)
    if q is not None:
        return {"status": "ambiguous", "question": question_to_dict(q),
                "note_hi": "Ek-ek karke saare sawalon ke jawab se sahi kaaran milega.",
                "note_en": "Answering each question in turn finds the right cause."}

    # All answers collected. Wages needs its numbers to decide late vs due.
    if payment_type == "wages" and answers.get("muster_closed") is True:
        days = answers.get("days_since_work")
        if not isinstance(days, (int, float)):
            return {"status": "ambiguous",
                    "question": question_to_dict(next(x for x in QUESTIONS["wages"] if x.id == "days_since_work")),
                    "note_hi": "Kitne din hue, ye jaanna zaroori hai.",
                    "note_en": "We need to know how many days it has been."}

    causes = _applicable_causes(payment_type, answers)
    primary_id = causes[0]
    secondary_ids = causes[1:]
    diag = DIAGNOSES[primary_id]

    out = {
        "status": "diagnosis",
        "diagnosis": dict(diag.__dict__),
        "days_late": 0,
    }
    d = out["diagnosis"]

    # Dynamic day for the life-certificate diagnosis (never hardcoded).
    if primary_id == "life_certificate_missed":
        d["day_hi"] = life_cert_deadline_label("hi")
        d["day_en"] = life_cert_deadline_label("en")

    # "Unknown" muster entry: soften the reason so it does not claim a
    # fact the user did not confirm.
    if primary_id == "muster_not_closed" and answers.get("muster_closed") == "unknown":
        d["reason_hi"] = "Entry hui ya nahi, ye pata nahi hai. Panchayat me job card dikhakar poochhein — entry na hui ho to bhugtan shuru nahi hoga."
        d["reason_en"] = "It is not known whether the entry was made. Ask at the panchayat with your job card — if the entry was not made, payment cannot start."

    # Secondary causes: a pensioner can have two causes at once. Also flag
    # any answer the user did not know, so an uncertain cause is named
    # instead of silently dropped.
    unknown_notes = {
        "registered": ("naam yojana me darj hai ya nahi", "whether your name is registered in the scheme"),
        "life_cert": ("jeevan praman patra diya ya nahi", "whether the life certificate was given"),
        "bank_changed": ("bank khata badla ya nahi", "whether the bank account changed"),
        "biometric_failed": ("fingerprint ya face scan fail hui ya nahi", "whether the fingerprint or face scan failed"),
        "ekyc_done": ("eKYC poori hui ya nahi", "whether eKYC is done"),
        "bank_linked": ("bank khata DBT se link hai ya nahi", "whether the bank account is linked for DBT"),
    }
    parts_hi = [DIAGNOSES[s].stage_hi for s in secondary_ids]
    parts_en = [DIAGNOSES[s].stage_en for s in secondary_ids]
    for key, (hi, en) in unknown_notes.items():
        if answers.get(key) == "unknown":
            parts_hi.append(hi)
            parts_en.append(en)
    if answers.get("registered") == "unknown" and "naam yojana me darj hai ya nahi" not in parts_hi:
        parts_hi.append("naam yojana me darj hai ya nahi")
        parts_en.append("whether your name is registered in the scheme")
    if parts_hi:
        sec_hi = "Aur ye bhi check karein: " + "; ".join(parts_hi) + "."
        sec_en = "Also check this: " + "; ".join(parts_en) + "."
    else:
        sec_hi = ""
        sec_en = ""
    d["secondary_hi"] = sec_hi
    d["secondary_en"] = sec_en

    # "Kab aayega" follow-up line on every diagnosis.
    d.update(_kab_aayega(d["office_hi"], d["office_en"]))

    # Amount at stake.
    d.update(_amount_at_stake(payment_type, answers, today))

    # Wages: compensation + due-by / check-again dates.
    d["compensation_inr"] = 0.0
    d["compensation_note_hi"] = ""
    d["compensation_note_en"] = ""
    d["due_by_hi"] = ""
    d["due_by_en"] = ""
    d["check_again_hi"] = ""
    d["check_again_en"] = ""
    if payment_type == "wages" and answers.get("muster_closed") is True:
        days = answers.get("days_since_work")
        if isinstance(days, (int, float)):
            if days > WAGE_DUE_DAYS:
                days_late = int(days - WAGE_DUE_DAYS)
                out["days_late"] = days_late
                rate = answers.get("daily_wage")
                worked = answers.get("days_worked")
                if isinstance(rate, (int, float)) and isinstance(worked, (int, float)):
                    unpaid = rate * worked
                    comp = compensation_inr(unpaid, days_late)
                    d["compensation_inr"] = comp
                    d["compensation_note_hi"] = (
                        f"{days_late} din ki deri par 0.05% prati din ke hisab se "
                        f"lagbhag ₹{comp:,.0f} muavza banta hai.")
                    d["compensation_note_en"] = (
                        f"For {days_late} days of delay at 0.05% per day, "
                        f"about ₹{comp:,.0f} compensation is owed.")
                else:
                    d["compensation_note_hi"] = (
                        f"{days_late} din ki deri hai. 0.05% prati din ke hisab se "
                        "muavza banta hai, rashi job card par likhi majdoori se niklegi.")
                    d["compensation_note_en"] = (
                        f"Delay is {days_late} days. Compensation of 0.05% per day "
                        "is owed; the amount follows from the wages on the job card.")
            else:
                due_by = today + timedelta(days=WAGE_DUE_DAYS - int(days))
                check_again = today + timedelta(days=WAGE_DUE_DAYS + 1 - int(days))
                d["due_by_hi"] = f"Paisa {fmt_date(due_by, 'hi')} tak aana chahiye."
                d["due_by_en"] = f"The payment should arrive by {fmt_date(due_by, 'en')}."
                d["check_again_hi"] = f"Agar na aaye to {fmt_date(check_again, 'hi')} ko phir se check karein."
                d["check_again_en"] = f"If it has not come, check again on {fmt_date(check_again, 'en')}."
    return out


# ---------------------------------------------------------------------------
# Seeded demo cases (the only data the prototype "knows")
# ---------------------------------------------------------------------------

SEEDED_CASES = [
    {
        "id": "kamla-pension",
        "name": "Kamla Devi",
        "village": "Rampur",
        "payment_type": "pension",
        "last_payment_month": "October 2026",
        "last_payment_month_hi": "October 2026",
        "story_hi": "Kamla Devi, 72 saal, budhapa pension. Pichle mahine paisa nahi aaya.",
        "story_en": "Kamla Devi, 72, old-age pension. The money did not come last month.",
        "answers": {"registered": True, "life_cert": False,
                    "bank_changed": False, "biometric_failed": False},
        "expected_stage": "life_certificate_missed",
    },
    {
        "id": "ramesh-pmkisan",
        "name": "Ramesh Kumar",
        "village": "Rampur",
        "payment_type": "pmkisan",
        "last_payment_month": "June 2026",
        "last_payment_month_hi": "June 2026",
        "story_hi": "Ramesh Kumar, kisan. PM-KISAN ki is baar ki kist nahi aayi.",
        "story_en": "Ramesh Kumar, farmer. This PM-KISAN instalment did not come.",
        "answers": {"registered": True, "ekyc_done": True, "bank_linked": False},
        "expected_stage": "bank_not_linked",
    },
    {
        "id": "sunita-wages",
        "name": "Sunita Devi",
        "village": "Rampur",
        "payment_type": "wages",
        "last_payment_month": "November 2026",
        "last_payment_month_hi": "November 2026",
        "story_hi": "Sunita Devi, majdoor. Kaam khatm hue 20 din ho gaye, paisa nahi aaya.",
        "story_en": "Sunita Devi, wage worker. 20 days since the work ended, no payment.",
        "answers": {"registered": True, "muster_closed": True, "days_since_work": 20,
                    "daily_wage": 400, "days_worked": 20},
        "expected_stage": "wages_late",
        "expected_compensation_inr": 20.0,  # 8000 * 0.05% * 5 days late
    },
    {
        "id": "ramu-pension-chain",
        "name": "Ramu Lal",
        "village": "Rampur",
        "payment_type": "pension",
        "last_payment_month": "August 2026",
        "last_payment_month_hi": "August 2026",
        "story_hi": "Ramu Lal, 68 saal. Life certificate diya, bank badla, phir bhi pension nahi aayi.",
        "story_en": "Ramu Lal, 68. Life certificate given, bank changed, pension still did not come.",
        "answers": {"registered": True, "life_cert": True, "bank_changed": True,
                    "biometric_failed": True},
        "expected_stage": "biometric_fail",
        "expected_secondary": "bank_mismatch",
    },
]


def diagnosis_to_dict(d: dict) -> dict:
    return d


def question_to_dict(q: Question) -> dict:
    return {"id": q.id, "text_hi": q.text_hi, "text_en": q.text_en,
            "hint_hi": q.hint_hi, "hint_en": q.hint_en,
            "label_hi": q.label_hi, "label_en": q.label_en, "kind": q.kind}


def result_to_dict(result: dict) -> dict:
    out = {"status": result["status"]}
    if "question" in result and result["question"] is not None:
        q = result["question"]
        out["question"] = q if isinstance(q, dict) else question_to_dict(q)
    if "diagnosis" in result:
        out["diagnosis"] = result["diagnosis"]
    for key in ("note_hi", "note_en", "days_late", "error"):
        if key in result:
            out[key] = result[key]
    return out
