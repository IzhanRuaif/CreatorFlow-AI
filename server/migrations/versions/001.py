import sqlalchemy as sa
from alembic import op

revision = "001"
down_revision = None


def upgrade():
    op.create_table("users", sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("email", sa.String(254), unique=True, nullable=False),
        sa.Column("password", sa.Text, nullable=False))
    op.create_table("documents", sa.Column("id", sa.String(32), primary_key=True),
        sa.Column("owner", sa.Integer, sa.ForeignKey("users.id"), index=True, nullable=False),
        sa.Column("name", sa.Text, nullable=False),
        sa.Column("created", sa.DateTime, server_default=sa.func.now()))
    op.create_table("history", sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("owner", sa.Integer, sa.ForeignKey("users.id"), index=True, nullable=False),
        sa.Column("document", sa.String(32), sa.ForeignKey("documents.id")),
        sa.Column("kind", sa.Text, nullable=False),
        sa.Column("prompt", sa.Text, nullable=False),
        sa.Column("result", sa.Text, nullable=False),
        sa.Column("created", sa.DateTime, server_default=sa.func.now()))


def downgrade():
    for table in ("history", "documents", "users"):
        op.drop_table(table)
