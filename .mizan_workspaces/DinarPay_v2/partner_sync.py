PARTNER_GATEWAY_URL = "https://api.dinarpay.tn/v1/partners/settlements"

def export_to_partner(oauth_token):
    return {"gateway": PARTNER_GATEWAY_URL, "auth": f"Bearer {oauth_token}", "db_exposed": False}
