"""Runs the four SQL files with DuckDB on the raw events file and prints each result.

pip install duckdb, then: python scripts/check_sql.py path/to/events.csv
"""
import sys
from pathlib import Path

import duckdb

con = duckdb.connect()
con.execute("create table raw_events as select * from read_csv(?, types={'transactionid': 'VARCHAR'})", [sys.argv[1]])
for path in sorted((Path(__file__).parent.parent / "sql").glob("*.sql")):
    print(f"-- {path.name}")
    for statement in con.extract_statements(path.read_text()):
        result = con.execute(statement)
        if statement.type == duckdb.StatementType.SELECT:
            print(result.fetchdf().to_string(index=False), "\n")
