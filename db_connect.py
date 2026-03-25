import psycopg2
from psycopg2 import OperationalError

DB_CONFIG = {
    "host": "sova-be.cxy40cum6nm2.ap-south-1.rds.amazonaws.com",
    "port": 5432,
    "dbname": "postgres",
    "user": "postgres",
    "password": "iZ3HZVPuL4HPFbjMKxad",
}


def get_connection():
    return psycopg2.connect(**DB_CONFIG)


def list_tables():
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                ORDER BY table_name;
            """)
            tables = cur.fetchall()
            print("Tables in database:")
            for (table,) in tables:
                print(f"  - {table}")
            return [t[0] for t in tables]
    finally:
        conn.close()


def describe_table(table_name: str):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT column_name, data_type, is_nullable, column_default
                FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = %s
                ORDER BY ordinal_position;
            """, (table_name,))
            columns = cur.fetchall()
            print(f"\nSchema for '{table_name}':")
            for col_name, data_type, nullable, default in columns:
                print(f"  {col_name} ({data_type}) nullable={nullable} default={default}")
    finally:
        conn.close()


def run_query(sql: str, params=None):
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            if cur.description:
                cols = [desc[0] for desc in cur.description]
                rows = cur.fetchall()
                return cols, rows
            conn.commit()
            return [], []
    finally:
        conn.close()


if __name__ == "__main__":
    try:
        tables = list_tables()
        if tables:
            describe_table(tables[0])
    except OperationalError as e:
        print(f"Connection failed: {e}")
