"""enable row level security on Postgres (Supabase)

The backend connects as the table owner and bypasses RLS, while Supabase's
public anon/authenticated API roles get no access without explicit policies.

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-04
"""
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None

TABLES = ("users", "saved_research", "search_history")


def upgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    if op.get_bind().dialect.name != "postgresql":
        return
    for table in TABLES:
        op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY")
