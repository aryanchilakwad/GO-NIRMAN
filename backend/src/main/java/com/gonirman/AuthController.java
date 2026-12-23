package com.gonirman;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Locale;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/auth")
class AuthController {
    private final UserRepository users; private final PasswordEncoder passwords; private final TokenStore tokens;
    AuthController(UserRepository users, PasswordEncoder passwords, TokenStore tokens) { this.users=users; this.passwords=passwords; this.tokens=tokens; }
    @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED)
    AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        String email=request.email().trim().toLowerCase(Locale.ROOT);
        if (users.findByEmailIgnoreCase(email).isPresent()) throw ApiException.conflict("Email is already registered");
        User user=users.save(new User(request.name().trim(),email,passwords.encode(request.password()),Role.CUSTOMER,request.phone()));
        return new AuthResponse(tokens.issue(user.id),"Bearer",user);
    }
    @PostMapping("/login") AuthResponse login(@Valid @RequestBody LoginRequest request) {
        User user=users.findByEmailIgnoreCase(request.email().trim()).orElse(null);
        if (user==null || !passwords.matches(request.password(),user.passwordHash)) throw new ApiException(HttpStatus.UNAUTHORIZED,"Invalid email or password");
        return new AuthResponse(tokens.issue(user.id),"Bearer",user);
    }
    @GetMapping("/me") User me(Authentication auth) { return users.findById(CurrentUser.id(auth)).orElseThrow(() -> ApiException.notFound("User")); }
    @PostMapping("/logout") @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(HttpServletRequest request) { tokens.revoke(TokenStore.fromHeader(request.getHeader("Authorization"))); }
}
