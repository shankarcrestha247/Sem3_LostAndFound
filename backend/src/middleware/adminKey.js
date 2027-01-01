// Lets a request through only with the ADMIN_KEY from .env.
function adminKey(req, res, next) {
  const key = process.env.ADMIN_KEY;
  if (!key || req.get('x-admin-key') !== key) {
    return res.status(401).json({ success: false, message: 'Wrong admin key' });
  }
  next();
}

module.exports = adminKey;
