package com.gonirman;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

enum Role { CUSTOMER, VENDOR, OPERATIONS_MANAGER, SUPER_ADMIN }
enum OrderStatus { PLACED, CONFIRMED, SHIPPED, DELIVERED, CANCELLED }
enum QuoteStatus { REQUESTED, QUOTED, ACCEPTED, REJECTED }
enum ShipmentStatus { PENDING, IN_TRANSIT, DELIVERED }
enum PaymentStatus { PENDING, PAID, FAILED }

@Entity
@Table(name = "app_users", uniqueConstraints = @UniqueConstraint(columnNames = "email"))
class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false)
    public String name;

    @Column(nullable = false)
    public String email;

    @JsonIgnore
    @Column(nullable = false)
    public String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    public Role role;

    public String phone;

    protected User() {}

    User(String name, String email, String hash, Role role, String phone) {
        this.name = name;
        this.email = email;
        this.passwordHash = hash;
        this.role = role;
        this.phone = phone;
    }
}

@Entity
class Category {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(nullable = false, unique = true)
    public String name;

    @Column(length = 1000)
    public String description;

    protected Category() {}

    Category(String name, String description) {
        this.name = name;
        this.description = description;
    }
}

@Entity
class Vendor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @JsonIgnore
    @OneToOne(optional = false)
    public User owner;

    @Column(nullable = false)
    public String businessName;

    public String address;
    public double latitude;
    public double longitude;

    @Column(nullable = false)
    public boolean active = true;

    protected Vendor() {}

    Vendor(User owner, String name, String address, double lat, double lon) {
        this.owner = owner;
        this.businessName = name;
        this.address = address;
        this.latitude = lat;
        this.longitude = lon;
    }
}

@Entity
class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public Category category;

    @ManyToOne(optional = false)
    public Vendor vendor;

    @Column(nullable = false)
    public String name;

    @Column(nullable = false)
    public String equivalentKey;

    @Column(length = 2000)
    public String description;

    public String unit;

    @Column(nullable = false, precision = 14, scale = 2)
    public BigDecimal price;

    @Column(nullable = false)
    public int stock;

    @Column(length = 2000)
    public String image;

    @Column(nullable = false)
    public boolean active = true;

    protected Product() {}

    Product(Category category, Vendor vendor, String name, String key, String unit, BigDecimal price, int stock) {
        this.category = category;
        this.vendor = vendor;
        this.name = name;
        this.equivalentKey = key;
        this.unit = unit;
        this.price = price;
        this.stock = stock;
    }
}

@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = { "customer_id", "product_id" }))
class CartItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public User customer;

    @ManyToOne(optional = false)
    public Product product;

    @Column(nullable = false)
    public int quantity;

    protected CartItem() {}

    CartItem(User customer, Product product, int quantity) {
        this.customer = customer;
        this.product = product;
        this.quantity = quantity;
    }
}

@Entity
@Table(name = "purchase_orders")
class PurchaseOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public User customer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    public OrderStatus status = OrderStatus.PLACED;

    @Column(precision = 14, scale = 2)
    public BigDecimal total;

    @Column(nullable = false, length = 500)
    public String deliveryAddress;

    @Column(nullable = false)
    public Instant createdAt = Instant.now();
}

@Entity
class OrderLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public PurchaseOrder order;

    @ManyToOne(optional = false)
    public Product product;

    @Column(nullable = false)
    public int quantity;

    @Column(precision = 14, scale = 2)
    public BigDecimal unitPrice;
}

@Entity
class Quotation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public User customer;

    @ManyToOne(optional = false)
    public Product product;

    @Column(nullable = false)
    public int quantity;

    @Column(length = 1000)
    public String notes;

    @Column(precision = 14, scale = 2)
    public BigDecimal quotedPrice;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    public QuoteStatus status = QuoteStatus.REQUESTED;

    @Column(nullable = false)
    public Instant createdAt = Instant.now();
}

@Entity
class Shipment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @OneToOne(optional = false)
    public PurchaseOrder order;

    public String carrier;
    public String trackingNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    public ShipmentStatus status = ShipmentStatus.PENDING;
}

@Entity
class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @OneToOne(optional = false)
    public PurchaseOrder order;

    @Column(precision = 14, scale = 2)
    public BigDecimal amount;

    public String method;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    public PaymentStatus status = PaymentStatus.PENDING;

    @Column(nullable = false)
    public Instant createdAt = Instant.now();
}

@Entity
class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @ManyToOne(optional = false)
    public User recipient;

    @Column(nullable = false, length = 1000)
    public String message;

    @Column(nullable = false)
    public boolean readFlag = false;

    @Column(nullable = false)
    public Instant createdAt = Instant.now();

    protected Notification() {}

    Notification(User recipient, String message) {
        this.recipient = recipient;
        this.message = message;
    }
}