/**
 * Role-based authorization middleware.
 * Returns 403 if the authenticated user's role is not in the permitted list.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action',
      });
    }
    return next();
  };
}

module.exports = authorize;
