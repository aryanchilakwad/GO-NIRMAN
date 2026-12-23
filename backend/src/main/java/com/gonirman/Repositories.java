package com.gonirman;

import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> lockById(@Param("id") Long id);
}

interface CategoryRepository extends JpaRepository<Category, Long> {
}

interface VendorRepository extends JpaRepository<Vendor, Long> {
    Optional<Vendor> findByOwnerId(Long id);
    List<Vendor> findByActiveTrue();
    Optional<Vendor> findFirstByActiveTrueOrderByIdAsc();
}

interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByActiveTrueAndVendorActiveTrue();
    List<Product> findByEquivalentKeyIgnoreCaseAndActiveTrueAndVendorActiveTrueOrderByPriceAsc(String key);
    List<Product> findByVendorId(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id")
    Optional<Product> lockById(@Param("id") Long id);
}

interface CartRepository extends JpaRepository<CartItem, Long> {
    List<CartItem> findByCustomerIdOrderByProductIdAsc(Long id);
    Optional<CartItem> findByCustomerIdAndProductId(Long customerId, Long productId);
}

interface OrderRepository extends JpaRepository<PurchaseOrder, Long> {
    List<PurchaseOrder> findByCustomerIdOrderByCreatedAtDesc(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from PurchaseOrder o where o.id = :id")
    Optional<PurchaseOrder> lockById(@Param("id") Long id);
}

interface OrderLineRepository extends JpaRepository<OrderLine, Long> {
    List<OrderLine> findByOrderId(Long id);
    List<OrderLine> findByProductVendorOwnerId(Long ownerId);
}

interface QuotationRepository extends JpaRepository<Quotation, Long> {
    List<Quotation> findByCustomerId(Long id);
    List<Quotation> findByProductVendorOwnerId(Long id);
}

interface ShipmentRepository extends JpaRepository<Shipment, Long> {
    Optional<Shipment> findByOrderId(Long id);
}

interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByOrderId(Long id);
}

interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByRecipientIdOrderByCreatedAtDesc(Long id);
}