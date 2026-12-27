package dev.anurag.bloomandgrace.auth;

public record UserView(Long id, String email, String fullName, Role role) {

    static UserView of(User user) {
        return new UserView(user.getId(), user.getEmail(), user.getFullName(), user.getRole());
    }
}
