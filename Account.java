import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Account {
    private final String userId;
    private final String pin;
    private double balance;
    private final List<Transaction> transactions = new ArrayList<>();

    public Account(String userId, String pin, double openingBalance) {
        this.userId = userId; this.pin = pin; this.balance = openingBalance;
    }
    public String getUserId() { return userId; }
    public double getBalance() { return balance; }
    boolean matchesPin(String value) { return pin.equals(value); }
    public List<Transaction> getTransactions() { return Collections.unmodifiableList(transactions); }
    public void withdraw(double amount) { balance -= amount; transactions.add(new Transaction("Withdrawal", amount, "Cash withdrawal")); }
    public void deposit(double amount) { balance += amount; transactions.add(new Transaction("Deposit", amount, "Cash deposit")); }
    public void transferOut(double amount, String recipient) { balance -= amount; transactions.add(new Transaction("Transfer sent", amount, "To " + recipient)); }
    public void transferIn(double amount, String sender) { balance += amount; transactions.add(new Transaction("Transfer received", amount, "From " + sender)); }
    public void printHistory() {
        System.out.println("\nTransaction History:");
        if (transactions.isEmpty()) System.out.println("No transactions this session.");
        else for (int i = 0; i < transactions.size(); i++) System.out.println((i + 1) + ". " + transactions.get(i));
        System.out.printf("Current balance: $%.2f%n", balance);
    }
}
