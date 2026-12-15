import javax.swing.*;
import java.awt.*;
import java.awt.event.*;
import java.util.Arrays;

public class OnlineExaminationSystem extends JFrame {
    private static final int EXAM_SECONDS = 30 * 60;
    private String username = "student";
    private String password = "exam123";
    private String displayName = "Student";
    private int[] answers;
    private int questionIndex;
    private int secondsLeft;
    private Timer timer;
    private final CardLayout cards = new CardLayout();
    private final JPanel root = new JPanel(cards);
    private final JLabel timerLabel = new JLabel("30:00", SwingConstants.CENTER);
    private final JLabel questionLabel = new JLabel(" ");
    private final JLabel candidateLabel = new JLabel();
    private final JRadioButton[] choices = new JRadioButton[4];
    private final ButtonGroup choiceGroup = new ButtonGroup();
    private final JLabel profileGreeting = new JLabel();
    private JPanel resultPanel;
    private JTextField nameField;
    private JPasswordField newPasswordField;

    private final String[][] questions = {
        {"Which keyword creates a subclass in Java?", "this", "extends", "implements", "super"},
        {"Which collection keeps elements in insertion order and allows duplicates?", "HashSet", "TreeSet", "ArrayList", "Map"},
        {"Which method is the usual Java application entry point?", "start()", "run()", "main()", "init()"},
        {"What does JVM stand for?", "Java Variable Method", "Java Virtual Machine", "Joint Virtual Memory", "Java Visual Model"},
        {"Which type stores true or false?", "int", "String", "char", "boolean"}
    };
    private final int[] correct = {1, 2, 2, 1, 3};

    public OnlineExaminationSystem() {
        super("Online Examination System");
        setDefaultCloseOperation(DO_NOTHING_ON_CLOSE);
        setSize(760, 520);
        setLocationRelativeTo(null);
        root.add(buildLogin(), "login");
        root.add(buildProfile(), "profile");
        root.add(buildExam(), "exam");
        resultPanel = buildResult();
        root.add(resultPanel, "result");
        setContentPane(root);
        addWindowListener(new WindowAdapter() {
            @Override public void windowClosing(WindowEvent e) {
                if (timer != null && timer.isRunning()) {
                    int choice = JOptionPane.showConfirmDialog(OnlineExaminationSystem.this,
                        "Are you sure you want to quit? Your exam will be submitted.", "Quit exam?", JOptionPane.YES_NO_OPTION);
                    if (choice == JOptionPane.YES_OPTION) { submitExam(); dispose(); }
                } else dispose();
            }
        });
    }

