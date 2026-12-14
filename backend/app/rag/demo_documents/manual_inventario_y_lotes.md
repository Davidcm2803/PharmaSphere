# Manual operativo: gestión de inventario, lotes y transferencias

## Ingreso de mercadería

Todo ingreso de stock debe registrarse asociado a un lote y a una fecha de vencimiento futura (formato AAAA-MM-DD). Nunca se deben ingresar lotes vencidos ni inventar números de lote.

Datos mínimos requeridos para un ingreso:
- Producto activo del catálogo.
- Sucursal activa donde ingresa la mercadería.
- Cantidad exacta de unidades recibidas.
- Número de lote impreso en el empaque.
- Fecha de vencimiento del lote.

## Ajustes negativos de inventario y mermas

Cuando exista daño, deterioro, rotura, extravío o diferencia en conteo físico, se realiza un ajuste negativo especificando obligatoriamente el motivo (mínimo 3 caracteres). El sistema descuenta las unidades aplicando prioridad FEFO (primero los lotes más próximos a vencer o ya vencidos) y deja rastro en el kardex (`movimiento_inventario`).

## Configuración de stock mínimo

Cada combinación producto-sucursal tiene un `stock_minimo`. Cuando la cantidad disponible baja de ese umbral, el producto aparece en las alertas de stock bajo y en las recomendaciones de reposición del administrador.

## Transferencias entre sucursales

Para balancear existencias entre sucursales:
1. Verificar que la sucursal de origen tenga stock suficiente.
2. Indicar producto, cantidad, sucursal origen, sucursal destino y motivo opcional.
3. El sistema descuenta los lotes en origen bajo criterio FEFO y los acredita en la sucursal destino manteniendo trazabilidad completa.
