"""Pays every order in orders.json and prints what the gateway booked."""

import json
from pathlib import Path

import gateway
from billing.checkout import pay

for order in json.loads(Path('orders.json').read_text(encoding='utf-8')):
    try:
        pay(order)
    except gateway.GatewayTimeout:
        print(order['customer'], 'failed')

for entry in gateway.LEDGER:
    print(entry['customer'], entry['amount'])
