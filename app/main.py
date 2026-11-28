"""HaqBol — voice-first diagnosis for welfare money that did not arrive.

Serves the mobile-first web app and a small JSON API for the decision-tree
engine. No login, no secret keys, no live government connection: the app
diagnoses on seeded cases and on answers the user speaks, and says so.
"""

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .engine import (
    PAYMENT_TYPES,
    QUESTIONS,
    SEEDED_CASES,
    diagnose,
    question_to_dict,
    result_to_dict,
)

STATIC_DIR = Path(__file__).parent / "static"

app = FastAPI(title="HaqBol", version="1.0.0")


class DiagnoseRequest(BaseModel):
    payment_type: str = Field(..., description="pension | pmkisan | wages")
    answers: dict = Field(default_factory=dict)
    unpaid_inr: float | None = None


@app.get("/health")
def health():
    return {"status": "ok", "app": "HaqBol"}


@app.get("/api/cases")
def list_cases():
    """The four seeded demo cases. This is all the data the prototype knows."""
    return {
        "honesty_note_hi": (
            "HaqBol सिर्फ़ seeded डेमो केस पर जाँच करता है। "
            "यह सरकारी खज़ाने या बैंक से live जुड़ा नहीं है।"
        ),
        "honesty_note_hg": (
            "HaqBol seeded cases par diagnosis karta hai. "
            "Ye sarkari treasury ya bank se live juda nahi hai."
        ),
        "honesty_note_en": (
            "HaqBol diagnoses on seeded cases. "
            "It is not connected live to any government treasury or bank."
        ),
        "cases": SEEDED_CASES,
        "payment_types": PAYMENT_TYPES,
    }


@app.get("/api/questions/{payment_type}")
def list_questions(payment_type: str):
    if payment_type not in QUESTIONS:
        return JSONResponse({"error": f"Unknown payment type: {payment_type}"}, status_code=400)
    return {"payment_type": payment_type,
            "questions": [question_to_dict(q) for q in QUESTIONS[payment_type]]}


@app.post("/api/diagnose")
def diagnose_endpoint(req: DiagnoseRequest):
    extra = {}
    if req.unpaid_inr is not None:
        extra["unpaid_inr"] = req.unpaid_inr
    result = diagnose(req.payment_type, req.answers, extra)
    if result.get("status") == "error":
        return JSONResponse(result_to_dict(result), status_code=400)
    return result_to_dict(result)


@app.get("/api/diagnose-case/{case_id}")
def diagnose_case(case_id: str):
    """Run a seeded case end to end and return its diagnosis."""
    for case in SEEDED_CASES:
        if case["id"] == case_id:
            result = diagnose(case["payment_type"], case["answers"])
            out = result_to_dict(result)
            out["case"] = case
            out["expected_stage"] = case["expected_stage"]
            out["matches_expected"] = (
                result.get("diagnosis") is not None
                and result["diagnosis"]["stage_id"] == case["expected_stage"]
            )
            return out
    return JSONResponse({"error": f"Unknown case: {case_id}"}, status_code=404)


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    return FileResponse(str(STATIC_DIR / "favicon.svg"), media_type="image/svg+xml")


# Static frontend (must be mounted last so /api and /health win).
app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "3000"))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port)
