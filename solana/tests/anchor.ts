import BN from "bn.js";
import assert from "assert";
import * as web3 from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  SystemProgram,
  Keypair,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import { assert } from "chai";
import type { VestingProgram } from "../target/types/vesting_program";

describe("vesting_program", () => {
  // Configure the client to use the local cluster
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.VestingProgram as anchor.Program<VestingProgram>;
  
  // Provider local del Playground
  const provider = anchor.AnchorProvider.local();
  anchor.setProvider(provider);

  // Ojo: el nombre debe coincidir con el del programa en lib.rs: `vesting_program`
  const program = anchor.workspace.vesting_program as Program<any>;

  // Wallet principal (payer)
  const payer = provider.wallet;

  // Cuentas que vamos a usar en los tests
  const vestingAccount = Keypair.generate();
  const vaultAccount = Keypair.generate();
  const beneficiary = Keypair.generate();

  // Parámetros del vesting
  const START_TIME = new anchor.BN(1_700_000_000);      // timestamp en el pasado
  const DURATION = new anchor.BN(3600);                 // 1 hora
  const TOTAL_AMOUNT_SOL = 1;
  const TOTAL_AMOUNT_LAMPORTS = new anchor.BN(
    TOTAL_AMOUNT_SOL * LAMPORTS_PER_SOL
  );

  it("Inicializa el vesting", async () => {
    const connection = provider.connection;

    // Airdrop para la vault (para que tenga fondos que luego se enviarán al beneficiario)
    await connection.requestAirdrop(
      vaultAccount.publicKey,
      TOTAL_AMOUNT_SOL * LAMPORTS_PER_SOL
    );

    // Llamar a initialize_vesting
    await program.methods
      .initializeVesting(
        START_TIME,
        DURATION,
        TOTAL_AMOUNT_LAMPORTS,
      )
      .accounts({
        vestingAccount: vestingAccount.publicKey,
        vaultAccount: vaultAccount.publicKey,
        beneficiary: beneficiary.publicKey,
        payer: payer.publicKey,
        systemProgram: SystemProgram.programId,
      })
      // vestingAccount y vaultAccount son nuevas cuentas locales → firmantes
      .signers([vestingAccount, vaultAccount])
      .rpc();

    // Leer la cuenta en cadena
    const vestingData = await program.account.vestingAccount.fetch(
      vestingAccount.publicKey
    );

    assert.equal(
      vestingData.beneficiary.toBase58(),
      beneficiary.publicKey.toBase58(),
      "Beneficiario incorrecto"
    );
    assert.equal(
      vestingData.startTime.toNumber(),
      START_TIME.toNumber(),
      "start_time incorrecto"
    );
    assert.equal(
      vestingData.duration.toNumber(),
      DURATION.toNumber(),
      "duration incorrecta"
    );
    assert.equal(
      vestingData.totalAmount.toNumber(),
      TOTAL_AMOUNT_LAMPORTS.toNumber(),
      "total_amount incorrecto"
    );
    assert.equal(
      vestingData.claimedAmount.toNumber(),
      0,
      "claimed_amount debe iniciar en 0"
    );
  });

  it("El beneficiario hace claim", async () => {
    const connection = provider.connection;

    // Saldos antes del claim
    const beforeBeneficiaryLamports = await connection.getBalance(
      beneficiary.publicKey
    );
    const beforeVaultLamports = await connection.getBalance(
      vaultAccount.publicKey
    );

    // Llamar a claim: firman vault + beneficiario
    await program.methods
      .claim()
      .accounts({
        vestingAccount: vestingAccount.publicKey,
        vaultAccount: vaultAccount.publicKey,
        beneficiary: beneficiary.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([beneficiary, vaultAccount])
      .rpc();

    // Leer de nuevo el vesting
    const vestingDataAfter = await program.account.vestingAccount.fetch(
      vestingAccount.publicKey
    );

    console.log(
      "claimed_amount después de claim:",
      vestingDataAfter.claimedAmount.toNumber()
    );

    // Saldos después del claim
    const afterBeneficiaryLamports = await connection.getBalance(
      beneficiary.publicKey
    );
    const afterVaultLamports = await connection.getBalance(
      vaultAccount.publicKey
    );

    console.log("Beneficiario antes:", beforeBeneficiaryLamports);
    console.log("Beneficiario después:", afterBeneficiaryLamports);
    console.log("Vault antes:", beforeVaultLamports);
    console.log("Vault después:", afterVaultLamports);

    // Validaciones simples
    assert(
      afterBeneficiaryLamports > beforeBeneficiaryLamports,
      "El beneficiario no recibió fondos"
    );
    assert(
      afterVaultLamports < beforeVaultLamports,
      "La vault no pagó"
    );
  });
});
