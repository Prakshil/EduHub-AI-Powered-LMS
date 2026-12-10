import User from '../Models/user.model.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import AuditLog from '../Models/auditLog.model.js';
import { recordAudit } from '../utils/audit.js';
import Enrollment from '../Models/Enrollment.model.js';

const buildUserQuery = ({ search = '', role = '', includeDeleted = false }) => {
  const query = {};
  if (!includeDeleted) query.isDeleted = { $ne: true };
  if (search) {
    query.$or = [
      { username: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
  }
  if (role) query.role = role;
  return query;
};

export const getAllUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', role = '', includeDeleted = 'false' } = req.query;
    const query = buildUserQuery({ search, role, includeDeleted: String(includeDeleted) === 'true' });
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [users, totalUsers] = await Promise.all([
      User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(query),
    ]);

    res.status(200).json(new ApiResponse(200, {
      users,
      pagination: {
        total: totalUsers,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(totalUsers / parseInt(limit))
      }
    }, 'Users fetched successfully'));
  } catch (error) { next(error); }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user || user.isDeleted) throw new ApiError(404, 'User not found');
    res.status(200).json(new ApiResponse(200, user, 'User fetched successfully'));
  } catch (error) { next(error); }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.isDeleted) throw new ApiError(404, 'User not found');
    if (user.role === 'admin' && user._id.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Cannot delete another admin');
    }

    const before = { id: user._id, email: user.email, role: user.role, isDeleted: user.isDeleted };
    user.isDeleted = true;
    user.deletedAt = new Date();
    user.email = user.email?.startsWith('deleted+') ? user.email : `deleted+${user._id}@deleted.local`;
    user.syncSource = 'admin-delete';
    await user.save();

    await recordAudit(req, {
      action: 'user.soft_delete',
      resourceType: 'User',
      resourceId: user._id,
      before,
      after: { id: user._id, isDeleted: true, deletedAt: user.deletedAt },
    });

    res.status(200).json(new ApiResponse(200, null, 'User deleted successfully'));
  } catch (error) { next(error); }
};

export const getDashboardStats = async (req, res, next) => {
  try {
    const baseUserMatch = { isDeleted: { $ne: true } };
    const totalStudents = await User.countDocuments({ ...baseUserMatch, role: 'user' });
    const totalAdmins = await User.countDocuments({ ...baseUserMatch, role: 'admin' });
    const totalTeachers = await User.countDocuments({ ...baseUserMatch, role: 'teacher' });

    const startOfMonth = new Date();
    startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
    const newStudentsThisMonth = await User.countDocuments({ ...baseUserMatch, role: 'user', createdAt: { $gte: startOfMonth } });

    const userGenderStats = await User.aggregate([{ $match: baseUserMatch }, { $group: { _id: '$gender', count: { $sum: 1 } } }]);
    const studentGenderStats = await User.aggregate([{ $match: { ...baseUserMatch, role: 'user' } }, { $group: { _id: '$gender', count: { $sum: 1 } } }]);

    const sixMonthsAgo = new Date(); sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const usersByMonth = await User.aggregate([
      { $match: { ...baseUserMatch, createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);
    const studentsByMonth = await User.aggregate([
      { $match: { ...baseUserMatch, role: 'user', createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const userAgeStats = await User.aggregate([
      { $match: { ...baseUserMatch, age: { $exists: true, $ne: null } } },
      { $bucket: { groupBy: '$age', boundaries: [18, 25, 35, 45, 55, 120], default: 'Unknown', output: { count: { $sum: 1 } } } }
    ]);
    const studentAgeStats = await User.aggregate([
      { $match: { ...baseUserMatch, role: 'user', age: { $exists: true, $ne: null } } },
      { $bucket: { groupBy: '$age', boundaries: [3, 10, 15, 18, 25, 120], default: 'Unknown', output: { count: { $sum: 1 } } } }
    ]);

    const recentUsers = await User.find(baseUserMatch).select('-password').sort({ createdAt: -1 }).limit(5);
    const recentStudents = await User.find({ ...baseUserMatch, role: 'user' }).select('-password').sort({ createdAt: -1 }).limit(5);

    res.status(200).json(new ApiResponse(200, {
      totalStudents, totalTeachers, totalAdmins, newStudentsThisMonth,
      userGenderStats, studentGenderStats, usersByMonth, studentsByMonth,
      userAgeStats, studentAgeStats, recentUsers, recentStudents
    }, 'Dashboard stats fetched successfully'));
  } catch (error) { next(error); }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const allowedRoles = ['user', 'teacher', 'admin'];
    if (!allowedRoles.includes(role)) throw new ApiError(400, 'Invalid role');

    const existing = await User.findById(req.params.id).select('-password');
    if (!existing || existing.isDeleted) throw new ApiError(404, 'User not found');

    if (req.user?._id?.toString() === req.params.id && role !== 'admin') {
      throw new ApiError(400, 'You cannot change your own admin role.');
    }

    const before = { id: existing._id, role: existing.role, email: existing.email };
    existing.role = role;
    await existing.save();

    await recordAudit(req, {
      action: 'user.role_update',
      resourceType: 'User',
      resourceId: existing._id,
      before,
      after: { id: existing._id, role: existing.role, email: existing.email },
    });

    res.status(200).json(new ApiResponse(200, existing, 'User role updated successfully'));
  } catch (error) { next(error); }
};

export const getAllStudents = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const query = { role: 'user', isDeleted: { $ne: true } };
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { 'studentProfile.program': { $regex: search, $options: 'i' } }
      ];
    }
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [students, totalStudents] = await Promise.all([
      User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(query),
    ]);
    res.status(200).json(new ApiResponse(200, {
      students,
      pagination: { total: totalStudents, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(totalStudents / parseInt(limit)) }
    }, 'Students fetched successfully'));
  } catch (error) { next(error); }
};

export const getStudentById = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'user', isDeleted: { $ne: true } }).select('-password');
    if (!student) throw new ApiError(404, 'Student not found');
    res.status(200).json(new ApiResponse(200, student, 'Student fetched successfully'));
  } catch (error) { next(error); }
};

