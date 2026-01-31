use anchor_lang::prelude::*;

declare_id!("BtTtVJp3RNhZzeYKewa3Ty8DhjJ8Ahk5PLcc6KepNTJy");

#[program]
pub mod vesting_program {
    use super::*;

    /// Inicializa el plan de vesting
    pub fn initialize_vesting(
        ctx: Context<InitializeVesting>,
        start_time: i64,
        duration: i64,
        total_amount: u64,
    ) -> Result<()> {
        let vesting = &mut ctx.accounts.vesting_account;

        vesting.beneficiary = ctx.accounts.beneficiary.key();
        vesting.start_time = start_time;
        vesting.duration = duration;
        vesting.total_amount = total_amount;
        vesting.claimed_amount = 0;

        Ok(())
    }

    /// El beneficiario reclama la parte liberada
    pub fn claim(ctx: Context<Claim>) -> Result<()> {
        let vesting = &mut ctx.accounts.vesting_account;
        let vault = &mut ctx.accounts.vault_account;
        let beneficiary = &ctx.accounts.beneficiary;

        // 1. Tiempo actual
        let clock = Clock::get()?;
        let now: i64 = clock.unix_timestamp;

        // 2. Verificar que se alcanzó el inicio del vesting (cliff)
        require!(
            now >= vesting.start_time,
            VestingError::CliffNotReached
        );

        // 3. Calcular cuánto debería estar liberado
        let elapsed: i64 = now - vesting.start_time;
        let duration: i64 = vesting.duration;

        let vested_amount: u64 = if elapsed >= duration {
            vesting.total_amount
        } else {
            // vesting lineal: total_amount * elapsed / duration
            ((vesting.total_amount as u128 * elapsed as u128) / duration as u128) as u64
        };

        // 4. Cuánto queda por reclamar
        let claimable: u64 = vested_amount
            .checked_sub(vesting.claimed_amount)
            .ok_or(VestingError::NothingToClaim)?;

        // 5. Verificar que la vault tenga saldo suficiente
        require!(
            **vault.to_account_info().lamports.borrow() >= claimable,
            VestingError::InsufficientVaultBalance
        );

        // 6. Transferir desde la vault al beneficiario
        let ix = anchor_lang::solana_program::system_instruction::transfer(
            &vault.key(),
            &beneficiary.key(),
            claimable,
        );

        anchor_lang::solana_program::program::invoke(
            &ix,
            &[
                vault.to_account_info(),
                beneficiary.to_account_info(),
            ],
        )?;

        // 7. Actualizar claimed_amount
        vesting.claimed_amount = vesting
            .claimed_amount
            .checked_add(claimable)
            .unwrap();

        Ok(())
    }
}

/// Cuenta que guarda el estado del vesting
#[account]
pub struct VestingAccount {
    pub beneficiary: Pubkey,   // 32
    pub start_time: i64,       // 8
    pub duration: i64,         // 8
    pub total_amount: u64,     // 8
    pub claimed_amount: u64,   // 8
    // TOTAL datos: 32 + 8 + 8 + 8 + 8 = 64  → +8 bytes de discriminador = 72
}

#[derive(Accounts)]
pub struct InitializeVesting<'info> {
    /// Nueva cuenta de vesting (la crea el payer)
    #[account(
        init,
        payer = payer,
        space = 8 + 32 + 8 + 8 + 8 + 8   // discriminador + campos de VestingAccount
    )]
    pub vesting_account: Account<'info, VestingAccount>,

    /// Cuenta "caja fuerte" desde donde saldrá el SOL (tiene que ser firmante)
    #[account(mut, signer)]
    pub vault_account: SystemAccount<'info>,

    /// Solo necesitamos la clave pública del beneficiario
    /// CHECK: no leemos ni escribimos datos de esta cuenta
    pub beneficiary: UncheckedAccount<'info>,

    /// Quien paga la creación de la cuenta vesting_account
    #[account(mut, signer)]
    pub payer: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Claim<'info> {
    #[account(mut)]
    pub vesting_account: Account<'info, VestingAccount>,

    /// La vault debe ser mutable y firmante porque firma la transferencia
    #[account(mut, signer)]
    pub vault_account: SystemAccount<'info>,

    /// El beneficiario también firma
    #[account(mut, signer)]
    pub beneficiary: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

#[error_code]
pub enum VestingError {
    #[msg("Todavía no se alcanzó el inicio del vesting (cliff).")]
    CliffNotReached,
    #[msg("No hay nada para reclamar.")]
    NothingToClaim,
    #[msg("La vault no tiene saldo suficiente.")]
    InsufficientVaultBalance,
}
