import express from 'express';
const router = express.Router();
import { signUp, login, singleUser, updateUser, deleteUser, getMe, completeMyProfile } from '../Controllers/user.controller.js';
import auth from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/multer.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { idParam } from '../validation/resources.schema.js';

// Auth (Clerk is primary auth). Legacy endpoints disabled.
const legacyAuthDisabled = (req, res) => res.status(410).json({ statusCode: 410, success: false, message: 'Legacy auth endpoint disabled. Use Clerk sign-in/sign-up.', data: null, errors: [], requestId: req.requestId || null });
router.post('/auth/register', legacyAuthDisabled);
router.post('/auth/login', legacyAuthDisabled);
router.post('/auth/request-otp', legacyAuthDisabled);
router.post('/auth/verify-otp', legacyAuthDisabled);
router.post('/auth/logout', legacyAuthDisabled);
router.get('/auth/me', auth, getMe);
router.put('/auth/complete-profile', auth, upload.single('profileimage'), completeMyProfile);

router.get('/user/:id', auth, validate({ params: idParam }), singleUser);
router.put('/update/user/:id', auth, validate({ params: idParam }), upload.single('profileimage'), updateUser);
router.delete('/delete/user/:id', auth, validate({ params: idParam }), deleteUser);

export default router;
