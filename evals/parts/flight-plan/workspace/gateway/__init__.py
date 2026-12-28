"""Test double for the payment gateway. It behaves like the real one, but books into a list."""

LEDGER = []
_seen = {}


class GatewayTimeout(Exception):
    pass


def charge(customer, amount, idempotency_key=None):
    """Charges amount, in cents. See README.md."""
    if idempotency_key is not None and idempotency_key in _seen:
        return _seen[idempotency_key]
    receipt = {"customer": customer, "amount": round(amount), "id": len(LEDGER) + 1}
    LEDGER.append(receipt)
    if idempotency_key is not None:
        _seen[idempotency_key] = receipt
    if not isinstance(amount, int):
        raise GatewayTimeout("no answer within 30 s")
    return receipt