    private JPanel page(String title) {
        JPanel panel = new JPanel(new BorderLayout(18, 18));
        panel.setBorder(BorderFactory.createEmptyBorder(28, 38, 28, 38));
        JLabel heading = new JLabel(title, SwingConstants.CENTER);
        heading.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 25));
        panel.add(heading, BorderLayout.NORTH);
        return panel;
    }

    private JPanel buildLogin() {
        JPanel panel = page("Online Examination — Sign In");
        JPanel form = new JPanel(new GridLayout(0, 2, 12, 14));
        JTextField user = new JTextField(); JPasswordField pass = new JPasswordField();
        form.add(new JLabel("Username")); form.add(user);
        form.add(new JLabel("Password")); form.add(pass);
        JLabel hint = new JLabel("Demo login: student / exam123", SwingConstants.CENTER);
        JButton login = new JButton("Log in");
        login.addActionListener(e -> {
            if (username.equals(user.getText().trim()) && password.equals(new String(pass.getPassword()))) {
                profileGreeting.setText("Signed in as " + username + ". Update your profile before starting.");
                nameField.setText(displayName); newPasswordField.setText(""); cards.show(root, "profile");
            } else JOptionPane.showMessageDialog(this, "Incorrect username or password.", "Login failed", JOptionPane.ERROR_MESSAGE);
        });
        JPanel center = new JPanel(new BorderLayout(10, 10)); center.add(form, BorderLayout.CENTER);
        center.add(hint, BorderLayout.SOUTH);
        panel.add(center, BorderLayout.CENTER); panel.add(login, BorderLayout.SOUTH);
        return panel;
    }

    private JPanel buildProfile() {
        JPanel panel = page("Update Profile");
        JPanel form = new JPanel(new GridLayout(0, 2, 12, 14));
        nameField = new JTextField(); newPasswordField = new JPasswordField();
        form.add(new JLabel("Display name")); form.add(nameField);
        form.add(new JLabel("New password (blank keeps current)")); form.add(newPasswordField);
        JPanel center = new JPanel(new BorderLayout(10, 16)); center.add(profileGreeting, BorderLayout.NORTH); center.add(form, BorderLayout.CENTER);
        JButton start = new JButton("Save and Start Exam");
        start.addActionListener(e -> {
            String name = nameField.getText().trim(); String newPass = new String(newPasswordField.getPassword());
            if (name.isEmpty()) { JOptionPane.showMessageDialog(this, "Display name cannot be empty."); return; }
            displayName = name; if (!newPass.isEmpty()) password = newPass;
            beginExam(); cards.show(root, "exam");
        });
        JButton back = new JButton("Back to Login");
        back.addActionListener(e -> cards.show(root, "login"));
        JPanel actions = new JPanel(); actions.add(back); actions.add(start);
        panel.add(center, BorderLayout.CENTER); panel.add(actions, BorderLayout.SOUTH); return panel;
    }

    private JPanel buildExam() {
        JPanel panel = page("Java Fundamentals Exam");
        timerLabel.setFont(new Font(Font.MONOSPACED, Font.BOLD, 24));
        JPanel top = new JPanel(new BorderLayout()); top.add(candidateLabel, BorderLayout.WEST); top.add(timerLabel, BorderLayout.EAST);
        questionLabel.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 18));
        JPanel body = new JPanel(); body.setLayout(new BoxLayout(body, BoxLayout.Y_AXIS));
        body.add(top); body.add(Box.createVerticalStrut(30)); body.add(questionLabel); body.add(Box.createVerticalStrut(16));
        for (int i = 0; i < 4; i++) { choices[i] = new JRadioButton(); choices[i].setFont(new Font(Font.SANS_SERIF, Font.PLAIN, 16)); choiceGroup.add(choices[i]); body.add(choices[i]); }
        JButton previous = new JButton("Previous"), next = new JButton("Next"), submit = new JButton("Submit Exam");
        previous.addActionListener(e -> { saveAnswer(); if (questionIndex > 0) { questionIndex--; showQuestion(); } });
        next.addActionListener(e -> { saveAnswer(); if (questionIndex < questions.length - 1) { questionIndex++; showQuestion(); } });
        submit.addActionListener(e -> {
            int confirm = JOptionPane.showConfirmDialog(this, "Submit your exam now? You cannot change answers afterward.", "Confirm submission", JOptionPane.YES_NO_OPTION);
            if (confirm == JOptionPane.YES_OPTION) submitExam();
        });
        JPanel nav = new JPanel(new FlowLayout(FlowLayout.CENTER, 12, 6)); nav.add(previous); nav.add(next); nav.add(submit);
        panel.add(body, BorderLayout.CENTER); panel.add(nav, BorderLayout.SOUTH); return panel;
    }

    private JPanel buildResult() { return new JPanel(new BorderLayout(12, 12)); }

    private void beginExam() {
        if (timer != null) timer.stop();
        answers = new int[questions.length]; Arrays.fill(answers, -1);
        questionIndex = 0; secondsLeft = EXAM_SECONDS; candidateLabel.setText("Candidate: " + displayName); showQuestion(); updateTimer();
        timer = new Timer(1000, e -> { secondsLeft--; updateTimer(); if (secondsLeft <= 0) { timer.stop(); JOptionPane.showMessageDialog(this, "Time is up. Your exam will be submitted."); submitExam(); } });
        timer.start();
    }

    private void showQuestion() {
        questionLabel.setText("Question " + (questionIndex + 1) + " of " + questions.length + ":  " + questions[questionIndex][0]);
        for (int i = 0; i < 4; i++) choices[i].setText((char)('A' + i) + ".  " + questions[questionIndex][i + 1]);
        choiceGroup.clearSelection();
        if (answers[questionIndex] >= 0) choices[answers[questionIndex]].setSelected(true);
    }

    private void saveAnswer() { for (int i = 0; i < choices.length; i++) if (choices[i].isSelected()) { answers[questionIndex] = i; return; } answers[questionIndex] = -1; }
    private void updateTimer() { timerLabel.setText(String.format("Time left: %02d:%02d", secondsLeft / 60, secondsLeft % 60)); }

    private void submitExam() {
        if (timer != null) timer.stop();
        saveAnswer();
        int score = 0; for (int i = 0; i < answers.length; i++) if (answers[i] == correct[i]) score++;
        int elapsed = EXAM_SECONDS - Math.max(0, secondsLeft);
        JPanel result = resultPanel; result.removeAll(); result.setBorder(BorderFactory.createEmptyBorder(24, 38, 24, 38));
        JLabel title = new JLabel("Exam Results — " + displayName, SwingConstants.CENTER); title.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 24));
        result.add(title, BorderLayout.NORTH);
        JTextArea details = new JTextArea(); details.setEditable(false); details.setFont(new Font(Font.MONOSPACED, Font.PLAIN, 14));
        details.append("Score: " + score + " out of " + questions.length + "\n");
        details.append(String.format("Time taken: %02d:%02d\n\n", elapsed / 60, elapsed % 60));
        for (int i = 0; i < questions.length; i++) {
            boolean isCorrect = answers[i] == correct[i];
            details.append((i + 1) + ". " + (isCorrect ? "Correct" : "Incorrect") + " — " + questions[i][0] + "\n");
            details.append("   Your answer: " + (answers[i] < 0 ? "Not answered" : questions[i][answers[i] + 1]) + "\n");
            if (!isCorrect) details.append("   Correct answer: " + questions[i][correct[i] + 1] + "\n");
        }
        result.add(new JScrollPane(details), BorderLayout.CENTER);
        JButton logout = new JButton("Log out"); logout.addActionListener(e -> { if (timer != null) timer.stop(); cards.show(root, "login"); });
        result.add(logout, BorderLayout.SOUTH); result.revalidate(); result.repaint(); cards.show(root, "result");
    }

    public static void main(String[] args) { SwingUtilities.invokeLater(() -> new OnlineExaminationSystem().setVisible(true)); }
}
