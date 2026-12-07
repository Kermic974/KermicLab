import hashlib, json
from pathlib import Path
root=Path(__file__).parent
manifest=json.loads((root/'manifest.json').read_text())
briefs=json.loads((root/'briefs.json').read_text())
seen=set()
for v in manifest["assets"]:
 p=root/v["path"];d=p.read_bytes()
 assert p.parent.name=="originaux" and p.suffix==".jpg"
 assert d[:3]==b"\xff\xd8\xff" and d[-2:]==b"\xff\xd9"
 assert len(d)==v["octets"] and hashlib.sha256(d).hexdigest()==v["fichierSha256"]
 assert v["id"] not in seen;seen.add(v["id"])
 assert hashlib.sha256(briefs[v["id"]]["prompt"].encode()).hexdigest()==v["briefSha256"]
 assert v["ab"]["eligible"]==(v["qa"]["statut"]=="retenu")
assert len(seen)==20
assert len(list((root/"originaux").glob("*.jpg")))==len(seen)
for p in manifest["pairesAb"]:
 rows=[a for a in manifest["assets"] if a["id"] in p["variantes"]]
 assert len(rows)==2 and p["pretPourPilotage"]==all(a["ab"]["eligible"] for a in rows)
print("20 originaux, empreintes, briefs et paires A/B vérifiés.")
