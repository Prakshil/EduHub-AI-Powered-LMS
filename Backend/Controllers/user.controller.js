import User from "../Models/user.model.js";
import Semester from "../Models/Semester.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import dns from 'dns';
import { uploadOnCloudinary } from "../utils/Cloudinary.js";
import fs from 'fs';

async function validateEmail() {
    // MX lookup removed: slow/unreliable and blocks signup. Format is validated elsewhere.
    return true;
}


const clampSemesterNumber = (value) => {
  if (!Number.isFinite(value)) return 1;
  return Math.min(Math.max(Math.round(value), 1), 12);
};

const extractSemesterNumber = (semesterDoc) => {
  if (!semesterDoc) return 1;
  if (semesterDoc.sequence) {
    return clampSemesterNumber(semesterDoc.sequence);
  }
  if (semesterDoc.name) {
    const numeric = parseInt(semesterDoc.name.replace(/[^0-9]/g, ''), 10);
    if (!Number.isNaN(numeric)) {
      return clampSemesterNumber(numeric);
    }
  }
  const termOrder = { Spring: 1, Summer: 2, Fall: 3, Winter: 4 };
  if (semesterDoc.term && termOrder[semesterDoc.term]) {
    return termOrder[semesterDoc.term];
  }
  return 1;
};

const parseSkillsInput = (raw) => {
  if (!raw) return [];

  const toArray = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (parsed !== value) {
          return toArray(parsed);
        }
      } catch {
        // ignore JSON parse errors and fall back to splitting
      }
      return value.split(',');
    }
    return [];
  };

  return toArray(raw)
    .map((item) => {
      if (!item) return '';
      return String(item)
        .replace(/\\+"/g, '"')
        .replace(/^"+|"+$/g, '')
        .trim();
    })
    .filter(Boolean);
};

const buildStudentProfile = async (semesterId) => {
  let semesterDoc = null;
  if (semesterId) {
    try {
      semesterDoc = await Semester.findById(semesterId);
    } catch (error) {
      console.warn('Invalid semester id supplied during signup:', error.message);
    }
  }

  return {
    currentSemester: clampSemesterNumber(extractSemesterNumber(semesterDoc)),
    semesterId: semesterDoc?._id,
    semesterName: semesterDoc?.name,
    admissionDate: new Date(),
  };
};

const signUp = async (req, res) => {
  try {
    const { username, email, password, phone, dob, age, gender, address, skills, profileimage, role, semester } = req.body;
    const normalizedGender = typeof gender === "string" ? gender.trim().toLowerCase() : gender;
    const emailregex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
    if (!emailregex.test(email)) {
        return res.status(400).json(new ApiError(400, "Please provide a valid email address"));
    }
    const isEmailValid = await validateEmail(email);
    if (!isEmailValid) {
        return res.status(400).json(new ApiError(400, "Invalid email domain"));
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    req.body.password = hashedPassword;
    
        // If a file is uploaded, push to Cloudinary and prefer that URL
        let profileImg = profileimage;
        if (req.file?.path) {
            try {
                const uploadRes = await uploadOnCloudinary(req.file.path);
                if (!uploadRes?.secure_url) {
                    try { fs.unlinkSync(req.file.path); } catch {}
                    return res.status(500).json(new ApiError(500, "Failed to upload image to Cloudinary"));
                }
                profileImg = uploadRes.secure_url;
            } finally {
                try { if (req.file?.path) fs.unlinkSync(req.file.path); } catch {}
            }
        }

        const userDoc = {
            username,
            email,
            password: req.body.password, // already hashed above
            phone: phone ? String(phone) : undefined,
            dob,
            age,
            gender: normalizedGender,
            address,
            skills: parseSkillsInput(skills),
        };
        
        // Public signup must not allow privilege escalation. Default role is student/user.
        userDoc.role = 'user';
        
        // If student (user role) prepare student profile
        userDoc.studentProfile = await buildStudentProfile(semester);
        
        if (profileImg) userDoc.profileimage = profileImg; // only set when provided, otherwise let mongoose default apply

        const user = new User(userDoc);
    const newUser = await user.save();
       
        if (!newUser) {
            return res.status(400).json(new ApiError(400, "User creation failed"));
        }
        
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
    res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' });
    const safeUser = newUser.toObject ? newUser.toObject() : newUser;
    delete safeUser.password;
    res.status(201).json(new ApiResponse(201, { user: safeUser, token }, "User created successfully"));
    } catch (error) {
        res.status(400).json(new ApiError(400, "Failed to create user", [error.message]));
    }
};



const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json(new ApiError(400, "Email and password are required"));
    }

    // Ensure password is selected even if schema has select:false
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(404).json(new ApiError(404, "User not found"));
    }

    // Optional basic length guard for plain password only
    if (password.length < 6) {
      return res.status(400).json(new ApiError(400, "Password too short"));
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json(new ApiError(401, "Invalid credentials"));
    }

    const newToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    });

    res.cookie("token", newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    const safeUser = user.toObject ? user.toObject() : user;
    delete safeUser.password;

        return res
            .status(200)
            .json(new ApiResponse(200, { user: safeUser, token: newToken }, "Login successful"));
  } catch (error) {
    return res.status(500).json(new ApiError(500, "Failed to login", [error.message]));
  }
};



const singleUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');
        if (!user) {
            return res.status(404).json(new ApiError(404, "User not found"));
        }
        const isSelf = req.user?._id?.toString() === req.params.id;
        const isAdmin = req.user?.role === 'admin';
        if (!isSelf && !isAdmin) {
            const safe = {
                _id: user._id,
                username: user.username,
                role: user.role,
                profileimage: user.profileimage,
                bio: user.bio,
                skills: user.skills,
                studentProfile: user.studentProfile ? { department: user.studentProfile.department, currentSemester: user.studentProfile.currentSemester, section: user.studentProfile.section } : undefined,
                teacherProfile: user.teacherProfile ? { department: user.teacherProfile.department, specialization: user.teacherProfile.specialization } : undefined,
                createdAt: user.createdAt,
            };
            return res.status(200).json(new ApiResponse(200, safe, "User retrieved successfully"));
        }
        res.status(200).json(new ApiResponse(200, user, "User retrieved successfully"));
    } catch (error) {
        res.status(500).json(new ApiError(500, "Failed to retrieve user", [error.message]));
    }
};



const updateUser = async (req, res) => {
    try {
                const isSelf = req.user?._id?.toString() === req.params.id;
                const isAdmin = req.user?.role === 'admin';
                if (!isSelf && !isAdmin) {
                    return res.status(403).json(new ApiError(403, "Forbidden: cannot update another user"));
                }
                // Prevent privilege escalation / sensitive field changes
                delete req.body.password;
                delete req.body.email; // email is managed by Clerk
                if (!isAdmin) {
                    delete req.body.role;
                    delete req.body.clerkId;
                }

                // If a new file is uploaded, send to Cloudinary and set profileimage in body
                if (req.file?.path) {
                    try {
                        const uploadRes = await uploadOnCloudinary(req.file.path);
                        if (!uploadRes?.secure_url) {
                            try { fs.unlinkSync(req.file.path); } catch {}
                            return res.status(500).json(new ApiError(500, "Failed to upload image to Cloudinary"));
                        }
                        req.body.profileimage = uploadRes.secure_url;
                    } finally {
                        try { if (req.file?.path) fs.unlinkSync(req.file.path); } catch {}
                    }
                }

                if (req.body.skills) {
                    req.body.skills = parseSkillsInput(req.body.skills);
                }

                if (req.body.studentProfile && typeof req.body.studentProfile === 'string') {
                    try {
                        req.body.studentProfile = JSON.parse(req.body.studentProfile);
                    } catch {
                        // ignore invalid JSON
                    }
                }

                if (req.body.studentProfile?.currentSemester) {
                    req.body.studentProfile.currentSemester = clampSemesterNumber(
                        parseInt(req.body.studentProfile.currentSemester, 10)
                    );
                }

                // Whitelist fields to prevent mass assignment
                const allowed = ['username', 'phone', 'dob', 'age', 'gender', 'address', 'skills', 'profileimage', 'bio', 'studentProfile', 'teacherProfile', 'name'];
                const updates = {};
                for (const key of allowed) {
                    if (req.body[key] !== undefined) updates[key] = req.body[key];
                }
                // Never allow clerkId/password/email/role through this endpoint (use admin role endpoint)
                delete updates.clerkId; delete updates.password; delete updates.email; delete updates.role;

                const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
        if (!user) {
            return res.status(404).json(new ApiError(404, "User not found"));
        }   
    res.status(200).json(new ApiResponse(200, user, "User updated successfully"));
    } catch (error) {
        res.status(400).json(new ApiError(400, "Failed to update user", [error.message]));
    }
};



