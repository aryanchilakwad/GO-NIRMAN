package com.gonirman;

import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class FulfillmentController {
    private final CommerceService commerce;
    private final QuotationRepository quotes;
    private final ShipmentRepository shipments;
    private final PaymentRepository payments;
    private final NotificationRepository notifications;
    private final OrderRepository orders;

    FulfillmentController(
            CommerceService commerce,
            QuotationRepository quotes,
            ShipmentRepository shipments,
            PaymentRepository payments,
            NotificationRepository notifications,
            OrderRepository orders) {
        this.commerce = commerce;
        this.quotes = quotes;
        this.shipments = shipments;
        this.payments = payments;
        this.notifications = notifications;
        this.orders = orders;
    }

    @PostMapping("/quotations")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional
    Quotation requestQuote(Authentication auth, @Valid @RequestBody QuoteRequest request) {
        Product product = commerce.product(request.productId());
        if (!product.active || !product.vendor.active) {
            throw ApiException.bad("Product is unavailable");
        }
        Quotation q = new Quotation();
        q.customer = commerce.user(CurrentUser.id(auth));
        q.product = product;
        q.quantity = request.quantity();
        q.notes = request.notes();
        quotes.save(q);
        notifications.save(new Notification(product.vendor.owner, "New quotation request #" + q.id));
        return q;
    }

    @GetMapping("/quotations")
    @PreAuthorize("hasAnyRole('CUSTOMER','VENDOR','OPERATIONS_MANAGER','SUPER_ADMIN')")
    List<Quotation> quotations(Authentication auth) {
        if (CurrentUser.has(auth, "CUSTOMER")) {
            return quotes.findByCustomerId(CurrentUser.id(auth));
        }
        if (CurrentUser.has(auth, "VENDOR")) {
            return quotes.findByProductVendorOwnerId(CurrentUser.id(auth));
        }
        return quotes.findAll();
    }

    @PatchMapping("/quotations/{id}/price")
    @PreAuthorize("hasAnyRole('VENDOR','OPERATIONS_MANAGER','SUPER_ADMIN')")
    @Transactional
    Quotation price(Authentication auth, @PathVariable Long id, @Valid @RequestBody QuotePriceRequest request) {
        Quotation q = quotes.findById(id).orElseThrow(() -> ApiException.notFound("Quotation"));
        if (CurrentUser.has(auth, "VENDOR") && !q.product.vendor.owner.id.equals(CurrentUser.id(auth))) {
            throw ApiException.forbidden();
        }
        if (q.status != QuoteStatus.REQUESTED) {
            throw ApiException.conflict("Quotation cannot be priced");
        }
        q.quotedPrice = request.quotedPrice();
        q.status = QuoteStatus.QUOTED;
        quotes.save(q);
        notifications.save(new Notification(q.customer, "Quotation #" + q.id + " is ready"));
        return q;
    }

    @PatchMapping("/quotations/{id}/decision")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Transactional
    Quotation decision(Authentication auth, @PathVariable Long id, @Valid @RequestBody QuoteDecisionRequest request) {
        Quotation q = quotes.findById(id).orElseThrow(() -> ApiException.notFound("Quotation"));
        if (!q.customer.id.equals(CurrentUser.id(auth))) {
            throw ApiException.forbidden();
        }
        if (q.status != QuoteStatus.QUOTED
                || (request.status() != QuoteStatus.ACCEPTED && request.status() != QuoteStatus.REJECTED)) {
            throw ApiException.conflict("Invalid quotation decision");
        }
        q.status = request.status();
        quotes.save(q);
        notifications.save(new Notification(q.product.vendor.owner, "Quotation #" + q.id + " was " + q.status));
        return q;
    }

    @GetMapping("/orders/{id}/shipment")
    @PreAuthorize("hasAnyRole('CUSTOMER','OPERATIONS_MANAGER','SUPER_ADMIN')")
    Shipment shipment(Authentication auth, @PathVariable Long id) {
        commerce.authorizedOrder(auth, id);
        return shipments.findByOrderId(id).orElseThrow(() -> ApiException.notFound("Shipment"));
    }

    @PutMapping("/orders/{id}/shipment")
    @PreAuthorize("hasAnyRole('OPERATIONS_MANAGER','SUPER_ADMIN')")
    @Transactional
    Shipment shipmentUpdate(@PathVariable Long id, @Valid @RequestBody ShipmentRequest request) {
        PurchaseOrder order = orders.lockById(id).orElseThrow(() -> ApiException.notFound("Order"));
        if (order.status == OrderStatus.CANCELLED) {
            throw ApiException.conflict("Order is cancelled");
        }
        if (order.status == OrderStatus.DELIVERED) {
            throw ApiException.conflict("Delivered order shipment cannot be modified");
        }
        Shipment shipment = shipments.findByOrderId(id).orElseGet(Shipment::new);
        shipment.order = order;
        shipment.carrier = request.carrier();
        shipment.trackingNumber = request.trackingNumber();
        shipment.status = request.status();
        shipments.save(shipment);
        notifications.save(new Notification(order.customer, "Shipment for order #" + id + " is " + shipment.status));
        return shipment;
    }

    @GetMapping("/orders/{id}/payment")
    @PreAuthorize("hasAnyRole('CUSTOMER','OPERATIONS_MANAGER','SUPER_ADMIN')")
    Payment payment(Authentication auth, @PathVariable Long id) {
        commerce.authorizedOrder(auth, id);
        return payments.findByOrderId(id).orElseThrow(() -> ApiException.notFound("Payment"));
    }

    @PatchMapping("/orders/{id}/payment")
    @PreAuthorize("hasAnyRole('OPERATIONS_MANAGER','SUPER_ADMIN')")
    @Transactional
    Payment paymentUpdate(@PathVariable Long id, @Valid @RequestBody PaymentStatusRequest request) {
        PurchaseOrder order = orders.lockById(id).orElseThrow(() -> ApiException.notFound("Order"));
        if (order.status == OrderStatus.CANCELLED) {
            throw ApiException.conflict("Order is cancelled");
        }
        Payment payment = payments.findByOrderId(id).orElseThrow(() -> ApiException.notFound("Payment"));
        if (payment.status == PaymentStatus.PAID && request.status() != PaymentStatus.PAID) {
            throw ApiException.conflict("Paid payment cannot be changed");
        }
        payment.status = request.status();
        payments.save(payment);
        notifications.save(new Notification(order.customer, "Payment for order #" + id + " is " + payment.status));
        return payment;
    }

    @GetMapping("/notifications")
    List<Notification> notifications(Authentication auth) {
        return notifications.findByRecipientIdOrderByCreatedAtDesc(CurrentUser.id(auth));
    }

    @PatchMapping("/notifications/{id}/read")
    @Transactional
    Notification read(Authentication auth, @PathVariable Long id) {
        Notification n = notifications.findById(id).orElseThrow(() -> ApiException.notFound("Notification"));
        if (!n.recipient.id.equals(CurrentUser.id(auth))) {
            throw ApiException.forbidden();
        }
        n.readFlag = true;
        notifications.save(n);
        return n;
    }
}