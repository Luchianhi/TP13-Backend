// LAB13 - point d'entrée (CMD ["node", "server.js"] du Dockerfile de l'étape 15)
const { createApp } = require('./src/app');
const { createPool, initSchema } = require('./src/db');

const PORT = Number(process.env.PORT || 3000);
const pool = createPool();

initSchema(pool).catch((err) => console.error('Création de la table products impossible :', err.code || err.message));

createApp(pool).listen(PORT, '0.0.0.0', () => {
  console.log(`Express API en écoute sur http://localhost:${PORT}/api/products`);
});
