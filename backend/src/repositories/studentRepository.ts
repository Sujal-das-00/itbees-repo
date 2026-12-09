import { db } from '../config/db';

export interface StudentRow {
  id: number;
  coaching_id: number;
  registration_no: string;
  student_name: string;
  father_name: string | null;
  batch_id: string | null;
  course_name: string | null;
  address_line1: string | null;
  city_state_pin: string | null;
  contact_no: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export const studentRepository = {
  async findAll({
    coachingId,
    search,
    course,
    batch,
    paymentStatus,
  }: {
    coachingId?: number | null;
    search?: string;
    course?: string;
    batch?: string;
    paymentStatus?: string;
  }) {
    let query = `
      SELECT 
        s.*,
        c.name AS coaching_name,
        COALESCE(
          (
            SELECT i.payment_status 
            FROM invoices i 
            WHERE i.student_id = s.id 
            ORDER BY i.created_at DESC 
            LIMIT 1
          ),
          'NO_INVOICE'
        ) AS latest_payment_status,
        (
          SELECT COALESCE(SUM(i.total_amount), 0)
          FROM invoices i
          WHERE i.student_id = s.id
        ) AS total_billed,
        (
          SELECT COALESCE(SUM(i.paid_amount), 0)
          FROM invoices i
          WHERE i.student_id = s.id
        ) AS total_paid
      FROM students s
      JOIN coachings c ON s.coaching_id = c.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (coachingId) {
      params.push(coachingId);
      query += ` AND s.coaching_id = ?`;
    }

    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      params.push(searchTerm, searchTerm, searchTerm);
      query += ` AND (LOWER(s.student_name) LIKE ? OR LOWER(s.registration_no) LIKE ? OR LOWER(s.contact_no) LIKE ?)`;
    }

    if (course && course !== 'ALL') {
      params.push(course);
      query += ` AND s.course_name = ?`;
    }

    if (batch && batch !== 'ALL') {
      params.push(batch);
      query += ` AND s.batch_id = ?`;
    }

    if (paymentStatus && paymentStatus !== 'ALL') {
      params.push(paymentStatus);
      query += ` AND (
        SELECT i.payment_status 
        FROM invoices i 
        WHERE i.student_id = s.id 
        ORDER BY i.created_at DESC 
        LIMIT 1
      ) = ?`;
    }

    query += ` ORDER BY s.created_at DESC`;

    const res = await db.query(query, params);
    return res.rows.map((row) => ({
      ...row,
      total_billed: parseFloat(row.total_billed || '0'),
      total_paid: parseFloat(row.total_paid || '0'),
    }));
  },

  async findById(id: number, coachingId?: number | null) {
    let query = `
      SELECT 
        s.*,
        c.name AS coaching_name,
        c.email AS coaching_email,
        c.contact_number AS coaching_contact,
        c.address_line1 AS coaching_address,
        c.city AS coaching_city,
        c.state AS coaching_state,
        c.pincode AS coaching_pincode,
        c.logo_url AS coaching_logo
      FROM students s
      JOIN coachings c ON s.coaching_id = c.id
      WHERE s.id = ?
    `;
    const params: any[] = [id];

    if (coachingId) {
      params.push(coachingId);
      query += ` AND s.coaching_id = ?`;
    }

    const res = await db.query(query, params);
    if (res.rows.length === 0) return null;

    const student = res.rows[0];

    // Fetch invoices for this student
    const invoicesRes = await db.query(
      `SELECT * FROM invoices WHERE student_id = ? ORDER BY created_at DESC`,
      [id]
    );

    // Fetch payments for this student
    const paymentsRes = await db.query(
      `SELECT p.*, i.invoice_no 
       FROM payments p
       JOIN invoices i ON p.invoice_id = i.id
       WHERE p.student_id = ?
       ORDER BY p.payment_date DESC, p.created_at DESC`,
      [id]
    );

    return {
      ...student,
      invoices: invoicesRes.rows.map((i) => ({
        ...i,
        subtotal: parseFloat(i.subtotal),
        discount: parseFloat(i.discount),
        total_amount: parseFloat(i.total_amount),
        paid_amount: parseFloat(i.paid_amount),
        balance_amount: Math.max(parseFloat(i.total_amount) - parseFloat(i.paid_amount), 0),
      })),
      payments: paymentsRes.rows.map((p) => ({
        ...p,
        amount: parseFloat(p.amount),
      })),
    };
  },

  async create(data: Partial<StudentRow>, client = db): Promise<StudentRow> {
    const insertRes = await client.query(
      `INSERT INTO students (
        coaching_id, registration_no, student_name, father_name,
        batch_id, course_name, address_line1, city_state_pin,
        contact_no, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, true)`,
      [
        data.coaching_id,
        data.registration_no,
        data.student_name,
        data.father_name || '',
        data.batch_id || '',
        data.course_name || '',
        data.address_line1 || '',
        data.city_state_pin || '',
        data.contact_no || '',
      ]
    );
    const res = await client.query<StudentRow>(`SELECT * FROM students WHERE id = ?`, [insertRes.insertId]);
    return res.rows[0];
  },

  async update(id: number, coachingId: number, data: Partial<StudentRow>): Promise<StudentRow | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let idx = 1;

    const allowed: (keyof StudentRow)[] = [
      'student_name', 'father_name', 'registration_no', 'batch_id', 'course_name',
      'address_line1', 'city_state_pin', 'contact_no', 'is_active'
    ];

    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }

    if (fields.length === 0) {
      return (await this.findById(id, coachingId)) as any;
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id, coachingId);

    await db.query(
      `UPDATE students 
       SET ${fields.join(', ')} 
       WHERE id = ? AND coaching_id = ?
      `,
      values
    );
    const res = await db.query<StudentRow>(`SELECT * FROM students WHERE id = ? AND coaching_id = ?`, [id, coachingId]);
    return res.rows[0] || null;
  },

  async checkDuplicateRegNo(coachingId: number, registrationNo: string, excludeStudentId?: number): Promise<boolean> {
    let query = `SELECT id FROM students WHERE coaching_id = ? AND LOWER(registration_no) = LOWER(?)`;
    const params: any[] = [coachingId, registrationNo];
    if (excludeStudentId) {
      params.push(excludeStudentId);
      query += ` AND id != ?`;
    }
    const res = await db.query(query, params);
    return res.rows.length > 0;
  },
};
