# Vesting en Cardano (Aiken)

Este proyecto implementa un contrato de vesting en la blockchain Cardano utilizando el lenguaje Aiken, bajo el modelo eUTxO.

## 📁 Estructura

- `validators/`: Contiene el script `vesting.ak`.
- `tests/`: Prueba automatizada con `vesting_test.ak`.
- `build/`, `env/`, `lib/`: Configuración del entorno Aiken y dependencias.
- `README.md`: Este documento.

## 🧠 Características clave

- Script determinista basado en validadores eUTxO.
- Parámetros de vesting definidos en el contexto de la transacción.
- Aiken permite programación funcional con tipos fuertes y pruebas integradas.

## ⚒️ Herramientas usadas

- [Aiken](https://aiken-lang.org/)
- Pruebas locales con `aiken test`
