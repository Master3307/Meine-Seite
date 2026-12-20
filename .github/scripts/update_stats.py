"""Holt die Fortnite-Werte der laufenden Season und schreibt sie in stats.json.

Bei jedem Fehler bricht das Skript ab, bevor es schreibt. Die alten Werte bleiben dann stehen.
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

API = os.environ.get("STATS_API", "https://fortnite-api.com/v2/stats/br/v2")
HINTS = {
    401: "Der API-Schlüssel fehlt oder ist ungültig (Secret FORTNITE_API_KEY).",
    403: "Das Fortnite-Profil ist nicht öffentlich.",
    404: "Den Spieler gibt es nicht, oder er hat noch keine Werte.",
}


def build(data, old, now):
    """Macht aus der API-Antwort den Inhalt von stats.json."""
    s = ((data.get("stats") or {}).get("all") or {}).get("overall")
    if not s or not s["matches"]:
        return None
    # Die API nennt keinen Season-Namen. Weniger Matches als zuletzt heißt: neue Season.
    # Ohne Namen zeigt die Seite "Aktuelle Season" an.
    season = old.get("season", "") if s["matches"] >= old.get("matches", 0) else ""
    level = (data.get("battlePass") or {}).get("level")
    return {
        "name": old["name"],
        "season": season,
        "level": old["level"] if level is None else level,
        "wins": s["wins"],
        "winRate": round(s["wins"] / s["matches"] * 100, 1),
        "matches": s["matches"],
        "kd": round(s["kd"], 2),
        "killsPerMatch": round(s["kills"] / s["matches"], 2),
        "kills": s["kills"],
        "minutes": s["minutesPlayed"],
        "updated": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "fortnite-api.com",
    }


def main(path):
    key = os.environ.get("FORTNITE_API_KEY", "").strip()
    if not key:
        sys.exit(HINTS[401])
    old = json.loads(path.read_text(encoding="utf-8"))
    query = urllib.parse.urlencode({"name": old["name"], "timeWindow": "season"})
    request = urllib.request.Request(
        f"{API}?{query}", headers={"Authorization": key, "User-Agent": "stats-updater"}
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.load(response)["data"]
    except urllib.error.HTTPError as e:
        sys.exit(HINTS.get(e.code, f"Die Schnittstelle antwortet mit Fehler {e.code}."))
    new = build(data, old, datetime.now(timezone.utc))
    if new is None:
        print("Noch keine Matches in dieser Season, stats.json bleibt unverändert.")
        return
    path.write_text(json.dumps(new, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(new, ensure_ascii=False))


if __name__ == "__main__":
    main(Path(sys.argv[1]))
