package com.gonirman;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class CommerceService {
    private final UserRepository users;
    private final ProductRepository products;
    private final CartRepository carts;
    private final OrderRepository orders;
    private final OrderLineRepository lines;
    private final PaymentRepository payments;
    private final ShipmentRepository shipments;
    private final NotificationRepository notifications;
    private final EntityManager entityManager;

    CommerceService(
            UserRepository users,
            ProductRepository products,
            CartRepository carts,
            OrderRepository orders,
            OrderLineRepository lines,
            PaymentRepository payments,
            ShipmentRepository shipments,
            NotificationRepository notifications,
            EntityManager entityManager) {
        this.users = users;
        this.products = products;
        this.carts = carts;
        this.orders = orders;
        this.lines = lines;
        this.payments = payments;
        this.shipments = shipments;
        this.notifications = notifications;
        this.entityManager = entityManager;
    }

    User user(Long id) {
        return users.findById(id).orElseThrow(() -> ApiException.notFound("User"));
    }

    Product product(Long id) {
        return products.findById(id).orElseThrow(() -> ApiException.notFound("Product"));
    }

    PurchaseOrder order(Long id) {
        return orders.findById(id).orElseThrow(() -> ApiException.notFound("Order"));
    }

    List<CartItem> cart(Long id) {
        return carts.findByCustomerIdOrderByProductIdAsc(id);
    }

    @Transactional
    CartItem setCart(Long customerId, Long productId, int quantity, boolean add) {
        users.lockById(customerId).orElseThrow(() -> ApiException.notFound("User"));
        Product p = products.findById(productId).orElseThrow(() -> ApiException.notFound("Product"));
        if (!p.active || !p.vendor.active) {
            throw ApiException.bad("Product is unavailable");
        }
        CartItem item = carts.findByCustomerIdAndProductId(customerId, productId)
            .orElse(new CartItem(user(customerId), p, 0));
        long requested = add ? (long) item.quantity + quantity : quantity;
        if (requested <= 0) {
            throw ApiException.bad("Quantity must be greater than zero");
        }
        if (requested > p.stock || requested > 100000) {
            throw ApiException.conflict("Insufficient stock");
        }
        item.quantity = (int) requested;
        return carts.save(item);
    }

    @Transactional
    void removeCart(Long customerId, Long productId) {
        users.lockById(customerId).orElseThrow(() -> ApiException.notFound("User"));
        CartItem item = carts.findByCustomerIdAndProductId(customerId, productId)
            .orElseThrow(() -> ApiException.notFound("Cart item"));
        carts.delete(item);
    }

    @Transactional
    OrderDetails checkout(Long customerId, CheckoutRequest request) {
        users.lockById(customerId).orElseThrow(() -> ApiException.notFound("User"));
        List<CartItem> items = cart(customerId);
        if (items.isEmpty()) {
            throw ApiException.bad("Cart is empty");
        }
        Map<Long, Product> locked = new LinkedHashMap<>();
        for (CartItem item : items) {
            Product p = products.lockById(item.product.id)
                .orElseThrow(() -> ApiException.notFound("Product"));
            entityManager.refresh(p, LockModeType.PESSIMISTIC_WRITE);
            if (!p.active || !p.vendor.active || p.stock < item.quantity) {
                throw ApiException.conflict("Insufficient stock for " + p.name);
            }
            locked.put(p.id, p);
        }
        PurchaseOrder order = new PurchaseOrder();
        order.customer = user(customerId);
        order.deliveryAddress = request.deliveryAddress().trim();
        order.total = items.stream()
            .map(i -> locked.get(i.product.id).price.multiply(BigDecimal.valueOf(i.quantity)))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (order.total.compareTo(new BigDecimal("999999999999.99")) > 0) {
            throw ApiException.bad("Order total exceeds the supported amount");
        }
        orders.save(order);
        for (CartItem item : items) {
            Product p = locked.get(item.product.id);
            p.stock -= item.quantity;
            OrderLine line = new OrderLine();
            line.order = order;
            line.product = p;
            line.quantity = item.quantity;
            line.unitPrice = p.price;
            lines.save(line);
            notifications.save(new Notification(p.vendor.owner, "New order #" + order.id + " includes " + p.name));
        }
        Payment payment = new Payment();
        payment.order = order;
        payment.amount = order.total;
        payment.method = request.paymentMethod().trim();
        payments.save(payment);
        notifications.save(new Notification(order.customer, "Order #" + order.id + " placed successfully"));
        carts.deleteAll(items);
        return details(order);
    }

    OrderDetails details(PurchaseOrder order) {
        return new OrderDetails(
            order,
            lines.findByOrderId(order.id),
            payments.findByOrderId(order.id).orElse(null),
            shipments.findByOrderId(order.id).orElse(null)
        );
    }

    PurchaseOrder authorizedOrder(Authentication auth, Long id) {
        PurchaseOrder order = order(id);
        if (CurrentUser.has(auth, "CUSTOMER") && order.customer.id.equals(CurrentUser.id(auth))) {
            return order;
        }
        if (CurrentUser.has(auth, "SUPER_ADMIN") || CurrentUser.has(auth, "OPERATIONS_MANAGER")) {
            return order;
        }
        throw ApiException.forbidden();
    }

    @Transactional
    OrderDetails changeStatus(Authentication auth, Long id, OrderStatus status) {
        authorizedOrder(auth, id);
        PurchaseOrder order = orders.lockById(id)
            .orElseThrow(() -> ApiException.notFound("Order"));
        entityManager.refresh(order, LockModeType.PESSIMISTIC_WRITE);
        if (CurrentUser.has(auth, "CUSTOMER") && status != OrderStatus.CANCELLED) {
            throw ApiException.forbidden();
        }
        boolean valid =
            (order.status == OrderStatus.PLACED && (status == OrderStatus.CANCELLED || status == OrderStatus.CONFIRMED))
            || (order.status == OrderStatus.CONFIRMED && (status == OrderStatus.CANCELLED || status == OrderStatus.SHIPPED))
            || (order.status == OrderStatus.SHIPPED && status == OrderStatus.DELIVERED);
        if (!valid) {
            throw ApiException.conflict("Invalid order status transition");
        }
        if (status == OrderStatus.CANCELLED) {
            Payment payment = payments.findByOrderId(id)
                .orElseThrow(() -> ApiException.notFound("Payment"));
            if (payment.status == PaymentStatus.PAID) {
                throw ApiException.conflict("Paid orders require a refund before cancellation");
            }
            List<OrderLine> ordered = lines.findByOrderId(id)
                .stream()
                .sorted(Comparator.comparing(l -> l.product.id))
                .toList();
            for (OrderLine line : ordered) {
                Product product = products.lockById(line.product.id)
                    .orElseThrow(() -> ApiException.notFound("Product"));
                entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);
                product.stock += line.quantity;
            }
        }
        order.status = status;
        notifications.save(new Notification(order.customer, "Order #" + id + " is " + status));
        return details(order);
    }
}