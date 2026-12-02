"""
setlist_api.py - official setlist.fm API backend (used automatically by setlist.py
once SETLISTFM_API_KEY is set). Get a key at https://www.setlist.fm/settings/api
"""
import os
import re
import time
from datetime import date as Date, datetime
from difflib import SequenceMatcher
from typing import Optional

import requests

BASE = "https://api.setlist.fm/rest/1.0"
MIN_INTERVAL = 0.6  # setlist.fm free keys are rate limited (~2 req/s); stay under it

_session: Optional[requests.Session] = None
_last_call = 0.0


class SetlistError(Exception):
    pass


def _get_session() -> requests.Session:
    global _session
    if _session is None:
        key = os.getenv("SETLISTFM_API_KEY")
        if not key:
            raise SetlistError("SETLISTFM_API_KEY not set")
        _session = requests.Session()
        _session.headers.update({
            "x-api-key": key,
            "Accept": "application/json",  # default is XML
            "Accept-Language": "en",
            "User-Agent": "ConcertJournal/0.1",
        })
    return _session


def _get(path: str, params: dict) -> Optional[dict]:
    """GET with throttling + 429 backoff. Returns None on 404 (= no results)."""
    global _last_call
    params = {k: v for k, v in params.items() if v not in (None, "")}
    for attempt in range(4):
        wait = MIN_INTERVAL - (time.monotonic() - _last_call)
        if wait > 0:
            time.sleep(wait)
        r = _get_session().get(f"{BASE}{path}", params=params, timeout=10)
        _last_call = time.monotonic()
        if r.status_code == 404:
            return None
        if r.status_code == 429:
            time.sleep(1.5 * (attempt + 1))
            continue
        if r.status_code == 403:
            raise SetlistError("setlist.fm rejected the API key (403)")
        r.raise_for_status()
        return r.json()
    raise SetlistError("setlist.fm rate limit: gave up after retries")


# ---------- helpers ----------
def _iso_to_sfm(d: str) -> str:      # 2023-06-10 -> 10-06-2023
    return datetime.strptime(d, "%Y-%m-%d").strftime("%d-%m-%Y")


def _sfm_to_iso(d: str) -> str:      # 10-06-2023 -> 2023-06-10
    return datetime.strptime(d, "%d-%m-%Y").strftime("%Y-%m-%d")


def _norm(s: Optional[str]) -> str:
    s = (s or "").lower()
    s = s.replace("&", "and")
    s = re.sub(r"^the\s+", "", s)
    s = re.sub(r"\b(st\.?|saint)\b", "saint", s)
    return re.sub(r"[^a-z0-9 ]", "", s).strip()


def _sim(a: Optional[str], b: Optional[str]) -> float:
    a, b = _norm(a), _norm(b)
    if not a or not b:
        return 0.0
    if a in b or b in a:   # "First Avenue" vs "First Avenue Mainroom"
        return 1.0
    return SequenceMatcher(None, a, b).ratio()


def _parse(s: dict) -> dict:
    """Flatten a raw setlist.fm setlist into what the journal needs."""
    venue = s.get("venue") or {}
    city = venue.get("city") or {}
    sets = []
    for st in (s.get("sets") or {}).get("set", []):
        enc = st.get("encore") or 0
        sets.append({
            "name": st.get("name") or (f"Encore {enc}" if enc else "Main set"),
            "encore": enc,
            "songs": [{
                "name": so.get("name") or "(unknown song)",
                "cover_of": (so.get("cover") or {}).get("name"),
                "with": (so.get("with") or {}).get("name"),
                "info": so.get("info"),
                "tape": bool(so.get("tape")),  # played from tape, not live
            } for so in st.get("song", [])],
        })
    return {
        "setlist_id": s.get("id"),
        "date": _sfm_to_iso(s["eventDate"]),
        "artist": (s.get("artist") or {}).get("name"),
        "artist_mbid": (s.get("artist") or {}).get("mbid"),
        "tour": (s.get("tour") or {}).get("name"),
        "venue": venue.get("name"),
        "city": city.get("name"),
        "state": city.get("stateCode"),
        "country": (city.get("country") or {}).get("code"),
        "url": s.get("url"),
        "has_setlist": any(st["songs"] for st in sets),
        "song_count": sum(len(st["songs"]) for st in sets if not all(x["tape"] for x in st["songs"])),
        "sets": sets,
    }


def search_setlists(artist=None, city=None, venue=None, date=None, year=None, page=1) -> list[dict]:
    """Thin wrapper over GET /search/setlists. `date` is YYYY-MM-DD."""
    data = _get("/search/setlists", {
        "artistName": artist,
        "cityName": city,
        "venueName": venue,
        "date": _iso_to_sfm(date) if date else None,
        "year": year,
        "p": page,
    })
    return [_parse(s) for s in (data or {}).get("setlist", [])]


