import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';

export interface QueryResult<T = any> {
  rows: T[];
  fields?: any;
  affectedRows?: number;
  insertId?: number;
}

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Connection settings from DATABASE_URL (mysql://user:pass@host:4000/db) if set,
 * otherwise from DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME.
 * TLS is enabled automatically for non-local hosts (TiDB Cloud requires it);
 * set DB_SSL=false to disable it.
 */
function getConnectionConfig(): mysql.PoolOptions {
  let host = process.env.DB_HOST || 'localhost';
  let port = parseInt(process.env.DB_PORT || '3306', 10);
  let user = process.env.DB_USER || 'root';
  let password = process.env.DB_PASSWORD || '';
  let database = process.env.DB_NAME || 'coaching';

  if (process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('mysql')) {
    const url = new URL(process.env.DATABASE_URL);
    host = url.hostname;
    port = url.port ? parseInt(url.port, 10) : 3306;
    user = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
    database = decodeURIComponent(url.pathname.replace(/^\//, '')) || database;
  }

  const isLocal = ['localhost', '127.0.0.1', '::1'].includes(host);
  const useSsl = process.env.DB_SSL ? process.env.DB_SSL === 'true' : !isLocal;

  return {
    host,
    port,
    user,
    password,
    database,
    ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  };
}

// Create MySQL connection pool
const pool = mysql.createPool({
  ...getConnectionConfig(),
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0,
  multipleStatements: true,
});

/**
 * Unified database interface used throughout the backend.
 * It presents a consistent MySQL query result to repositories and transactions.
 */
export const db = {
  /**
   * Execute a SQL query.
   * @param text SQL statement with `?` placeholders for parameters.
   * @param params Optional array of parameters.
   * @returns An object containing `rows` (array of result rows) and `fields`.
   */
  query: async <T = any>(text: string, params?: any[]): Promise<QueryResult<T>> => {
    const start = Date.now();
    try {
      const result = params && params.length ? await pool.query(text, params) : await pool.query(text);
      const rows = (Array.isArray(result[0]) ? result[0] : [result[0]]) as T[];
      const fields = result[1];
      const header = Array.isArray(result[0]) ? undefined : result[0] as any;
      const duration = Date.now() - start;
      if (process.env.NODE_ENV === 'development' && duration > 100) {
        console.log(`[SQL Query (${duration}ms)]:`, text.substring(0, 80));
      }
      return { rows, fields, affectedRows: header?.affectedRows, insertId: header?.insertId };
    } catch (error) {
      console.error('[SQL Error]:', error, '\nQuery:', text, '\nParams:', params);
      throw error;
    }
  },

  /**
   * Get a client connection for manual queries.
   * Returns an object with a `query` method that works on the same connection.
   */
  getClient: async () => {
    const connection = await pool.getConnection();
    const client = {
      query: async <T = any>(text: string, params?: any[]): Promise<QueryResult<T>> => {
        const result = params && params.length ? await connection.query(text, params) : await connection.query(text);
        const rows = (Array.isArray(result[0]) ? result[0] : [result[0]]) as T[];
        const fields = result[1];
        const header = Array.isArray(result[0]) ? undefined : result[0] as any;
        return { rows, fields, affectedRows: header?.affectedRows, insertId: header?.insertId };
      },
      release: () => connection.release(),
    };
    return client;
  },

  /**
   * Execute a series of queries within a transaction.
   * The callback receives a client with the same `query` interface.
   */
  transaction: async <T = any>(callback: (client: any) => Promise<T>): Promise<T> => {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const client = {
        query: async <R = any>(text: string, params?: any[]): Promise<QueryResult<R>> => {
          const result = params && params.length ? await connection.query(text, params) : await connection.query(text);
          const rows = (Array.isArray(result[0]) ? result[0] : [result[0]]) as R[];
          const fields = result[1];
          const header = Array.isArray(result[0]) ? undefined : result[0] as any;
          return { rows, fields, affectedRows: header?.affectedRows, insertId: header?.insertId };
        },
      };
      const result = await callback(client);
      await connection.commit();
      return result;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  // Export the pool for any direct usage if needed.
  pool,
};

export default db;
