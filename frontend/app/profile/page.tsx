'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AlertBanner, Button, Card, Input, Textarea } from '@/components/ui/primitives';
import { formatEnumLabel } from '@/lib/utils';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [universityOrOrg, setUniversityOrOrg] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || '');
    setPhone(user.profile?.phone || '');
    setLocation(user.profile?.location || '');
    setUniversityOrOrg(user.profile?.universityOrOrg || '');
    setHeadline(user.profile?.headline || '');
    setBio(user.profile?.bio || '');
    setLinkedinUrl(user.profile?.linkedinUrl || '');
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await apiRequest('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          phone: phone || null,
          location: location || null,
          universityOrOrg: universityOrOrg || null,
          headline: headline || null,
          bio: bio || null,
          linkedinUrl: linkedinUrl || null,
        }),
      });
      await refreshUser();
      setFeedback({ tone: 'success', msg: 'Profile updated in PostgreSQL successfully.' });
    } catch (err) {
      setFeedback({
        tone: 'error',
        msg: err instanceof Error ? err.message : 'Unable to save profile',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell>
      <Card className="p-6">
        <div className="border-b border-slate-100 pb-4">
          <h1 className="text-xl font-bold text-navy">Profile &amp; Account Details</h1>
          <p className="text-xs text-slate-500">
            Role: {user ? formatEnumLabel(user.role) : '—'} &middot; Email: {user?.email || '—'}
          </p>
        </div>

        {feedback ? (
          <AlertBanner tone={feedback.tone} message={feedback.msg} className="mt-4" />
        ) : null}

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Full Name</label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Phone</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 ..." />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Location</label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">
                University / Organization
              </label>
              <Input
                value={universityOrOrg}
                onChange={(e) => setUniversityOrOrg(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Headline</label>
            <Input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g., B.Tech CSE Student / Talent Acquisition Lead"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">LinkedIn URL</label>
            <Input
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Bio</label>
            <Textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
          </div>

          <Button type="submit" disabled={saving || !user}>
            {saving ? 'Saving...' : 'Save Profile'}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
}
