package ma.lab13.products;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * LAB13 - étapes 5 et 6 : tests unitaires JUnit 5 du contrôleur.
 * Le dépôt JPA est simulé (Mockito) : ces tests ne demandent AUCUNE base de données
 * et passent donc dès le premier workflow (étape 5, sans service MySQL).
 */
@WebMvcTest(ProductController.class)
class ProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProductRepository repository;

    private static Product product(int id, String name, String price) {
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setPrice(new BigDecimal(price));
        return p;
    }

    @Test
    @DisplayName("GET /api/products renvoie la liste des produits")
    void findAllReturnsProducts() throws Exception {
        when(repository.findAll()).thenReturn(List.of(product(1, "Clavier", "29.90"), product(2, "Souris", "15.50")));

        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].name").value("Clavier-KO"));
    }

    @Test
    @DisplayName("GET /api/products/{id} renvoie 404 si le produit est absent")
    void findOneReturns404() throws Exception {
        when(repository.findById(99)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/products/99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Produit introuvable"));
    }

    @Test
    @DisplayName("POST /api/products crée un produit (201)")
    void createReturns201() throws Exception {
        when(repository.save(any(Product.class))).thenReturn(product(3, "Ecran", "199.99"));

        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ecran\",\"price\":199.99}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(3))
                .andExpect(jsonPath("$.name").value("Ecran"));
    }

    @Test
    @DisplayName("POST /api/products sans price renvoie 400")
    void createWithoutPriceReturns400() throws Exception {
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Sans prix\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("PUT /api/products/{id} modifie le produit")
    void updateReturns200() throws Exception {
        Product existing = product(1, "Clavier", "29.90");
        when(repository.findById(1)).thenReturn(Optional.of(existing));
        when(repository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        mockMvc.perform(put("/api/products/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"price\":24.90}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(24.90));
    }

    @Test
    @DisplayName("DELETE /api/products/{id} renvoie 204")
    void deleteReturns204() throws Exception {
        when(repository.existsById(1)).thenReturn(true);

        mockMvc.perform(delete("/api/products/1"))
                .andExpect(status().isNoContent());
        verify(repository).deleteById(1);
    }
}
