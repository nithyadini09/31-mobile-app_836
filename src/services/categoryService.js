import { executeQuery, getFirstRow, executeNonQuery } from '../database/db';
import { validateRequired } from '../utils/validation';

export async function getAllCategories() {
  return executeQuery(
    'SELECT * FROM SafetyCategories ORDER BY is_default DESC, name ASC;'
  );
}

export async function getCategoryById(id) {
  return getFirstRow('SELECT * FROM SafetyCategories WHERE id = ?;', [id]);
}

export async function createCategory({ name, description = '', icon = 'shield-checkmark-outline', color = '#142B4A' }) {
  const err = validateRequired(name, 'Category name');
  if (err) throw new Error(err);

  const id = `cat_${Date.now()}`;
  const now = new Date().toISOString();

  await executeNonQuery(
    `INSERT INTO SafetyCategories (id, name, description, icon, color, is_default, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?);`,
    [id, name.trim(), description.trim(), icon, color, now, now]
  );

  return getCategoryById(id);
}

export async function updateCategory(id, updates) {
  const existing = await getCategoryById(id);
  if (!existing) throw new Error('Category not found.');

  const now = new Date().toISOString();
  await executeNonQuery(
    `UPDATE SafetyCategories
     SET name = ?, description = ?, icon = ?, color = ?, updated_at = ?
     WHERE id = ?;`,
    [
      (updates.name ?? existing.name).trim(),
      (updates.description ?? existing.description).trim(),
      updates.icon ?? existing.icon,
      updates.color ?? existing.color,
      now,
      id,
    ]
  );

  return getCategoryById(id);
}

export async function deleteCategory(id) {
  return executeNonQuery('DELETE FROM SafetyCategories WHERE id = ?;', [id]);
}
