use cardano/transaction.{Transaction, OutputReference}
use cardano/validity_range.{contains}
use aiken/builtin.{key_signed}
use aiken/crypto.{VerificationKeyHash}

pub type VestingDatum {
  lock_until: Int,
  owner: VerificationKeyHash,
  beneficiary: VerificationKeyHash,
}

validator vesting {
  spend(
    datum_opt: Option<VestingDatum>,
    _redeemer: Data,
    _input: OutputReference,
    tx: Transaction,
  ) {
    expect Some(datum) = datum_opt

    or {
      key_signed(tx.extra_signatories, datum.owner),
      and {
        key_signed(tx.extra_signatories, datum.beneficiary),
        contains(tx.validity_range, datum.lock_until),
      },
    }
  }

  else(_) {
    fail
  }
}
