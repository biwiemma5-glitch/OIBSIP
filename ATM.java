import java.util.Scanner;

public class ATM {
    private final Bank bank;
    private final Scanner input;

    public ATM(Bank bank, Scanner input) { this.bank = bank; this.input = input; }

    public void start() {
        Account account = authenticate();
        if (account == null) { System.out.println("Access denied."); return; }
        System.out.println("Welcome, " + account.getUserId() + ".");
        boolean active = true;
        while (active) {
            System.out.println("\n1. Transaction History\n2. Withdraw\n3. Deposit\n4. Transfer\n5. Quit");
            System.out.print("Select an option: ");
            String choice = input.nextLine().trim();
            switch (choice) {
                case "1": account.printHistory(); break;
                case "2": withdraw(account); break;
                case "3": deposit(account); break;
                case "4": transfer(account); break;
                case "5": System.out.println("Goodbye."); active = false; break;
                default: System.out.println("Choose an option from 1 to 5.");
            }
        }
    }

    private Account authenticate() {
        for (int attempt = 1; attempt <= 3; attempt++) {
            System.out.print("User ID: "); String id = input.nextLine().trim();
            System.out.print("PIN: "); String pin = input.nextLine().trim();
            Account account = bank.authenticate(id, pin);
            if (account != null) return account;
            System.out.println("Incorrect credentials. Attempts remaining: " + (3 - attempt));
        }
        return null;
    }

    private void withdraw(Account account) {
        double amount = readAmount("Withdrawal amount: ");
        if (amount <= 0) { System.out.println("Enter an amount greater than zero."); return; }
        if (account.getBalance() < amount) { System.out.println("Insufficient Funds"); return; }
        account.withdraw(amount); System.out.printf("Withdrawal complete. Balance: $%.2f%n", account.getBalance());
    }

    private void deposit(Account account) {
        double amount = readAmount("Deposit amount: ");
        if (amount <= 0) { System.out.println("Enter an amount greater than zero."); return; }
        account.deposit(amount); System.out.printf("Deposit complete. Balance: $%.2f%n", account.getBalance());
    }

    private void transfer(Account sender) {
        System.out.print("Recipient account ID: ");
        Account recipient = bank.findAccount(input.nextLine().trim());
        if (recipient == null || recipient == sender) { System.out.println("Recipient account not found."); return; }
        double amount = readAmount("Transfer amount: ");
        if (amount <= 0) { System.out.println("Enter an amount greater than zero."); return; }
        if (sender.getBalance() < amount) { System.out.println("Insufficient Funds"); return; }
        sender.transferOut(amount, recipient.getUserId()); recipient.transferIn(amount, sender.getUserId());
        System.out.printf("Transfer complete. Balance: $%.2f%n", sender.getBalance());
    }

    private double readAmount(String prompt) {
        System.out.print(prompt);
        try { return Double.parseDouble(input.nextLine().trim()); }
        catch (NumberFormatException e) { System.out.println("Enter a valid amount."); return -1; }
    }
}
