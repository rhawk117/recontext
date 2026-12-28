import gateway


def order_total(order):
    return sum(line['price'] * line['qty'] for line in order['lines'])


def pay(order):
    """Charges the customer for an order and returns the receipt."""
    amount = order_total(order) * 100
    return gateway.charge(order['customer'], amount)
