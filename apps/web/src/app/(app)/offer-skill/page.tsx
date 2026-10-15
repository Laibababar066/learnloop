'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, StepLoop, Textarea } from '@/components/ui';
import { useAuth } from '@/context/auth-context';

interface CourseOption {
  id: string;
  name: string;
  code: string;
  university: { shortName: string };
}

export default function OfferSkillPage() {
  const router = useRouter();
  const { user, csrfToken } = useAuth();
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [rate, setRate] = useState('');
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [available, setAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/courses')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Courses could not be loaded.');
        setCourses(Array.isArray(data.courses) ? data.courses : []);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Courses could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      router.push('/login');
      return;
    }
    if (!courseIds.length) {
      setError('Choose at least one subject you can help with.');
      return;
    }
    setSaving(true);
    setError('');
    const rateMinor = Math.round(Number(rate) * 100);
    try {
      const response = await fetch('/api/me/tutor-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({ headline, bio, hourlyRateMinor: rateMinor, courseIds, isAvailable: available }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your tutor profile could not be saved.');
      router.push('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your tutor profile could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <header className="border-b border-line pb-4">
        <h1 className="font-serif text-2xl font-bold">Offer a skill</h1>
        <p className="text-sm text-muted mt-1">Help classmates learn what you know.</p>
      </header>
      <StepLoop steps={['Your offer', 'Your subjects']} currentStep={courseIds.length ? 2 : 1} />
      {loading ? <p className="text-sm text-muted" role="status">Loading courses…</p> : (
        <form onSubmit={submit} className="space-y-4">
          <Input label="Short headline" value={headline} onChange={(event) => setHeadline(event.target.value)} required minLength={8} maxLength={100} placeholder="DSA, one concept at a time" />
          <Textarea label="About your teaching" value={bio} onChange={(event) => setBio(event.target.value)} required minLength={30} maxLength={1500} hint="Say what you can help with and how a session works." />
          <Input label="Hourly rate (PKR)" type="number" min="0" max="100000" step="1" value={rate} onChange={(event) => setRate(event.target.value)} required />
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Subjects you can teach</legend>
            <div className="max-h-64 overflow-y-auto border-y border-line divide-y divide-line">
              {courses.map((course) => (
                <label key={course.id} className="flex items-center gap-3 min-h-11 py-2 text-sm">
                  <input
                    type="checkbox"
                    checked={courseIds.includes(course.id)}
                    onChange={(event) => setCourseIds((current) => event.target.checked ? [...current, course.id] : current.filter((id) => id !== course.id))}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>{course.university.shortName} · {course.code} · {course.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex items-center gap-3 min-h-11 text-sm">
            <input type="checkbox" checked={available} onChange={(event) => setAvailable(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
            I’m available for new session requests
          </label>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <Button type="submit" isLoading={saving}>Save teaching profile</Button>
        </form>
      )}
    </div>
  );
}