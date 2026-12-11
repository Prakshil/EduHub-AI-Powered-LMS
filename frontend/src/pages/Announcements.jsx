import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import { announcementAPI } from '@/services/api';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Megaphone, Search, Pin, Calendar, Eye, Plus, Trash2 } from 'lucide-react';
import BackButton from '@/components/BackButton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Announcements = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });

  const canCreate = user?.role === 'teacher' || user?.role === 'admin';

  useEffect(() => { fetchCategories(); }, []);
  useEffect(() => { fetchAnnouncements(); }, [selectedCategory, showPinnedOnly, pagination.page]);

  const fetchCategories = async () => {
    try {
      const res = await announcementAPI.getCategories();
      if (res.success) setCategories(res.data || []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const lastAnnouncementId = useRef(null);
  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const params = { page: pagination.page, limit: pagination.limit };
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (showPinnedOnly) params.isPinned = 'true';

      const res = await announcementAPI.getAll(params);
      if (res.success) {
        const list = res.data?.announcements || [];
        setAnnouncements(list);
        setPagination(prev => ({ ...prev, ...(res.data?.pagination || {}) }));
        if (list.length > 0) {
          const latestId = list[0]._id;
          if (lastAnnouncementId.current && lastAnnouncementId.current !== latestId) {
            toast.success('New announcement received');
          }
          lastAnnouncementId.current = latestId;
        }
      }
    } catch (error) {
      console.error('Error fetching announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAnnouncements = announcements.filter((ann) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return ann.title?.toLowerCase().includes(q) || ann.content?.toLowerCase().includes(q);
  });

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

  const formatDate = (date) => {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';
    const now = new Date();
    const diffHours = (now - d) / (1000 * 60 * 60);
    const diffDays = diffHours / 24;
    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${Math.floor(diffHours)} hours ago`;
    if (diffDays < 7) return `${Math.floor(diffDays)} days ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getCategoryStyle = () => 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-700';
  const getPriorityStyle = (priority) => {
    if (priority === 'urgent') return 'bg-red-50 text-red-700 border-red-200 hover:bg-red-50 hover:text-red-700';
    if (priority === 'high') return 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-50 hover:text-amber-800';
    return 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-700';
  };

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="mb-6">
            <BackButton to="/dashboard" />
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Updates</p>
              <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">Announcements</h1>
              <p className="text-sm text-slate-600 mt-2">Stay updated with important news and course information.</p>
            </div>
            {canCreate && (
              <Link to="/announcements/create">
                <Button className="bg-slate-900 text-white hover:bg-slate-800 self-start">
                  <Plus className="h-4 w-4 mr-2" />
                  New announcement
                </Button>
              </Link>
            )}
          </div>

          <Card className="border border-slate-200 bg-white rounded-xl p-4 mb-6">
            <div className="flex flex-col md:flex-row gap-3 md:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search announcements..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 border-slate-300 bg-white text-slate-900"
                />
              </div>

              <Select value={selectedCategory} onValueChange={(v) => { setSelectedCategory(v); setPagination(p => ({ ...p, page: 1 })); }}>
                <SelectTrigger className="w-full md:w-52 border-slate-300 bg-white">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                onClick={() => { setShowPinnedOnly(!showPinnedOnly); setPagination(p => ({ ...p, page: 1 })); }}
                variant="outline"
                className={showPinnedOnly ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800 hover:text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}
              >
                <Pin className="h-4 w-4 mr-2" />
                Pinned only
              </Button>
            </div>
          </Card>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="h-10 w-10 rounded-full border-2 border-slate-200 border-t-slate-800 animate-spin" />
            </div>
          ) : filteredAnnouncements.length === 0 ? (
            <Card className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                <Megaphone className="h-6 w-6 text-slate-500" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-1">No announcements found</h3>
              <p className="text-sm text-slate-500">
                {searchTerm || selectedCategory !== 'all' || showPinnedOnly ? 'Try adjusting your filters.' : 'There are no announcements at the moment.'}
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredAnnouncements.map((announcement, index) => {
                const canDelete = Boolean(user);
                const handleDelete = async (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!window.confirm('Delete this announcement?')) return;
                  try {
                    await announcementAPI.delete(announcement._id);
                    toast.success('Announcement deleted');
                    fetchAnnouncements();
                  } catch (err) {
                    toast.error(err?.response?.data?.message || 'Failed to delete announcement');
                  }
                };

                return (
                  <motion.div
                    key={announcement._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                  >
                    <Card className={`bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors ${!announcement.isRead ? 'border-l-4 border-l-slate-800' : ''}`}>
                      <div className="p-5 sm:p-6">
                        <div className="flex items-start gap-4">
                          <button
                            type="button"
                            onClick={() => navigate(`/announcements/${announcement._id}`)}
                            className="flex-1 min-w-0 text-left"
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              {announcement.isPinned && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                                  <Pin className="h-3.5 w-3.5" /> Pinned
                                </span>
                              )}
                              {!announcement.isRead && <span className="h-2 w-2 rounded-full bg-slate-800" aria-label="Unread" />}
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 mt-1">{announcement.title}</h3>
                            <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">{announcement.content}</p>

                            <div className="flex items-center gap-3 mt-4 flex-wrap">
                              <Badge variant="outline" className={getCategoryStyle(announcement.category)}>
                                {announcement.category}
                              </Badge>
                              {announcement.priority && announcement.priority !== 'normal' && (
                                <Badge variant="outline" className={getPriorityStyle(announcement.priority)}>
                                  {announcement.priority}
                                </Badge>
                              )}
                              <div className="flex items-center gap-2 text-slate-500 text-sm">
                                <Avatar className="h-5 w-5">
                                  <AvatarImage src={announcement.author?.profileimage} />
                                  <AvatarFallback className="bg-slate-100 text-slate-600 text-[10px]">
                                    {getInitials(announcement.author?.username)}
                                  </AvatarFallback>
                                </Avatar>
                                <span>{announcement.author?.username || 'Unknown'}</span>
                              </div>
                              <span className="text-slate-400 text-sm flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                {formatDate(announcement.createdAt)}
                              </span>
                              <span className="text-slate-400 text-sm flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                {announcement.readCount ?? 0} views
                              </span>
                            </div>
                          </button>

                          {canDelete && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={handleDelete}
                              className="text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                              title="Delete announcement"
                              aria-label="Delete announcement"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-8">
              <Button
                onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                disabled={pagination.page === 1}
                variant="outline"
                className="border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Previous
              </Button>
              <span className="text-sm text-slate-600 px-2">
                Page {pagination.page} of {pagination.pages}
              </span>
              <Button
                onClick={() => setPagination(prev => ({ ...prev, page: Math.min(pagination.pages, prev.page + 1) }))}
                disabled={pagination.page === pagination.pages}
                variant="outline"
                className="border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Announcements;
