"""receta: cantidad_usada (la cantidad de la receta son unidades que se gastan en varias compras)

Revision ID: c9e3a5f17b28
Revises: e8c3a5f7b214
"""
from alembic import op

revision = "c9e3a5f17b28"
down_revision = "e8c3a5f7b214"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE receta ADD COLUMN IF NOT EXISTS cantidad_usada INTEGER NOT NULL DEFAULT 0")
    # Recetas que el sistema anterior marco "usada" por completo: se cuenta lo que
    # realmente se compro en su venta. Si quedaron unidades, vuelven a "vigente"
    op.execute(
        """
        UPDATE receta r SET cantidad_usada = LEAST(
            r.cantidad,
            COALESCE(
                (SELECT SUM(d.cantidad) FROM detalleventa d
                  WHERE d.id_venta = r.id_venta AND d.id_producto = r.id_producto),
                r.cantidad
            )
        )
        WHERE r.estado = 'usada' AND r.cantidad_usada = 0
        """
    )
    op.execute("UPDATE receta SET estado = 'vigente' WHERE estado = 'usada' AND cantidad_usada < cantidad")
    op.execute(
        """
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_receta_usada') THEN
                ALTER TABLE receta ADD CONSTRAINT ck_receta_usada
                    CHECK (cantidad_usada >= 0 AND cantidad_usada <= cantidad);
            END IF;
        END $$;
        """
    )


def downgrade() -> None:
    op.execute("ALTER TABLE receta DROP CONSTRAINT IF EXISTS ck_receta_usada")
    op.execute("ALTER TABLE receta DROP COLUMN IF EXISTS cantidad_usada")
