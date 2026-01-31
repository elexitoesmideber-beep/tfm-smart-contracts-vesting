# Vesting en Solana (Anchor Framework)

Este programa representa un plan de vesting en Solana usando el framework Anchor, escrito en Rust. Fue desarrollado en el entorno Solana Playground y exportado para análisis posterior.

## 📁 Estructura

- `lib.rs`: Lógica principal del programa (directorio `programs/.../src`).
- `anchor.test.ts`: Script de prueba básico.
- Archivos `.toml`: Configuración de Anchor y Cargo.
- `README.md`: Descripción del entorno.

## 🧠 Características clave

- Lógica e instrucciones separadas (`initialize_vesting`, `claim`).
- Estructura `VestingAccount` con claves públicas, timestamps y montos.
- Distribución del estado entre cuentas del programa.

## ⚒️ Herramientas usadas

- [Solana Playground](https://beta.solpg.io/)
- Anchor
- Rust (no se utilizó entorno local en esta versión)