def _score(c: dict, artist, venue, city, date) -> float:
    s = 30 * _sim(artist, c["artist"])
    if date:
        if c["date"] == date:
            s += 50
        elif c["date"][:4] == date[:4]:
            s += 5
        else:
            s -= 20
    if venue:
        s += 20 * _sim(venue, c["venue"])
    if city:
        s += 15 * _sim(city, c["city"])
    return round(s, 1)


def _artist_variants(artist: str) -> list[str]:
    """'El Monstero - A Tribute to Pink Floyd' -> ['El Monstero']"""
    out = []
    for sep in (" - ", " – ", " — ", ": ", " with ", " w/ ", " feat. ", " featuring "):
        i = artist.lower().find(sep)
        if i > 0:
            short = artist[:i].strip()
            if short and short not in out and short != artist:
                out.append(short)
    return out


def find_setlist(artist: str, venue: str = None, city: str = None,
                 date: str = None, max_queries: int = 4) -> dict:
    """Try the artist as given; if nothing turns up, retry with the name's subtitle stripped."""
    r = _find_setlist(artist, venue, city, date, max_queries)
    tried = r.get("queries_tried", 0)
    if r["status"] in ("not_found", "upcoming") and artist:
        for alt in _artist_variants(artist):
            r2 = _find_setlist(alt, venue, city, date, max_queries)
            tried += r2.get("queries_tried", 0)
            if r2["status"] not in ("not_found", "upcoming"):
                r = r2
                break
    r["queries_tried"] = tried
    return r


def _find_setlist(artist: str, venue: str = None, city: str = None,
                  date: str = None, max_queries: int = 4) -> dict:
    """
    Returns:
      status: "matched" | "ambiguous" | "not_found" | "upcoming"
      match: parsed setlist or None
      alternatives: other candidates (show these in a picker when ambiguous)
    """
    if not artist:
        return {"status": "not_found", "match": None, "alternatives": [], "reason": "no artist"}

    year = date[:4] if date else None
    ladder = []
    if date:
        ladder.append(dict(artist=artist, date=date))
    if venue:
        ladder.append(dict(artist=artist, venue=venue, year=year))
    if city:
        ladder.append(dict(artist=artist, city=city, year=year))
        if year:
            ladder.append(dict(artist=artist, city=city))
    if not ladder:
        ladder.append(dict(artist=artist))

    seen, tried = {}, 0
    for q in ladder[:max_queries]:
        tried += 1
        for c in search_setlists(**q):
            seen.setdefault(c["setlist_id"], c)
        if date and any(c["date"] == date and _sim(artist, c["artist"]) > 0.8 for c in seen.values()):
            break

    cands = sorted(seen.values(), key=lambda c: _score(c, artist, venue, city, date), reverse=True)
    for c in cands:
        c["score"] = _score(c, artist, venue, city, date)

    if not cands:
        if date and date >= Date.today().isoformat():
            return {"status": "upcoming", "match": None, "alternatives": [], "queries_tried": tried,
                    "reason": "Show hasn't happened yet (or isn't on setlist.fm). Retry after the date."}
        return {"status": "not_found", "match": None, "alternatives": [], "queries_tried": tried}

    best, rest = cands[0], cands[1:6]
    exact_date = bool(date) and best["date"] == date and _sim(artist, best["artist"]) > 0.8
    if exact_date and any(c["date"] == date for c in rest):
        exact_date = False  # early + late show on the same day: let the user pick
    clear_winner = not rest or best["score"] - rest[0]["score"] >= 15
    place_ok = (venue and _sim(venue, best["venue"]) > 0.7) or (city and _sim(city, best["city"]) > 0.8)

    alts = [{k: v for k, v in c.items() if k != "sets"} for c in rest]
    if date and not any(c["date"] == date for c in cands):
        # We know the date and setlist.fm has no show on it: don't present another date as "the" match.
        return {"status": "not_found", "match": None,
                "alternatives": [{k: v for k, v in best.items() if k != "sets"}] + alts,
                "queries_tried": tried, "source": "setlistfm_api",
                "reason": "No setlist.fm entry on the ticket date; alternatives are other dates (maybe a postponed show)."}
    status = "matched" if (exact_date or (not date and clear_winner and place_ok)) else "ambiguous"
    return {"status": status, "match": best, "alternatives": alts, "queries_tried": tried,
            "source": "setlistfm_api"}


def get_setlist(setlist_id: str) -> Optional[dict]:
    """Fetch one setlist by id (when the user picks an alternative)."""
    data = _get(f"/setlist/{setlist_id}", {})
    return _parse(data) if data else None
