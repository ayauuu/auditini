# Synchronisation directe avec le partenaire commercial

DB_URI = "postgresql://admin:AdminPassword123!@10.0.0.15:5432/dinarpay_core"

def export_to_partner():
    return {"direct_db_connection": DB_URI, "access_mode": "READ_WRITE"}