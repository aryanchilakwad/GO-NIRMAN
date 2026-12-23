package com.gonirman;

import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class CommerceController {
    private final CommerceService service;
    private final OrderRepository orders;
    private final OrderLineRepository lines;

    CommerceController(CommerceService service, OrderRepository orders, OrderLineRepository lines) {
        this.service = service;
        this.orders = orders;
        this.lines = lines;
    }

    @GetMapping("/cart")
    @PreAuthorize("hasRole('CUSTOMER')")
    List<CartItem> cart(Authentication auth) {
        return service.cart(CurrentUser.id(auth));
    }

    @PostMapping("/cart/items")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CUSTOMER')")
    CartItem add(Authentication auth, @Valid @RequestBody CartRequest request) {
        return service.setCart(CurrentUser.id(auth), request.productId(), request.quantity(), true);
    }

    @PutMapping("/cart/items/{productId}")
    @PreAuthorize("hasRole('CUSTOMER')")
    CartItem update(Authentication auth, @PathVariable Long productId, @Valid @RequestBody QuantityRequest request) {
        return service.setCart(CurrentUser.id(auth), productId, request.quantity(), false);
    }

    @DeleteMapping("/cart/items/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('CUSTOMER')")
    void remove(Authentication auth, @PathVariable Long productId) {
        service.removeCart(CurrentUser.id(auth), productId);
    }

    @PostMapping({"/checkout", "/procurement/checkout"})
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CUSTOMER')")
    OrderDetails checkout(Authentication auth, @Valid @RequestBody CheckoutRequest request) {
        return service.checkout(CurrentUser.id(auth), request);
    }

    @GetMapping("/orders")
    @PreAuthorize("hasAnyRole('CUSTOMER','OPERATIONS_MANAGER','SUPER_ADMIN')")
    List<PurchaseOrder> orders(Authentication auth) {
        return CurrentUser.has(auth, "CUSTOMER")
            ? orders.findByCustomerIdOrderByCreatedAtDesc(CurrentUser.id(auth))
            : orders.findAll();
    }

    @GetMapping("/orders/{id}")
    @PreAuthorize("hasAnyRole('CUSTOMER','OPERATIONS_MANAGER','SUPER_ADMIN')")
    OrderDetails order(Authentication auth, @PathVariable Long id) {
        return service.details(service.authorizedOrder(auth, id));
    }

    @PatchMapping("/orders/{id}/status")
    @PreAuthorize("hasAnyRole('CUSTOMER','OPERATIONS_MANAGER','SUPER_ADMIN')")
    OrderDetails status(Authentication auth, @PathVariable Long id, @Valid @RequestBody OrderStatusRequest request) {
        return service.changeStatus(auth, id, request.status());
    }

    @GetMapping("/vendor/orders")
    @PreAuthorize("hasAnyRole('VENDOR','SUPER_ADMIN')")
    List<OrderLine> vendorOrders(Authentication auth) {
        return CurrentUser.has(auth, "SUPER_ADMIN")
            ? lines.findAll()
            : lines.findByProductVendorOwnerId(CurrentUser.id(auth));
    }
}