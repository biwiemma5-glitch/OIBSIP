# ATM Interface

Console ATM simulation with separate `ATM`, `Account`, `Transaction`, `Bank`, and `Main` classes. It supports three login attempts, history, withdrawals, deposits, transfers, and in-session balances.

## Demo accounts

- User ID `1001`, PIN `1234` (opening balance $1,000)
- User ID `1002`, PIN `5678` (opening balance $600)

Accounts and transactions are stored in memory for this demo run.

## Run

```sh
javac src/*.java
java -cp src Main
```
