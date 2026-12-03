"""Reusable test fixtures for cv.pilot E2E tests."""

from __future__ import annotations

import json

VALID_LOGBOOK_CSV = """Date,Aircraft Type,Registration,Total Time,PIC,PICUS,SIC,ME,IFR,Night
2025-01-10,A320,EC-MXY,4.5,0,4.5,0,4.5,4.5,1.2
2025-01-12,A320,EC-MXY,3.0,3.0,0,0,3.0,3.0,0.0
2025-01-15,B738,N738AA,5.5,5.5,0,0,5.5,5.5,2.0
"""

INVALID_LOGBOOK_CSV = """foo,bar,baz
not,a,logbook
"""

VALID_IMPORT_HTML = """<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Imported Pilot CV</title></head>
<body>
<main>
  <h1>CAPT. ELENA ROJAS</h1>
  <p>B787 Captain | EASA ATPL(A) | Madrid (LEMD)</p>
  <section><h2>PROFESSIONAL SUMMARY</h2><p>Widebody Captain with 9,500 hours total time.</p></section>
  <section><h2>LICENSES & RATINGS</h2><p>EASA ATPL(A), B787 Type Rating, Class 1 Medical</p></section>
  <section><h2>FLIGHT HOURS</h2><p>Total Time: 9,500 hrs | PIC: 5,200 hrs</p></section>
  <section><h2>EXPERIENCE</h2><p>Iberia — B787 Captain (2020–Present)</p></section>
  <section><h2>EDUCATION</h2><p>FTE Jerez — Integrated ATPL</p></section>
</main>
</body>
</html>
"""

UNSAFE_IMPORT_HTML = """<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Unsafe CV</title><script>window.__xss = true;</script></head>
<body onload="window.__xss = true">
<main>
  <h1>CAPT. SANITIZED TEST</h1>
  <p onclick="alert(1)">EASA ATPL(A) | London (EGLL)</p>
  <script>document.body.setAttribute('data-pwned', '1');</script>
</main>
</body>
</html>
"""


def make_v3_workspace_payload(name: str = "CAPT. LEGACY V3", lang: str = "en") -> str:
    """Build a realistic cv-pilot:workspace:v3 localStorage JSON string for migration tests."""
    payload = {
        "lang": lang,
        "templateId": "easa-classic",
        "pageFormat": "A4",
        "isCustomHtml": False,
        "activePresetId": "easa-a320-sfo",
        "layoutOptions": {
            "density": "standard",
            "sectionOrder": ["summary", "licenses", "hours", "experience", "education", "certifications"],
            "hiddenSections": [],
        },
        "pilotData": {
            "personal": {
                "fullName": name,
                "rankTitle": "A320 Captain | EASA ATPL(A)",
                "location": "Madrid, Spain (LEMD)",
                "email": "legacy.v3@pilot.example",
                "phone": "+34 600 111 222",
                "linkedin": "linkedin.com/in/legacyv3",
                "nationality": "Spanish / EU",
                "rightToWork": "Unrestricted EU/EASA",
                "availability": "Immediate",
            },
            "licenses": {
                "authority": "EASA (Spain AESA)",
                "licenseType": "ATPL(A)",
                "licenseNumber": "ES.FCL.ATPL.99999",
                "medicalClass": "Class 1 Unrestricted",
                "icaoEnglish": "ICAO Level 6",
                "endorsements": "IR(A), PBN, LVO, RT English & Spanish",
                "typeRatings": [
                    {
                        "id": "tr1",
                        "aircraft": "A320 / A321",
                        "role": "PIC",
                        "status": "Current",
                        "validUntil": "2027-12",
                    }
                ],
            },
            "flightHours": {
                "totalTime": "6,400",
                "pic": "3,100",
                "picus": "400",
                "sic": "2,900",
                "multiEngine": "6,200",
                "multiPilot": "6,000",
                "jetTurbine": "6,000",
                "ifr": "5,800",
                "night": "1,400",
                "simulator": "220",
                "breakdown": [
                    {"id": "b1", "aircraft": "A320 Family", "hours": "6,000", "role": "PIC / SIC"}
                ],
            },
            "summary": "Experienced A320 Captain migrating from v3 workspace.",
            "experience": [],
            "education": [],
            "certifications": [],
            "languages": "English (ICAO Level 6), Spanish (Native)",
        },
        "htmlCode": f"<html><body><main><h1>{name}</h1></main></body></html>",
    }
    return json.dumps(payload)


def make_malformed_json() -> str:
    return "{ this is not valid json !!!"


def make_invalid_schema_json() -> str:
    return json.dumps({"app": "other-app", "schemaVersion": 99, "foo": "bar"})


def make_empty_profiles_json() -> str:
    return json.dumps(
        {
            "app": "cv.pilot",
            "schemaVersion": 1,
            "exportedAt": "2026-12-03T00:00:00.000Z",
            "mode": "workspace",
            "activeProfileId": "none",
            "profiles": [],
        }
    )
