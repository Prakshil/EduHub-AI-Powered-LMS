import React, { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import EmptyState from '@/components/ui-states/EmptyState';
import ErrorState from '@/components/ui-states/ErrorState';
import { WidgetSkeleton } from '@/components/ui-states/WidgetSkeleton';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { adminAPI, courseAPI, semesterAPI, subjectAPI, enrollmentAPI, userAPI, gradeAPI } from '@/services/api';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { normalizeSkills } from '@/utils/skillUtils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  TrendingUp,
  Shield,
  Trash2,
  Eye,
  Search,
  GraduationCap,
  BookOpen,
  Plus,
  X,
  Calendar,
  Clock,
  Award,
  MinusCircle,
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [bulkWorking, setBulkWorking] = useState(false);

  const downloadCsv = (filename, rows) => {
    if (!rows?.length) { toast.error('No data to export'); return; }
    const headers = Object.keys(rows[0]);
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = [headers.join(','), ...rows.map(r => headers.map(h => esc(r[h])).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  };
  const exportStudentsCsv = () => downloadCsv('students.csv', students.map(s => ({ name: s.username || s.name || '', email: s.email || '', role: s.role || '', department: s.department?.name || s.department || '', semester: s.semester?.name || s.semester || '' })));
  const exportCoursesCsv = () => downloadCsv('courses.csv', courses.map(c => ({ code: c.subject?.code || c.code || '', name: c.subject?.name || c.name || '', section: c.section || '', department: c.department?.name || c.department || '', teacher: c.teacher?.username || c.teacher?.email || '', enrolled: c.enrolledCount ?? '', capacity: c.maxCapacity ?? '' })));
  const parseCsvLine = (line) => {
    const out = []; let cur = ''; let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map(v => v.trim());
  };
  const parseCsvFile = async (file) => {
    const text = (await file.text()).replace(/^\uFEFF/, '');
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) throw new Error('CSV must have a header and at least one row');
    const headers = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase());
    return lines.slice(1).map(line => {
      const cols = parseCsvLine(line);
      const obj = {};
      headers.forEach((h, i) => { obj[h] = (cols[i] || '').trim(); });
      return obj;
    });
  };

  const downloadSampleCsv = (filename, headers, exampleRow) => {
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = [headers.join(','), headers.map(h => esc(exampleRow[h] ?? '')).join(',')].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
  };

  const downloadStudentsSampleCsv = () => downloadSampleCsv('students-sample.csv',
    ['name','email','password','department','semester'],
    { name: 'Jane Student', email: 'jane.student@example.com', password: 'Temp@12345', department: 'Computer Science', semester: 'Semester 1' }
  );
  const downloadTeachersSampleCsv = () => downloadSampleCsv('teachers-sample.csv',
    ['name','email','password','department','designation','specialization'],
    { name: 'John Teacher', email: 'john.teacher@example.com', password: 'Temp@12345', department: 'Computer Science', designation: 'Assistant Professor', specialization: 'AI, Data Science' }
  );
  const downloadCoursesSampleCsv = () => downloadSampleCsv('courses-sample.csv',
    ['subjectCode','teacherEmail','semester','section','maxCapacity','department'],
    { subjectCode: 'CS101', teacherEmail: 'john.teacher@example.com', semester: 'Semester 1', section: 'A', maxCapacity: '60', department: 'Computer Science' }
  );

  const handleImportStudentsCsv = async (file) => {
    try {
      const rows = await parseCsvFile(file);
      let ok=0, fail=0;
      for (const row of rows) {
        try {
          const payload = { username: row.name || row.username, email: row.email, password: row.password || 'Temp@12345', role: 'user', department: row.department || undefined, semester: row.semester || undefined };
          if (!payload.email || !payload.username) { fail++; continue; }
          await adminAPI.createUser(payload);
          ok++;
        } catch { fail++; }
      }
      toast.success(`Student import finished: ${ok} created, ${fail} failed`);
      fetchDashboardData();
    } catch (e) { toast.error(e?.message || e?.response?.data?.message || 'Failed to import CSV'); }
  };

  const handleImportTeachersCsv = async (file) => {
    try {
      const rows = await parseCsvFile(file);
      let ok=0, fail=0;
      for (const row of rows) {
        try {
          const username = row.name || row.username;
          const email = row.email;
          if (!username || !email) { fail++; continue; }
          const payload = { username, email, password: row.password || 'Temp@12345', role: 'teacher' };
          const res = await adminAPI.createUser(payload);
          const created = res?.data?.user || res?.data;
          const dept = row.department || '';
          const designation = row.designation || '';
          const specialization = row.specialization ? row.specialization.split('|').map(s=>s.trim()).filter(Boolean) : [];
          if (created?._id && (dept || designation || specialization.length)) {
            await userAPI.updateUser(created._id, { teacherProfile: JSON.stringify({ department: dept, designation, specialization }) });
          }
          ok++;
        } catch { fail++; }
      }
      toast.success(`Teacher import finished: ${ok} created, ${fail} failed`);
      fetchDashboardData();
    } catch (e) { toast.error(e?.message || e?.response?.data?.message || 'Failed to import CSV'); }
  };

  const handleImportCoursesCsv = async (file) => {
    try {
      const rows = await parseCsvFile(file);
      let ok=0, fail=0;
      for (const row of rows) {
        try {
          const subjectCode = (row.subjectcode || row.code || '').toLowerCase();
          const teacherEmail = (row.teacheremail || row.teacher || '').toLowerCase();
          const semesterName = (row.semester || '').toLowerCase();
          const deptName = (row.department || '').toLowerCase();
          const subject = subjects.find(s => (s.code || '').toLowerCase() === subjectCode || (s.name || '').toLowerCase() === subjectCode);
          const teacher = teachers.find(t => (t.email || '').toLowerCase() === teacherEmail || (t.username || '').toLowerCase() === teacherEmail);
          const semester = semesters.find(sm => (sm.name || '').toLowerCase() === semesterName);
          const department = departments.find(d => (d.name || '').toLowerCase() === deptName || (d.code || '').toLowerCase() === deptName);
          if (!subject || !teacher || !semester || !department) { fail++; continue; }
          await courseAPI.createCourse({
            subject: subject._id,
            teacher: teacher._id,
            semester: semester._id,
            department: department._id,
            section: row.section || 'A',
            maxCapacity: Number(row.maxcapacity || row.capacity || 60),
          });
          ok++;
        } catch { fail++; }
      }
      toast.success(`Course import finished: ${ok} created, ${fail} failed`);
      fetchDashboardData();
    } catch (e) { toast.error(e?.message || e?.response?.data?.message || 'Failed to import CSV'); }
  };
  const toggleStudentSelection = (id) => setSelectedStudentIds(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id]);
  const handleBulkDeleteStudents = async () => {
    if (selectedStudentIds.length === 0) return toast.error('Select students first');
    if (!confirm(`Delete ${selectedStudentIds.length} selected user(s)?`)) return;
    setBulkWorking(true);
    let ok=0, fail=0;
    for (const id of selectedStudentIds) { try { await adminAPI.deleteUser(id); ok++; } catch { fail++; } }
    setSelectedStudentIds([]);
    setBulkWorking(false);
    toast.success(`Bulk delete: ${ok} deleted, ${fail} failed`);
    fetchDashboardData();
  };
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('students');
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showStudentDetails, setShowStudentDetails] = useState(false);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const defaultCourseForm = {
    codeName: '', // e.g. "CS101 - Computer Science"
    credits: '',
    department: '',
    semester: '',
    teacher: '',
    section: 'A',
    maxCapacity: 50,
    schedule: {
      days: [],
      startTime: '09:00',
      endTime: '10:30',
    },
    room: '',
    description: '',
  };
  const [courseForm, setCourseForm] = useState(defaultCourseForm);
  const [teachers, setTeachers] = useState([]);
  const [teachersSearch, setTeachersSearch] = useState('');
  const [directoryStudents, setDirectoryStudents] = useState([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [courseToAssign, setCourseToAssign] = useState(null);
  const [courseEnrollees, setCourseEnrollees] = useState([]);
  const [assignSearch, setAssignSearch] = useState('');
  const [assignLoadingId, setAssignLoadingId] = useState('');
  const emptyAdminAnalytics = {
    totalGrades: 0,
    averagePercentage: 0,
    distribution: {},
    courseBreakdown: [],
    topStudents: [],
    recentGrades: [],
    teacherLeaderboard: [],
  };
  const [gradesAnalytics, setGradesAnalytics] = useState(emptyAdminAnalytics);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [gradeView, setGradeView] = useState('students');
  const [selectedCourseBreakdown, setSelectedCourseBreakdown] = useState('all');
  const [hasGradesData, setHasGradesData] = useState(false);
  const [teacherForCourse, setTeacherForCourse] = useState(null);
  const [showTeacherCourseModal, setShowTeacherCourseModal] = useState(false);
  const [selectedTeacherCourseId, setSelectedTeacherCourseId] = useState('');
  const [assigningTeacherCourse, setAssigningTeacherCourse] = useState(false);
  const [revokingCourseId, setRevokingCourseId] = useState('');
  const [showEditTeacherModal, setShowEditTeacherModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editDept, setEditDept] = useState('');
  const [selectedCourseSemester, setSelectedCourseSemester] = useState('all');
  const totalPages = pagination.totalPages || pagination.pages || 1;

  useEffect(() => {
    if (user && user.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchDashboardData();
  }, [user, navigate, pagination.page, searchTerm, activeTab]);

  useEffect(() => {
    if (activeTab === 'grades') {
      loadAdminsGradeAnalytics();
    }
  }, [activeTab]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, semestersRes, subjectsRes, coursesRes] = await Promise.all([
        adminAPI.getStats(),
        semesterAPI.getAll(),
        subjectAPI.getAll(),
        courseAPI.getAll(),
      ]);

      if (statsRes.success) setStats(statsRes.data);
      if (semestersRes.success) setSemesters(semestersRes.data);
      if (subjectsRes.success) setSubjects(subjectsRes.data?.subjects || subjectsRes.data);
      if (coursesRes.success) setCourses(coursesRes.data?.courses || coursesRes.data || []);

      const teachersRes = await adminAPI.getAllUsers({ role: 'teacher', limit: 200 });
      if (teachersRes.success) setTeachers(teachersRes.data.users || []);

      const studentsRes = await adminAPI.getAllUsers({
        role: 'user',
        page: pagination.page,
        limit: pagination.limit,
        search: searchTerm,
      });
      if (studentsRes.success) {
        setStudents(studentsRes.data.users || []);
        setPagination((prev) => ({ ...prev, ...studentsRes.data.pagination }));
      }

      const directoryRes = await adminAPI.getAllUsers({ role: 'user', limit: 500 });
      if (directoryRes.success) {
        setDirectoryStudents(directoryRes.data.users || []);
      }
      await loadAdminsGradeAnalytics();
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadAdminsGradeAnalytics = async () => {
    try {
      setGradesLoading(true);
      const res = await gradeAPI.getAdminOverview();
      if (res.success) {
        setGradesAnalytics(res.data);
        setHasGradesData(Boolean(
          res.data?.totalGrades ||
          (res.data?.courseBreakdown?.length ?? 0) ||
          (res.data?.topStudents?.length ?? 0) ||
          (res.data?.recentGrades?.length ?? 0)
        ));
        setSelectedCourseBreakdown('all');
      } else {
        setGradesAnalytics(emptyAdminAnalytics);
        setHasGradesData(false);
      }
    } catch (error) {
      console.error('Error loading grades analytics:', error);
      setGradesAnalytics(emptyAdminAnalytics);
      setHasGradesData(false);
    } finally {
      setGradesLoading(false);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      const response = await adminAPI.deleteUser(studentId);
      if (response.success) {
        fetchDashboardData();
        setShowStudentDetails(false);
      }
    } catch (error) {
      console.error('Error deleting student:', error);
      toast.error('Failed to delete student');
    }
  };

  const handleViewStudent = async (studentId) => {
    try {
      const response = await userAPI.getUser(studentId);
      if (response.success) {
        setSelectedStudent(response.data);
        setShowStudentDetails(true);
      }
    } catch (error) {
      console.error('Error fetching student details:', error);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      // Send codeName, credits, department, and other fields to backend
      const response = await courseAPI.create({
        ...courseForm,
        // The backend expects codeName in the format "CODE - Name"
      });
      if (response.success) {
        setShowCourseForm(false);
        setCourseForm(defaultCourseForm);
        fetchDashboardData();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create course');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course?')) return;
    try {
      await courseAPI.delete(courseId);
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to delete course');
    }
  };

  const toggleDay = (day) => {
    const days = courseForm.schedule.days.includes(day)
      ? courseForm.schedule.days.filter(d => d !== day)
      : [...courseForm.schedule.days, day];
    setCourseForm(prev => ({
      ...prev,
      schedule: { ...prev.schedule, days }
    }));
  };

  const refreshCourseStudents = async (courseId) => {
    try {
      const res = await enrollmentAPI.getCourseEnrollments(courseId);
      if (res.success) {
        setCourseEnrollees(Array.isArray(res.data) ? res.data : []);
      } else {
        setCourseEnrollees([]);
      }
    } catch (error) {
      console.error('Error loading course students:', error);
      setCourseEnrollees([]);
    }
  };

  const openAssignModal = async (course) => {
    setCourseToAssign(course);
    setShowAssignModal(true);
    setAssignSearch('');
    await refreshCourseStudents(course._id);
  };

  const handleAssignStudentToCourse = async (studentId) => {
    if (!courseToAssign) return;
    setAssignLoadingId(studentId);
    try {
      const res = await enrollmentAPI.adminEnroll(studentId, courseToAssign._id);
      if (res.success) {
        await refreshCourseStudents(courseToAssign._id);
        fetchDashboardData();
      } else {
        toast.error(res.message || 'Failed to assign student');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign student');
    } finally {
      setAssignLoadingId('');
    }
  };

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'A';
  };

  const getStudentName = (student) => {
    if (!student) return 'Student';
    if (student.username) return student.username;
    if (student.firstname || student.lastname) {
      return `${student.firstname || ''} ${student.lastname || ''}`.trim();
    }
    return 'Student';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getTeacherCourses = (teacherId) => {
    return courses.filter((course) => course.teacher?._id === teacherId || course.teacher === teacherId);
  };

  const handleOpenCreateCourse = (teacherId = '') => {
    setCourseForm({
      ...defaultCourseForm,
      teacher: teacherId,
    });
    setShowCourseForm(true);
  };

  const [unassignedCourses, setUnassignedCourses] = useState([]);
  useEffect(() => {
    const fetchUnassigned = async () => {
      if (showTeacherCourseModal) {
        try {
          const res = await courseAPI.getUnassigned();
          setUnassignedCourses(res.courses || res.data || []);
        } catch (e) {
          setUnassignedCourses([]);
        }
      }
    };
    fetchUnassigned();
  }, [showTeacherCourseModal]);

  const openTeacherCourseModal = (teacher) => {
    setTeacherForCourse(teacher);
    setSelectedTeacherCourseId('');
    setShowTeacherCourseModal(true);
  };

  const openEditTeacherModal = (teacher) => {
    setEditingTeacher(teacher);
    setEditDept(teacher?.teacherProfile?.department || '');
    setShowEditTeacherModal(true);
  };

  const handleChangeRole = async (targetUser, nextRoleDefault) => {
    const nextRole = window.prompt('Set role (user, teacher, admin):', nextRoleDefault || targetUser?.role || 'user');
    if (!nextRole) return;
    const role = nextRole.trim().toLowerCase();
    if (!['user', 'teacher', 'admin'].includes(role)) {
      toast.error('Invalid role. Use: user, teacher, or admin');
      return;
    }
    try {
      await adminAPI.updateUserRole(targetUser._id, role);
      toast.success(`Role updated to ${role}`);
      await fetchData();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update role');
    }
  };

  const saveTeacherDept = async () => {
    if (!editingTeacher) return;
    try {
      const payload = { teacherProfile: JSON.stringify({ ...(editingTeacher.teacherProfile || {}), department: editDept }) };
      const res = await userAPI.updateUser(editingTeacher._id, payload);
      if (res.success) {
        toast.success('Department updated');
        setTeachers(prev => prev.map(t => t._id === editingTeacher._id ? res.data : t));
        setShowEditTeacherModal(false);
        setEditingTeacher(null);
      } else {
        toast.error(res.message || 'Failed to update teacher');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update teacher');
    }
  };

  const handleAssignCourseToTeacher = async () => {
    if (!teacherForCourse || !selectedTeacherCourseId) return;
    try {
      setAssigningTeacherCourse(true);
      await courseAPI.assignTeacher(selectedTeacherCourseId, teacherForCourse._id);
      setShowTeacherCourseModal(false);
      setTeacherForCourse(null);
      setSelectedTeacherCourseId('');
      fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to assign course to teacher');
    } finally {
      setAssigningTeacherCourse(false);
    }
  };

  const handleRevokeTeacherCourse = async (courseId) => {
    try {
      setRevokingCourseId(courseId);
      await courseAPI.removeTeacher(courseId);
      fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to revoke teacher from course');
    } finally {
      setRevokingCourseId('');
    }
  };

  const filteredCourseBreakdown = useMemo(() => {
    if (!gradesAnalytics?.courseBreakdown?.length) return [];
    if (selectedCourseBreakdown === 'all') return gradesAnalytics.courseBreakdown;
    return gradesAnalytics.courseBreakdown.filter(
      (course) => course.courseId === selectedCourseBreakdown
    );
  }, [gradesAnalytics, selectedCourseBreakdown]);

  if (loading && !stats) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-2 border-slate-200 border-t-slate-800"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <p className="text-sm font-medium text-slate-500 mb-1">Administration</p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">Admin Dashboard</h1>
            <p className="text-sm text-slate-600 mt-2">Manage users, courses, roles, and academic operations.</p>
          </div>
          {activeTab === 'courses' && (
            <Button
              onClick={() => handleOpenCreateCourse()}
              className="bg-slate-900 hover:bg-slate-800 text-white self-start sm:self-auto"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create course
            </Button>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Students', value: stats?.totalStudents || 0, icon: GraduationCap, iconWrap: 'bg-blue-50 text-blue-700', note: 'Registered student accounts' },
            { label: 'Total Teachers', value: teachers.length, icon: Users, iconWrap: 'bg-emerald-50 text-emerald-700', note: 'Active teaching staff' },
            { label: 'Active Courses', value: courses.length, icon: BookOpen, iconWrap: 'bg-amber-50 text-amber-700', note: 'Courses in catalog' },
            { label: 'New This Month', value: stats?.newStudentsThisMonth || 0, icon: TrendingUp, iconWrap: 'bg-slate-100 text-slate-700', note: 'New student registrations' },
          ].map((item) => (
            <Card key={item.label} className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-500">{item.label}</p>
                  <p className="mt-2 text-3xl font-semibold text-slate-900">{item.value}</p>
                  <p className="mt-2 text-xs text-slate-500">{item.note}</p>
                </div>
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${item.iconWrap}`}>
                  <item.icon className="h-5 w-5" />
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Main Content */}
        <Card className="bg-white border border-slate-200 shadow-sm rounded-xl overflow-hidden">
          <div className="border-b border-slate-200 px-6 pt-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Management workspace</h2>
                <p className="text-sm text-slate-500 mt-1">Review records, manage roles, and handle course operations.</p>
              </div>
            </div>
            <div className="flex gap-6 mt-5 overflow-x-auto">
              {[
                { key: 'students', label: 'Students', count: stats?.totalStudents || 0, icon: GraduationCap },
                { key: 'courses', label: 'Courses', count: courses.length, icon: BookOpen },
                { key: 'teachers', label: 'Teachers', count: teachers.length, icon: Users },
                { key: 'grades', label: 'Grades', count: null, icon: Award },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => { setActiveTab(tab.key); if (tab.key === 'students') setPagination({ page: 1, limit: 10 }); }}
                  className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.key
                      ? 'text-slate-900 border-slate-900'
                      : 'text-slate-500 border-transparent hover:text-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <tab.icon className="h-4 w-4" />
                    {tab.label}{tab.count !== null ? ` (${tab.count})` : ''}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-6">

          {activeTab === 'students' && (
            <>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between mb-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Student directory</h3>
                  <p className="text-sm text-slate-500 mt-1">Search student accounts, review profiles, and manage roles.</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" className="border-slate-300 text-slate-700" onClick={downloadStudentsSampleCsv}>Download sample CSV</Button>
                    <Button type="button" variant="outline" size="sm" className="border-slate-300 text-slate-700" onClick={exportStudentsCsv}>Export Students CSV</Button>
                    <label className="inline-flex items-center">
                      <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f=e.target.files?.[0]; if(f) handleImportStudentsCsv(f); e.target.value=''; }} />
                      <span className="inline-flex items-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Import CSV</span>
                    </label>
                    <Button type="button" variant="outline" size="sm" className="border-red-200 text-red-700 hover:bg-red-50" disabled={bulkWorking || selectedStudentIds.length===0} onClick={handleBulkDeleteStudents}>
                      {bulkWorking ? 'Working...' : `Bulk delete (${selectedStudentIds.length})`}
                    </Button>
                  </div>
                </div>
                <div className="relative w-full lg:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="hidden md:grid grid-cols-[minmax(0,1.8fr)_minmax(0,1.2fr)_auto] gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <div>Student</div>
                  <div>Skills</div>
                  <div className="text-right">Actions</div>
                </div>
                <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-200 bg-white">
                  {dashboardError ? (
                    <div className="p-4">
                      <ErrorState title="Students could not be loaded" message={dashboardError} onRetry={fetchDashboardData} />
                    </div>
                  ) : students.length === 0 ? (
                    <div className="p-4">
                      <EmptyState title="No students found" description="Try adjusting your search or add a new student." />
                    </div>
                  ) : (
                    students.map((studentData) => {
                      const skills = normalizeSkills(studentData.skills);
                      return (
                        <div
                          key={studentData._id}
                          className="grid grid-cols-1 md:grid-cols-[minmax(0,1.8fr)_minmax(0,1.2fr)_auto] gap-4 px-4 py-4 items-start md:items-center hover:bg-slate-50/70 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input type="checkbox" aria-label={`Select ${getStudentName(studentData)}`} checked={selectedStudentIds.includes(studentData._id)} onChange={() => toggleStudentSelection(studentData._id)} className="h-4 w-4 rounded border-slate-300 text-slate-900" />
                            <Avatar className="h-10 w-10 border border-slate-200 shrink-0">
                              <AvatarImage src={studentData.profileimage || studentData.profileImage} alt={getStudentName(studentData)} />
                              <AvatarFallback className="bg-slate-800 text-white text-xs">
                                {getInitials(getStudentName(studentData))}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">{getStudentName(studentData)}</p>
                              <p className="text-sm text-slate-500 truncate">{studentData.email}</p>
                              <p className="text-xs text-slate-400 mt-1 capitalize">Role: {studentData.role || 'user'}</p>
                            </div>
                          </div>

                          <div className="min-w-0">
                            {skills.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {skills.slice(0, 3).map((skill, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs font-normal text-slate-600 border-slate-200 bg-white">
                                    {skill}
                                  </Badge>
                                ))}
                                {skills.length > 3 && (
                                  <span className="text-xs text-slate-400 self-center">+{skills.length - 3} more</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-slate-400">No skills listed</span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 justify-start md:justify-end shrink-0">
                            <Button
                              onClick={() => handleViewStudent(studentData._id)}
                              size="sm"
                              variant="outline"
                              className="border-slate-300 text-slate-700 hover:bg-slate-100"
                            >
                              <Eye className="h-4 w-4 mr-1.5" />
                              Details
                            </Button>
                            <Button
                              onClick={() => navigate(`/users/${studentData._id}`)}
                              size="sm"
                              variant="outline"
                              className="border-slate-300 text-slate-700 hover:bg-slate-100"
                            >
                              Profile
                            </Button>
                            {user?.role === 'admin' && (
                              <Button
                                onClick={() => handleChangeRole(studentData, studentData.role || 'user')}
                                size="sm"
                                variant="outline"
                                className="border-slate-300 text-slate-700 hover:bg-slate-100"
                              >
                                Change role
                              </Button>
                            )}
                            <Button
                              onClick={() => handleDeleteStudent(studentData._id)}
                              size="sm"
                              variant="outline"
                              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPagination((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
                    disabled={pagination.page === 1}
                    className="border-slate-300 text-slate-700 hover:bg-slate-100"
                  >
                    Previous
                  </Button>
                  <span className="px-4 py-2 text-slate-600">
                    Page {pagination.page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPagination((p) => ({ ...p, page: Math.min(totalPages, p.page + 1) }))}
                    disabled={pagination.page === totalPages}
                    className="border-slate-300 text-slate-700 hover:bg-slate-100"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}

          {activeTab === 'courses' && (
            <>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between mb-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Course management</h3>
                  <p className="text-sm text-slate-500 mt-1">Create courses, assign teachers/students, and monitor enrollments.</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" className="border-slate-300 text-slate-700" onClick={downloadCoursesSampleCsv}>Download sample CSV</Button>
                    <Button type="button" variant="outline" size="sm" className="border-slate-300 text-slate-700" onClick={exportCoursesCsv}>Export Courses CSV</Button>
                    <label className="inline-flex items-center">
                      <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f=e.target.files?.[0]; if(f) handleImportCoursesCsv(f); e.target.value=''; }} />
                      <span className="inline-flex items-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Import CSV</span>
                    </label>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">Course import matches by subject code, teacher email, semester name, and department name.</p>
                </div>
                <div className="w-full lg:w-56">
                  <Select value={selectedCourseSemester} onValueChange={setSelectedCourseSemester}>
                    <SelectTrigger className="w-full border-slate-300 bg-white">
                      <SelectValue placeholder="Filter by semester" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Semesters</SelectItem>
                      {semesters.map(sem => (
                        <SelectItem key={sem._id} value={sem._id}>
                          {sem.name} {sem.isCurrent && '(Current)'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {(() => {
                  const filteredCourses = selectedCourseSemester === 'all' 
                    ? courses 
                    : courses.filter(course => course.semester?._id === selectedCourseSemester || course.semester === selectedCourseSemester);
                  
                  if (filteredCourses.length === 0) {
                    return (
                      <div className="col-span-full border border-dashed border-slate-300 rounded-xl px-6 py-12 text-center bg-slate-50">
                        <p className="text-sm font-medium text-slate-900">{courses.length === 0 ? 'No courses created yet' : 'No courses found for selected semester'}</p>
                        <p className="text-sm text-slate-500 mt-1">{courses.length === 0 ? 'Create a course to get started.' : 'Try a different semester filter.'}</p>
                      </div>
                    );
                  }
                  
                  return filteredCourses.map((course) => (
                    <Card key={course._id} className="bg-white border border-slate-200 shadow-sm rounded-xl p-5 hover:shadow-md transition-shadow flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-100">
                              {course.subject?.code || 'Course'}
                            </Badge>
                            <span className="text-xs text-slate-500 truncate">{course.semester?.name || 'No semester'}</span>
                          </div>
                          <h4 className="text-sm font-semibold text-slate-900 leading-5">{course.subject?.name || 'Untitled course'}</h4>
                          <p className="text-xs text-slate-500 mt-1">Section {course.section || 'A'} � {course.teacher?.username || 'Unassigned teacher'}</p>
                        </div>
                        <div className="flex gap-1.5 shrink-0">
                          <Button
                            onClick={() => openAssignModal(course)}
                            size="sm"
                            variant="outline"
                            className="border-slate-300 text-slate-700 hover:bg-slate-100 h-8 px-2.5"
                          >
                            Assign
                          </Button>
                          <Button
                            onClick={() => handleDeleteCourse(course._id)}
                            size="sm"
                            variant="outline"
                            className="border-red-200 text-red-600 hover:bg-red-50 h-8 w-8 p-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">Status</p>
                          <p className="font-medium text-slate-900 mt-0.5">{course.status === 'completed' ? 'Completed' : 'Active'}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Enrollment</p>
                          <p className="font-medium text-slate-900 mt-0.5">{course.currentEnrollment || 0}/{course.maxCapacity || 0}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Capacity</p>
                          <p className="font-medium text-slate-900 mt-0.5">{course.maxCapacity || 0} seats</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Section</p>
                          <p className="font-medium text-slate-900 mt-0.5">{course.section || 'A'}</p>
                        </div>
                      </div>
                    </Card>
                  ));
                })()}
              </div>
            </>
          )}

          {activeTab === 'teachers' && (
            <>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between mb-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Teacher directory</h3>
                  <p className="text-sm text-slate-500 mt-1">Review teacher profiles, departments, and course assignments.</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="sm" className="border-slate-300 text-slate-700" onClick={downloadTeachersSampleCsv}>Download sample CSV</Button>
                    <label className="inline-flex items-center">
                      <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f=e.target.files?.[0]; if(f) handleImportTeachersCsv(f); e.target.value=''; }} />
                      <span className="inline-flex items-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Import CSV</span>
                    </label>
                  </div>
                </div>
                <div className="relative w-full lg:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search teachers..."
                    value={teachersSearch}
                    onChange={(e) => setTeachersSearch(e.target.value)}
                    className="pl-10 bg-white border-slate-300 text-slate-900"
                  />
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="hidden lg:grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <div>Teacher</div>
                  <div>Assigned courses</div>
                  <div className="text-right">Actions</div>
                </div>
                <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-200 bg-white">
                  {teachers
                    .filter((teacher) =>
                      getStudentName(teacher).toLowerCase().includes(teachersSearch.toLowerCase()) ||
                      teacher.email?.toLowerCase().includes(teachersSearch.toLowerCase())
                    )
                    .map((teacher) => {
                      const assignedCourses = getTeacherCourses(teacher._id);
                      return (
                        <div key={teacher._id} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] gap-4 px-4 py-4 items-start lg:items-center hover:bg-slate-50/70 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar className="h-10 w-10 border border-slate-200 shrink-0">
                              <AvatarImage src={teacher.profileimage} alt={getStudentName(teacher)} />
                              <AvatarFallback className="bg-slate-800 text-white text-xs">
                                {getInitials(getStudentName(teacher))}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">{getStudentName(teacher)}</p>
                              <p className="text-sm text-slate-500 truncate">{teacher.email}</p>
                              <p className="text-xs text-slate-400 mt-1">{teacher.teacherProfile?.department || 'Department not set'}</p>
                            </div>
                          </div>

                          <div className="min-w-0">
                            {assignedCourses.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {assignedCourses.slice(0, 3).map((course) => (
                                  <span key={course._id} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700">
                                    <span className="truncate max-w-[180px]">{course.subject?.code || 'Course'}{course.semester?.name ? ` � ${course.semester.name}` : ''}</span>
                                    <button
                                      onClick={() => handleRevokeTeacherCourse(course._id)}
                                      disabled={revokingCourseId === course._id}
                                      className="text-slate-400 hover:text-red-600 disabled:opacity-50"
                                      title="Revoke"
                                    >
                                      <MinusCircle className="h-3.5 w-3.5" />
                                    </button>
                                  </span>
                                ))}
                                {assignedCourses.length > 3 && (
                                  <span className="text-xs text-slate-400 self-center">+{assignedCourses.length - 3} more</span>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-slate-400">No courses assigned</span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 justify-start lg:justify-end shrink-0 flex-wrap">
                            <Button variant="outline" size="sm" className="border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => navigate(`/users/${teacher._id}`)}>
                              Profile
                            </Button>
                            <Button variant="outline" size="sm" className="border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => openTeacherCourseModal(teacher)}>
                              Assign course
                            </Button>
                            {user?.role === 'admin' && (
                              <Button variant="outline" size="sm" className="border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => openEditTeacherModal(teacher)}>
                                Edit dept
                              </Button>
                            )}
                            {user?.role === 'admin' && (
                              <Button variant="outline" size="sm" className="border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => handleChangeRole(teacher, 'teacher')}>
                                Change role
                              </Button>
                            )}
                            <Button variant="outline" size="sm" className="border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => handleOpenCreateCourse(teacher._id)}>
                              New course
                            </Button>
                            {user?.role === 'admin' && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                                onClick={async () => {
                                  if (!window.confirm('Are you sure you want to delete this teacher?')) return;
                                  try {
                                    await userAPI.deleteUser(teacher._id);
                                    toast.success('Teacher deleted');
                                    setTeachers(prev => prev.filter(t => t._id !== teacher._id));
                                  } catch (err) {
                                    toast.error(err?.response?.data?.message || 'Failed to delete teacher');
                                  }
                                }}
                              >
                                Delete
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  {teachers.filter((teacher) =>
                    getStudentName(teacher).toLowerCase().includes(teachersSearch.toLowerCase()) ||
                    teacher.email?.toLowerCase().includes(teachersSearch.toLowerCase())
                  ).length === 0 && (
                    <div className="px-6 py-12 text-center">
                      <p className="text-sm font-medium text-slate-900">No teachers found</p>
                      <p className="text-sm text-slate-500 mt-1">Try adjusting your search.</p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'grades' && (
            <>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between mb-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Grades overview</h3>
                  <p className="text-sm text-slate-500 mt-1">Monitor grading coverage, averages, and course-level performance.</p>
                </div>
              </div>
              {gradesLoading ? (
                <p className="text-slate-500 text-sm">Loading analytics...</p>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                      <p className="text-sm font-medium text-slate-500">Total Grades</p><p className="text-xs text-slate-400 mt-1">All recorded grades</p>
                      <p className="text-3xl font-semibold text-slate-900 mt-2">{gradesAnalytics.totalGrades}</p>
                    </Card>
                    <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                      <p className="text-sm font-medium text-slate-500">Average Score</p><p className="text-xs text-slate-400 mt-1">Across evaluated courses</p>
                      <p className="text-3xl font-semibold text-slate-900 mt-2">{gradesAnalytics.averagePercentage || 0}%</p>
                    </Card>
                    <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                      <p className="text-sm font-medium text-slate-500">Courses Evaluated</p><p className="text-xs text-slate-400 mt-1">Courses with grade data</p>
                      <p className="text-3xl font-semibold text-slate-900 mt-2">{gradesAnalytics.courseBreakdown?.length || 0}</p>
                    </Card>
                  </div>

                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-3">
                      <p className="text-sm text-slate-500">View analytics by</p>
                      <Select value={gradeView} onValueChange={(val) => setGradeView(val)}>
                        <SelectTrigger className="w-48 bg-white border-slate-300">
                          <SelectValue placeholder="Students" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="students">Students</SelectItem>
                          <SelectItem value="subjects">Subjects</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {gradeView === 'subjects' && (
                      <Select value={selectedCourseBreakdown} onValueChange={setSelectedCourseBreakdown}>
                        <SelectTrigger className="w-60 bg-white border-slate-300">
                          <SelectValue placeholder="All subjects" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Subjects</SelectItem>
                          {gradesAnalytics.courseBreakdown?.map((course) => (
                            <SelectItem key={course.courseId} value={course.courseId}>
                              {course.code} • {course.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>

                  {!hasGradesData && (
                    <div className="border border-dashed border-slate-200 rounded-xl p-4 text-sm text-slate-500 bg-white">
                      No grade analytics are available yet. Once teachers record grades, this dashboard will populate automatically.
                    </div>
                  )}

                  {gradeView === 'students' ? (
                    <>
                      {hasGradesData ? (
                        <>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                              <div className="mb-4"><h4 className="text-sm font-semibold text-slate-900">Grade distribution</h4><p className="text-xs text-slate-500 mt-1">Overall grade spread</p></div>
                              <div className="space-y-2">
                                {Object.entries(gradesAnalytics.distribution || {}).map(([grade, count]) => (
                                  <div key={grade} className="flex items-center gap-2 text-sm">
                                    <span className="w-10 font-medium">{grade}</span>
                                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-slate-900 rounded-full"
                                        style={{ width: `${gradesAnalytics.totalGrades ? (count / gradesAnalytics.totalGrades) * 100 : 0}%` }}
                                      />
                                    </div>
                                    <span className="w-8 text-right">{count}</span>
                                  </div>
                                ))}
                              </div>
                            </Card>

                            <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                              <div className="mb-4"><h4 className="text-sm font-semibold text-slate-900">Teacher leaderboard</h4><p className="text-xs text-slate-500 mt-1">Grading activity by teacher</p></div>
                              {gradesAnalytics.teacherLeaderboard?.length ? (
                                <div className="space-y-2">
                                  {gradesAnalytics.teacherLeaderboard.map((teacher) => (
                                    <div key={teacher.teacherId} className="flex items-center justify-between text-sm">
                                      <div>
                                        <p className="text-slate-900 font-medium">{teacher.name}</p>
                                        <p className="text-slate-500 text-xs">{teacher.email}</p>
                                      </div>
                                      <Badge variant="outline" className="text-slate-700 border-slate-200">
                                        {teacher.totalGrades} grades
                                      </Badge>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-slate-500 text-sm">No teacher activity yet.</p>
                              )}
                            </Card>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                              <div className="mb-4"><h4 className="text-sm font-semibold text-slate-900">Top students</h4><p className="text-xs text-slate-500 mt-1">Highest average performance</p></div>
                              {gradesAnalytics.topStudents?.length ? (
                                <div className="space-y-2">
                                  {gradesAnalytics.topStudents.map((student) => (
                                    <div key={student.studentId} className="flex items-center justify-between text-sm">
                                      <div>
                                        <p className="text-slate-900 font-medium">{student.name}</p>
                                        <p className="text-slate-500 text-xs">{student.email}</p>
                                      </div>
                                      <Badge variant="outline" className="text-slate-700 border-slate-200">
                                        {student.average}%
                                      </Badge>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-slate-500 text-sm">No top student data.</p>
                              )}
                            </Card>

                            <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                              <div className="mb-4"><h4 className="text-sm font-semibold text-slate-900">Recent grades</h4><p className="text-xs text-slate-500 mt-1">Latest grading activity</p></div>
                              {gradesAnalytics.recentGrades?.length ? (
                                <div className="space-y-2 text-sm">
                                  {gradesAnalytics.recentGrades.map((grade, idx) => (
                                    <div key={`${grade.student?.email}-${idx}`} className="flex items-center justify-between">
                                      <div>
                                        <p className="text-slate-900 font-medium">{grade.student?.username}</p>
                                        <p className="text-slate-500 text-xs">{grade.course?.subject?.name}</p>
                                      </div>
                                      <Badge variant="outline" className="text-slate-700 border-slate-200">
                                        {grade.letterGrade} • {grade.totalPercentage}%
                                      </Badge>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-slate-500 text-sm">No grades recorded.</p>
                              )}
                            </Card>
                          </div>
                        </>
                      ) : null}
                    </>
                  ) : (
                    <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-2">
                        <h4 className="font-semibold text-slate-900">Subject Performance</h4>
                        <p className="text-sm text-slate-500">
                          {selectedCourseBreakdown === 'all'
                            ? `${gradesAnalytics.courseBreakdown?.length || 0} subjects`
                            : `${filteredCourseBreakdown[0]?.code || ''} • ${filteredCourseBreakdown[0]?.name || ''}`}
                        </p>
                      </div>
                      {hasGradesData && filteredCourseBreakdown.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-slate-600">
                          {filteredCourseBreakdown.map((course) => (
                            <div key={course.courseId} className="p-3 border border-slate-200 rounded-xl bg-slate-50">
                              <p className="font-semibold text-slate-900">{course.code} • {course.name}</p>
                              <p>Semester: {course.semester}</p>
                              <p>Grades Recorded: {course.totalGrades}</p>
                              <p>Average Score: {course.average}%</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-slate-500 text-sm">No course analytics available.</p>
                      )}
                    </Card>
                  )}
                </div>
              )}
            </>
          )}
          </div>
        </Card>
      </div>

      {/* Assign Teacher to Course Modal */}
      {showTeacherCourseModal && teacherForCourse && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-lg overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Assign course</h3>
                <p className="text-sm text-slate-500">
                  {getStudentName(teacherForCourse)}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => { setShowTeacherCourseModal(false); setTeacherForCourse(null); setSelectedTeacherCourseId(''); }}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            {unassignedCourses.length === 0 ? (
              <div className="p-6">
                <p className="text-sm text-slate-500">
                  No available courses to assign. You may need to create a new course first.
                </p>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <Label className="text-slate-700">Select Course</Label>
                <Select value={selectedTeacherCourseId} onValueChange={setSelectedTeacherCourseId}>
                  <SelectTrigger className="bg-slate-50 border-slate-200">
                    <SelectValue placeholder="Choose a course" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {unassignedCourses.map((course) => (
                      <SelectItem key={course._id} value={course._id}>
                        {course.subject?.code} • {course.subject?.name} ({course.semester?.name || 'Semester'})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleAssignCourseToTeacher}
                  disabled={!selectedTeacherCourseId || assigningTeacherCourse}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white"
                >
                  {assigningTeacherCourse ? 'Assigning...' : 'Assign Course'}
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* Create Course Modal */}
      {showCourseForm && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Create course</h3>
                <p className="text-sm text-slate-500 mt-1">Add a new course offering and assign a teacher.</p>
              </div>
              <Button onClick={() => { setShowCourseForm(false); setCourseForm(defaultCourseForm); }} variant="ghost" size="sm">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <form onSubmit={handleCreateCourse} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label className="text-slate-700">Course Code - Name *</Label>
                  <Input
                    value={courseForm.codeName}
                    onChange={e => setCourseForm(prev => ({ ...prev, codeName: e.target.value }))}
                    placeholder="e.g. CS101 - Computer Science"
                    className="bg-slate-50 border-slate-200"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">Credits</Label>
                  <Input
                    type="number"
                    value={courseForm.credits}
                    onChange={e => setCourseForm(prev => ({ ...prev, credits: e.target.value }))}
                    placeholder="e.g. 4"
                    className="bg-slate-50 border-slate-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">Department</Label>
                  <Input
                    value={courseForm.department}
                    onChange={e => setCourseForm(prev => ({ ...prev, department: e.target.value }))}
                    placeholder="e.g. Computer Science"
                    className="bg-slate-50 border-slate-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">Semester *</Label>
                  <Select onValueChange={(v) => setCourseForm(prev => ({ ...prev, semester: v }))}>
                    <SelectTrigger className="bg-slate-50 border-slate-200">
                      <SelectValue placeholder="Select semester" />
                    </SelectTrigger>
                    <SelectContent>
                      {semesters.map(sem => (
                        <SelectItem key={sem._id} value={sem._id}>
                          {sem.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">Teacher</Label>
                  <Select onValueChange={(v) => setCourseForm(prev => ({ ...prev, teacher: v }))}>
                    <SelectTrigger className="bg-slate-50 border-slate-200">
                      <SelectValue placeholder="Assign teacher" />
                    </SelectTrigger>
                    <SelectContent>
                      {teachers.map(t => (
                        <SelectItem key={t._id} value={t._id}>
                          {t.username}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">Section</Label>
                  <Select 
                    value={courseForm.section}
                    onValueChange={(v) => setCourseForm(prev => ({ ...prev, section: v }))}
                  >
                    <SelectTrigger className="bg-slate-50 border-slate-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['A', 'B', 'C', 'D', 'E'].map(s => (
                        <SelectItem key={s} value={s}>Section {s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">Max Capacity</Label>
                  <Input
                    type="number"
                    value={courseForm.maxCapacity}
                    onChange={(e) => setCourseForm(prev => ({ ...prev, maxCapacity: parseInt(e.target.value) }))}
                    className="bg-slate-50 border-slate-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">Room</Label>
                  <Input
                    value={courseForm.room}
                    onChange={(e) => setCourseForm(prev => ({ ...prev, room: e.target.value }))}
                    placeholder="e.g., Room 101"
                    className="bg-slate-50 border-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-700">Course Description</Label>
                <textarea
                  value={courseForm.description}
                  onChange={(e) => setCourseForm(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full min-h-[90px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="Brief summary, prerequisites, or goals for this course"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-slate-700">Schedule Days</Label>
                <div className="flex flex-wrap gap-2">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3 py-1 rounded-xl text-sm transition-all ${
                        courseForm.schedule.days.includes(day)
                          ? 'bg-indigo-500 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-700">Start Time</Label>
                  <Input
                    type="time"
                    value={courseForm.schedule.startTime}
                    onChange={(e) => setCourseForm(prev => ({
                      ...prev,
                      schedule: { ...prev.schedule, startTime: e.target.value }
                    }))}
                    className="bg-slate-50 border-slate-200"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-700">End Time</Label>
                  <Input
                    type="time"
                    value={courseForm.schedule.endTime}
                    onChange={(e) => setCourseForm(prev => ({
                      ...prev,
                      schedule: { ...prev.schedule, endTime: e.target.value }
                    }))}
                    className="bg-slate-50 border-slate-200"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  onClick={() => {
                    setShowCourseForm(false);
                    setCourseForm(defaultCourseForm);
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-slate-900 hover:bg-slate-800 text-white">
                  Create Course
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Student Details Modal */}
      {/* Edit Teacher Department Modal */}
      {showEditTeacherModal && editingTeacher && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Edit department</h3>
                <p className="text-sm text-slate-500 mt-1">Update the teacher's department assignment.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => { setShowEditTeacherModal(false); setEditingTeacher(null); }}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm text-slate-500">Teacher</p>
                <p className="text-sm font-medium text-slate-900 mt-1">{getStudentName(editingTeacher)}</p>
              </div>
              <div>
                <Label className="text-slate-700">Department</Label>
                <Input value={editDept} onChange={(e) => setEditDept(e.target.value)} placeholder="e.g., Computer Science" className="mt-1.5 bg-white border-slate-300" />
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => { setShowEditTeacherModal(false); setEditingTeacher(null); }}>
                  Cancel
                </Button>
                <Button className="flex-1 bg-slate-900 hover:bg-slate-800 text-white" onClick={saveTeacherDept}>
                  Save changes
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      {showStudentDetails && selectedStudent && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Student details</h3>
                <p className="text-sm text-slate-500 mt-1">Profile and account information.</p>
              </div>
              <Button onClick={() => setShowStudentDetails(false)} variant="ghost" size="sm">
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border border-slate-200">
                  <AvatarImage src={selectedStudent.profileimage || selectedStudent.profileImage} alt={getStudentName(selectedStudent)} />
                  <AvatarFallback className="bg-slate-800 text-white text-lg">
                    {getInitials(getStudentName(selectedStudent))}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h4 className="text-xl font-semibold text-slate-900">
                    {getStudentName(selectedStudent)}
                  </h4>
                  <p className="text-sm text-slate-500">{selectedStudent.email}</p>
                  <Badge className="bg-slate-100 text-slate-700 border border-slate-200 mt-2">
                    {selectedStudent.role || 'Student'}
                  </Badge>
                </div>
              </div>

              <Separator className="bg-slate-100" />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-500 text-sm">Phone</p>
                  <p className="text-slate-900 font-medium">{selectedStudent.phone || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-sm">Age</p>
                  <p className="text-slate-900 font-medium">{selectedStudent.age || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-sm">Gender</p>
                  <p className="text-slate-900 font-medium capitalize">{selectedStudent.gender || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-500 text-sm">Enrolled</p>
                  <p className="text-slate-900 font-medium">{formatDate(selectedStudent.createdAt)}</p>
                </div>
              </div>

              {normalizeSkills(selectedStudent.skills).length > 0 && (
                <>
                  <Separator className="bg-slate-100" />
                  <div>
                    <p className="text-slate-500 text-sm mb-2">Skills</p>
                    <div className="flex flex-wrap gap-2">
                      {normalizeSkills(selectedStudent.skills).map((skill, i) => (
                        <Badge key={i} className="bg-indigo-100 text-indigo-700 border-indigo-200">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="flex flex-col gap-3">
                <Button
                  variant="outline"
                  className="w-full border-slate-300 text-slate-600"
                  onClick={() => {
                    setShowStudentDetails(false);
                    navigate(`/users/${selectedStudent._id}`);
                  }}
                >
                  View Full Profile
                </Button>
                <Button
                  onClick={() => handleDeleteStudent(selectedStudent._id)}
                  className="w-full bg-red-100 hover:bg-red-200 text-red-700 border border-red-200"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Student
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {showAssignModal && courseToAssign && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-slate-200 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Assign students</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {courseToAssign.subject?.name} • {courseToAssign.semester?.name}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowAssignModal(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="p-6 space-y-4">
              <Input
                placeholder="Search students..."
                value={assignSearch}
                onChange={(e) => setAssignSearch(e.target.value)}
                className="bg-slate-50 border-slate-200 text-slate-900"
              />

              <div className="text-sm text-slate-500">
                Currently enrolled: {courseEnrollees.filter((enrollment) => enrollment.status === 'enrolled').length} / {courseToAssign.maxCapacity || '∞'}
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto">
                {(() => {
                  return directoryStudents
                    .filter((student) =>
                      getStudentName(student).toLowerCase().includes(assignSearch.toLowerCase()) ||
                      student.email?.toLowerCase().includes(assignSearch.toLowerCase())
                    )
                    .map((student) => {
                      const enrollmentRecord = courseEnrollees.find(
                        (enrollment) => (enrollment.student?._id || enrollment.student) === student._id
                      );
                      const alreadyAssigned = Boolean(enrollmentRecord);
                      const statusLabel = enrollmentRecord?.status
                        ? enrollmentRecord.status.charAt(0).toUpperCase() + enrollmentRecord.status.slice(1)
                        : '';
                      return (
                        <div
                          key={student._id}
                          className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-slate-50"
                        >
                          <div>
                            <p className="text-slate-900 font-medium">{getStudentName(student)}</p>
                            <p className="text-sm text-slate-500">{student.email}</p>
                          </div>
                          <Button
                            size="sm"
                            disabled={alreadyAssigned || assignLoadingId === student._id}
                            onClick={() => handleAssignStudentToCourse(student._id)}
                            className={`${
                              alreadyAssigned
                                ? 'bg-slate-100 text-slate-500 cursor-not-allowed'
                                : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                          >
                            {alreadyAssigned
                              ? `Assigned${statusLabel ? ` (${statusLabel})` : ''}`
                              : assignLoadingId === student._id
                              ? 'Assigning...'
                              : 'Assign'}
                          </Button>
                        </div>
                      );
                    });
                })()}
              </div>
            </div>
          </motion.div>
        </div>
      )}
      </div>
    </Layout>
  );
};

export default AdminDashboard;