export const deleteStudent = async (req, res, next) => {
  try {
    const student = await User.findOne({ _id: req.params.id, role: 'user' });
    if (!student || student.isDeleted) throw new ApiError(404, 'Student not found');
    const before = { id: student._id, role: student.role, email: student.email, isDeleted: student.isDeleted };
    student.isDeleted = true;
    student.deletedAt = new Date();
    student.email = student.email?.startsWith('deleted+') ? student.email : `deleted+${student._id}@deleted.local`;
    student.syncSource = 'admin-delete-student';
    await student.save();
    await recordAudit(req, {
      action: 'student.soft_delete',
      resourceType: 'User',
      resourceId: student._id,
      before,
      after: { id: student._id, isDeleted: true },
    });
    res.status(200).json(new ApiResponse(200, null, 'Student deleted successfully'));
  } catch (error) { next(error); }
};

export const createUser = async (req, res, next) => {
  try {
    const { username, email, role = 'user', department, semester, phone } = req.body || {};
    if (!username || !email) {
      return res.status(400).json({ success: false, statusCode: 400, message: 'username and email are required', data: null, errors: [] });
    }
    const existing = await User.findOne({ $or: [{ email: String(email).toLowerCase().trim() }, { username: String(username).trim() }] });
    if (existing) {
      return res.status(409).json({ success: false, statusCode: 409, message: 'User with same email/username already exists', data: null, errors: [] });
    }
    const user = await User.create({
      username: String(username).trim(),
      email: String(email).toLowerCase().trim(),
      role,
      department: department || undefined,
      phone: phone || undefined,
    });
    try { await AuditLog.create({ actor: req.user?._id, action: 'admin.user.create', targetType: 'User', targetId: user._id, metadata: { role } }); } catch {}
    return res.status(201).json(new ApiResponse(201, { user }, 'User pre-provisioned'));
  } catch (error) { next(error); }
};


export const getStudentUsers = async (req, res, next) => {
  try {
    req.query = { ...req.query, role: 'user' };
    return await getAllUsers(req, res, next);
  } catch (error) { next(error); }
};

export const getStudentProfileDetails = async (req, res, next) => {
  try {
    const { id } = req.params;
    const requester = req.user;

    const student = await User.findById(id).select('-password');
    if (!student || student.isDeleted) throw new ApiError(404, 'Student not found');
    if (student.role !== 'user') throw new ApiError(400, 'Requested user is not a student');

    if (requester.role === 'user' && requester._id.toString() !== id.toString()) {
      throw new ApiError(403, 'Access denied');
    }

    const enrollments = await Enrollment.find({ student: id })
      .populate({
        path: 'course',
        populate: [
          { path: 'subject', select: 'name code credits department' },
          { path: 'teacher', select: 'username email profileimage' },
          { path: 'semester', select: 'name year term isCurrent' },
        ],
      })
      .sort({ createdAt: -1 });

    res.status(200).json(new ApiResponse(200, { student, enrollments }, 'Student profile fetched successfully'));
  } catch (error) { next(error); }
};
