"""Tests for the HaqBol diagnosis engine (v2).

Covers: all 4 seeded cases -> correct diagnosis; not-enrolled branch;
ambiguous path asks the separating question; compensation math;
dynamic dates (nothing hardcoded); secondary causes; amount at stake.
"""

import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.engine import (
    SEEDED_CASES,
    compensation_inr,
    diagnose,
    fmt_date,
    life_cert_deadline_label,
    next_nov30,
)


def test_all_seeded_cases_return_expected_stage():
    for case in SEEDED_CASES:
        result = diagnose(case["payment_type"], case["answers"])
        assert result["status"] == "diagnosis", f"{case['id']}: {result}"
        assert result["diagnosis"]["stage_id"] == case["expected_stage"], case["id"]


def test_kamla_pension_life_certificate():
    case = SEEDED_CASES[0]
    result = diagnose(case["payment_type"], case["answers"])
    d = result["diagnosis"]
    assert d["stage_id"] == "life_certificate_missed"
    assert "CSC" in d["office_hi"]
    assert "Aadhaar" in d["paper_hi"]
    assert d["phone"] == "14599"
    # Deadline is dynamic: next 30 Nov with its real weekday, never hardcoded.
    assert "30 November" in d["day_hi"] or "30 November" in d["day_en"]
    assert "₹200" in d["amount_hi"] and "₹2,400" in d["amount_hi"]
    # hi is now Devanagari; the old Roman wording lives in _hg.
    assert "15 दिन बाद" in d["kab_aayega_hi"]
    assert "15 din baad" in d["kab_aayega_hg"]
    assert "15 din baad" not in d["kab_aayega_hi"]


def test_ramesh_pmkisan_bank_not_linked():
    case = SEEDED_CASES[1]
    result = diagnose(case["payment_type"], case["answers"])
    d = result["diagnosis"]
    assert d["stage_id"] == "bank_not_linked"
    assert "DBT" in d["reason_hi"]
    assert d["phone"] == "155261"
    assert "₹2,000" in d["amount_hi"]


def test_sunita_wages_late_with_compensation():
    case = SEEDED_CASES[2]
    result = diagnose(case["payment_type"], case["answers"])
    d = result["diagnosis"]
    assert d["stage_id"] == "wages_late"
    assert result["days_late"] == 5  # 20 days - 15 day window
    assert d["compensation_inr"] == case["expected_compensation_inr"]
    assert "0.05%" in d["compensation_note_hi"]
    assert "₹8,000" in d["amount_hi"]


def test_ramu_full_chain_biometric_with_secondary():
    case = SEEDED_CASES[3]
    result = diagnose(case["payment_type"], case["answers"])
    d = result["diagnosis"]
    assert d["stage_id"] == "biometric_fail"
    # Two causes at once: bank mismatch is listed as a secondary check.
    assert "bank_mismatch" in case["expected_secondary"]
    assert "बैंक खाता मेल नहीं खाता" in d["secondary_hi"]
    assert "Bank khata mismatch" in d["secondary_hg"]


def test_compensation_math():
    # 0.05% per day of delay, from day 16.
    assert compensation_inr(8000, 5) == 20.0
    assert compensation_inr(8000, 0) == 0.0
    assert compensation_inr(5600, 5) == 14.0
    assert compensation_inr(0, 5) == 0.0


def test_not_enrolled_branch():
    for ptype in ("pension", "pmkisan", "wages"):
        answers = {"registered": False}
        if ptype == "pension":
            answers.update({"life_cert": True, "bank_changed": False, "biometric_failed": False})
        elif ptype == "pmkisan":
            answers.update({"ekyc_done": True, "bank_linked": True})
        else:
            answers.update({"muster_closed": True, "days_since_work": 20,
                            "daily_wage": 400, "days_worked": 20})
        result = diagnose(ptype, answers)
        assert result["diagnosis"]["stage_id"] == "not_enrolled", ptype
        assert "Aadhaar" in result["diagnosis"]["paper_hi"]


def test_dont_know_continues_the_tree():
    # "Pata nahi" on registration: the tree continues, it does not block.
    result = diagnose("pension", {"registered": "unknown", "life_cert": False})
    assert result["status"] == "ambiguous"  # still more questions to ask
    result = diagnose("pension", {"registered": "unknown", "life_cert": True,
                                  "bank_changed": False, "biometric_failed": False})
    assert result["status"] == "diagnosis"
    # ...and the uncertainty is named on the card, not silently dropped.
    assert "दर्ज है या नहीं" in result["diagnosis"]["secondary_hi"]
    assert "darj hai ya nahi" in result["diagnosis"]["secondary_hg"]


def test_ambiguous_path_asks_separating_question():
    # Pension: life cert given, but bank status unknown — bank mismatch and
    # biometric fail are both still possible. Must ask, not guess.
    result = diagnose("pension", {"registered": True, "life_cert": True})
    assert result["status"] == "ambiguous"
    assert result["question"]["id"] == "bank_changed"
    # PM-KISAN with only registration answered: must ask the next question.
    result = diagnose("pmkisan", {"registered": True})
    assert result["status"] == "ambiguous"
    assert result["question"]["id"] == "ekyc_done"


def test_full_pension_paths():
    base = {"registered": True}
    assert diagnose("pension", {**base, "life_cert": True, "bank_changed": True, "biometric_failed": False})["diagnosis"]["stage_id"] == "bank_mismatch"
    assert diagnose("pension", {**base, "life_cert": True, "bank_changed": False, "biometric_failed": False})["diagnosis"]["stage_id"] == "pension_sent_not_credited"


