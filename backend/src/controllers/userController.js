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

async function updateStatus(req, res) {
  const isActive = req.body?.isActive;
  if (!isValidStatus(isActive)) {
    return res.status(400).json({ success: false, message: 'isActive must be true or false' });
  }
  try {
    const found = await userModel.setActive(req.params.id, isActive);
    if (!found) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ success: false, message: 'Could not update the user' });
  }
}

module.exports = {
  listUsers,
  updateStatus,
};
