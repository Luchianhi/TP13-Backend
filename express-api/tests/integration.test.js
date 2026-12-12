// LAB13 - étapes 10 et 11 : test d'intégration sur la VRAIE base MySQL du pipeline.
// Exécuté seulement si DB_HOST est défini (section "env" du job GitHub Actions) ;
// sinon (poste local sans MySQL) il est ignoré.
const request = require('supertest');
const { createApp } = require('../src/app');
const { createPool, initSchema } = require('../src/db');

const describeIfDb = process.env.DB_HOST ? describe : describe.skip;

describeIfDb('Intégration MySQL', () => {
  let pool;
  let app;

  beforeAll(async () => {
    pool = createPool();
    // Le service MySQL peut être "healthy" quelques secondes avant d'accepter les
    // connexions TCP : on réessaie pendant 60 s au maximum.
    for (let i = 0; i < 30; i++) {
      try {
        await pool.query('SELECT 1');
        break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
    await initSchema(pool);
    app = createApp(pool);
  }, 90000);

  afterAll(async () => {
    if (pool) await pool.end();
  });

  test('CRUD complet : POST, GET, DELETE', async () => {
    const created = await request(app).post('/api/products').send({ name: 'Produit CI', price: 42.5 });
    expect(created.status).toBe(201);

    const id = created.body.id;
    const fetched = await request(app).get(`/api/products/${id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.price).toBe(42.5);

    const deleted = await request(app).delete(`/api/products/${id}`);
    expect(deleted.status).toBe(204);
  });

  test('GET /api/health renvoie UP', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body.database).toBe('UP');
  });
});
