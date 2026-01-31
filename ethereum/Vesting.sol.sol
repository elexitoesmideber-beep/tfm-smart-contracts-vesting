// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/*
Contrato de vesting lineal simple.
- Un administrador bloquea fondos para un beneficiario.
- El beneficiario puede ir reclamando según pasa el tiempo.
- No hay múltiples beneficiarios, ni cliff separado, ni revocación.
- El activo es Ether (ETH) enviado al contrato.

Variables clave:
- beneficiary: Quien puede cobrar.
- startTime: Momento (timestamp) en que empieza el vesting.
- duration: Cuánto dura el vesting completo (en segundos).
- totalAmount: Total bloqueado.
- claimedAmount: Cuánto ya se ha retirado.
*/

contract Vesting {
    address public admin;
    address public beneficiary;

    uint256 public startTime;
    uint256 public duration;
    uint256 public totalAmount;
    uint256 public claimedAmount;

    bool public initialized;

    // ----------------------------------------------------------------
    // 1. Inicializar el plan de vesting
    // ----------------------------------------------------------------
    /*
    initializeVesting:
    - Se llama una sola vez.
    - Se define beneficiario, startTime, duration y el monto total.
    - Hay que enviar ETH junto con la transacción, ese será el totalAmount.
    */
    function initializeVesting(
        address _beneficiary,
        uint256 _startTime,
        uint256 _duration
    ) external payable {
        require(!initialized, "Ya inicializado");
        require(msg.value > 0, "Debes enviar fondos");
        require(_beneficiary != address(0), "Beneficiario invalido");
        require(_duration > 0, "Duracion invalida");

        admin = msg.sender;
        beneficiary = _beneficiary;

        startTime = _startTime;
        duration = _duration;

        totalAmount = msg.value;
        claimedAmount = 0;

        initialized = true;
    }

    // ----------------------------------------------------------------
    // 2. Ver cuanto esta disponible para reclamar en este momento
    // ----------------------------------------------------------------
    /*
    getClaimable:
    - Calcula cuanto puede retirar el beneficiario AHORA MISMO.
    - Vesting lineal:
        tiempoTranscurrido = block.timestamp - startTime
        si tiempoTranscurrido <= 0 => nada liberado
        fraccion = tiempoTranscurrido / duration (max 1)
        vested = totalAmount * fraccion
        claimable = vested - claimedAmount
        si claimable < 0 => 0
    */
    function getClaimable() public view returns (uint256) {
        if (!initialized) {
            return 0;
        }

        // Si aun no empezo el vesting, no hay nada
        if (block.timestamp < startTime) {
            return 0;
        }

        // Tiempo transcurrido
        uint256 elapsed = block.timestamp - startTime;

        // Si ya paso toda la duracion, el 100% esta liberado
        if (elapsed >= duration) {
            uint256 vestedAll = totalAmount;
            uint256 remainingAll = vestedAll - claimedAmount;
            return remainingAll;
        }

        // Vesting lineal proporcional
        // vested = totalAmount * elapsed / duration
        uint256 vested = (totalAmount * elapsed) / duration;

        if (vested <= claimedAmount) {
            return 0;
        }

        return vested - claimedAmount;
    }

    // ----------------------------------------------------------------
    // 3. Reclamar fondos disponibles
    // ----------------------------------------------------------------
    /*
    claim:
    - Solo el beneficiario puede llamar.
    - Calcula cuanto puede retirar.
    - Transfiere esa cantidad al beneficiario.
    - Actualiza claimedAmount.
    */
    function claim() external {
        require(initialized, "No inicializado");
        require(msg.sender == beneficiary, "No eres el beneficiario");

        uint256 amount = getClaimable();
        require(amount > 0, "Nada para reclamar");

        claimedAmount += amount;

        // enviar ETH
        (bool ok, ) = payable(beneficiary).call{value: amount}("");
        require(ok, "Fallo en pago");
    }
}