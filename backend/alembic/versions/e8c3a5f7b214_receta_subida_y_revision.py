"""receta subida y revision

Revision ID: e8c3a5f7b214
Revises: d5b8f3a21c69
Create Date: 2026-12-08 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "e8c3a5f7b214"
down_revision: Union[str, None] = "d5b8f3a21c69"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Borra el CHECK de estado sea cual sea su nombre (init.sql y el modelo lo nombran distinto)
_DROP_CHECK_ESTADO = (
    "DO $$ DECLARE r record; BEGIN "
    "FOR r IN SELECT conname FROM pg_constraint "
    "WHERE conrelid = to_regclass('receta') AND contype = 'c' "
    "AND position('estado' in pg_get_constraintdef(oid)) > 0 LOOP "
    "EXECUTE 'ALTER TABLE receta DROP CONSTRAINT ' || quote_ident(r.conname); "
    "END LOOP; END $$;"
)


def upgrade() -> None:
    op.execute("ALTER TABLE receta ADD COLUMN IF NOT EXISTS archivo_privado VARCHAR(100)")
    op.execute("ALTER TABLE receta ADD COLUMN IF NOT EXISTS archivo_mime VARCHAR(30)")
    op.execute("ALTER TABLE receta ADD COLUMN IF NOT EXISTS motivo_rechazo VARCHAR(300)")
    op.execute(_DROP_CHECK_ESTADO)
    op.create_check_constraint(
        "ck_receta_estado",
        "receta",
        "estado IN ('pendiente', 'vigente', 'usada', 'vencida', 'rechazada')",
    )


def downgrade() -> None:
    op.execute("UPDATE receta SET estado = 'vencida' WHERE estado IN ('pendiente', 'rechazada')")
    op.drop_constraint("ck_receta_estado", "receta", type_="check")
    op.create_check_constraint(
        "ck_receta_estado", "receta", "estado IN ('vigente', 'usada', 'vencida')"
    )
    op.execute("ALTER TABLE receta DROP COLUMN IF EXISTS motivo_rechazo")
    op.execute("ALTER TABLE receta DROP COLUMN IF EXISTS archivo_mime")
    op.execute("ALTER TABLE receta DROP COLUMN IF EXISTS archivo_privado")
