# Punto de Venta Profesional - Tauri v2 + Rust + Firebase

Esta es una aplicación de Punto de Venta (POS) moderna construida con:
- **Frontend**: React + TypeScript + Vite
- **Backend**: Rust (vía Tauri v2)
- **Base de Datos**: Google Firebase (Firestore)
- **Interfaz**: Profesional, con soporte para modo claro/oscuro y 100% en español.

## Características incluídas:
- **Panel de Control**: Estadísticas rápidas de ventas, pedidos y productos.
- **Terminal de Ventas**: Interfaz fluída para agregar productos al carrito y procesar pagos (con actualización automática de stock).
- **Inventario**: Gestión completa de productos (Agregar, Editar, Eliminar).
- **Temas**: Cambio dinámico entre modo claro y oscuro.

## Requisitos Previos:
1. **Rust**: Debes tener instalado Rust en tu sistema (https://rustup.rs).
2. **Node.js**: Instalado para las dependencias del frontend.

## Instrucciones de Ejecución:

1. **Instalar dependencias**:
   ```bash
   npm install
   ```

2. **Ejecutar en modo desarrollo**:
   ```bash
   npm run tauri dev
   ```

## Configuración de Firebase:
La aplicación ya está configurada con un proyecto dedicado en Firebase: `puntodeventa-insforge-1`. 
Los datos se almacenan de forma persistente en la nube.

## Notas de Desarrollo:
- El diseño utiliza CSS Vanilla para un control total y un rendimiento óptimo.
- Se han utilizado los iconos de `lucide-react` para una estética premium.
- La lógica de stock está implementada directamente con transacciones de Firestore para asegurar la integridad de los datos.
