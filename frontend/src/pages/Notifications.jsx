import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout/Layout';
import { notificationAPI } from '@/services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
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
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: n.readAt || new Date().toISOString() } : n)));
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
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
            <div>
              <p className="text-sm font-medium text-slate-500 mb-1">Inbox</p>
              <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Notifications</h1>
              <p className="text-sm text-slate-600 mt-1">
                {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : 'You are all caught up.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={load} disabled={loading} className="border-slate-300 text-slate-700 hover:bg-slate-50">
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button variant="outline" onClick={markAll} disabled={markingAll || unreadCount === 0} className="border-slate-300 text-slate-700 hover:bg-slate-50">
                <CheckCheck className="h-4 w-4 mr-2" />
                {markingAll ? 'Marking...' : 'Mark all read'}
              </Button>
            </div>
          </div>

          <Card className="border-slate-200 bg-white rounded-xl shadow-sm overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-white px-6 py-4">
              <div className="flex items-center justify-between gap-3">
                <CardTitle className="text-base text-slate-900 flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-100">
                    <Bell className="h-4 w-4 text-slate-700" />
                  </span>
                  Recent notifications
                </CardTitle>
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">{items.length}</span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-6"><WidgetSkeleton lines={5} /></div>
              ) : error ? (
                <div className="p-6"><ErrorState message={error} onRetry={load} /></div>
              ) : items.length === 0 ? (
                <div className="p-8">
                  <EmptyState title="No notifications" description="When something important happens, you'll see it here." icon={Bell} />
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {items.map((n) => {
                    const unread = !n.readAt;
                    return (
                      <li key={n._id}>
                        <button
                          onClick={() => markOne(n._id, n.link)}
                          className={`w-full text-left px-6 py-4 transition-colors hover:bg-slate-50 ${unread ? 'bg-slate-50/70' : 'bg-white'}`}
                        >
                          <div className="flex items-start gap-3">
                            <span className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${unread ? 'bg-slate-800' : 'bg-transparent border border-slate-200'}`} aria-hidden="true" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <p className={`text-sm ${unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{n.title}</p>
                                <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                                  {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                                </span>
                              </div>
                              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                              {n.link && <p className="text-xs text-slate-500 mt-2">Click to view details</p>}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
