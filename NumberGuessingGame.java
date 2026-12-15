import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.Scanner;

public class NumberGuessingGame {
    private static final Random RANDOM = new Random();
    private static final Scanner INPUT = new Scanner(System.in);

    private static class Difficulty {
        final String name;
        final int maxNumber;
        final int attempts;
        Difficulty(String name, int maxNumber, int attempts) {
            this.name = name; this.maxNumber = maxNumber; this.attempts = attempts;
        }
    }

    public static void main(String[] args) {
        Difficulty[] levels = { new Difficulty("Easy", 50, 10), new Difficulty("Medium", 100, 7), new Difficulty("Hard", 200, 5) };
        List<String> summaries = new ArrayList<>();
        System.out.println("=== Number Guessing Game ===");
        boolean play = true;
        while (play) {
            Difficulty level = chooseDifficulty(levels);
            int answer = RANDOM.nextInt(level.maxNumber) + 1;
            int used = 0;
            boolean won = false;
            System.out.printf("%s: guess a number from 1 to %d. You have %d attempts.%n", level.name, level.maxNumber, level.attempts);
            while (used < level.attempts && !won) {
                System.out.printf("Attempt %d/%d — enter your guess: ", used + 1, level.attempts);
                Integer guess = readInteger();
                if (guess == null) { System.out.println("Please enter a whole number."); continue; }
                if (guess < 1 || guess > level.maxNumber) { System.out.printf("Enter a number from 1 to %d.%n", level.maxNumber); continue; }
                used++;
                if (guess == answer) { System.out.println("Correct!"); won = true; }
                else if (guess > answer) System.out.println("Too High!");
                else System.out.println("Too Low!");
            }
            if (!won) System.out.println("You Lost! The number was " + answer + ".");
            String summary = String.format("Round %d — %s", summaries.size() + 1, won ? "guessed in " + used + " attempts" : "not guessed (" + used + " attempts)");
            summaries.add(summary);
            System.out.println(summary);
            System.out.println("Round history:");
            summaries.forEach(System.out::println);
            play = askYesNo("Play again? (yes/no): ");
        }
        System.out.println("Thanks for playing!");
    }

    private static Difficulty chooseDifficulty(Difficulty[] levels) {
        while (true) {
            System.out.println("Choose difficulty: 1) Easy  2) Medium  3) Hard");
            Integer choice = readInteger();
            if (choice != null && choice >= 1 && choice <= levels.length) return levels[choice - 1];
            System.out.println("Choose 1, 2, or 3.");
        }
    }

    private static Integer readInteger() {
        String line = INPUT.nextLine().trim();
        try { return Integer.parseInt(line); } catch (NumberFormatException e) { return null; }
    }

    private static boolean askYesNo(String prompt) {
        while (true) {
            System.out.print(prompt);
            String response = INPUT.nextLine().trim().toLowerCase();
            if (response.equals("yes") || response.equals("y")) return true;
            if (response.equals("no") || response.equals("n")) return false;
            System.out.println("Please answer yes or no.");
        }
    }
}
