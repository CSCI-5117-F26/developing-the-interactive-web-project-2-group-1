"""
setlist.py - Feature 2: artist/venue/city/date -> concert + setlist via the setlist.fm API.

CLI:
  python setlist.py --artist "Phoebe Bridgers" --city Minneapolis --date 2022-06-15
  python scan.py ticket.jpg | python setlist.py -        # chain with Feature 1
"""
import argparse
import json
import sys

from setlist_api import find_setlist

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("stdin", nargs="?", help="'-' to read scan.py JSON from stdin")
    ap.add_argument("--artist"); ap.add_argument("--venue")
    ap.add_argument("--city"); ap.add_argument("--date", help="YYYY-MM-DD")
    a = ap.parse_args()
    if a.stdin == "-":
        s = json.load(sys.stdin)
        if not s.get("is_concert", True):
            sys.exit("Scan says this isn't a concert.")
        a.artist, a.venue, a.city, a.date = s.get("artist"), s.get("venue"), s.get("city"), s.get("date")
    print(json.dumps(find_setlist(a.artist, a.venue, a.city, a.date), indent=2, ensure_ascii=False))
