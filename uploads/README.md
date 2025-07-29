# Directorio de Archivos Multimedia

Este directorio contiene todos los archivos multimedia subidos por los usuarios en producción.

## Estructura de Directorios

- `exercises/` - Imágenes y videos de ejercicios
- `progress/` - Fotos de progreso de usuarios
- `chat/` - Archivos multimedia compartidos en chats
- `categories/` - Imágenes de categorías de ejercicios

## Importante para Desarrollo

⚠️ **NO BORRAR EN PRODUCCIÓN** ⚠️

Estos archivos contienen datos reales de usuarios y NO deben eliminarse durante:
- Actualizaciones de código
- Redeploys
- Cambios de configuración

## Backup

Se recomienda hacer backup regular de este directorio en producción.

## Permisos

Los archivos en este directorio deben tener permisos de lectura para el servidor web.