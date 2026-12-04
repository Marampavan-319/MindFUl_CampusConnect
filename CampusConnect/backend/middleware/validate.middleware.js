'use strict';

const ApiError = require('../utils/ApiError');
const { isPositiveInt } = require('../utils/validators');

function requirePositiveIdParam(paramName = 'id') {
  return (req, res, next) => {
    const raw = req.params[paramName];
    if (!isPositiveInt(raw)) {
      return next(new ApiError(400, `Invalid ${paramName} parameter. Expected a positive integer.`));
    }
    req.params[paramName] = Number(raw);
    return next();
  };
}

module.exports = {
  requirePositiveIdParam,
};
