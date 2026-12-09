import { db } from '../config/db';

export async function migrateMasterCourses() {
  const client = await db.getClient();
  try {
    console.log('🔄 Running Master Courses migration...');
    await client.query('BEGIN');

    // 1. Create coaching_courses junction table
    await client.query(`
      CREATE TABLE IF NOT EXISTS coaching_courses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        coaching_id INT NOT NULL,
        course_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_coaching_course_link UNIQUE (coaching_id, course_id),
        CONSTRAINT fk_coaching_course_coaching FOREIGN KEY (coaching_id) REFERENCES coachings(id) ON DELETE CASCADE,
        CONSTRAINT fk_coaching_course_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
      )
    `);

    // 2. Make coaching_id in courses nullable
    await client.query(`
      ALTER TABLE courses MODIFY coaching_id INT NULL
    `);

    // 3. Drop the old per-coaching course uniqueness constraint when present.
    const oldUnique = await client.query(
      `SELECT 1 FROM information_schema.statistics
       WHERE table_schema = DATABASE() AND table_name = 'courses' AND index_name = 'uq_coaching_course'`
    );
    if (oldUnique.rows.length > 0) {
      await client.query(`ALTER TABLE courses DROP INDEX uq_coaching_course`);
    }

    // 4. Populate coaching_courses from existing courses where coaching_id is not null
    await client.query(`
      INSERT IGNORE INTO coaching_courses (coaching_id, course_id)
      SELECT coaching_id, id FROM courses
      WHERE coaching_id IS NOT NULL
    `);

    // 5. Create supporting indexes only if the table predates this migration.
    const indexes = await client.query<{ index_name: string }>(
      `SELECT index_name FROM information_schema.statistics
       WHERE table_schema = DATABASE() AND table_name = 'coaching_courses'
         AND index_name IN ('idx_coaching_courses_coaching', 'idx_coaching_courses_course')`
    );
    const indexNames = new Set(indexes.rows.map((row) => row.index_name));
    if (!indexNames.has('idx_coaching_courses_coaching')) {
      await client.query(`CREATE INDEX idx_coaching_courses_coaching ON coaching_courses(coaching_id)`);
    }
    if (!indexNames.has('idx_coaching_courses_course')) {
      await client.query(`CREATE INDEX idx_coaching_courses_course ON coaching_courses(course_id)`);
    }

    await client.query('COMMIT');
    console.log('✅ Master Courses migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migrateMasterCourses()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
