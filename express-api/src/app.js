// LAB13 - API produits Express.js (reprise du LAB12)
// Routes : GET/POST /api/products, GET/PUT/DELETE /api/products/:id, GET /api/health
//
// L'application est construite par createApp(pool) SANS démarrer le serveur :
// les tests Jest/Supertest (étape 7) peuvent ainsi lui passer une fausse base.
const express = require('express');

const SELECT = 'SELECT id, name, price, created_at FROM products';

function createApp(pool) {
  const app = express();
  app.use(express.json());

  const notFound = (res) => res.status(404).json({ message: 'Produit introuvable' });

  // Étape 20 : endpoint du test de fumée (curl -f .../api/health)
  app.get('/api/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'UP', api: 'express-api', database: 'UP', version: process.env.APP_VERSION || 'dev' });
    } catch {
      res.status(503).json({ status: 'DOWN', api: 'express-api', database: 'DOWN' });
    }
  });

  app.get('/api/products', async (req, res, next) => {
    try {
      const [rows] = await pool.query(SELECT);
      res.json(rows);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/products/:id', async (req, res, next) => {
    try {
      const [rows] = await pool.query(`${SELECT} WHERE id = ?`, [req.params.id]);
      if (rows.length === 0) return notFound(res);
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/products', async (req, res, next) => {
    try {
      const { name, price } = req.body || {};
      if (name === undefined || price === undefined) {
        return res.status(400).json({ message: 'name et price sont obligatoires' });
      }
      const [result] = await pool.query('INSERT INTO products (name, price) VALUES (?, ?)', [name, price]);
      const [rows] = await pool.query(`${SELECT} WHERE id = ?`, [result.insertId]);
      res.status(201).json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/products/:id', async (req, res, next) => {
    try {
      const [found] = await pool.query('SELECT id, name, price FROM products WHERE id = ?', [req.params.id]);
      if (found.length === 0) return notFound(res);

      const name = req.body?.name ?? found[0].name;
      const price = req.body?.price ?? found[0].price;
      await pool.query('UPDATE products SET name = ?, price = ? WHERE id = ?', [name, price, req.params.id]);

      const [rows] = await pool.query(`${SELECT} WHERE id = ?`, [req.params.id]);
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/products/:id', async (req, res, next) => {
    try {
      const [result] = await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
      if (result.affectedRows === 0) return notFound(res);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  // Gestion centralisée des erreurs
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur', error: err.code || err.message });
  });

  return app;
}

module.exports = { createApp };

var inutilise = 1;
