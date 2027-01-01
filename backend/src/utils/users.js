// Only these fields leave the server, so password hashes are never sent.
function toUser(row) {
  return {
    id: row.id ?? row.user_id,
    name: row.name || row.full_name || row.username || 'No name',
    email: row.email,
    registeredAt: row.created_at,
    isActive: row.is_active !== false,
  };
}

function isValidStatus(value) {
  return typeof value === 'boolean';
}

module.exports = {
  toUser,
  isValidStatus,
};
