package com.gonirman;

import java.math.BigDecimal;
import java.util.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class DashboardController {
    private final UserRepository users;
    private final VendorRepository vendors;
    private final ProductRepository products;
    private final OrderRepository orders;
    private final OrderLineRepository lines;
    private final QuotationRepository quotes;
    private final NotificationRepository notifications;

    DashboardController(
            UserRepository users,
            VendorRepository vendors,
            ProductRepository products,
            OrderRepository orders,
            OrderLineRepository lines,
            QuotationRepository quotes,
            NotificationRepository notifications) {
        this.users = users;
        this.vendors = vendors;
        this.products = products;
        this.orders = orders;
        this.lines = lines;
        this.quotes = quotes;
        this.notifications = notifications;
    }

    @GetMapping("/admin/dashboard")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    Map<String, Object> admin() {
        List<PurchaseOrder> all = orders.findAll();
        BigDecimal orderValue = all.stream()
            .filter(o -> o.status != OrderStatus.CANCELLED && o.total != null)
            .map(o -> o.total)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        return Map.of(
            "users", users.count(),
            "vendors", vendors.count(),
            "products", products.count(),
            "orders", all.size(),
            "orderValue", orderValue
        );
    }

    @GetMapping("/operations/dashboard")
    @PreAuthorize("hasAnyRole('OPERATIONS_MANAGER','SUPER_ADMIN')")
    Map<String, Object> operations() {
        List<PurchaseOrder> all = orders.findAll();
        return Map.of(
            "orders", all.size(),
            "pendingOrders", all.stream().filter(o -> o.status == OrderStatus.PLACED).count(),
            "activeOrders", all.stream().filter(o -> o.status == OrderStatus.CONFIRMED || o.status == OrderStatus.SHIPPED).count(),
            "pendingQuotations", quotes.findAll().stream().filter(q -> q.status == QuoteStatus.REQUESTED).count()
        );
    }

    @GetMapping("/customer/dashboard")
    @PreAuthorize("hasRole('CUSTOMER')")
    Map<String, Object> customer(Authentication auth) {
        Long id = CurrentUser.id(auth);
        return Map.of(
            "orders", orders.findByCustomerIdOrderByCreatedAtDesc(id).size(),
            "quotations", quotes.findByCustomerId(id).size(),
            "unreadNotifications", notifications.findByRecipientIdOrderByCreatedAtDesc(id).stream().filter(n -> !n.readFlag).count()
        );
    }

    @GetMapping("/vendor/dashboard")
    @PreAuthorize("hasRole('VENDOR')")
    Map<String, Object> vendor(Authentication auth) {
        Long id = CurrentUser.id(auth);
        Vendor vendor = vendors.findByOwnerId(id).orElseThrow(() -> ApiException.notFound("Vendor"));
        List<Product> inventory = products.findByVendorId(vendor.id);
        return Map.of(
            "products", inventory.size(),
            "lowStockProducts", inventory.stream().filter(p -> p.stock < 10).count(),
            "orderLines", lines.findByProductVendorOwnerId(id).size(),
            "quotationRequests", quotes.findByProductVendorOwnerId(id).stream().filter(q -> q.status == QuoteStatus.REQUESTED).count()
        );
    }
}