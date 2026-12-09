import Notification from '../Models/notification.model.js';
import ApiResponse from '../utils/ApiResponse.js';

export const getMyNotifications = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, unreadOnly = 'false' } = req.query;
    const query = { recipient: req.user._id };
    if (String(unreadOnly) === 'true') query.readAt = null;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Notification.countDocuments(query),
      Notification.countDocuments({ recipient: req.user._id, readAt: null }),
    ]);
    res.status(200).json(new ApiResponse(200, { notifications: items, unreadCount, pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) } }, 'Notifications fetched'));
  } catch (error) { next(error); }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const item = await Notification.findOneAndUpdate({ _id: id, recipient: req.user._id }, { $set: { readAt: new Date() } }, { new: true });
    if (!item) return res.status(404).json({ success: false, statusCode: 404, message: 'Notification not found', data: null, errors: [] });
    res.status(200).json(new ApiResponse(200, item, 'Notification marked as read'));
  } catch (error) { next(error); }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
    res.status(200).json(new ApiResponse(200, null, 'All notifications marked as read'));
  } catch (error) { next(error); }
};