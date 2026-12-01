import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDb, classify, run } from '../db.js';
import { extractSql } from '../llm.js';

test('classify permite SELECT y marca escrituras', () => {
  assert.equal(classify('SELECT * FROM products;').write, false);
  assert.equal(classify('update products set stock=1 where id=1').write, true);
});

test('classify bloquea DDL y múltiples sentencias', () => {
  assert.throws(() => classify('DROP TABLE orders'));
  assert.throws(() => classify('SELECT 1; DELETE FROM orders'));
  assert.throws(() => classify('PRAGMA table_info(orders)'));
});

test('run consulta y modifica la base', () => {
  const db = createDb();
  assert.equal(run(db, classify('SELECT COUNT(*) AS n FROM customers')).rows[0].n, 5);
  assert.equal(run(db, classify("UPDATE products SET stock = 0 WHERE name = 'Mouse'")).changes, 1);
});

test('extractSql limpia bloques markdown', () => {
  assert.equal(extractSql('```sql\nSELECT 1\n```'), 'SELECT 1');
});
