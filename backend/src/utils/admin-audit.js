const writeAdminAudit = (operation, result, reason) => {
  const entry = {
    timestamp: new Date().toISOString(),
    operation,
    result,
  };
  if (reason) entry.reason = reason;
  console.info(JSON.stringify(entry));
};

module.exports = { writeAdminAudit };
