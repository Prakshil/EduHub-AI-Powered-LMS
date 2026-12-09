import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';

export const validateObjectIdParam = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return res.status(400).json(new ApiError(400, `Invalid ${paramName}`));
  }
  next();
};

export default validateObjectIdParam;