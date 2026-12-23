package com.gonirman;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.List;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest @AutoConfigureMockMvc
class ApiFlowTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private JsonNode body(MvcResult result) throws Exception { return json.readTree(result.getResponse().getContentAsString()); }
    private String register() throws Exception {
        String email=UUID.randomUUID()+"@example.com";
        MvcResult result=mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
            .content("{\"name\":\"Test Customer\",\"email\":\""+email+"\",\"password\":\"Password@123\"}"))
            .andExpect(status().isCreated()).andReturn();
        return body(result).get("token").asText();
    }
    private String login(String email) throws Exception {
        return body(mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\""+email+"\",\"password\":\"Password@123\"}")).andExpect(status().isOk()).andReturn()).get("token").asText();
    }
    private String bearer(String token) { return "Bearer "+token; }
    private JsonNode products() throws Exception {
        return body(mvc.perform(get("/api/products")).andExpect(status().isOk()).andReturn());
    }
    @Test void authenticationAuthorizationAndRevocation() throws Exception {
        String token=register();
        mvc.perform(get("/api/auth/me").header("Authorization",bearer(token))).andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("CUSTOMER")).andExpect(jsonPath("$.passwordHash").doesNotExist());
        mvc.perform(get("/api/admin/dashboard").header("Authorization",bearer(token))).andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/logout").header("Authorization",bearer(token))).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").header("Authorization",bearer(token))).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\":\"customer@gonirman.local\",\"password\":\"wrong\"}")).andExpect(status().isUnauthorized());
    }
    @Test void checkoutReservesStockCancellationRestoresAndEnforcesOwnership() throws Exception {
        String customer=register(), other=register();
        JsonNode product=products().get(0);
        long id=product.get("id").asLong(); int initial=product.get("stock").asInt();
        mvc.perform(post("/api/cart/items").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"productId\":"+id+",\"quantity\":2}")).andExpect(status().isCreated());
        JsonNode order=body(mvc.perform(post("/api/checkout").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"deliveryAddress\":\"Mumbai\",\"paymentMethod\":\"COD\"}")).andExpect(status().isCreated())
            .andExpect(jsonPath("$.items[0].quantity").value(2)).andReturn());
        long orderId=order.path("order").path("id").asLong();
        mvc.perform(get("/api/products/"+id)).andExpect(jsonPath("$.stock").value(initial-2));
        mvc.perform(get("/api/orders/"+orderId).header("Authorization",bearer(other))).andExpect(status().isForbidden());
        mvc.perform(get("/api/cart").header("Authorization",bearer(customer))).andExpect(jsonPath("$",hasSize(0)));
        mvc.perform(patch("/api/orders/"+orderId+"/status").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"CANCELLED\"}")).andExpect(status().isOk());
        mvc.perform(patch("/api/orders/"+orderId+"/status").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"CANCELLED\"}")).andExpect(status().isConflict());
        mvc.perform(get("/api/products/"+id)).andExpect(jsonPath("$.stock").value(initial));
    }
    @Test void discoveryQuotesAndStockValidation() throws Exception {
        String customer=register(), vendor=login("vendor@gonirman.local");
        long id=products().get(0).get("id").asLong();
        mvc.perform(get("/api/products/"+id+"/compare")).andExpect(status().isOk()).andExpect(jsonPath("$",hasSize(greaterThanOrEqualTo(2))))
            .andExpect(jsonPath("$[0].price",lessThanOrEqualTo(390.0)));
        mvc.perform(get("/api/vendors/nearby").param("latitude","19.1").param("longitude","72.85").param("radiusKm","20"))
            .andExpect(status().isOk()).andExpect(jsonPath("$",hasSize(2)));
        mvc.perform(get("/api/vendors/nearby").param("latitude","100").param("longitude","72")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/cart/items").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"productId\":"+id+",\"quantity\":100000}")).andExpect(status().isConflict());
        long quoteId=body(mvc.perform(post("/api/quotations").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"productId\":"+id+",\"quantity\":20}")).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        mvc.perform(patch("/api/quotations/"+quoteId+"/price").header("Authorization",bearer(vendor)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"quotedPrice\":7000}")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("QUOTED"));
        mvc.perform(patch("/api/quotations/"+quoteId+"/decision").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"status\":\"ACCEPTED\"}")).andExpect(status().isOk());
    }
    @Test void competingCheckoutsCannotOversell() throws Exception {
        String vendor=login("vendor@gonirman.local"), first=register(), second=register();
        long categoryId=products().get(0).path("category").path("id").asLong();
        long productId=body(mvc.perform(post("/api/vendor/products").header("Authorization",bearer(vendor)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"categoryId\":"+categoryId+",\"name\":\"Limited stock\",\"equivalentKey\":\"limited\",\"unit\":\"piece\",\"price\":10,\"stock\":1}"))
            .andExpect(status().isCreated()).andReturn()).get("id").asLong();
        for (String token:List.of(first,second)) {
            mvc.perform(post("/api/cart/items").header("Authorization",bearer(token)).contentType(MediaType.APPLICATION_JSON)
                .content("{\"productId\":"+productId+",\"quantity\":1}")).andExpect(status().isCreated());
        }
        ExecutorService executor=Executors.newFixedThreadPool(2);
        CountDownLatch start=new CountDownLatch(1);
        try {
            Callable<Integer> checkoutFirst=() -> { start.await(); return checkoutStatus(first); };
            Callable<Integer> checkoutSecond=() -> { start.await(); return checkoutStatus(second); };
            Future<Integer> one=executor.submit(checkoutFirst), two=executor.submit(checkoutSecond);
            start.countDown();
            org.junit.jupiter.api.Assertions.assertEquals(List.of(201,409),java.util.stream.Stream.of(one.get(15,TimeUnit.SECONDS),two.get(15,TimeUnit.SECONDS)).sorted().toList());
            mvc.perform(get("/api/products/"+productId)).andExpect(jsonPath("$.stock").value(0));
        } finally { executor.shutdownNow(); }
    }
    @Test void adminOnboardsAndDisablesVendor() throws Exception {
        String admin=login("admin@gonirman.local"), customer=register();
        String email=UUID.randomUUID()+"@example.com";
        String payload="{\"name\":\"New Vendor\",\"email\":\""+email+"\",\"password\":\"Password@123\",\"businessName\":\"Supply Co\",\"address\":\"Pune\",\"latitude\":18.52,\"longitude\":73.85}";
        mvc.perform(post("/api/admin/vendors").header("Authorization",bearer(customer)).contentType(MediaType.APPLICATION_JSON).content(payload)).andExpect(status().isForbidden());
        long id=body(mvc.perform(post("/api/admin/vendors").header("Authorization",bearer(admin)).contentType(MediaType.APPLICATION_JSON)
            .content(payload)).andExpect(status().isCreated()).andReturn()).get("id").asLong();
        String vendor=login(email);
        mvc.perform(get("/api/vendor/dashboard").header("Authorization",bearer(vendor))).andExpect(status().isOk());
        mvc.perform(patch("/api/admin/vendors/"+id+"/active").header("Authorization",bearer(admin)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"active\":false}")).andExpect(status().isOk());
        mvc.perform(get("/api/vendors/"+id)).andExpect(status().isNotFound());
    }
    private int checkoutStatus(String token) throws Exception {
        return mvc.perform(post("/api/checkout").header("Authorization",bearer(token)).contentType(MediaType.APPLICATION_JSON)
            .content("{\"deliveryAddress\":\"Mumbai\",\"paymentMethod\":\"COD\"}")).andReturn().getResponse().getStatus();
    }
}
