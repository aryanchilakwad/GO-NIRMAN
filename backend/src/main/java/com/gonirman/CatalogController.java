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
class CatalogController {

    private final CategoryRepository categories;
    private final VendorRepository vendors;
    private final ProductRepository products;

    CatalogController(
            CategoryRepository categories,
            VendorRepository vendors,
            ProductRepository products) {
        this.categories = categories;
        this.vendors = vendors;
        this.products = products;
    }

    @GetMapping("/categories")
    List<Category> categories() {
        return categories.findAll();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    Category createCategory(@Valid @RequestBody CategoryRequest request) {
        return categories.save(
            new Category(request.name().trim(), request.description())
        );
    }

    @GetMapping("/products")
    List<Product> products(
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) String search) {
        return products.findByActiveTrueAndVendorActiveTrue()
            .stream()
            .filter(p -> categoryId == null
                || (p.category != null && Objects.equals(p.category.id, categoryId)))
            .filter(p -> search == null
                || p.name.toLowerCase(Locale.ROOT).contains(search.toLowerCase(Locale.ROOT)))
            .toList();
    }

    @GetMapping("/products/{id}")
    Product product(@PathVariable Long id) {
        Product p = products.findById(id)
            .orElseThrow(() -> ApiException.notFound("Product"));
        if (!p.active || !p.vendor.active) {
            throw ApiException.notFound("Product");
        }
        return p;
    }

    @GetMapping("/products/{id}/compare")
    List<Product> compare(@PathVariable Long id) {
        Product p = product(id);
        return products
            .findByEquivalentKeyIgnoreCaseAndActiveTrueAndVendorActiveTrueOrderByPriceAsc(
                p.equivalentKey
            );
    }

    @GetMapping("/vendors")
    List<Vendor> vendors() {
        return vendors.findByActiveTrue();
    }

    @GetMapping("/vendors/nearby")
    List<NearbyVendor> nearby(
            @RequestParam double latitude,
            @RequestParam double longitude,
            @RequestParam(defaultValue = "25") double radiusKm) {
        if (!Double.isFinite(latitude)
                || !Double.isFinite(longitude)
                || !Double.isFinite(radiusKm)
                || Math.abs(latitude) > 90
                || Math.abs(longitude) > 180
                || radiusKm < 0
                || radiusKm > 20000) {
            throw ApiException.bad("Invalid coordinates or radius");
        }

        return vendors.findByActiveTrue()
            .stream()
            .map(v -> new NearbyVendor(v, distance(latitude, longitude, v.latitude, v.longitude)))
            .filter(v -> v.distanceKm() <= radiusKm)
            .sorted(Comparator.comparingDouble(NearbyVendor::distanceKm))
            .toList();
    }

    @GetMapping("/vendors/{id}")
    Vendor vendor(@PathVariable Long id) {
        Vendor v = vendors.findById(id)
            .orElseThrow(() -> ApiException.notFound("Vendor"));
        if (!v.active) {
            throw ApiException.notFound("Vendor");
        }
        return v;
    }

    @GetMapping("/vendors/{id}/products")
    List<Product> vendorProducts(@PathVariable Long id) {
        vendor(id);
        return products.findByVendorId(id)
            .stream()
            .filter(p -> p.active)
            .toList();
    }

    @PostMapping("/vendor/products")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('VENDOR','SUPER_ADMIN')")
    Product createProduct(Authentication auth, @Valid @RequestBody ProductRequest request) {
        Vendor v;
        if (CurrentUser.has(auth, "SUPER_ADMIN")) {
            v = vendors.findByOwnerId(CurrentUser.id(auth))
                .or(() -> vendors.findFirstByActiveTrueOrderByIdAsc())
                .orElseThrow(() -> ApiException.notFound("Vendor"));
        } else {
            v = vendors.findByOwnerId(CurrentUser.id(auth))
                .orElseThrow(() -> ApiException.notFound("Vendor"));
        }
        if (!v.active) {
            throw ApiException.forbidden();
        }
        Product p = new Product();
        p.vendor = v;
        p.active = true;
        apply(p, request);
        return products.save(p);
    }

    @PutMapping("/vendor/products/{id}")
    @PreAuthorize("hasAnyRole('VENDOR','SUPER_ADMIN')")
    @Transactional
    Product updateProduct(Authentication auth, @PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        Product p = products.lockById(id)
            .orElseThrow(() -> ApiException.notFound("Product"));
        boolean isSuperAdmin = CurrentUser.has(auth, "SUPER_ADMIN");
        if (!isSuperAdmin && !p.vendor.owner.id.equals(CurrentUser.id(auth))) {
            throw ApiException.forbidden();
        }
        apply(p, request);
        return products.save(p);
    }

    private void apply(Product p, ProductRequest r) {
        p.category = categories.findById(r.categoryId())
            .orElseThrow(() -> ApiException.notFound("Category"));
        p.name = r.name().trim();
        p.equivalentKey = r.equivalentKey().trim();
        p.description = r.description();
        p.unit = r.unit().trim();
        p.price = r.price();
        p.stock = r.stock();
        p.image = r.image() == null ? null : r.image().trim();
    }

    private double distance(double lat1, double lon1, double lat2, double lon2) {
        double dlat = Math.toRadians(lat2 - lat1);
        double dlon = Math.toRadians(lon2 - lon1);

        double a =
            Math.pow(Math.sin(dlat / 2), 2)
            + Math.cos(Math.toRadians(lat1))
            * Math.cos(Math.toRadians(lat2))
            * Math.pow(Math.sin(dlon / 2), 2);

        return 6371.0 * 2 * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(Math.max(0, 1 - a))
        );
    }
}