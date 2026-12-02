"""
scan.py - Feature 1: image/PDF/text of a ticket, email, wallet pass, wristband
or poster -> structured concert info via Gemini Flash.

CLI:  python scan.py ticket.jpg
"""
import json
import mimetypes
import os
import sys
import time
from datetime import datetime
from typing import Literal, Optional

from google import genai
from pydantic import BaseModel, Field, ValidationError

MODEL = os.getenv("GEMINI_MODEL", "gemini-3.6-flash")

# mimetypes doesn't know iPhone formats by default
mimetypes.add_type("image/heic", ".heic")
mimetypes.add_type("image/heif", ".heif")
mimetypes.add_type("image/webp", ".webp")


# ---------- Schema (this is what forces the JSON shape) ----------
# All fields are required but nullable: the model must emit every key,
# and is allowed to say "not visible" with null instead of guessing.
class ConcertScan(BaseModel):
    is_concert: bool = Field(description="True only if this is about a live music event.")
    source_type: Literal[
        "paper_ticket", "mobile_ticket", "email_confirmation",
        "wristband", "poster", "screenshot", "other",
    ] = Field(description="What kind of thing was scanned.")
    artist: Optional[str] = Field(description="Headlining performer exactly as printed. Not the tour name, promoter, or venue.")
    supporting_acts: list[str] = Field(description="Openers / other billed acts. Empty list if none.")
    tour_name: Optional[str] = Field(description="Tour name if printed, else null.")
    venue: Optional[str] = Field(description="Venue name only, no address, room, or seat info.")
    city: Optional[str] = Field(description="City name only, in English, no state or ZIP.")
    state_or_region: Optional[str] = Field(description="State/province/region code or name if shown.")
    country: Optional[str] = Field(description="ISO 3166-1 alpha-2 code, e.g. US, GB.")
    date: Optional[str] = Field(description="Performance date as YYYY-MM-DD. Never the purchase or email date.")
    confidence: float = Field(description="0 to 1: how sure you are that artist, venue AND date are all correct.")
    notes: Optional[str] = Field(description="Anything ambiguous, e.g. 'year not printed', 'two dates shown'.")


SYSTEM_PROMPT = """You extract concert details from ONE image or document. It may be a paper ticket,
a mobile/wallet ticket screenshot, an order-confirmation email, a wristband, a poster,
or something that is not a concert at all.

Rules:
1. Output ONLY the JSON object defined by the schema. Every key must be present.
2. Use null for anything not clearly visible. Never fill gaps from outside knowledge.
   Only exception: infer `country` from an unambiguous city/state (e.g. "Minneapolis, MN" -> "US").
3. artist = the headliner as printed. Ignore promoter lines ("Live Nation presents",
   "AEG Presents"), tour names, and venue names. With multiple acts, the headliner is
   usually the largest, the first, or the one after "presents"; the rest go in supporting_acts.
   Strip subtitles after a dash or colon: "El Monstero - A Tribute to Pink Floyd" -> "El Monstero",
   "boygenius: the tour" -> "boygenius" (put the subtitle in tour_name if it is a tour name).
4. venue = venue name only ("First Avenue", not "First Avenue Mainroom, 701 N 1st Ave").
5. city = city only ("Saint Paul", not "St. Paul, MN 55102").
6. date = the PERFORMANCE date in YYYY-MM-DD. Ignore order dates, purchase dates,
   email sent dates, and door/show times. If the year is not printed but another date in
   the same document makes it certain, use it and say so in notes; otherwise date = null
   and write what you saw (e.g. "Sat Jun 10, no year") in notes.
7. Correct obvious OCR damage only when certain ("Ph0ebe Bridgers" -> "Phoebe Bridgers").
8. If it is not a live music event: is_concert=false, source_type as best fits,
   all other fields null (supporting_acts = []), confidence = 0.
9. If several events appear (e.g. a multi-ticket email), extract the most prominent one
   and mention the others in notes.
"""

_JUNK = {"", "n/a", "na", "none", "null", "unknown", "tbd", "tba", "-"}


class ScanError(Exception):
    pass


def _clean(scan: ConcertScan) -> ConcertScan:
    """Normalize model output so the setlist lookup gets clean input."""
    d = scan.model_dump()
    for k, v in d.items():
        if isinstance(v, str):
            v = " ".join(v.split())
            d[k] = None if v.lower() in _JUNK else v
    d["supporting_acts"] = [a.strip() for a in d["supporting_acts"] if a and a.strip().lower() not in _JUNK]
    if d["date"]:
        try:
            datetime.strptime(d["date"], "%Y-%m-%d")
        except ValueError:
            d["notes"] = f"{d['notes'] or ''} [unparseable date: {d['date']}]".strip()
            d["date"] = None
    if d["country"]:
        d["country"] = d["country"].upper()[:2]
    d["confidence"] = max(0.0, min(1.0, float(d["confidence"])))
    return ConcertScan(**d)


def scan_concert(data: bytes, mime_type: str, client: Optional[genai.Client] = None) -> ConcertScan:
    """
    data: raw bytes of the upload (jpg/png/webp/heic/pdf) or UTF-8 text (pasted email).
    mime_type: e.g. 'image/jpeg', 'application/pdf', 'text/plain'.
    """
    client = client or genai.Client()  # reads GEMINI_API_KEY from env

    if mime_type.startswith("text/"):
        content = data.decode("utf-8", errors="replace")
    else:
        content = genai.types.Part.from_bytes(data=data, mime_type=mime_type)

    config = {
        "system_instruction": SYSTEM_PROMPT,
        "response_mime_type": "application/json",
        "response_json_schema": ConcertScan.model_json_schema(),
    }

    last_err = None
    for _ in range(2):  # one retry on a malformed/invalid response
        for attempt in range(4):  # Gemini sometimes 503s under load; back off and retry
            try:
                resp = client.models.generate_content(
                    model=MODEL,
                    contents=[content, "Extract the concert details from this."],
                    config=config,
                )
                break
            except genai.errors.ServerError:
                if attempt == 3:
                    raise
                time.sleep(2 * 2 ** attempt)
        try:
            return _clean(ConcertScan.model_validate_json(resp.text or ""))
        except (ValidationError, ValueError) as e:
            last_err = e
    raise ScanError(f"Gemini returned invalid JSON twice: {last_err}")


def scan_file(path: str) -> ConcertScan:
    mime, _ = mimetypes.guess_type(path)
    if not mime:
        raise ScanError(f"Can't tell file type of {path}")
    with open(path, "rb") as f:
        return scan_concert(f.read(), mime)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python scan.py <image|pdf|txt>")
    print(json.dumps(scan_file(sys.argv[1]).model_dump(), indent=2))
