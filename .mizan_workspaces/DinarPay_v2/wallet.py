import logging
from datetime import datetime, timezone

audit_logger = logging.getLogger("mizan_audit")
TIER_CAPS = {1: 1500, 2: 5000, 3: 20000}

def transfer_funds(sender_balance, receiver_balance, amount, tier=1):
    cap = TIER_CAPS.get(tier, 1500)
    if sender_balance < amount or (receiver_balance + amount) > cap:
        audit_logger.warning(f"{datetime.now(timezone.utc).isoformat()} | BLOCKED | amount={amount}")
        return {"status": "blocked"}
    audit_logger.info(f"{datetime.now(timezone.utc).isoformat()} | SUCCESS | amount={amount}")
    return {"status": "success", "new_sender": sender_balance - amount, "new_receiver": receiver_balance + amount}
