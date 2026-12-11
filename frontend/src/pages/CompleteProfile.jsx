import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { userAPI } from '@/services/api';
import { normalizeSkills } from '@/utils/skillUtils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function CompleteProfile() {
  const navigate = useNavigate();
  const { user, clerkUser, refreshUser } = useAuth();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    username: '',
    phone: '',
    dob: '',
    gender: '',
    address: '',
    skills: '',
    bio: '',
    profileimage: null,
  });

  useEffect(() => {
    if (!user) return;
    if (user.profileCompleted === true) { navigate('/home', { replace: true }); return; }
    setForm((p) => ({
      ...p,
      username: user.username || clerkUser?.username || clerkUser?.fullName || '',
      phone: user.phone || '',
      dob: user.dob ? new Date(user.dob).toISOString().slice(0,10) : '',
      gender: user.gender || '',
      address: user.address || '',
      skills: normalizeSkills(user.skills).join(', '),
      bio: user.bio || '',
    }));
  }, [user, clerkUser, navigate]);

  const skillBadges = useMemo(() => normalizeSkills(form.skills), [form.skills]);

  const onChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'profileimage') setForm((p) => ({ ...p, profileimage: files?.[0] || null }));
    else setForm((p) => ({ ...p, [name]: value }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const missing = [];
    if (!form.username.trim()) missing.push('username');
    if (!form.phone.trim()) missing.push('phone');
    if (!form.dob) missing.push('date of birth');
    if (!form.gender) missing.push('gender');
    if (!form.address.trim()) missing.push('address');
    if (skillBadges.length === 0) missing.push('skills');
    if (missing.length) return toast.error(`Please fill: ${missing.join(', ')}`);

    setSaving(true);
    try {
      const payload = { ...form, skills: skillBadges };
      const res = await userAPI.completeProfile(payload);
      if (res?.success) {
        toast.success('Profile completed');
        await refreshUser?.();
        navigate('/home', { replace: true });
      } else {
        toast.error(res?.message || 'Failed to complete profile');
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to complete profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Complete your profile</h1>
          <p className="text-sm text-slate-600 mt-1">We need a few details before you continue. This helps personalize your EduHub experience.</p>
        </div>
        <Card className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <form onSubmit={submit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="username">Full name / Username *</Label>
                <Input id="username" name="username" value={form.username} onChange={onChange} placeholder="Your name" className="border-slate-300" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone number *</Label>
                <Input id="phone" name="phone" value={form.phone} onChange={onChange} placeholder="Phone number" className="border-slate-300" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dob">Date of birth *</Label>
                <Input id="dob" name="dob" type="date" value={form.dob} onChange={onChange} className="border-slate-300" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="gender">Gender *</Label>
                <select id="gender" name="gender" value={form.gender} onChange={onChange} className="w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400">
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="address">Address *</Label>
              <textarea id="address" name="address" value={form.address} onChange={onChange} placeholder="Your address" className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 min-h-[90px]" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="skills">Skills * (comma-separated)</Label>
              <Input id="skills" name="skills" value={form.skills} onChange={onChange} placeholder="e.g. React, Python, SQL" className="border-slate-300" />
              {skillBadges.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {skillBadges.map((s) => (
                    <Badge key={s} variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">{s}</Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bio">Bio (optional)</Label>
              <textarea id="bio" name="bio" value={form.bio} onChange={onChange} placeholder="A short bio" className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400 min-h-[80px]" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profileimage">Profile photo (optional)</Label>
              <Input id="profileimage" name="profileimage" type="file" accept="image/*" onChange={onChange} className="border-slate-300" />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="submit" disabled={saving} className="bg-slate-900 hover:bg-slate-800 text-white">
                {saving ? 'Saving...' : 'Complete profile'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}