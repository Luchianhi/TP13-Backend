// LAB13 - étape 20 : endpoint /api/health utilisé par le test de fumée.
const request = require('supertest');
const { createApp } = require('../src/app');

describe('GET /api/health', () => {
  test('200 UP quand la base répond', async () => {
    const pool = { query: jest.fn().mockResolvedValue([[{ 1: 1 }]]) };

    const res = await request(createApp(pool)).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('UP');
  });

  test('503 DOWN quand la base est injoignable', async () => {
    const pool = { query: jest.fn().mockRejectedValue(new Error('ECONNREFUSED')) };

    const res = await request(createApp(pool)).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body.status).toBe('DOWN');
  });
});
