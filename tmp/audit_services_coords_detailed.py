import json
import math
import urllib.request

URL = "http://localhost:3001/api/services"

def finite_num(v):
    if v is None:
        return False
    try:
        n = float(v)
        return math.isfinite(n)
    except Exception:
        return False

def extract_services(payload):
    # expected: { success: true, data: { data: { services: [...] } } } OR { data: { services: [...] } }
    if not isinstance(payload, dict):
        return []
    d = payload.get("data")
    if isinstance(d, dict):
        if isinstance(d.get("services"), list):
            return d["services"]
        inner = d.get("data")
        if isinstance(inner, dict) and isinstance(inner.get("services"), list):
            return inner["services"]
    # fallback
    for k in ("services",):
        if isinstance(payload.get(k), list):
            return payload[k]
    return []

raw = urllib.request.urlopen(URL, timeout=25).read().decode("utf-8")
payload = json.loads(raw)
services = extract_services(payload)

print("services_count", len(services))

def biz_key(s):
    return s.get("businessId") or s.get("locationId") or s.get("id")

groups = {}
order = []  # preserve first-seen business order
for s in services:
    bid = biz_key(s)
    if not bid:
        continue
    if bid not in groups:
        groups[bid] = {
            "services": [],
            "first_index": None,
        }
        order.append(bid)
    groups[bid]["services"].append(s)

def any_coords(s):
    loc = s.get("location") or {}
    return (
        finite_num(s.get("lat"))
        or finite_num(s.get("lng"))
        or finite_num(loc.get("latitude"))
        or finite_num(loc.get("longitude"))
    )

def first_coords(svc_list):
    for s in svc_list:
        if finite_num(s.get("lat")) and finite_num(s.get("lng")):
            return {"lat": s.get("lat"), "lng": s.get("lng"), "serviceId": s.get("id")}
    # allow partial (shouldn’t for map, but useful)
    for s in svc_list:
        if finite_num(s.get("lat")) or finite_num(s.get("lng")):
            return {
                "lat": s.get("lat"),
                "lng": s.get("lng"),
                "serviceId": s.get("id"),
                "partial": True
            }
    return None

def service_coords_count(svc_list):
    cnt = 0
    ids = []
    for s in svc_list:
        if finite_num(s.get("lat")) and finite_num(s.get("lng")):
            cnt += 1
            ids.append(s.get("id"))
    return cnt, ids

biz_any = []
for bid, g in groups.items():
    svc_list = g["services"]
    cnt_any = sum(1 for s in svc_list if any_coords(s))
    cnt_latlng = sum(1 for s in svc_list if finite_num(s.get("lat")) and finite_num(s.get("lng")))
    if cnt_any > 0 or cnt_latlng > 0:
        biz_any.append((bid, len(svc_list), cnt_any, cnt_latlng))

biz_any.sort(key=lambda x: (-x[2], -x[3], x[0]))

print("businesses_total_with_any_businessId/locationId", len(groups))
print("businesses_with_any_coords_services", len(biz_any))

print("\nBusinesses (bid, total_services, any_coords_services, latlng_services):")
for row in biz_any[:30]:
    print(" ", row)

print("\nFor top businesses, show whether FIRST service has lat/lng:")
shown = 0
for bid, total_services, cnt_any, cnt_latlng in biz_any[:10]:
    svc_list = groups[bid]["services"]
    fc = first_coords(svc_list)
    cnt_latlng, ids_latlng = service_coords_count(svc_list)
    first_service_id = svc_list[0].get("id")
    first_has = finite_num(svc_list[0].get("lat")) and finite_num(svc_list[0].get("lng"))
    print("\n", bid)
    print("  total_services=", total_services)
    print("  latlng_services=", cnt_latlng)
    print("  first_service_id=", first_service_id, "first_has_latlng=", first_has)
    print("  first_coords_candidate=", fc)
    print("  latlng_service_ids=", ids_latlng[:10], ("..." if len(ids_latlng) > 10 else ""))
    shown += 1
