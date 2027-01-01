const userModel = require('../models/userModel');
const { isValidStatus, countUsers } = require('../utils/users');

async function listUsers(req, res) {
  try {
    const users = await userModel.findAll();
    res.json({ success: true, counts: countUsers(users), users });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: 'Could not load users' });
  }
}

module.exports = {
  listUsers,
};
