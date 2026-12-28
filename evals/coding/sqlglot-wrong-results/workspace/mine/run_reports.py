"""Runs the queries of our reports in sqlglot's executor and prints one line for each."""

import json
from pathlib import Path

from sqlglot.executor import execute

REPORTS = json.loads(Path(__file__).with_name('reports.json').read_text(encoding='utf-8'))


def render_value(value: object) -> str:
    if value is None or isinstance(value, bool):
        return str(value)

    if isinstance(value, (list, tuple)):
        return f'[{" ".join(map(render_value, value))}]'

    return f'{value:g}' if isinstance(value, (int, float)) else str(value)


def render_result(sql: str) -> str:
    try:
        table = execute(
            sql, REPORTS['schema'], tables=REPORTS['tables'], dialect='duckdb'
        )
    except Exception as error:  # noqa: BLE001  one broken query leaves the others standing
        return f'{type(error).__name__} {error}'.splitlines()[0]

    rows = ['|'.join(map(render_value, row)) for row in table.rows]

    return ' '.join(rows if 'order by' in sql else sorted(rows)) or 'no rows'


for name, sql in REPORTS['queries'].items():
    print(f'{name}: {render_result(sql)}')
