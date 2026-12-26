"""
Sync the Kyber Cantina "Games" Google Calendar into events.js.

Runs hourly from .github/workflows/sync-calendar.yml. It reads the calendar's
secret iCal address from the GAMES_CALENDAR_ICS_URL environment variable (a
GitHub secret), so the address never appears on the website.

Privacy rules:
- Only the Games calendar is read (each Google calendar has its own address).
- Events marked Private in Google Calendar, and cancelled events, are skipped.
- Home games never show an address. They always say "Home cantina".

How an event's type is chosen (first match wins):
  1. A tag in the event description: #home, #store or #con
  2. Title or location mentions Odin or Atomic  -> store
  3. Title or location mentions con/convention/expo -> con
  4. Anything else -> home
"""

import datetime as dt
import json
import os
import re
import sys
import urllib.request
from zoneinfo import ZoneInfo

import icalendar
import recurring_ical_events

TZ = ZoneInfo("America/Chicago")
OUTPUT = os.path.join(os.path.dirname(__file__), "..", "events.js")
DAYS_BACK = 60
DAYS_AHEAD = 366

STORES = {
    "odin": "Odin's Place",
    "atomic": "Atomic Gaming and Comics",
}
CON_WORDS = re.compile(r"\b(con|convention|expo)\b", re.I)
TAG = re.compile(r"#(home|store|con)\b", re.I)


def load_calendar(source):
    if source.startswith(("http://", "https://", "webcal://")):
        source = source.replace("webcal://", "https://", 1)
        req = urllib.request.Request(source, headers={"User-Agent": "kyber-cantina-calendar-sync"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.read()
    with open(source, "rb") as f:
        return f.read()


def to_local(value):
    if value.tzinfo is None:
        value = value.replace(tzinfo=TZ)
    return value.astimezone(TZ)


def clock(value):
    return value.strftime("%I:%M %p").lstrip("0")


def first_part(text):
    return text.split(",")[0].strip() if text else ""


def classify(title, location, description):
    text = f"{title} {location}"
    store = next((name for key, name in STORES.items() if key in text.lower()), None)
    tag = TAG.search(description)

    if tag:
        kind = tag.group(1).lower()
    elif store:
        kind = "store"
    elif CON_WORDS.search(text):
        kind = "con"
    else:
        kind = "home"

    if kind == "home":
        place = "Home cantina"
    elif kind == "store":
        place = store or first_part(location) or "Game store"
    else:
        place = first_part(location) or "Convention"
    return kind, place


def main():
    source = os.environ.get("GAMES_CALENDAR_ICS_URL", "").strip()
    if not source:
        sys.exit("GAMES_CALENDAR_ICS_URL is not set.")

    try:
        cal = icalendar.Calendar.from_ical(load_calendar(source))
    except Exception as exc:  # keep the existing events.js if anything goes wrong
        sys.exit(f"Could not read the calendar ({type(exc).__name__}). Leaving events.js unchanged.")

    today = dt.datetime.now(TZ).date()
    start = today - dt.timedelta(days=DAYS_BACK)
    end = today + dt.timedelta(days=DAYS_AHEAD)

    events = []
    for ev in recurring_ical_events.of(cal).between(start, end):
        if str(ev.get("STATUS", "")).upper() == "CANCELLED":
            continue
        if str(ev.get("CLASS", "")).upper() in ("PRIVATE", "CONFIDENTIAL"):
            continue

        begin = ev.decoded("DTSTART")
        finish = ev.decoded("DTEND") if "DTEND" in ev else None
        if finish is None and "DURATION" in ev:
            finish = begin + ev.decoded("DURATION")

        last = None  # final day of the event, when it runs past the first day
        if isinstance(begin, dt.datetime):
            begin = to_local(begin)
            date, sort = begin.date(), begin.strftime("%H:%M")
            time = clock(begin)
            if isinstance(finish, dt.datetime):
                finish = to_local(finish)
                if finish > begin:
                    time += f" – {clock(finish)}"
                    # A game that ends before 6 AM is a late night, not a second day.
                    last = (finish - dt.timedelta(hours=6)).date()
                    if last > date:
                        time += f" {finish.strftime('%a, %b')} {finish.day}"
        else:
            date, time, sort = begin, "All day", "00:00"
            # All-day end dates are exclusive in iCal: a Fri-Sun event ends on Monday.
            if isinstance(finish, dt.date) and not isinstance(finish, dt.datetime):
                last = finish - dt.timedelta(days=1)
                if last > date:
                    time = f"All day, through {last.strftime('%a, %b')} {last.day}"

        title = str(ev.get("SUMMARY", "")).strip() or "Game night"
        kind, place = classify(title, str(ev.get("LOCATION", "")).strip(), str(ev.get("DESCRIPTION", "")))
        events.append({
            "date": date.isoformat(),
            **({"end": last.isoformat()} if last and last > date else {}),
            "time": time,
            "title": title,
            "location": place,
            "type": kind,
            "_sort": f"{date.isoformat()} {sort}",
        })

    events.sort(key=lambda e: e["_sort"])
    for e in events:
        del e["_sort"]

    body = json.dumps(events, indent=2, ensure_ascii=False)
    content = (
        "/*\n"
        "  KYBER CANTINA GAME SCHEDULE\n"
        "  This file is updated automatically every hour from the cantina's\n"
        "  \"Games\" Google Calendar. Edit events in Google Calendar, not here.\n"
        "*/\n"
        f"const EVENTS = {body};\n"
    )
    with open(OUTPUT, "w", encoding="utf-8", newline="\n") as f:
        f.write(content)
    print(f"Wrote {len(events)} event(s) to events.js")


if __name__ == "__main__":
    main()