const deleteUser = async (req, res) => {
    try {
        const isSelf = req.user?._id?.toString() === req.params.id;
        const isAdmin = req.user?.role === 'admin';
        if (!isSelf && !isAdmin) {
            return res.status(403).json(new ApiError(403, "Forbidden: cannot delete another user"));
        }
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json(new ApiError(404, "User not found"));
        }
    res.status(200).json(new ApiResponse(200, null, "User deleted successfully"));
    }

     catch (error) {
        res.status(500).json(new ApiError(500, "Failed to delete user", [error.message]));
    }
};

const getMe = async (req, res) => {
    try {
        if (!req.user) return res.status(401).json(new ApiError(401, "Unauthorized"));
        return res.status(200).json(new ApiResponse(200, req.user, "Current user"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, "Failed to fetch current user", [error.message]));
    }
};

const completeMyProfile = async (req, res) => {
    try {
        if (!req.user) return res.status(401).json(new ApiError(401, "Unauthorized"));
        const { username, phone, dob, age, gender, address, skills, bio, studentProfile, teacherProfile } = req.body || {};
        const normalizedGender = typeof gender === 'string' ? gender.trim().toLowerCase() : gender;
        const skillList = parseSkillsInput(skills);
        const missing = [];
        if (!String(username || req.user.username || '').trim()) missing.push('username');
        if (!phone && !req.user.phone) missing.push('phone');
        if (!dob && !req.user.dob) missing.push('date of birth');
        if (!normalizedGender && !req.user.gender) missing.push('gender');
        if (!String(address || req.user.address || '').trim()) missing.push('address');
        if (skillList.length === 0 && (!Array.isArray(req.user.skills) || req.user.skills.length === 0)) missing.push('skills');
        if (missing.length) return res.status(400).json(new ApiError(400, `Please complete required fields: ${missing.join(', ')}`, missing));

        let profileImg = req.user.profileimage;
        if (req.file?.path) {
            try {
                const uploadRes = await uploadOnCloudinary(req.file.path);
                if (uploadRes?.secure_url) profileImg = uploadRes.secure_url;
            } finally {
                try { if (req.file?.path) fs.unlinkSync(req.file.path); } catch {}
            }
        }

        const updates = {
            username: String(username || req.user.username).trim(),
            phone: phone ? String(phone) : req.user.phone,
            dob: dob || req.user.dob,
            age: age ?? req.user.age,
            gender: normalizedGender || req.user.gender,
            address: String(address || req.user.address || '').trim(),
            skills: skillList.length ? skillList : req.user.skills,
            profileimage: profileImg,
            profileCompleted: true,
            profileCompletedAt: new Date(),
        };
        if (bio !== undefined) updates.bio = bio;
        if (studentProfile && typeof studentProfile === 'object') updates.studentProfile = { ...(req.user.studentProfile?.toObject?.() || req.user.studentProfile || {}), ...studentProfile };
        if (teacherProfile && typeof teacherProfile === 'object') updates.teacherProfile = { ...(req.user.teacherProfile?.toObject?.() || req.user.teacherProfile || {}), ...teacherProfile };

        const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true }).select('-password');
        return res.status(200).json(new ApiResponse(200, user, "Profile completed successfully"));
    } catch (error) {
        return res.status(500).json(new ApiError(500, "Failed to complete profile", [error.message]));
    }
};

export { signUp, login, singleUser, updateUser, deleteUser, getMe, completeMyProfile };