# LAB13 - étape 15 : Dockerfile de l'API Express.js (code de l'énoncé)
FROM node:26-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
