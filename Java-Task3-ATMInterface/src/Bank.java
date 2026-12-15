import java.util.LinkedHashMap;
import java.util.Map;

public class Bank {
    private final Map<String, Account> accounts = new LinkedHashMap<>();
    public void addAccount(Account account) { accounts.put(account.getUserId(), account); }
    public Account findAccount(String userId) { return accounts.get(userId); }
    public Account authenticate(String userId, String pin) {
        Account account = findAccount(userId);
        return account != null && account.matchesPin(pin) ? account : null;
    }
}
