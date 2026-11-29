# Module de gestion des portefeuilles électroniques DinarPay

def transfer_funds(sender_balance, receiver_balance, amount):
    new_sender = sender_balance - amount
    new_receiver = receiver_balance + amount
    return {"status": "success", "sender": new_sender, "receiver": new_receiver}