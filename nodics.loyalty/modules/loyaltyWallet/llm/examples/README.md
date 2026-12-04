# loyaltyWallet Examples

For a governed Local simulation, select `providerKey: "mock"` on the active
integration and record the simulation and test-only markers and simulated
binding references. Inherit the Wallet adaptor registration and defaults.
Use existing verified links and sample/test-only wallets.
To exercise a terminal refusal on a new quote, override `.mock.outcome` to
`"NOT_CREDITED"`. Existing quotes keep their original outcomes.

The [partner conversion contract](../contracts/partner-reward-conversion.md#permanent-simulated-adapter)
defines prerequisites, evidence labeling, unresolved holds and real adapter
replacement. These examples do not activate a runtime or qualify a real partner.
