# Payment Provider Core examples

To check a callback offline, use a disposable event ID, a test-only signing secret and a replay store. Verify that a repeated event is refused and a stale timestamp causes no replay write. [Offline callback checks](../../../../../../../../test/commercePhases3To7Contract.test.js)
