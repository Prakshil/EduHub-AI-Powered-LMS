import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { useAuth } from '@/context/AuthContext';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { normalizeSkills } from '@/utils/skillUtils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { enrollmentAPI, announcementAPI } from '@/services/api';
import { BookOpen, Calendar as CalendarIcon, Clock, Plus, X, GraduationCap, Bell, User, Mail, Phone, MapPin } from 'lucide-react';
import EmptyState from '@/components/ui-states/EmptyState';

const Dashboard = () => {
  const { user } = useAuth();
  const calendarStorageKey = user?._id ? `calendarEvents:${user._id}` : 'calendarEvents:guest';
  const [date, setDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [showEventForm, setShowEventForm] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', date: '', time: '', type: 'event' });
  const [stats, setStats] = useState({ activeClasses: 0, upcomingEvents: 0, cgpa: 0 });
  const [loadingStats, setLoadingStats] = useState(true);
  const [myEnrollments, setMyEnrollments] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [enrollRes, annRes] = await Promise.allSettled([
          enrollmentAPI.getMyEnrollments(),
          announcementAPI.getAll({ limit: 5 }),
        ]);
        const enrollments = enrollRes.status === 'fulfilled' ? (enrollRes.value?.data || enrollRes.value?.enrollments || []) : [];
        const ann = annRes.status === 'fulfilled' ? (annRes.value?.data?.announcements || annRes.value?.data || annRes.value?.announcements || []) : [];
        const list = Array.isArray(enrollments) ? enrollments : [];
        const active = list.filter(e => ['enrolled', 'active', 'approved'].includes((e.status || '').toLowerCase())).length || list.length;
        setMyEnrollments(list.slice(0, 4));
        setStats({
          activeClasses: active,
          upcomingEvents: Array.isArray(ann) ? ann.length : 0,
          cgpa: user?.studentProfile?.cgpa || 0,
        });
      } catch (e) {
        // keep defaults
      } finally {
        setLoadingStats(false);
      }
    };
    loadStats();
  }, [user]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(calendarStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        setEvents(Array.isArray(parsed) ? parsed : []);
      } else {
        setEvents([]);
      }
    } catch {
      setEvents([]);
    }
  }, [calendarStorageKey]);

  useEffect(() => {
    localStorage.setItem(calendarStorageKey, JSON.stringify(events));
  }, [events, calendarStorageKey]);

  const handleAddEvent = () => {
    if (!newEvent.title || !newEvent.date || !newEvent.time) return;
    setEvents([...events, { id: Date.now(), ...newEvent }]);
    setNewEvent({ title: '', date: '', time: '', type: 'event' });
    setShowEventForm(false);
  };

  const handleDeleteEvent = (id) => setEvents(events.filter(e => e.id !== id));
  const getInitials = (name) => (name ? name.substring(0, 2).toUpperCase() : 'U');
  const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const formatShortDate = (dateStr) => new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const skills = normalizeSkills(user?.skills);
  const semester = user?.studentProfile?.currentSemester;

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <p className="text-sm font-medium text-slate-500 mb-1">Student Dashboard</p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">Welcome back, {user?.username || 'Student'}</h1>
            <p className="mt-2 text-sm text-slate-600">Overview of your account, courses, and upcoming activity.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
            <StatCard label="Enrolled Courses" value={loadingStats ? '—' : stats.activeClasses} note="Active enrollments" icon={BookOpen} iconClass="bg-blue-50 text-blue-700" />
            <StatCard label="Current Semester" value={semester ? `Sem ${semester}` : '—'} note="Academic progress" icon={GraduationCap} iconClass="bg-emerald-50 text-emerald-700" />
            <StatCard label="CGPA" value={Number(stats.cgpa || 0).toFixed(2)} note="Cumulative grade point average" icon={User} iconClass="bg-amber-50 text-amber-700" />
            <StatCard label="Announcements" value={loadingStats ? '—' : stats.upcomingEvents} note="Latest visible updates" icon={Bell} iconClass="bg-slate-100 text-slate-700" />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card className="xl:col-span-2 bg-white border border-slate-200 shadow-sm rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Profile information</h2>
                  <p className="text-sm text-slate-500 mt-1">Your personal and academic details.</p>
                </div>
                <Button onClick={() => navigate('/profile/edit')} className="bg-slate-900 hover:bg-slate-800 text-white">Edit profile</Button>
              </div>

              <div className="p-6">
                <div className="flex items-center gap-4 pb-6 border-b border-slate-200">
                  <Avatar className="h-14 w-14 border border-slate-200">
                    <AvatarImage src={user?.profileimage} alt={user?.username} />
                    <AvatarFallback className="bg-slate-900 text-white font-medium">{getInitials(user?.username)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold text-slate-900 truncate">{user?.username || 'N/A'}</p>
                    <p className="text-sm text-slate-500 truncate">{user?.email || 'N/A'}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge className="bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-100">Student</Badge>
                      {user?.studentProfile?.department && (
                        <Badge className="bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-50">{user.studentProfile.department}</Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-6">
                  <InfoField icon={Mail} label="Email" value={user?.email || 'Not provided'} />
                  <InfoField icon={Phone} label="Phone" value={user?.phone || 'Not provided'} />
                  <InfoField icon={User} label="Gender" value={user?.gender ? String(user.gender).replace(/^./, c => c.toUpperCase()) : 'Not specified'} />
                  <InfoField icon={CalendarIcon} label="Date of birth" value={user?.dob ? formatDate(user.dob) : 'Not provided'} />
                  <InfoField icon={MapPin} label="Address" value={user?.address || 'Not provided'} className="sm:col-span-2" />
                </div>

                <div className="mt-6 pt-6 border-t border-slate-200">
                  <p className="text-sm font-medium text-slate-700 mb-3">Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {skills.length > 0 ? skills.map((skill, index) => (
                      <span key={index} className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200">
                        {skill}
                      </span>
                    )) : (
                      <EmptyState title="No skills added yet" description="Add skills from your profile to personalize your dashboard." />
                    )}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-white border border-slate-200 shadow-sm rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Schedule</h2>
                  <p className="text-sm text-slate-500 mt-1">Personal reminders and dates.</p>
                </div>
                <Button onClick={() => setShowEventForm(!showEventForm)} variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-50">
                  <Plus className="h-4 w-4 mr-2" />
                  Add
                </Button>
              </div>

              <div className="p-6">
                {showEventForm && (
                  <div className="mb-5 p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                    <div>
                      <Label className="text-slate-700 text-sm">Title</Label>
                      <Input value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} placeholder="Event title" className="mt-1 bg-white border-slate-300" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-slate-700 text-sm">Date</Label>
                        <Input type="date" value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} className="mt-1 bg-white border-slate-300" />
                      </div>
                      <div>
                        <Label className="text-slate-700 text-sm">Time</Label>
                        <Input type="time" value={newEvent.time} onChange={(e) => setNewEvent({ ...newEvent, time: e.target.value })} className="mt-1 bg-white border-slate-300" />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button onClick={handleAddEvent} size="sm" className="bg-slate-900 hover:bg-slate-800 text-white">Save event</Button>
                      <Button onClick={() => setShowEventForm(false)} size="sm" variant="outline" className="border-slate-300">Cancel</Button>
                    </div>
                  </div>
                )}

                <div className="calendar-container mb-6">
                  <Calendar onChange={setDate} value={date} className="custom-calendar bg-transparent border-none" />
                </div>

                <div className="border-t border-slate-200 pt-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-900">Upcoming events</h3>
                    <span className="text-xs text-slate-500">{events.length} item{events.length !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {events.length > 0 ? events.map((event) => (
                      <div key={event.id} className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 bg-white">
                        <div className="mt-0.5 h-8 w-8 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                          <Clock className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-900 truncate">{event.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{formatShortDate(event.date)} · {event.time}</p>
                        </div>
                        <button onClick={() => handleDeleteEvent(event.id)} className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors" aria-label="Delete event">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )) : (
                      <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg">
                        <EmptyState title="No events scheduled" description="Your upcoming schedule will appear here." />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

const StatCard = ({ label, value, note, icon: Icon, iconClass }) => (
  <Card className="bg-white border border-slate-200 shadow-sm rounded-xl p-5">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-semibold text-slate-900">{value}</p>
        <p className="mt-2 text-xs text-slate-500">{note}</p>
      </div>
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${iconClass}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </Card>
);

const InfoField = ({ icon: Icon, label, value, className = '' }) => (
  <div className={className}>
    <p className="text-xs font-medium uppercase tracking-wide text-slate-500 mb-1.5 flex items-center gap-2">
      <Icon className="h-3.5 w-3.5" />
      {label}
    </p>
    <p className="text-sm text-slate-900">{value}</p>
  </div>
);

export default Dashboard;
