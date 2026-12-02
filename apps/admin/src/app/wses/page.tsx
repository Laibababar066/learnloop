'use client';

import { useEffect, useState } from 'react';
import { adminPath } from '../../lib/admin-path';

interface ComponentRank {
  component: string;
  score: number;
  verified: number;
  implemented: number;
  partial: number;
  planned: number;
  requirements: number;
}

interface Assessment {
  overallScore: number;
  weightedCoverage: number;
  totalRequirements: number;
  components: ComponentRank[];
}

export default function WsesDashboardPage() {
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(adminPath('/api/wses'), { credentials: 'include' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Assessment could not be loaded.');
        setAssessment(data.assessment);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Assessment could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
      <a href={adminPath('/')} className="text-xs text-muted underline">Admin home</a>
      <header className="border-b border-line pb-4 mt-4 mb-6">
        <p className="text-xs uppercase text-muted">Development Activity 5</p>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-2">WSES Assessment</h1>
        <p className="text-sm text-muted mt-2">Weighted security requirement coverage and component rankings.</p>
      </header>

      {loading ? (
        <p className="text-sm text-muted" role="status">Calculating assessment…</p>
      ) : error ? (
        <p className="text-sm text-danger" role="alert">{error}</p>
      ) : assessment ? (
        <div className="space-y-8">
          <section className="border-b border-line pb-6">
            <p className="text-sm text-muted">Overall weighted score</p>
            <p className="font-serif text-5xl font-bold mt-1">{assessment.overallScore}<span className="text-2xl">/100</span></p>
            <p className="text-sm text-muted mt-2">Based on {assessment.totalRequirements} SR-01 to SR-32 requirements.</p>
          </section>

          <section aria-labelledby="ranking-heading">
            <h2 id="ranking-heading" className="font-serif text-xl font-bold mb-4">Component rankings</h2>
            <ol className="list-none p-0 m-0 divide-y divide-line">
              {assessment.components.map((item, index) => (
                <li key={item.component} className="py-4">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-semibold"><span className="text-muted mr-2">#{index + 1}</span>{item.component}</p>
                    <p className="font-serif text-xl font-bold">{Math.round(item.score * 100)}%</p>
                  </div>
                  <div className="h-2 border border-line mt-3" aria-label={`${item.component} score ${Math.round(item.score * 100)} percent`}>
                    <div className="h-full bg-accent" style={{ width: `${Math.round(item.score * 100)}%` }} />
                  </div>
                  <p className="text-xs text-muted mt-2">
                    {item.requirements} requirements · {item.verified} verified · {item.implemented} implemented · {item.partial} partial · {item.planned} planned
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : null}
    </main>
  );
}
