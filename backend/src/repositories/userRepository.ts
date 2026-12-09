import { db } from '../config/db';

export interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  name: string;
  role: 'SUPERADMIN' | 'COACHING_ADMIN';
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export const userRepository = {
  async findByEmail(email: string): Promise<UserRow | null> {
    const res = await db.query<UserRow>(
      `SELECT * FROM users WHERE LOWER(email) = LOWER(?)`,
      [email]
    );
    return res.rows[0] || null;
  },

  async findById(id: number): Promise<UserRow | null> {
    const res = await db.query<UserRow>(`SELECT * FROM users WHERE id = ?`, [id]);
    return res.rows[0] || null;
  },

  async createUser(
    name: string,
    email: string,
    passwordHash: string,
    role: 'SUPERADMIN' | 'COACHING_ADMIN',
    client: any = db
  ): Promise<UserRow> {
    const insertRes = await client.query(
      `INSERT INTO users (name, email, password_hash, role, is_active)
       VALUES (?, LOWER(?), ?, ?, true)`,
      [name, email, passwordHash, role]
    );
    const res = await client.query(`SELECT * FROM users WHERE id = ?`, [insertRes.insertId]);
    return res.rows[0];
  },

  async updatePassword(userId: number, passwordHash: string): Promise<void> {
    await db.query(
      `UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [passwordHash, userId]
    );
  },

  async updateProfile(userId: number, name: string): Promise<UserRow | null> {
    await db.query(
      `UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [name, userId]
    );
    const res = await db.query<UserRow>(`SELECT * FROM users WHERE id = ?`, [userId]);
    return res.rows[0] || null;
  },

  async updateActiveStatus(userId: number, isActive: boolean): Promise<void> {
    await db.query(
      `UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [isActive, userId]
    );
  },

  async getAdminsByCoaching(coachingId: number) {
    const res = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at, ca.is_primary
       FROM users u
       JOIN coaching_admins ca ON u.id = ca.user_id
       WHERE ca.coaching_id = ?
       ORDER BY ca.is_primary DESC, u.created_at ASC`,
      [coachingId]
    );
    return res.rows;
  },

  async assignAdminToCoaching(
    coachingId: number,
    userId: number,
    isPrimary = false,
    client: any = db
  ): Promise<void> {
    await client.query(
      `INSERT INTO coaching_admins (coaching_id, user_id, is_primary)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE is_primary = VALUES(is_primary)`,
      [coachingId, userId, isPrimary]
    );
  },

  async removeAdminFromCoaching(coachingId: number, userId: number): Promise<void> {
    await db.query(
      `DELETE FROM coaching_admins WHERE coaching_id = ? AND user_id = ?`,
      [coachingId, userId]
    );
  },
};
