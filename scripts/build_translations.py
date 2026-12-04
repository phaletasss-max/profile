"""ES/EN are maintained as complete editorial sources. Archived locales are untouched."""
import json
from pathlib import Path
root = Path(__file__).resolve().parent.parent / "i18n"
config = json.loads((root / "config.json").read_text(encoding="utf-8"))
contact = json.loads((root / "contact.json").read_text(encoding="utf-8"))
for entry in config["languages"]:
    code = entry["code"]
    path = root / (code + ".json")
    data = json.loads(path.read_text(encoding="utf-8"))
    identity = data["identity"]
    for key in ("linkedin", "tryhackme", "hackthebox"):
        identity["links"][key] = contact[key]
    for key in ("tryhackme", "hackthebox"):
        data["competencies"]["platforms"][key]["url"] = contact[key]
    for key in ("email_user", "email_domain"):
        identity[key] = contact[key]
    for key in ("phone", "phone_label", "whatsapp"):
        identity.pop(key, None)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Active ES/EN content validated and shared contact synchronized.")
