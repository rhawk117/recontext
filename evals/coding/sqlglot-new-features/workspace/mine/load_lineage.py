"""Sends lineage graphs through JSON and compares them with the originals."""

import json

from sqlglot.lineage import Node, lineage

SCHEMA = {'x': {'a': 'int', 'b': 'int'}, 'y': {'b': 'int'}}
LAYER = 'c{next} AS (SELECT a + b AS a, a - b AS b FROM c{previous})'
LAYERS = ', '.join(LAYER.format(next=i, previous=i - 1) for i in range(1, 40))
LAYERED = 'WITH c0 AS (SELECT a, b FROM x), {layers} SELECT a + b AS a FROM c39'
QUERIES = (
    'WITH q AS (SELECT x.a + x.b AS a, x.b FROM x) SELECT q.a FROM q',
    'SELECT a FROM x UNION ALL SELECT b FROM y',
    'SELECT (SELECT MAX(b) FROM y) AS a FROM x',
    'SELECT q.a FROM (SELECT a, b FROM x WHERE b > 1) AS q JOIN y ON y.b = q.b',
    LAYERED.format(layers=LAYERS),
)


def remember_name(node: Node) -> None:
    node.payload['seen'] = node.name


def load_again(graph: Node) -> Node:
    return Node.from_dict(json.loads(json.dumps(graph.to_dict())))


def list_nodes(graph: Node) -> list[tuple[object, ...]]:
    return [
        (
            node.name,
            node.source,
            node.expression,
            node.source_name,
            node.reference_node_name,
            node.payload,
        )
        for node in graph.walk()
    ]


def list_edges(graph: Node) -> list[list[int]]:
    nodes = list(graph.walk())
    places = {id(node): place for place, node in enumerate(nodes)}

    return [[places[id(child)] for child in node.downstream] for node in nodes]


def is_highlighted(graph: Node) -> bool:
    nodes = graph.to_html().nodes.values()

    return all('<b>' in node['title'] for node in nodes if node['label'][:4] != 'FROM')


for number, query in enumerate(QUERIES, 1):
    graph = lineage('a', query, SCHEMA, on_node=remember_name)
    loaded = load_again(graph)
    twice = load_again(loaded)

    checks = {
        'nodes': list_nodes(loaded) == list_nodes(graph),
        'edges': list_edges(loaded) == list_edges(graph),
        'second trip': list_nodes(twice) == list_nodes(graph),
        'highlighting': is_highlighted(loaded),
    }
    broken = [name for name, is_right in checks.items() if not is_right]

    print(f'graph {number}:', ', '.join(broken) or 'same')
