# MedVault · Arquitectura

## Estado

Esqueleto navegable inicial implementado con React Native, Expo y TypeScript.

## Capas

- Presentación: pantallas Expo Router, componentes y navegación inferior.
- Aplicación: casos de uso de chat, adjuntos, expediente y emergencias.
- Dominio: entidades médicas, estados de análisis y políticas de seguridad.
- Infraestructura: SQLite/archivos locales, OCR local y proveedor cloud opcional.

## Decisiones

- Local-first por defecto.
- Datos simulados en la primera iteración.
- Ninguna llamada o envío externo automático.
