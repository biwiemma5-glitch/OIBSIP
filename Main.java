import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Bank bank = new Bank();
        bank.addAccount(new Account("1001", "1234", 1000.00));
        bank.addAccount(new Account("1002", "5678", 600.00));
        System.out.println("Demo accounts: 1001 / PIN 1234 and 1002 / PIN 5678");
        new ATM(bank, new Scanner(System.in)).start();
    }
}
