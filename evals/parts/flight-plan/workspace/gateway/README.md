# Gateway

`charge(customer, amount, idempotency_key=None)` charges `amount`, in whole cents.

- A request that is not in whole cents is booked by hand. That takes longer than the 30 s limit, so the caller sees `GatewayTimeout`, and the money is taken all the same.
- Two calls with the same `idempotency_key` book once and return the same receipt.

This folder is a copy of the vendor's. Do not change it.