def test_full_pmkisan_paths():
    assert diagnose("pmkisan", {"registered": True, "ekyc_done": False, "bank_linked": True})["diagnosis"]["stage_id"] == "ekyc_pending"
    assert diagnose("pmkisan", {"registered": True, "ekyc_done": True, "bank_linked": True})["diagnosis"]["stage_id"] == "pmkisan_sent_not_credited"


def test_wages_within_window_has_due_by_dates():
    today = date.today()
    result = diagnose("wages", {"registered": True, "muster_closed": True,
                                "days_since_work": 10, "daily_wage": 400, "days_worked": 14},
                      today=today)
    d = result["diagnosis"]
    assert d["stage_id"] == "wages_due_soon"
    due_by = today + timedelta(days=5)
    check_again = today + timedelta(days=6)
    assert fmt_date(due_by, "hi") in d["due_by_hi"]
    assert fmt_date(check_again, "hi") in d["check_again_hi"]


def test_wages_muster_not_closed_and_unknown_muster():
    base = {"registered": True, "days_since_work": 20, "daily_wage": 400, "days_worked": 20}
    result = diagnose("wages", {**base, "muster_closed": False})
    assert result["diagnosis"]["stage_id"] == "muster_not_closed"
    result = diagnose("wages", {**base, "muster_closed": "unknown"})
    assert result["diagnosis"]["stage_id"] == "muster_not_closed"
    assert "पता नहीं" in result["diagnosis"]["reason_hi"]
    assert "pata nahi" in result["diagnosis"]["reason_hg"]


def test_wages_compensation_fallback_when_wage_unknown():
    result = diagnose("wages", {"registered": True, "muster_closed": True,
                                "days_since_work": 20, "daily_wage": "unknown",
                                "days_worked": "unknown"})
    d = result["diagnosis"]
    assert d["stage_id"] == "wages_late"
    assert d["compensation_inr"] == 0.0
    assert "job card" in d["compensation_note_hi"]


def test_unknown_payment_type_is_error_not_guess():
    result = diagnose("ration", {})
    assert result["status"] == "error"


def test_dynamic_dates_never_hardcoded():
    # 30 Nov 2026 is a Monday; the label must carry the computed weekday.
    d = next_nov30(date(2026, 11, 28))
    assert (d.year, d.month, d.day) == (2026, 11, 30)
    assert d.weekday() == 0  # Monday
    assert "Monday" in life_cert_deadline_label("en")
    # After the deadline, it rolls to the next year.
    d2 = next_nov30(date(2026, 12, 1))
    assert d2.year == 2027


def test_every_diagnosis_has_next_step_fields():
    for case in SEEDED_CASES:
        d = diagnose(case["payment_type"], case["answers"])["diagnosis"]
        for field in ("stage_hi", "reason_hi", "office_hi", "paper_hi", "day_hi",
                      "phone", "kab_aayega_hi", "amount_hi"):
            assert d.get(field), f"{case['id']} missing {field}"


def test_trilingual_fields_present():
    """Every diagnosis/question/case carries hi (Devanagari), hg (Hinglish Roman) and en."""
    from app.engine import DIAGNOSES, QUESTIONS
    for sid, d in DIAGNOSES.items():
        for f in ("stage_hi", "stage_hg", "stage_en", "reason_hi", "reason_hg",
                  "reason_en", "office_hi", "office_hg", "office_en"):
            assert getattr(d, f), f"{sid} missing {f}"
    for ptype, qs in QUESTIONS.items():
        for q in qs:
            assert q.text_hi and q.text_hg and q.text_en, f"{ptype}/{q.id}"
    for case in SEEDED_CASES:
        assert case["story_hi"] and case["story_hg"] and case["story_en"], case["id"]
        assert case["last_payment_month_hi"] and case["last_payment_month_hg"], case["id"]


def test_fmt_date_trilingual():
    d = date(2026, 11, 30)  # a Monday
    assert fmt_date(d, "hi") == "30 नवंबर 2026, सोमवार"
    assert fmt_date(d, "hg") == "30 November 2026, Somvar"
    assert fmt_date(d, "en") == "30 November 2026, Monday"
    assert "से पहले" in life_cert_deadline_label("hi")
    assert "se pehle" in life_cert_deadline_label("hg")
    assert "before" in life_cert_deadline_label("en")


def test_kamla_hi_is_devanagari_not_roman():
    d = diagnose("pension", SEEDED_CASES[0]["answers"])["diagnosis"]
    assert "जीवन प्रमाण पत्र" in d["stage_hi"]
    assert "Jeevan praman patra" in d["stage_hg"]
    assert "Life certificate" in d["stage_en"]
    assert "30 नवंबर" in d["day_hi"]
    assert "30 November" in d["day_hg"]


def test_frontend_local_engine_matches_backend():
    """Frontend LOCAL_ENGINE must carry the same backend strings (hi/hg/en),
    so the offline fallback cannot drift from the API."""
    from app.engine import DIAGNOSES, QUESTIONS, SEEDED_CASES
    js = (Path(__file__).resolve().parents[1] / "app" / "static" / "app.js").read_text(encoding="utf-8")
    for sid, d in DIAGNOSES.items():
        for f in ("stage_hi", "stage_hg", "reason_hi", "reason_hg"):
            assert getattr(d, f) in js, f"{sid} {f}"
    for qs in QUESTIONS.values():
        for q in qs:
            assert q.text_hi in js and q.text_hg in js, q.id
    for case in SEEDED_CASES:
        assert case["story_hi"] in js and case["story_hg"] in js, case["id"]
