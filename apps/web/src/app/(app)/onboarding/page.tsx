'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Select, StepLoop, SegmentedTabs } from '@/components/ui';
import { useAuth } from '@/context/auth-context';

interface ProgramOption {
  id: string;
  name: string;
  code: string;
}

interface UniversityOption {
  id: string;
  name: string;
  shortName: string;
  programs: ProgramOption[];
}

const MODE_TABS = [
  { id: 'LEARNING', label: 'Learning' },
  { id: 'TEACHING', label: 'Teaching' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { user, csrfToken, refresh, isLoading: authLoading } = useAuth();
  const [universities, setUniversities] = useState<UniversityOption[]>([]);
  const [universityId, setUniversityId] = useState('');
  const [programId, setProgramId] = useState('');
  const [semester, setSemester] = useState('');
  const [mode, setMode] = useState('LEARNING');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login');
  }, [authLoading, user, router]);

  useEffect(() => {
    fetch('/api/onboarding/options')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Study options could not be loaded.');
        setUniversities(Array.isArray(data.universities) ? data.universities : []);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Study options could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  const selectedUniversity = universities.find((university) => university.id === universityId);
  const programs = selectedUniversity?.programs ?? [];

  function continueToMode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!universityId || !programId || !semester) {
      setError('Choose your university, degree, and semester to continue.');
      return;
    }
    setStep(2);
  }

  async function finish() {
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        credentials: 'include',
        body: JSON.stringify({
          universityId,
          programId,
          semester: Number(semester),
          mode,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Your study details could not be saved.');
      await refresh();
      router.push('/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your study details could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || !user) return <p className="max-w-2xl mx-auto px-4 py-8 text-sm text-muted" role="status">Preparing your profile…</p>;

  return (
    <div className="max-w-xl mx-auto px-4 py-6 md:py-10 space-y-7">
      <header>
        <p className="text-xs text-muted">A couple details, then you’re in.</p>
        <h1 className="font-serif text-2xl font-bold text-ink mt-1">Set up your study profile</h1>
      </header>
      <StepLoop steps={['Your campus', 'Your mode']} currentStep={step} className="max-w-md" />

      {loading ? (
        <p className="text-sm text-muted" role="status">Loading universities…</p>
      ) : error && universities.length === 0 ? (
        <p className="text-sm text-danger" role="alert">{error}</p>
      ) : step === 1 ? (
        <form onSubmit={continueToMode} className="space-y-4">
          <Select
            label="University"
            value={universityId}
            onChange={(event) => { setUniversityId(event.target.value); setProgramId(''); }}
            options={[{ value: '', label: 'Choose your university' }, ...universities.map((university) => ({ value: university.id, label: university.name }))]}
            required
          />
          <Select
            label="Degree program"
            value={programId}
            onChange={(event) => setProgramId(event.target.value)}
            disabled={!universityId}
            options={[{ value: '', label: 'Choose your program' }, ...programs.map((program) => ({ value: program.id, label: `${program.name} (${program.code})` }))]}
            required
          />
          <Select
            label="Current semester"
            value={semester}
            onChange={(event) => setSemester(event.target.value)}
            options={[{ value: '', label: 'Choose semester' }, ...Array.from({ length: 8 }, (_, index) => ({ value: String(index + 1), label: `Semester ${index + 1}` }))]}
            required
          />
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <Button type="submit">Continue</Button>
        </form>
      ) : (
        <section className="space-y-5">
          <div>
            <h2 className="font-serif text-lg font-bold">How are you using LearnLoop today?</h2>
            <p className="text-sm text-muted mt-1">You can switch any time. One account can do both.</p>
          </div>
          <SegmentedTabs tabs={MODE_TABS} activeId={mode} onChange={setMode} />
          <div className="border-l-2 border-accent pl-4 py-1">
            <p className="text-sm font-medium">{mode === 'LEARNING' ? 'Find notes, get help, and book a peer tutor.' : 'Share useful notes, answer questions, and offer tutoring.'}</p>
            <p className="text-xs text-muted mt-1">{selectedUniversity?.shortName} · {programs.find((program) => program.id === programId)?.name} · Semester {semester}</p>
          </div>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => setStep(1)}>Back</Button>
            <Button onClick={() => void finish()} isLoading={saving}>Finish profile</Button>
          </div>
        </section>
      )}
    </div>
  );
}