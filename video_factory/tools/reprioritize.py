"""Re-date the not-yet-uploaded posts of schedule1000.json by what performed (owner, 29 Nov 2026).

    python3 video_factory/tools/reprioritize.py 2026-11-30

Owner: "3 to 5 videos a day; look at what worked in the last month and do more of it".
Measured on the channel, 14-28 Nov (YouTube Analytics, views per video):
  - Best series long (Best / Free ... 2026 / X Alternative): ~37 average (Apollo.io Alternative 85)
  - ideas500 head long: ~11; head shorts ~11
  - 360 industry shorts "How to Find <industry> Leads With Phone Numbers (Bulk)": 0
So the remaining posts are re-dated from START, 3 long (12:00, 16:00, 20:00 UTC) and
2 shorts (10:00, 18:00 UTC) a day, best-performing families first; posts already uploaded
keep their date and count toward that day's quota.
"""
import json
import sys
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
LONG_SLOTS, SHORT_SLOTS = ["20:00", "16:00", "12:00"], ["18:00", "10:00"]


def rank(p):
    fam, kind, plan, fmt = p.get("family"), p.get("kind"), p.get("plan"), p.get("format")
    if fmt == "long":
        if kind == "best":
            return 0
        if fam == "alt":
            return 1
        if fam == "head" and kind in ("email", "phone"):
            return 2
        if fam == "clients":
            return 3
        if fam == "head":
            return 4
        if fam == "industry" and kind in ("email", "phone"):
            return 5
        return 6  # 360 industry longs, industry website/linkedin
    if fam == "alt":
        return 0
    if fam == "head":
        return 1
    if fam == "clients":
        return 2
    if plan == "360" and "Leads With Phone Numbers" not in p.get("title", ""):
        return 3
    return 4  # industry "Leads With Phone Numbers (Bulk)" shorts: 0 views measured


def main(start):
    f = HERE / "schedule1000.json"
    data = json.loads(f.read_text())
    up = json.loads((HERE / "data" / "uploaded360.json").read_text())
    taken = defaultdict(lambda: {"long": [], "short": []})
    for p in data["posts"]:
        if p["slug"] in up:
            taken[p["date"][:10]][p["format"]].append(p["date"][11:16])
    rest = [p for p in data["posts"] if p["slug"] not in up]
    for fmt, quota, slots in (("long", 3, LONG_SLOTS), ("short", 2, SHORT_SLOTS)):
        queue = sorted((p for p in rest if p["format"] == fmt), key=lambda p: (rank(p), p["date"]))
        day = date.fromisoformat(start)
        i = 0
        while i < len(queue):
            d = day.isoformat()
            free = [s for s in slots if s not in taken[d][fmt]][:max(0, quota - len(taken[d][fmt]))]
            for slot in free:
                if i >= len(queue):
                    break
                queue[i]["date"] = f"{d}T{slot}:00Z"
                i += 1
            day += timedelta(days=1)
    data["posts"].sort(key=lambda p: p["date"])
    data["_note"] = (data.get("_note", "") + f" | Re-dated {start} by tools/reprioritize.py (best-performing families first).").strip(" |")
    f.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    last = max(p["date"] for p in rest)
    print(len(rest), "posts re-dated, last", last)


if __name__ == "__main__":
    main(sys.argv[1])
