"""End-to-end flow test: the full voice journey, timed.

Simulates the one-thing-at-a-time voice flow through the real API:
4 spoken detail prompts (name, village, payment, last month) + readback
confirm + one question exchange per engine question, ending in the
diagnosis. The Round 1 spec says name-spoken to diagnosis-heard must be
under two minutes. Server time is milliseconds; the budget is dominated
by speaking, so the test asserts the exchange count that keeps a normal
speaking pace (about 10 seconds per spoken exchange, 2 seconds per tap)
inside 120 seconds.
"""

import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient

from app.engine import QUESTIONS, SEEDED_CASES
from app.main import app

client = TestClient(app)

SECONDS_PER_SPOKEN_EXCHANGE = 10
SECONDS_PER_TAP = 2
BUDGET_SECONDS = 120


def run_case_flow(case):
    """Walk the API exactly as the frontend does. Returns exchange count."""
    exchanges = 0
    # Details: 4 spoken prompts, one thing at a time.
    exchanges += 4
    # Readback confirm: one tap.
    exchanges += 1
    # Questions: one exchange per engine question, answers accumulated.
    answers = {}
    ordered = [q.id for q in QUESTIONS[case["payment_type"]]]
    question_exchanges = 0
    while True:
        r = client.post("/api/diagnose", json={
            "payment_type": case["payment_type"], "answers": answers})
        assert r.status_code == 200, r.text
        body = r.json()
        if body["status"] == "diagnosis":
            break
        qid = body["question"]["id"]
        assert qid in ordered, f"unexpected question {qid}"
        answers[qid] = case["answers"][qid]
        question_exchanges += 1
        assert question_exchanges <= len(ordered), "engine asked in circles"
    exchanges += question_exchanges
    assert body["diagnosis"]["stage_id"] == case["expected_stage"]
    return exchanges, question_exchanges


def test_full_voice_flow_fits_under_two_minutes():
    for case in SEEDED_CASES:
        t0 = time.monotonic()
        exchanges, q_ex = run_case_flow(case)
        server_seconds = time.monotonic() - t0
        # 4 spoken detail prompts + 1 tap confirm + 1 exchange per question.
        spoken = 4 + q_ex
        taps = 1
        budget = spoken * SECONDS_PER_SPOKEN_EXCHANGE + taps * SECONDS_PER_TAP
        assert budget < BUDGET_SECONDS, (
            f"{case['id']}: {spoken} spoken exchanges -> {budget}s budget")
        assert server_seconds < 2, f"server too slow: {server_seconds:.2f}s"
        assert q_ex == len(QUESTIONS[case["payment_type"]]), case["id"]


def test_demo_case_endpoint_matches_expected():
    for case in SEEDED_CASES:
        r = client.get(f"/api/diagnose-case/{case['id']}")
        assert r.status_code == 200
        body = r.json()
        assert body["matches_expected"] is True, case["id"]
        assert body["diagnosis"]["stage_id"] == case["expected_stage"]
