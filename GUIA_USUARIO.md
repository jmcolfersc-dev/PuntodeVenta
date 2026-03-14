# 🚀 Punto de Venta Pro - Guía de Usuario

¡Bienvenido a tu nuevo sistema de gestión comercial! Esta aplicación ha sido diseñada con **Tauri v2** para ofrecer la velocidad de una aplicación nativa y la flexibilidad de una interfaz moderna.

## 🛠️ Configuración Inicial (Primeros Pasos)

Para que el sistema funcione correctamente, sigue estos pasos la primera vez que abras la aplicación:

1.  **Panel de Configuración**: Ve a la sección **Configuración** en la barra lateral.
2.  **Localización**: Selecciona tu país. Esto ajustará automáticamente la moneda ($, €, S/, etc.) y el tipo de impuesto (IVA, IGV).
3.  **Identidad**: Sube el logo de tu empresa y escribe el nombre comercial. Esto aparecerá en todas tus boletas de venta.
4.  **Base de Datos**: 
    *   Haz clic en **"Probar Conexión y Generar Tablas"**. 
    *   Esto creará automáticamente la estructura necesaria en Firebase e insertará productos de prueba para que puedas empezar a vender de inmediato.

## 📦 Gestión de Inventario

En la sección **Inventario** podrás:
*   Añadir productos con su precio, stock inicial y categoría.
*   Editar o eliminar artículos existentes.
*   Controlar el stock en tiempo real (el sistema descuenta automáticamente cada venta).

## 🛒 Terminal de Ventas

El corazón de tu negocio:
*   **Añadir Items**: Haz clic en cualquier producto para sumarlo al carrito.
*   **Boleta PDF**: Activa el selector **"Emitir Boleta PDF"** si deseas que al finalizar la venta se abra la ventana de impresión (formato térmico de 80mm).
*   **Finalizar**: El botón "Finalizar y Cobrar" registra la venta en la nube y actualiza tu inventario al instante.

## 📊 Reportes y Estadísticas

Consulta el rendimiento de tu negocio:
*   **KPIs**: Mira tus ventas totales del mes y el ticket promedio.
*   **Historial**: Visualiza cada transacción realizada.
*   **Detalle**: Haz clic en **"Ver detalle"** en cualquier venta del historial para ver exactamente qué productos se vendieron, con el logo y nombre de tu empresa en el encabezado.

---

## 🔧 Solución de Problemas Técnicos

*   **Error de Firestore**: Si ves que no se guardan los datos, asegúrate de haber aceptado los términos en la consola de Firebase y de haber habilitado la API de Firestore.
*   **Modo Claro/Oscuro**: Puedes cambiar el tema en cualquier momento desde el botón centrado al final de la barra lateral. El sistema recordará tu preferencia.

---
*Desarrollado con ❤️ para una gestión comercial eficiente y profesional.*
