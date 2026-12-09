import express from 'express';
const router = express.Router();
import {signUp, login, singleUser, updateUser, deleteUser, getMe} from '../Controllers/user.controller.js';
import auth from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/multer.middleware.js';
import { requestOtp, validateOtp, logout } from '../Controllers/auth.controller.js';
import { validateObjectIdParam } from '../middlewares/validateObjectId.js';


// Auth (Clerk is primary auth). Legacy endpoints disabled.
const legacyAuthDisabled = (_req, res) => res.status(410).json({ statusCode: 410, success: false, message: 'Legacy auth endpoint disabled. Use Clerk sign-in/sign-up.', data: null, errors: [] });
router.post('/auth/register', legacyAuthDisabled);
router.post('/auth/login', legacyAuthDisabled);
router.post('/auth/request-otp', legacyAuthDisabled);
router.post('/auth/verify-otp', legacyAuthDisabled);
router.post('/auth/logout', legacyAuthDisabled);
router.get('/auth/me', auth, getMe);


router.get('/user/:id', auth, validateObjectIdParam('id'), singleUser);
router.put('/update/user/:id', auth, validateObjectIdParam('id'), upload.single('profileimage'), updateUser);
router.delete('/delete/user/:id', auth, validateObjectIdParam('id'), deleteUser);

export default router;