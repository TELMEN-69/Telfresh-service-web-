import json
import math
import urllib.request
from collections import defaultdict

URL = "http://localhost:3001/api/services"

def finite_num(v) -> bool:
    if v is None:
        return False
    try:
        n = float(v)
        return math.isfinite(n)
    except Exception:
        return False

def extract_services(payload):
    if not isinstance(payload, dict):
        return []
    # expected shapes we might encounter:
    # 1) { success: true, data: { services: [...] } }
    data = payload.get("data")
    if isinstance(data, dict):
        if isinstance(data.get("services"), list):
            return data["services"]
        # 2) { success: true, data: { data: { services: [...] } } }
        inner = data.get("data")
        if isinstance(inner, dict) and isinstance(inner.get("services"), list):
            return inner["services"]
    # fallback: try deep search (shallow-ish)
    for k in ("services",):
        if isinstance(payload.get(k), list):
            return payload[k]
    return []

raw = urllib.request.urlopen(URL, timeout=20).read().decode("utf-8")
payload = json.loads(raw)
services = extract_services(payload)

print("services_count", len(services))

any_coords = [
    s for s in services
    if finite_num(s.get("lat"))
    or finite_num(s.get("lng"))
    or finite_num((s.get("location") or {}).get("latitude"))
    or finite_num((s.get("location") or {}).get("longitude"))
]
print("services_with_any_coords", len(any_coords))

biz_stats = defaultdict(lambda: {"total": 0, "with_any_coords": 0})
for s in services:
    bid = s.get("businessId") or s.get("locationId") or s.get("id")
    if not bid:
        continue
    biz_stats[bid]["total"] += 1
    has = (
        finite_num(s.get("lat"))
        or finite_num(s.get("lng"))
        or finite_num((s.get("location") or {}).get("latitude"))
        or finite_num((s.get("location") or {}).get("longitude"))
    )
    if has:
        biz_stats[bid]["with_any_coords"] += 1

biz_total = len(biz_stats)
biz_with_any = sum(1 for _bid, st in biz_stats.items() if st["with_any_coords"] > 0)
print("businesses_total", biz_total)
print("businesses_with_any_coords", biz_with_any)

with_any_list = sorted(
    ((bid, st["total"], st["with_any_coords"]) for bid, st in biz_stats.items() if st["with_any_coords"] > 0),
    key=lambda x: (-x[2], -x[1], x[0]),
)

print("top_businesses_with_any_coords (bid, total_services, services_with_coords):")
for row in with_any_list[:10]:
    print("  ", row)

print("top10_services_missing_coords (id, businessId/locationId, lat,lng, locLat, locLng, googleMapsUrl):")
missing = []
for s in services:
    has = (
        finite_num(s.get("lat"))
        or finite_num(s.get("lng"))
        or finite_num((s.get("location") or {}).get("latitude"))
        or finite_num((s.get("location") or {}).get("longitude"))
    )
    if not has:
        missing.append(s)
    if len(missing) >= 10:
        break

for s in missing:
    loc = s.get("location") or {}
    google = (s.get("business") or {}).get("googleMapsUrl") if isinstance(s.get("business"), dict) else None
    print(
        "  ",
        {
            "id": s.get("id"),
            "businessId": s.get("businessId"),
            "locationId": s.get("locationId"),
            "lat": s.get("lat"),
            "lng": s.get("lng"),
            "locLat": loc.get("latitude"),
            "locLng": loc.get("longitude"),
            "googleMapsUrl": google,
        }
    )
