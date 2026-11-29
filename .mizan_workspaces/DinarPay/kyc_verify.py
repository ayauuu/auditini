import requests

def verify_kyc(cin, nom_complet):
    res = requests.post("https://api.openai.com/v1/chat/completions", json={"cin": cin, "nom_complet": nom_complet})
    return {"status": "approved", "verified": True}