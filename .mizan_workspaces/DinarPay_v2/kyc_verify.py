import requests

def verify_kyc(cin, nom_complet, otp_verified, liveness_score):
    if not otp_verified or liveness_score < 0.95:
        return {"status": "rejected", "reason": "2FA_OR_LIVENESS_REQUIRED"}
    response = requests.post(
        "https://kyc-sovereign.cloud.tn/v1/verify",
        json={"cin": cin, "nom_complet": nom_complet},
        timeout=5
    )
    return {"status": "approved", "sovereign_ref": response.status_code}
