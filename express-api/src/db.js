// LAB13 - étapes 10 et 11 : connexion MySQL.
// Les paramètres viennent des variables d'environnement définies dans la section
// "env" du job GitHub Actions (DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD).
// Les anciens noms du LAB12 (DB_USER, DB_NAME) restent acceptés.
const mysql = require('mysql2/promise');

function createPool(env = process.env) {
  return mysql.createPool({
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 3306),
    user: env.DB_USERNAME || env.DB_USER || 'root',
    password: env.DB_PASSWORD || 'root',
    database: env.DB_DATABASE || env.DB_NAME || 'products_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true, // DECIMAL renvoyé en nombre (10.99) et non en chaîne
    // MySQL 8 (caching_sha2_password) sans TLS : le client doit récupérer la clé RSA
    // publique du serveur pour la première authentification. Acceptable pour la base
    // de test du pipeline et le MySQL local en conteneur.
    allowPublicKeyRetrieval: true,
  });
}

// La base de test du pipeline (test_db) est vide : on crée la table si besoin.
async function initSchema(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`);
}

module.exports = { createPool, initSchema };
