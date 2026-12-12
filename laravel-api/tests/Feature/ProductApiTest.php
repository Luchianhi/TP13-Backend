<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * LAB13 - étape 9 : tests PHPUnit de l'API produits.
 * En local : base SQLite en mémoire (phpunit.xml).
 * Dans GitHub Actions (étapes 10-11) : base MySQL test_db du service "mysql",
 * car les variables DB_* du job remplacent celles de phpunit.xml.
 */
class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_returns_products(): void
    {
        Product::create(['name' => 'Clavier', 'price' => 29.90]);

        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.name', 'Clavier');
    }

    public function test_store_creates_product(): void
    {
        $this->postJson('/api/products', ['name' => 'Écran', 'price' => 199.99])
            ->assertCreated()
            ->assertJsonPath('name', 'Écran');

        $this->assertDatabaseHas('products', ['name' => 'Écran']);
    }

    public function test_store_without_price_returns_400(): void
    {
        $this->postJson('/api/products', ['name' => 'Sans prix'])
            ->assertStatus(400);
    }

    public function test_show_unknown_product_returns_404(): void
    {
        $this->getJson('/api/products/999')
            ->assertNotFound()
            ->assertJsonPath('message', 'Produit introuvable');
    }

    public function test_update_changes_price(): void
    {
        $product = Product::create(['name' => 'Souris', 'price' => 15.50]);

        $this->putJson("/api/products/{$product->id}", ['price' => 12.00])
            ->assertOk()
            // json_encode écrit 12.0 sous la forme 12 : on compare la valeur numérique
            ->assertJsonPath('price', fn ($price) => (float) $price === 12.0);
    }

    public function test_destroy_deletes_product(): void
    {
        $product = Product::create(['name' => 'Webcam', 'price' => 49.00]);

        $this->deleteJson("/api/products/{$product->id}")->assertNoContent();

        $this->assertDatabaseMissing('products', ['id' => $product->id]);
    }

    public function test_health_returns_up(): void
    {
        $this->getJson('/api/health')
            ->assertOk()
            ->assertJsonPath('status', 'UP');
    }
}
