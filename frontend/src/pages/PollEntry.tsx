import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getParties, getPollsters, createPoll } from '../lib/api';
import type { CreatePollRequest } from '../../../shared/types';

export default function PollEntry() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: parties = [] } = useQuery({
    queryKey: ['parties'],
    queryFn: getParties,
  });

  const { data: pollsters = [] } = useQuery({
    queryKey: ['pollsters'],
    queryFn: getPollsters,
  });

  const [formData, setFormData] = useState({
    pollsterId: '',
    publishDate: new Date().toISOString().split('T')[0],
    fieldworkStart: '',
    fieldworkEnd: '',
    sampleSize: '',
    methodology: '',
    sourceUrl: '',
  });

  const [results, setResults] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: createPoll,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['polls'] });
      navigate('/');
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const pollResults = Object.entries(results)
      .filter(([_, value]) => value !== '' && parseFloat(value) > 0)
      .map(([partyId, percentage]) => ({
        partyId,
        percentage: parseFloat(percentage),
      }));

    if (pollResults.length === 0) {
      setError('Dodaj wyniki dla co najmniej jednej partii');
      return;
    }

    const totalPercentage = pollResults.reduce((sum, r) => sum + r.percentage, 0);
    if (totalPercentage > 100) {
      setError(`Suma procentów (${totalPercentage.toFixed(1)}%) przekracza 100%`);
      return;
    }

    const payload: CreatePollRequest = {
      pollsterId: formData.pollsterId,
      publishDate: formData.publishDate,
      fieldworkStart: formData.fieldworkStart || undefined,
      fieldworkEnd: formData.fieldworkEnd || undefined,
      sampleSize: formData.sampleSize ? parseInt(formData.sampleSize, 10) : undefined,
      methodology: formData.methodology || undefined,
      sourceUrl: formData.sourceUrl || undefined,
      results: pollResults,
    };

    mutation.mutate(payload);
  };

  const totalPercentage = Object.values(results).reduce(
    (sum, v) => sum + (parseFloat(v) || 0),
    0
  );

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-red-100 rounded-xl">
            <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Nowy sondaż</h1>
        </div>
        <p className="text-gray-500">Wprowadź dane nowego badania opinii publicznej</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Info Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Informacje podstawowe
            </h2>
          </div>
          <div className="p-6 space-y-6">
            {/* Pollster */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sondażownia <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={formData.pollsterId}
                onChange={(e) => setFormData({ ...formData, pollsterId: e.target.value })}
                className="input-field"
              >
                <option value="">Wybierz sondażownię...</option>
                {pollsters.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Data publikacji <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.publishDate}
                  onChange={(e) => setFormData({ ...formData, publishDate: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Początek badania
                </label>
                <input
                  type="date"
                  value={formData.fieldworkStart}
                  onChange={(e) => setFormData({ ...formData, fieldworkStart: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Koniec badania
                </label>
                <input
                  type="date"
                  value={formData.fieldworkEnd}
                  onChange={(e) => setFormData({ ...formData, fieldworkEnd: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            {/* Sample & Methodology */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Wielkość próby
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={formData.sampleSize}
                    onChange={(e) => setFormData({ ...formData, sampleSize: e.target.value })}
                    placeholder="np. 1000"
                    className="input-field pl-12"
                  />
                  <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Metodologia
                </label>
                <select
                  value={formData.methodology}
                  onChange={(e) => setFormData({ ...formData, methodology: e.target.value })}
                  className="input-field"
                >
                  <option value="">Wybierz metodę...</option>
                  <option value="CATI">CATI (telefoniczne)</option>
                  <option value="CAWI">CAWI (online)</option>
                  <option value="CAPI">CAPI (bezpośrednie)</option>
                  <option value="Mixed">Mieszana</option>
                </select>
              </div>
            </div>

            {/* Source URL */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Link do źródła
              </label>
              <div className="relative">
                <input
                  type="url"
                  value={formData.sourceUrl}
                  onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
                  placeholder="https://..."
                  className="input-field pl-12"
                />
                <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Party Results Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Wyniki partii
            </h2>
            <div className={`px-3 py-1 rounded-full text-sm font-medium ${
              totalPercentage > 100
                ? 'bg-red-100 text-red-700'
                : totalPercentage > 0
                ? 'bg-green-100 text-green-700'
                : 'bg-gray-100 text-gray-600'
            }`}>
              Suma: {totalPercentage.toFixed(1)}%
            </div>
          </div>
          <div className="p-6">
            <div className="grid gap-4">
              {parties
                .filter((p) => p.id !== 'mniejszosc-niemiecka')
                .map((party) => (
                  <div
                    key={party.id}
                    className="flex items-center gap-4 p-3 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors"
                  >
                    <div
                      className="w-4 h-4 rounded-full ring-2 ring-offset-2 ring-gray-100 flex-shrink-0"
                      style={{ backgroundColor: party.color }}
                    />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-900">{party.name}</span>
                      <span className="text-xs text-gray-400 ml-2">({party.shortName})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={results[party.id] || ''}
                        onChange={(e) =>
                          setResults({ ...results, [party.id]: e.target.value })
                        }
                        placeholder="0.0"
                        className="w-20 px-3 py-2 text-right border border-gray-200 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all"
                      />
                      <span className="text-gray-400 text-sm w-4">%</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl animate-fade-in">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* Submit Buttons */}
        <div className="flex gap-4">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex-1 btn-primary flex items-center justify-center gap-2 py-3 disabled:opacity-50"
          >
            {mutation.isPending ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Zapisywanie...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Zapisz sondaż
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-secondary px-8"
          >
            Anuluj
          </button>
        </div>
      </form>
    </div>
  );
}
