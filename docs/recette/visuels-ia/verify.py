import hashlib, json
from collections import Counter
from pathlib import Path
root=Path(__file__).parent
manifest=json.loads((root/'manifest.json').read_text())
briefs=json.loads((root/'briefs.json').read_text())
seen=set()
for v in manifest["assets"]:
 p=root/v["path"];d=p.read_bytes()
 assert p.parent.name=="originaux" and p.suffix in {".jpg", ".webp"}
 if p.suffix == ".jpg":
  assert d[:3]==b"\xff\xd8\xff" and d[-2:]==b"\xff\xd9"
 else:
  assert d[:4]==b"RIFF" and d[8:12]==b"WEBP" and int.from_bytes(d[4:8], "little") + 8 == len(d)
 assert len(d)==v["octets"] and hashlib.sha256(d).hexdigest()==v["fichierSha256"]
 assert v["id"] not in seen;seen.add(v["id"])
 assert hashlib.sha256(briefs[v["id"]]["prompt"].encode()).hexdigest()==v["briefSha256"]
 assert v["ab"]["eligible"]==(v["qa"]["statut"]=="retenu")
assert len(seen)==sum(manifest["stats"].values())
assert Counter(v["qa"]["statut"] for v in manifest["assets"])==Counter(manifest["stats"])
assert {p.name for p in (root/"originaux").iterdir()}=={Path(a["path"]).name for a in manifest["assets"]}
for p in manifest["pairesAb"]:
 rows=[a for a in manifest["assets"] if a["id"] in p["variantes"]]
 assert len(rows)==2 and p["pretPourPilotage"]==(all(a["ab"]["eligible"] for a in rows) and p.get("validationAvantPilotage", {}).get("complete", True))
print(f"{len(seen)} originaux, empreintes, briefs et paires A/B vérifiés.")
