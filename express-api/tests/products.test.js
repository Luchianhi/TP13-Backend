// LAB13 - étape 7 : tests unitaires Jest + Supertest.
// La base MySQL est remplacée par un faux pool (jest.fn) : aucun serveur MySQL requis.
const request = require('supertest');
const { createApp } = require('../src/app');

function fakePool() {
  return { query: jest.fn() };
}

describe('API produits (base simulée)', () => {
  test('GET /api/products renvoie la liste', async () => {
    const pool = fakePool();
    pool.query.mockResolvedValueOnce([[{ id: 1, name: 'Clavier', price: 29.9 }]]);

    const res = await request(createApp(pool)).get('/api/products');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].name).toBe('Clavier');
  });

  test('GET /api/products/:id renvoie 404 si absent', async () => {
    const pool = fakePool();
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(createApp(pool)).get('/api/products/99');

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Produit introuvable');
  });

  test('POST /api/products crée un produit (201)', async () => {
    const pool = fakePool();
    pool.query
      .mockResolvedValueOnce([{ insertId: 7 }])
      .mockResolvedValueOnce([[{ id: 7, name: 'Écran', price: 199.99 }]]);

    const res = await request(createApp(pool)).post('/api/products').send({ name: 'Écran', price: 199.99 });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe(7);
    expect(pool.query).toHaveBeenCalledWith('INSERT INTO products (name, price) VALUES (?, ?)', ['Écran', 199.99]);
  });

  test('POST /api/products sans price renvoie 400', async () => {
    const res = await request(createApp(fakePool())).post('/api/products').send({ name: 'Sans prix' });

    expect(res.status).toBe(400);
  });

  test('PUT /api/products/:id modifie le prix', async () => {
    const pool = fakePool();
    pool.query
      .mockResolvedValueOnce([[{ id: 1, name: 'Clavier', price: 29.9 }]])
      .mockResolvedValueOnce([{ affectedRows: 1 }])
      .mockResolvedValueOnce([[{ id: 1, name: 'Clavier', price: 24.9 }]]);

    const res = await request(createApp(pool)).put('/api/products/1').send({ price: 24.9 });

    expect(res.status).toBe(200);
    expect(res.body.price).toBe(24.9);
  });

  test('DELETE /api/products/:id renvoie 204', async () => {
    const pool = fakePool();
    pool.query.mockResolvedValueOnce([{ affectedRows: 1 }]);

    const res = await request(createApp(pool)).delete('/api/products/1');

    expect(res.status).toBe(204);
  });

  test('une erreur SQL renvoie 500', async () => {
    const pool = fakePool();
    pool.query.mockRejectedValueOnce(Object.assign(new Error('boom'), { code: 'ER_NO_SUCH_TABLE' }));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(createApp(pool)).get('/api/products');

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('ER_NO_SUCH_TABLE');
  });
});
