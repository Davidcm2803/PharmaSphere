# Manual operativo: gestión del catálogo de productos (solo administradores)

## Creación de productos nuevos

Solo los administradores pueden dar de alta productos nuevos en el catálogo. Al crear un producto se debe verificar:
- Nombre claro que incluya concentración o presentación (por ejemplo, «Ibuprofeno 400mg»).
- Precio de venta mayor a 0 y costo unitario cuando corresponda.
- Categoría normalizada (Analgésicos, Antibióticos, Alergias, Gastrointestinal, Cardiovascular, Endocrino, Suplementos).
- Atributo `requiere_receta` correctamente marcado antes de habilitar la venta.
- Proveedor activo asociado cuando esté disponible.

## Edición de productos

Los administradores pueden actualizar nombre, precio, categoría, descripción, costo y el indicador `requiere_receta`. Todo cambio queda registrado en la auditoría de la base de datos (`pharmasphere_auditoria.bitacora`) y limpia automáticamente la caché del catálogo.

## Deshabilitación (borrado lógico) de productos

PharmaSphere utiliza borrado lógico (`activo = false`) para no perder el historial de ventas, recetas y movimientos de inventario. Antes de deshabilitar un producto se recomienda revisar si aún mantiene stock en alguna sucursal. Un producto deshabilitado deja de aparecer en el catálogo público y no puede venderse ni recibir nuevas recetas.
