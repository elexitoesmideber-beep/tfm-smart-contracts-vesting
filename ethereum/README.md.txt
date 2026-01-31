# Vesting en Ethereum

Este contrato implementa un plan de vesting lineal en Solidity, diseñado para ejecutarse sobre la EVM. Se desarrolló y probó utilizando el entorno Remix IDE.

## 📁 Estructura

- `Vesting.sol`: Contrato principal en Solidity.
- `README.md`: Descripción del contrato.

## 🧠 Características clave

- Solo admite un beneficiario.
- Requiere inicialización con monto total, duración y fecha de inicio.
- Permite al beneficiario reclamar fondos proporcionalmente según el tiempo transcurrido.

## ⚒️ Herramientas usadas

- [Remix IDE](https://remix.ethereum.org/)
- Solidity v0.8.20
