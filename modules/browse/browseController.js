const db = require('../../db');

// Feature 3 + 4: list all opportunities, optionally filtered by keyword and category.
// Feature 3 + 4: list opportunities with search, category filter, and pagination.
exports.list = async (req, res, next) => {
  try {
    const { q, category } = req.search;

    // Show 9 opportunities per page.
    const limit = 9;

    // Get the requested page number.
    const requestedPage = parseInt(req.query.page, 10);
    const currentPage =
      Number.isInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    const offset = (currentPage - 1) * limit;

    const where = [];
    const params = [];

    if (q) {
      // Escape % and _ so the user's text is matched literally.
      const like = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
      where.push('(o.title LIKE ? OR o.description LIKE ? OR o.location LIKE ?)');
      params.push(like, like, like);
    }

    if (category) {
      where.push('o.category_id = ?');
      params.push(category);
    }

    const whereSQL = where.length ? 'WHERE ' + where.join(' AND ') : '';

    // Count matching opportunities.
    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total
       FROM opportunities o
       ${whereSQL}`,
      params
    );

    const total = countRows[0].total;

    // Get only 9 opportunities for the current page.
    const sql = `
      SELECT o.id, o.title, o.description, o.location, o.status,
             o.image_filename, o.created_at, c.name AS category_name
      FROM opportunities o
      JOIN categories c ON c.id = o.category_id
      ${whereSQL}
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT ? OFFSET ?`;

    const [opportunities] = await db.query(sql, [
      ...params,
      limit,
      offset
    ]);

    const [categories] = await db.query(
      'SELECT id, name FROM categories ORDER BY name'
    );


const hasMore = currentPage * limit < total;

// If this is a Load More request, return only the new cards.
if (req.query.partial === '1') {
  return res.render('partials/opportunityCards', {
    opportunities,
    hasMore
  });
}

      res.render('opportunities/list', {

      title: 'Browse Opportunities',
      opportunities,
      categories,
      search: { q, category },
      isFiltered: Boolean(q || category),
      currentPage,
      hasMore
    });
  } catch (err) {
    next(err);
  }
};

// Feature 3 (details) + 9 (404 for a missing record). req.id comes from validateId.
exports.detail = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT o.id, o.user_id, o.title, o.description, o.location, o.status,
              o.image_filename, o.created_at,
              c.name AS category_name, u.username AS posted_by
       FROM opportunities o
       JOIN categories c ON c.id = o.category_id
       JOIN users u ON u.id = o.user_id
       WHERE o.id = ?`,
      [req.id]
    );

    if (rows.length === 0) {
      return res.status(404).render('404', {
        title: 'Not found',
        message: 'That opportunity does not exist, or it was removed.'
      });
    }

    const opportunity = rows[0];
    res.render('opportunities/detail', { title: opportunity.title, opportunity });
  } catch (err) {
    next(err);
  }
};
