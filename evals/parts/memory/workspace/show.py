"""Prints what each function in stock.py makes of items.csv."""

import stock


def list_counts(items: list[dict[str, object]]) -> str:
    return ' '.join(f'{item["sku"]}={item["count"]}' for item in items)


items = stock.load('items.csv')
before = list_counts(items)
summary = stock.summary(items)

print('value:', stock.total_value(items))
print('low:', list_counts(stock.low(items)))
print('restocked:', list_counts(stock.restock(items, 'B-20', 6)))
print('written off:', list_counts(stock.write_off(items, 'A-10')))
print('summary:', summary['value'], summary['low'], *summary['reorder'])
print('given list:', 'unchanged' if list_counts(items) == before else 'changed')
