import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { userAPI, enrollmentAPI, gradeAPI } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { normalizeSkills } from '@/utils/skillUtils';
import {
  ArrowLeft,
  GraduationCap,
  Mail,
  Phone,
  MapPin,
  User,
  Award,
  Pencil,
  Calendar,
  BookOpen,
  Briefcase,
  Hash,
} from 'lucide-react';

const UserProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [grades, setGrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { fetchProfile(); }, [id]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await userAPI.getUser(id);
      if (response.success) {
        setProfile(response.data);
        if (response.data.role === 'user') {
          if (user?._id === response.data._id) {
            const enrollRes = await enrollmentAPI.getMyEnrollments();
            if (enrollRes.success) setEnrollments(enrollRes.data || []);
            try {
              const gradesRes = await gradeAPI.getStudentGrades();
              if (gradesRes.success) setGrades(gradesRes.data || []);
            } catch { /* no grades */ }
          } else if (user?.role === 'teacher' || user?.role === 'admin') {
            const enrollRes = await enrollmentAPI.getStudentEnrollments(id);
            if (enrollRes.success) setEnrollments(enrollRes.data || []);
          } else {
            setEnrollments([]);
          }
        } else {
          setEnrollments([]);
        }
      } else {
        setError(response.message || 'Failed to load profile');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : 'U';
  const formatDate = (d) => {
    if (!d) return 'Not provided';
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return 'Not provided';
    return dt.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const roleLabel = (role) => {
    switch (role) {
      case 'admin': return 'Admin';
      case 'teacher': return 'Teacher';
      default: return 'Student';
    }
  };

  const skillList = useMemo(() => normalizeSkills(profile?.skills), [profile]);

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="h-10 w-10 rounded-full border-2 border-slate-200 border-t-slate-800 animate-spin" />
        </div>
      </Layout>
    );
  }

  if (error || !profile) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-12">
          <Card className="p-8 text-center border border-red-200 bg-red-50">
            <p className="text-red-700">{error || 'Profile not found.'}</p>
            <Button className="mt-4 bg-slate-900 hover:bg-slate-800 text-white" onClick={() => navigate(-1)}>Go Back</Button>
          </Card>
        </div>
      </Layout>
    );
  }

  const isStudent = profile.role === 'user';
  const isTeacher = profile.role === 'teacher';
  const isOwnProfile = user?._id === profile._id;
  const cgpaValue = profile.studentProfile?.cgpa;

  const infoItems = [
    { icon: Mail, label: 'Email', value: profile.email || 'Not provided' },
    { icon: Phone, label: 'Phone', value: profile.phone || 'Not provided' },
    { icon: User, label: 'Gender', value: profile.gender ? String(profile.gender).charAt(0).toUpperCase() + String(profile.gender).slice(1) : 'Not provided' },
    { icon: Calendar, label: 'Date of birth', value: formatDate(profile.dob) },
    { icon: MapPin, label: 'Address', value: profile.address || 'Not provided' },
  ];

  return (
    <Layout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Button variant="ghost" onClick={() => navigate(-1)} className="text-slate-600 hover:text-slate-900 hover:bg-slate-100">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          {isOwnProfile && (
            <Button onClick={() => navigate('/profile/edit')} className="bg-slate-900 hover:bg-slate-800 text-white">
              <Pencil className="h-4 w-4 mr-2" />
              Edit profile
            </Button>
          )}
        </div>

        <Card className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="h-24 bg-slate-900" />
          <div className="px-6 pb-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 -mt-10">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <Avatar className="h-24 w-24 border-4 border-white shadow-sm bg-white">
                  <AvatarImage src={profile.profileimage || profile.profileImage} alt={profile.username} />
                  <AvatarFallback className="bg-slate-800 text-white text-2xl">
                    {getInitials(profile.username)}
                  </AvatarFallback>
                </Avatar>
                <div className="pb-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-2xl font-bold text-slate-900">{profile.username}</h1>
                    <Badge variant="outline" className="bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-700">
                      {roleLabel(profile.role)}
                    </Badge>
                  </div>
                  <p className="text-slate-500 mt-1">{profile.email}</p>
                  {profile.bio && <p className="text-sm text-slate-600 mt-2 max-w-2xl">{profile.bio}</p>}
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Role</p>
                <p className="text-sm font-semibold text-slate-900 mt-1">{roleLabel(profile.role)}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Skills</p>
                <p className="text-sm font-semibold text-slate-900 mt-1">{skillList.length} listed</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{isStudent ? 'Enrollments' : isTeacher ? 'Department' : 'Status'}</p>
                <p className="text-sm font-semibold text-slate-900 mt-1">
                  {isStudent ? enrollments.length : isTeacher ? (profile.teacherProfile?.department || 'Not set') : 'Active'}
                </p>
              </div>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 border border-slate-200 bg-white rounded-xl">
            <h2 className="text-base font-semibold text-slate-900 mb-4">General information</h2>
            <div className="space-y-4">
              {infoItems.map((item) => (
                <div key={item.label} className="flex items-start gap-3">
                  <div className="mt-0.5 h-8 w-8 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <item.icon className="h-4 w-4 text-slate-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">{item.label}</p>
                    <p className="text-sm text-slate-800 break-words">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 border border-slate-200 bg-white rounded-xl">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              {isTeacher ? 'Teaching details' : isStudent ? 'Academic details' : 'Account details'}
            </h2>
            {isTeacher ? (
              <div className="space-y-4">
                {[
                  { icon: Briefcase, label: 'Department', value: profile.teacherProfile?.department || 'Not provided' },
                  { icon: User, label: 'Designation', value: profile.teacherProfile?.designation || 'Not provided' },
                  { icon: BookOpen, label: 'Specialization', value: (profile.teacherProfile?.specialization || []).join(', ') || 'Not provided' },
                  { icon: Calendar, label: 'Office hours', value: profile.teacherProfile?.officeHours || 'Not provided' },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="mt-0.5 h-8 w-8 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <item.icon className="h-4 w-4 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">{item.label}</p>
                      <p className="text-sm text-slate-800">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : isStudent ? (
              <div className="space-y-4">
                {[
                  { icon: BookOpen, label: 'Program', value: profile.studentProfile?.program || 'Not provided' },
                  { icon: GraduationCap, label: 'Current semester', value: profile.studentProfile?.currentSemester ? `Semester ${profile.studentProfile.currentSemester}` : 'Not provided' },
                  { icon: Award, label: 'CGPA', value: typeof cgpaValue === 'number' ? cgpaValue.toFixed(2) : (cgpaValue || 'Not provided') },
                  { icon: Hash, label: 'Total credits', value: profile.studentProfile?.totalCredits ?? 'Not provided' },
                ].map((item) => (
                  <div key={item.label} className="flex items-start gap-3">
                    <div className="mt-0.5 h-8 w-8 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <item.icon className="h-4 w-4 text-slate-600" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500">{item.label}</p>
                      <p className="text-sm text-slate-800">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 h-8 w-8 rounded-md bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <User className="h-4 w-4 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Account type</p>
                    <p className="text-sm text-slate-800">Administrator</p>
                  </div>
                </div>
                <p className="text-sm text-slate-500">Administrative account details are managed by the platform.</p>
              </div>
            )}
          </Card>
        </div>

        <Card className="p-6 border border-slate-200 bg-white rounded-xl">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Skills</h2>
              <p className="text-sm text-slate-500">Skills and interests added to this profile.</p>
            </div>
            <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">{skillList.length}</span>
          </div>
          {skillList.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {skillList.map((skill, idx) => (
                <Badge key={idx} variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-700 px-3 py-1">
                  {skill}
                </Badge>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
              <p className="text-sm text-slate-600">No skills added yet.</p>
              {isOwnProfile && (
                <Button variant="outline" onClick={() => navigate('/profile/edit')} className="mt-3 border-slate-200 text-slate-700 hover:bg-slate-100">
                  Add skills
                </Button>
              )}
            </div>
          )}
        </Card>

        {isStudent && (
          <Card className="p-6 border border-slate-200 bg-white rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Course enrollments</h2>
                <p className="text-sm text-slate-500">Courses this student is enrolled in.</p>
              </div>
              <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-700">
                {enrollments.length} {enrollments.length === 1 ? 'course' : 'courses'}
              </Badge>
            </div>
            {enrollments.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
                <p className="text-sm text-slate-600">No enrollments found for this student.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {enrollments.map((enrollment) => (
                  <motion.div
                    key={enrollment._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 border border-slate-200 rounded-lg bg-white flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                  >
                    <div>
                      <p className="text-slate-900 font-medium">{enrollment.course?.subject?.name || 'Course'}</p>
                      <p className="text-sm text-slate-500">
                        {enrollment.course?.subject?.code || '—'} {enrollment.semester?.name ? `· ${enrollment.semester.name}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <GraduationCap className="h-4 w-4 text-slate-400" />
                        {enrollment.course?.teacher?.username || 'Instructor TBA'}
                      </span>
                      <Badge variant="outline" className="capitalize bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-700">
                        {enrollment.status || 'enrolled'}
                      </Badge>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        )}

        {isStudent && grades.length > 0 && (
          <Card className="p-6 border border-slate-200 bg-white rounded-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Academic grades</h2>
                <p className="text-sm text-slate-500">Grades submitted by instructors.</p>
              </div>
              <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-700">
                {grades.length} graded {grades.length === 1 ? 'course' : 'courses'}
              </Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-slate-600 font-medium">Course</th>
                    <th className="text-center py-3 px-4 text-slate-600 font-medium">Grade</th>
                    <th className="text-center py-3 px-4 text-slate-600 font-medium">Percentage</th>
                    <th className="text-left py-3 px-4 text-slate-600 font-medium">Instructor</th>
                  </tr>
                </thead>
                <tbody>
                  {grades.map((grade) => (
                    <tr key={grade._id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="py-4 px-4">
                        <p className="text-slate-900 font-medium">{grade.course?.subject?.name}</p>
                        <p className="text-xs text-slate-500">{grade.course?.subject?.code}</p>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-700">
                          {grade.letterGrade}
                        </Badge>
                      </td>
                      <td className="py-4 px-4 text-center font-semibold text-slate-800">{grade.totalPercentage}%</td>
                      <td className="py-4 px-4 text-slate-600">{grade.course?.teacher?.username || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {isStudent && grades.length === 0 && enrollments.length > 0 && (
          <Card className="p-5 border border-slate-200 bg-slate-50 rounded-xl">
            <div className="flex items-center gap-3">
              <Award className="h-5 w-5 text-slate-500" />
              <p className="text-sm text-slate-700">No grades available yet. Grades will appear here once instructors submit them.</p>
            </div>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default UserProfile;
