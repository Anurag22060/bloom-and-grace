package dev.anurag.bloomandgrace.catalog;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.skyscreamer.jsonassert.JSONAssert;
import org.skyscreamer.jsonassert.JSONCompareMode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import tools.jackson.databind.json.JsonMapper;

/**
 * The front end shows a saved copy of the catalog while the server wakes up. This fails when the
 * copy no longer matches the seed data. Rewrite it with {@code -Dsnapshot.write=true}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CatalogSnapshotTest {

    private static final Path SNAPSHOT = Path.of("..", "frontend", "public", "catalog-snapshot.json");

    @Autowired
    MockMvc mvc;

    @Autowired
    JsonMapper json;

    @Test
    void savedCopyMatchesTheSeedData() throws Exception {
        var snapshot = json.createObjectNode();
        snapshot.set("categories", json.readTree(body("/api/v1/categories")));
        snapshot.set("products", json.readTree(body("/api/v1/products?size=48")).get("items"));
        snapshot.set("bouquet", json.readTree(body("/api/v1/bouquet/options")));
        String actual = json.writerWithDefaultPrettyPrinter().writeValueAsString(snapshot);

        if (Boolean.getBoolean("snapshot.write")) {
            Files.writeString(SNAPSHOT, actual.replace("\r\n", "\n") + "\n");
        }
        JSONAssert.assertEquals(Files.readString(SNAPSHOT), actual, JSONCompareMode.STRICT);
    }

    private String body(String url) throws Exception {
        return mvc.perform(get(url)).andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
    }
}
