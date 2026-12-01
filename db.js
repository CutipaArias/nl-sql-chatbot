import { DatabaseSync } from 'node:sqlite';

export const SCHEMA = `
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT, email TEXT);
CREATE TABLE products  (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, stock INTEGER);
CREATE TABLE orders    (id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers(id),
                        product_id INTEGER REFERENCES products(id), quantity INTEGER, order_date TEXT);
`;

export function createDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  db.exec(`
    INSERT INTO customers VALUES
      (1,'Ana Torres','Tacna','ana@mail.com'),(2,'Luis Quispe','Lima','luis@mail.com'),
      (3,'María Flores','Arequipa','maria@mail.com'),(4,'Carlos Mamani','Tacna','carlos@mail.com'),
      (5,'Sofía Rojas','Cusco','sofia@mail.com');
    INSERT INTO products VALUES
      (1,'Laptop','Tecnología',2500,10),(2,'Mouse','Tecnología',45,80),(3,'Teclado','Tecnología',120,35),
      (4,'Silla gamer','Muebles',650,12),(5,'Escritorio','Muebles',480,8),(6,'Audífonos','Tecnología',199,40);
    INSERT INTO orders VALUES
      (1,1,1,1,'2026-01-10'),(2,1,2,2,'2026-01-12'),(3,2,3,1,'2026-02-03'),(4,3,4,1,'2026-02-15'),
      (5,4,6,3,'2026-03-01'),(6,5,5,1,'2026-03-09'),(7,2,1,1,'2026-03-20'),(8,4,2,5,'2026-04-02');
  `);
  return db;
}

const FORBIDDEN = /\b(drop|alter|attach|detach|pragma|vacuum|create|replace\s+into|load_extension)\b/i;

/** Validates that sql is one single SELECT / INSERT / UPDATE / DELETE statement. */
export function classify(sql) {
  const clean = String(sql).trim().replace(/;+\s*$/, '');
  if (!clean) throw new Error('SQL vacío');
  if (clean.includes(';')) throw new Error('Solo se permite una sentencia SQL');
  if (FORBIDDEN.test(clean)) throw new Error('Sentencia no permitida');
  const kind = clean.split(/\s+/)[0].toUpperCase();
  if (kind === 'SELECT' || kind === 'WITH') return { sql: clean, write: false };
  if (['INSERT', 'UPDATE', 'DELETE'].includes(kind)) return { sql: clean, write: true };
  throw new Error('Solo se permiten SELECT, INSERT, UPDATE y DELETE');
}

export function run(db, { sql, write }) {
  if (!write) return { rows: db.prepare(sql).all(), changes: 0 };
  const r = db.prepare(sql).run();
  return { rows: [], changes: Number(r.changes) };
}
