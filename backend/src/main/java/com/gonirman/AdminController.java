package com.gonirman;

import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('SUPER_ADMIN')")
class AdminController {
    private final UserRepository users;
    private final VendorRepository vendors;
    private final PasswordEncoder passwords;

    AdminController(UserRepository users, VendorRepository vendors, PasswordEncoder passwords) {
        this.users = users;
        this.vendors = vendors;
        this.passwords = passwords;
    }

    @GetMapping("/users")
    List<User> users() {
        return users.findAll();
    }

    @GetMapping("/vendors")
    List<Vendor> vendors() {
        return vendors.findAll();
    }

    @PostMapping("/vendors")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    Vendor createVendor(@Valid @RequestBody CreateVendorRequest r) {
        String email = r.email().trim().toLowerCase(Locale.ROOT);
        if (users.findByEmailIgnoreCase(email).isPresent()) {
            throw ApiException.conflict("Email is already registered");
        }
        User owner = users.save(
            new User(r.name().trim(), email, passwords.encode(r.password()), Role.VENDOR, r.phone())
        );
        return vendors.save(
            new Vendor(owner, r.businessName().trim(), r.address().trim(), r.latitude(), r.longitude())
        );
    }

    @PatchMapping("/vendors/{id}/active")
    @Transactional
    Vendor active(@PathVariable Long id, @Valid @RequestBody VendorActiveRequest r) {
        Vendor vendor = vendors.findById(id).orElseThrow(() -> ApiException.notFound("Vendor"));
        vendor.active = r.active();
        return vendors.save(vendor);
    }
}