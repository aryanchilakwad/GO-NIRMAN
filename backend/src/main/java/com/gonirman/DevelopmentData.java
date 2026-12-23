package com.gonirman;

import java.math.BigDecimal;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;

@Configuration
class DevelopmentData {

    @Bean
    @ConditionalOnProperty(name="gonirman.seed", havingValue="true")
    CommandLineRunner seed(
            UserRepository users,
            CategoryRepository categories,
            VendorRepository vendors,
            ProductRepository products,
            QuotationRepository quotes,
            NotificationRepository notifications,
            PasswordEncoder passwords,
            TransactionTemplate transaction) {

        return args -> transaction.executeWithoutResult(status -> {

            if (users.count() > 0) return;

            String hash = passwords.encode("Password@123");

            // USERS
            User customer = users.save(new User(
                "Aarav Sharma", "customer@gonirman.local",
                hash, Role.CUSTOMER, "9876500001"
            ));

            User vendorUser = users.save(new User(
                "Priya Patel", "vendor@gonirman.local",
                hash, Role.VENDOR, "9876500002"
            ));

            User vendorUser2 = users.save(new User(
                "Rohit Mehta", "vendor2@gonirman.local",
                hash, Role.VENDOR, "9876500003"
            ));

            users.save(new User(
                "Neha Singh", "operations@gonirman.local",
                hash, Role.OPERATIONS_MANAGER, "9876500004"
            ));

            users.save(new User(
                "Admin", "admin@gonirman.local",
                hash, Role.SUPER_ADMIN, "9876500005"
            ));

            // CATEGORIES
            Category cement = categories.save(new Category(
                "Cement", "Cement and concrete supplies"
            ));

            Category steel = categories.save(new Category(
                "Steel", "Reinforcement and structural steel"
            ));

            Category bricks = categories.save(new Category(
                "Bricks and Blocks", "Masonry supplies"
            ));

            // VENDORS
            Vendor v1 = vendors.save(new Vendor(
                vendorUser,
                "Patel Building Supplies",
                "Andheri East, Mumbai",
                19.1136, 72.8697
            ));

            Vendor v2 = vendors.save(new Vendor(
                vendorUser2,
                "Mehta Construction Materials",
                "Bandra West, Mumbai",
                19.0596, 72.8295
            ));

            // PRODUCT 1 - CEMENT
            Product p = new Product(
                cement, v1,
                "OPC 53 Grade Cement 50kg",
                "opc-53-50kg",
                "bag",
                new BigDecimal("390.00"),
                250
            );

            p.description = "High-quality OPC 53 grade cement for construction.";
            p.image = "https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?w=800&q=80";

            products.save(p);

            // PRODUCT 2 - CEMENT
            Product p2 = new Product(
                cement, v2,
                "OPC 53 Cement 50kg",
                "opc-53-50kg",
                "bag",
                new BigDecimal("375.00"),
                180
            );

            p2.description = "Premium cement for residential and commercial projects.";
            p2.image = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&q=80";

            products.save(p2);

            // PRODUCT 3 - STEEL
            Product p3 = new Product(
                steel, v1,
                "TMT Steel Bar 12mm",
                "tmt-12mm",
                "kg",
                new BigDecimal("68.00"),
                1200
            );

            p3.description = "High-strength TMT reinforcement steel bars.";
            p3.image = "https://images.unsplash.com/photo-1535813547-99c456a41d4a?w=800&q=80";

            products.save(p3);

            // PRODUCT 4 - BRICKS
            Product p4 = new Product(
                bricks, v2,
                "Red Clay Bricks",
                "red-clay-brick",
                "piece",
                new BigDecimal("9.50"),
                5000
            );

            p4.description = "Durable red clay bricks for masonry construction.";
            p4.image = "https://images.unsplash.com/photo-1590075865003-e48277faa558?w=800&q=80";

            products.save(p4);

            // QUOTATION
            Quotation quote = new Quotation();

            quote.customer = customer;
            quote.product = p;
            quote.quantity = 100;
            quote.notes = "Delivery to Andheri";

            quotes.save(quote);

            // NOTIFICATIONS
            notifications.save(new Notification(
                customer, "Welcome to Go Nirman"
            ));

            notifications.save(new Notification(
                vendorUser, "New quotation request #" + quote.id
            ));
        });
    }
}