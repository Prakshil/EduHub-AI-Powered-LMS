import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout/Layout';
import { notificationAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, CheckCheck } from 'lucide-react';
import EmptyState from '@/components/ui-states/EmptyState';
import ErrorState from '@/components/ui-states/ErrorState';
import { WidgetSkeleton } from '@/components/ui-states/WidgetSkeleton';

export default function Notifications() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await notificationAPI.getMyNotifications({ page: 1, limit: 50 });
      setItems(res?.data?.notifications || []);
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markOne = async (id, link) => {
    try {
      await notificationAPI.markRead(id);
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)));
      if (link) navigate(link);
    } catch {
      // ignore
    }
  };

  const markAll = async () => {
    try {
      setMarkingAll(true);
      await notificationAPI.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = items.filter((n) => !n.readAt).length;

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
              <p className="text-sm text-slate-600 mt-1">{unreadCount} unread</p>
            </div>
            <Button variant="outline" onClick={markAll} disabled={markingAll || unreadCount === 0} className="border-slate-300 text-slate-700">
              <CheckCheck className="h-4 w-4 mr-2" />
              Mark all read
            </Button>
          </div>

          <Card className="border-slate-200 bg-white">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="text-base text-slate-900 flex items-center gap-2">
                <Bell className="h-4 w-4 text-slate-600" /> Inbox
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-6"><WidgetSkeleton lines={5} /></div>
              ) : error ? (
                <div className="p-6"><ErrorState message={error} onRetry={load} /></div>
              ) : items.length === 0 ? (
                <div className="p-6"><EmptyState title="No notifications" description="You're all caught up." icon={Bell} /></div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {items.map((n) => (
                    <li key={n._id}>
                      <button
                        onClick={() => markOne(n._id, n.link)}
                        className={`w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors ${!n.readAt ? 'bg-slate-50/60' : 'bg-white'}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className={`text-sm ${!n.readAt ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{n.title}</p>
                            <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                            <p className="text-xs text-slate-400 mt-2">{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</p>
                          </div>
                          {!n.readAt && <span className="mt-1 h-2.5 w-2.5 rounded-full bg-slate-700 shrink-0" aria-label="Unread" />}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
