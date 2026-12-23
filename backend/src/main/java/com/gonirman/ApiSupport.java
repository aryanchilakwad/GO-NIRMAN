package com.gonirman;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.http.converter.HttpMessageNotReadableException;

record RegisterRequest(@NotBlank @Size(max=100) String name, @NotBlank @Email @Size(max=200) String email,
                       @NotBlank @Size(min=8,max=72) String password, @Size(max=30) String phone) {}
record LoginRequest(@NotBlank @Email String email, @NotBlank @Size(max=72) String password) {}
record AuthResponse(String token, String tokenType, User user) {}
record CartRequest(@NotNull Long productId, @Min(1) @Max(100000) int quantity) {}
record QuantityRequest(@Min(1) @Max(100000) int quantity) {}
record CheckoutRequest(@NotBlank @Size(max=255) String deliveryAddress, @NotBlank @Size(max=50) String paymentMethod) {}
record CategoryRequest(@NotBlank @Size(max=100) String name, @Size(max=255) String description) {}
record ProductRequest(
    @NotNull Long categoryId,

    @NotBlank @Size(max=150) String name,

    @NotBlank @Size(max=150) String equivalentKey,

    @Size(max=255) String description,

    @NotBlank @Size(max=30) String unit,

    @NotNull
    @DecimalMin("0.01")
    @Digits(integer=12,fraction=2)
    BigDecimal price,

    @Min(0) int stock,

    @Size(max=2000) String image
) {}
record QuoteRequest(@NotNull Long productId, @Min(1) @Max(100000) int quantity, @Size(max=255) String notes) {}
record QuotePriceRequest(@NotNull @DecimalMin("0.01") @Digits(integer=12,fraction=2) BigDecimal quotedPrice) {}
record ShipmentRequest(@NotBlank @Size(max=100) String carrier, @NotBlank @Size(max=100) String trackingNumber,
                       @NotNull ShipmentStatus status) {}
record PaymentStatusRequest(@NotNull PaymentStatus status) {}
record OrderStatusRequest(@NotNull OrderStatus status) {}
record QuoteDecisionRequest(@NotNull QuoteStatus status) {}
record CreateVendorRequest(@NotBlank @Size(max=100) String name, @NotBlank @Email @Size(max=200) String email,
                           @NotBlank @Size(min=8,max=72) String password, @Size(max=30) String phone,
                           @NotBlank @Size(max=150) String businessName, @NotBlank @Size(max=255) String address,
                           @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
                           @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude) {}
record VendorActiveRequest(@NotNull Boolean active) {}
record OrderDetails(PurchaseOrder order, List<OrderLine> items, Payment payment, Shipment shipment) {}
record NearbyVendor(Vendor vendor, double distanceKm) {}

class ApiException extends RuntimeException {
    final HttpStatus status;
    ApiException(HttpStatus status, String message) { super(message); this.status=status; }
    static ApiException notFound(String what) { return new ApiException(HttpStatus.NOT_FOUND,what+" not found"); }
    static ApiException bad(String message) { return new ApiException(HttpStatus.BAD_REQUEST,message); }
    static ApiException conflict(String message) { return new ApiException(HttpStatus.CONFLICT,message); }
    static ApiException forbidden() { return new ApiException(HttpStatus.FORBIDDEN,"Access denied"); }
}

@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(ApiException.class) ResponseEntity<?> api(ApiException e) { return error(e.status,e.getMessage()); }
    @ExceptionHandler(MethodArgumentNotValidException.class) ResponseEntity<?> validation(MethodArgumentNotValidException e) {
        String message=e.getBindingResult().getFieldErrors().stream().map(f -> f.getField()+": "+f.getDefaultMessage()).sorted().findFirst().orElse("Invalid request");
        return error(HttpStatus.BAD_REQUEST,message);
    }
    @ExceptionHandler({HttpMessageNotReadableException.class,MethodArgumentTypeMismatchException.class}) ResponseEntity<?> invalid(Exception e) { return error(HttpStatus.BAD_REQUEST,"Invalid request"); }
    @ExceptionHandler(DataIntegrityViolationException.class) ResponseEntity<?> integrity(Exception e) { return error(HttpStatus.CONFLICT,"Data conflicts with an existing record"); }
    private ResponseEntity<?> error(HttpStatus status,String message) {
        return ResponseEntity.status(status).body(Map.of("timestamp",Instant.now().toString(),"status",status.value(),"message",message));
    }
}

class CurrentUser {
    static Long id(Authentication auth) { return (Long) auth.getPrincipal(); }
    static boolean has(Authentication auth, String role) { return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_"+role)); }
}
