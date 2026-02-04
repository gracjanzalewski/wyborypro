import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getParties, getPollsters,
  createParty, updateParty, deleteParty,
  createPollster, updatePollster, deletePollster,
  importPolls,
  type Party, type CreatePartyRequest,
  type Pollster, type CreatePollsterRequest
} from '../lib/api';
import type { CreatePollRequest } from '../../../shared/types';

type Tab = 'parties' | 'pollsters' | 'import' | 'api' | 'docs';

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<Tab>('parties');

  const { data: parties = [] } = useQuery({
    queryKey: ['parties'],
    queryFn: getParties,
  });

  const { data: pollsters = [] } = useQuery({
    queryKey: ['pollsters'],
    queryFn: getPollsters,
  });

  const tabs = [
    { id: 'parties' as Tab, label: 'Partie', icon: PartyIcon, count: parties.length },
    { id: 'pollsters' as Tab, label: 'Sondażownie', icon: PollsterIcon, count: pollsters.length },
    { id: 'import' as Tab, label: 'Import', icon: ImportIcon },
    { id: 'api' as Tab, label: 'Klucze API', icon: KeyIcon },
    { id: 'docs' as Tab, label: 'Dokumentacja', icon: DocsIcon },
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-purple-100 rounded-xl">
            <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Panel administracyjny</h1>
        </div>
        <p className="text-gray-500">Zarządzaj partiami, sondażowniami i importuj dane</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6">
        <div className="flex overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  isActive
                    ? 'border-red-500 text-red-600 bg-red-50/50'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-red-500' : 'text-gray-400'}`} />
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-xs ${
                    isActive ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="animate-fade-in">
        {activeTab === 'parties' && <PartiesTab parties={parties} />}
        {activeTab === 'pollsters' && <PollstersTab pollsters={pollsters} />}
        {activeTab === 'import' && <ImportTab parties={parties} pollsters={pollsters} />}
        {activeTab === 'api' && <ApiKeysTab />}
        {activeTab === 'docs' && <DocsTab />}
      </div>
    </div>
  );
}

function PartiesTab({ parties }: { parties: Party[] }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [formData, setFormData] = useState<CreatePartyRequest>({
    id: '',
    name: '',
    shortName: '',
    color: '#3B82F6',
    isCoalition: false,
    thresholdPercent: 5,
  });

  const createMutation = useMutation({
    mutationFn: createParty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parties'] });
      setShowForm(false);
      setFormData({ id: '', name: '', shortName: '', color: '#3B82F6', isCoalition: false, thresholdPercent: 5 });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreatePartyRequest> }) => updateParty(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parties'] });
      setEditingParty(null);
      setFormData({ id: '', name: '', shortName: '', color: '#3B82F6', isCoalition: false, thresholdPercent: 5 });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteParty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parties'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingParty) {
      updateMutation.mutate({ id: editingParty.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (party: Party) => {
    setEditingParty(party);
    setFormData({
      id: party.id,
      name: party.name,
      shortName: party.shortName,
      color: party.color,
      isCoalition: party.isCoalition,
      thresholdPercent: party.thresholdPercent,
    });
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingParty(null);
    setFormData({ id: '', name: '', shortName: '', color: '#3B82F6', isCoalition: false, thresholdPercent: 5 });
  };

  const isFormPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Create/Edit Party Form */}
      {showForm ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">
              {editingParty ? 'Edytuj partię' : 'Nowa partia'}
            </h2>
            <button onClick={handleCancelForm} className="text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ID {editingParty ? '(niezmienne)' : '(opcjonalne)'}
                </label>
                <input
                  type="text"
                  value={formData.id}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  placeholder="np. nowa-partia"
                  className="input-field"
                  disabled={!!editingParty}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Kolor</label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-12 h-10 rounded-lg border border-gray-200 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="input-field flex-1"
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nazwa <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Pełna nazwa partii"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Skrót <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={formData.shortName}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  placeholder="np. NP"
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Próg wyborczy (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.thresholdPercent}
                  onChange={(e) => setFormData({ ...formData, thresholdPercent: Number(e.target.value) })}
                  className="input-field"
                />
              </div>
              <div className="flex items-center pt-6">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isCoalition}
                    onChange={(e) => setFormData({ ...formData, isCoalition: e.target.checked })}
                    className="w-5 h-5 text-red-600 rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-700">Koalicja (próg 8%)</span>
                </label>
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={isFormPending}
                className="btn-primary flex items-center gap-2"
              >
                {isFormPending ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {editingParty ? 'Zapisz zmiany' : 'Dodaj partię'}
              </button>
              <button type="button" onClick={handleCancelForm} className="btn-secondary">
                Anuluj
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full p-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-500 hover:border-red-300 hover:text-red-500 transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Dodaj nową partię
        </button>
      )}

      {/* Parties List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <PartyIcon className="w-5 h-5 text-gray-400" />
              Partie polityczne
            </h2>
            <span className="text-sm text-gray-500">{parties.length} partii</span>
          </div>
        </div>
        <div className="divide-y divide-gray-50">
          {parties.map((party, index) => (
            <div
              key={party.id}
              className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors animate-fade-in group"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div
                className="w-10 h-10 rounded-xl ring-4 ring-offset-2 ring-gray-200 flex-shrink-0 shadow-lg"
                style={{ backgroundColor: party.color }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900">{party.name}</span>
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full text-xs font-medium">
                    {party.shortName}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                  <span className="font-mono text-xs bg-gray-50 px-2 py-0.5 rounded">{party.id}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <div className="text-center">
                  <div className="text-lg font-semibold text-gray-900">{party.thresholdPercent}%</div>
                  <div className="text-xs text-gray-400">próg</div>
                </div>
                {party.isCoalition && (
                  <span className="px-2 py-1 bg-amber-50 text-amber-700 rounded-lg text-xs font-medium">
                    Koalicja
                  </span>
                )}
                <button
                  onClick={() => handleEdit(party)}
                  className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  title="Edytuj partię"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => {
                    if (confirm(`Czy na pewno chcesz usunąć partię "${party.name}"?`)) {
                      deleteMutation.mutate(party.id);
                    }
                  }}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  title="Usuń partię"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PollstersTab({ pollsters }: { pollsters: Pollster[] }) {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingPollster, setEditingPollster] = useState<Pollster | null>(null);
  const [formData, setFormData] = useState<CreatePollsterRequest>({
    id: '',
    name: '',
    shortName: '',
    website: '',
  });

  const createMutation = useMutation({
    mutationFn: createPollster,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pollsters'] });
      setShowForm(false);
      setFormData({ id: '', name: '', shortName: '', website: '' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreatePollsterRequest> }) => updatePollster(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pollsters'] });
      setEditingPollster(null);
      setFormData({ id: '', name: '', shortName: '', website: '' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deletePollster,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pollsters'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPollster) {
      updateMutation.mutate({ id: editingPollster.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (pollster: Pollster) => {
    setEditingPollster(pollster);
    setFormData({
      id: pollster.id,
      name: pollster.name,
      shortName: pollster.shortName,
      website: pollster.website || '',
    });
    setShowForm(true);
  };

  const handleCancelForm = () => {
    setShowForm(false);
    setEditingPollster(null);
    setFormData({ id: '', name: '', shortName: '', website: '' });
  };

  const isFormPending = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Create/Edit Pollster Form */}
      {showForm ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">
              {editingPollster ? 'Edytuj sondażownię' : 'Nowa sondażownia'}
            </h2>
            <button onClick={handleCancelForm} className="text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  ID {editingPollster ? '(niezmienne)' : '(opcjonalne)'}
                </label>
                <input
                  type="text"
                  value={formData.id}
                  onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                  placeholder="np. cbos"
                  className="input-field"
                  disabled={!!editingPollster}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Strona WWW</label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://..."
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nazwa <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Pełna nazwa sondażowni"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Skrót <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={formData.shortName}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  placeholder="np. CBOS"
                  className="input-field"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                disabled={isFormPending}
                className="btn-primary flex items-center gap-2"
              >
                {isFormPending ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {editingPollster ? 'Zapisz zmiany' : 'Dodaj sondażownię'}
              </button>
              <button type="button" onClick={handleCancelForm} className="btn-secondary">
                Anuluj
              </button>
            </div>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full p-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-500 hover:border-blue-300 hover:text-blue-500 transition-colors flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Dodaj nową sondażownię
        </button>
      )}

      {/* Pollsters List */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pollsters.map((pollster, index) => (
          <div
            key={pollster.id}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 card-hover animate-fade-in group relative"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => handleEdit(pollster)}
                className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
                title="Edytuj"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </button>
              <button
                onClick={() => {
                  if (confirm(`Czy na pewno chcesz usunąć sondażownię "${pollster.name}"?`)) {
                    deleteMutation.mutate(pollster.id);
                  }
                }}
                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                title="Usuń"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-blue-50 rounded-xl">
                <PollsterIcon className="w-6 h-6 text-blue-600" />
              </div>
              <span className="font-mono text-xs bg-gray-50 text-gray-500 px-2 py-1 rounded">
                {pollster.id}
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">{pollster.name}</h3>
            <p className="text-sm text-gray-500 mb-4">{pollster.shortName}</p>
            {pollster.website ? (
              <a
                href={pollster.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium group/link"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                <span className="group-hover/link:underline">Odwiedź stronę</span>
              </a>
            ) : (
              <span className="text-sm text-gray-400">Brak strony</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ImportTab({ parties, pollsters }: { parties: Party[]; pollsters: Array<{ id: string; name: string; shortName: string }> }) {
  const queryClient = useQueryClient();
  const [jsonInput, setJsonInput] = useState('');
  const [importResult, setImportResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleImport = async () => {
    setIsImporting(true);
    setImportResult(null);

    try {
      const data = JSON.parse(jsonInput);
      const polls: CreatePollRequest[] = Array.isArray(data) ? data : [data];
      const result = await importPolls(polls);
      setImportResult(result);
      if (result.imported > 0) {
        queryClient.invalidateQueries({ queryKey: ['polls'] });
        setJsonInput('');
      }
    } catch (err) {
      setImportResult({ imported: 0, errors: [`Błąd parsowania JSON: ${err}`] });
    } finally {
      setIsImporting(false);
    }
  };

  const exampleJson = JSON.stringify([
    {
      pollsterId: "cbos",
      publishDate: "2026-02-01",
      sampleSize: 1000,
      methodology: "CATI",
      results: [
        { partyId: "pis", percentage: 32.5 },
        { partyId: "ko", percentage: 28.0 },
        { partyId: "td", percentage: 12.0 },
        { partyId: "konfederacja", percentage: 10.5 },
        { partyId: "lewica", percentage: 8.0 }
      ]
    }
  ], null, 2);

  return (
    <div className="space-y-6">
      {/* Import Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <ImportIcon className="w-5 h-5 text-gray-400" />
            Import sondaży (JSON)
          </h2>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Wklej dane JSON
            </label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder={exampleJson}
              rows={12}
              className="input-field font-mono text-sm"
            />
          </div>

          {importResult && (
            <div className={`p-4 rounded-xl ${importResult.errors.length > 0 ? 'bg-amber-50 border border-amber-200' : 'bg-green-50 border border-green-200'}`}>
              <div className="flex items-center gap-2 mb-2">
                {importResult.imported > 0 && (
                  <span className="text-green-700 font-medium">
                    Zaimportowano {importResult.imported} sondaży
                  </span>
                )}
              </div>
              {importResult.errors.length > 0 && (
                <div className="text-amber-700 text-sm space-y-1">
                  {importResult.errors.map((err, i) => (
                    <div key={i}>• {err}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleImport}
            disabled={!jsonInput.trim() || isImporting}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            {isImporting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            )}
            Importuj
          </button>
        </div>
      </div>

      {/* Reference Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Parties Reference */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <h3 className="font-semibold text-gray-900">Dostępne ID partii</h3>
          </div>
          <div className="p-4 max-h-64 overflow-y-auto">
            <div className="flex flex-wrap gap-2">
              {parties.map((party) => (
                <div
                  key={party.id}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg text-sm"
                >
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: party.color }} />
                  <code className="font-mono text-xs">{party.id}</code>
                  <span className="text-gray-400">({party.shortName})</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pollsters Reference */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
            <h3 className="font-semibold text-gray-900">Dostępne ID sondażowni</h3>
          </div>
          <div className="p-4 max-h-64 overflow-y-auto">
            <div className="flex flex-wrap gap-2">
              {pollsters.map((pollster) => (
                <div
                  key={pollster.id}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg text-sm"
                >
                  <code className="font-mono text-xs">{pollster.id}</code>
                  <span className="text-gray-400">({pollster.shortName})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* JSON Format Help */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white">
        <h3 className="text-lg font-semibold mb-4">Format JSON</h3>
        <pre className="bg-slate-700/50 rounded-xl p-4 overflow-x-auto text-sm font-mono">
{exampleJson}
        </pre>
        <p className="text-slate-400 text-sm mt-4">
          Możesz importować pojedynczy sondaż (obiekt) lub wiele sondaży (tablica obiektów).
        </p>
      </div>
    </div>
  );
}

function ApiKeysTab() {
  const [copied, setCopied] = useState(false);

  const copyKey = () => {
    navigator.clipboard.writeText('test-key');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Test Key Card */}
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-amber-200 bg-amber-100/50">
          <h2 className="font-semibold text-amber-900 flex items-center gap-2">
            <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Klucz testowy (Development)
          </h2>
        </div>
        <div className="p-6">
          <div className="flex items-center gap-4">
            <div className="flex-1 bg-white rounded-xl border border-amber-200 p-4 font-mono text-lg">
              test-key
            </div>
            <button
              onClick={copyKey}
              className={`p-4 rounded-xl transition-all ${
                copied
                  ? 'bg-green-100 text-green-600'
                  : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              }`}
            >
              {copied ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                </svg>
              )}
            </button>
          </div>
          <p className="text-sm text-amber-700 mt-4">
            Ten klucz jest przeznaczony wyłącznie do użytku deweloperskiego.
            W produkcji należy wygenerować bezpieczne klucze API.
          </p>
        </div>
      </div>

      {/* Production Keys */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <KeyIcon className="w-5 h-5 text-gray-400" />
            Klucze produkcyjne
          </h2>
          <button className="btn-primary text-sm py-2 px-4 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nowy klucz
          </button>
        </div>
        <div className="p-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <KeyIcon className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-500 mb-2">Brak kluczy produkcyjnych</p>
          <p className="text-sm text-gray-400">Wygeneruj klucz API dla integracji OpenClaw</p>
        </div>
      </div>
    </div>
  );
}

function DocsTab() {
  const endpoints = [
    { method: 'GET', path: '/api/v1/polls', desc: 'Lista sondaży (paginacja)', category: 'Sondaże' },
    { method: 'POST', path: '/api/v1/polls/create', desc: 'Utwórz nowy sondaż', category: 'Sondaże' },
    { method: 'GET', path: '/api/v1/polls/:id', desc: 'Szczegóły sondażu', category: 'Sondaże' },
    { method: 'PUT', path: '/api/v1/polls/:id', desc: 'Aktualizuj sondaż', category: 'Sondaże' },
    { method: 'DELETE', path: '/api/v1/polls/:id', desc: 'Usuń sondaż', category: 'Sondaże' },
    { method: 'GET', path: '/api/v1/parties', desc: 'Lista partii', category: 'Partie' },
    { method: 'POST', path: '/api/v1/parties', desc: 'Utwórz partię', category: 'Partie' },
    { method: 'PUT', path: '/api/v1/parties/:id', desc: 'Aktualizuj partię', category: 'Partie' },
    { method: 'DELETE', path: '/api/v1/parties/:id', desc: 'Usuń partię', category: 'Partie' },
    { method: 'GET', path: '/api/v1/graphics/:pollId/bar-chart', desc: 'Wykres słupkowy PNG', category: 'Grafiki' },
    { method: 'GET', path: '/api/v1/graphics/:pollId/bar-chart-animated', desc: 'Animowany wykres MP4/WebM', category: 'Grafiki' },
    { method: 'GET', path: '/api/v1/graphics/:pollId/pie-chart', desc: 'Wykres kołowy PNG', category: 'Grafiki' },
    { method: 'GET', path: '/api/v1/calculations/aggregates/monthly', desc: 'Poll-of-polls (miesiąc)', category: 'Kalkulacje' },
    { method: 'POST', path: '/api/v1/query', desc: 'Zapytanie NL (OpenClaw)', category: 'AI' },
    { method: 'POST', path: '/api/v1/webhooks', desc: 'Zarejestruj webhook', category: 'Webhooks' },
    { method: 'GET', path: '/api/v1/webhooks', desc: 'Lista webhooków', category: 'Webhooks' },
  ];

  const categories = ['Sondaże', 'Partie', 'Grafiki', 'Kalkulacje', 'AI', 'Webhooks'];

  const methodColors: Record<string, string> = {
    GET: 'bg-green-100 text-green-700',
    POST: 'bg-blue-100 text-blue-700',
    PUT: 'bg-amber-100 text-amber-700',
    DELETE: 'bg-red-100 text-red-700',
  };

  return (
    <div className="space-y-6">
      {/* Auth Info */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          Autoryzacja
        </h3>
        <p className="text-slate-300 mb-4">Wszystkie endpointy wymagają autoryzacji przez nagłówek Bearer:</p>
        <div className="bg-slate-700/50 rounded-xl p-4 font-mono text-sm">
          <span className="text-slate-400">Authorization:</span>{' '}
          <span className="text-green-400">Bearer</span>{' '}
          <span className="text-amber-400">YOUR_API_KEY</span>
        </div>
      </div>

      {/* Endpoints by Category */}
      {categories.map((category) => {
        const categoryEndpoints = endpoints.filter((e) => e.category === category);
        return (
          <div key={category} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
              <h2 className="font-semibold text-gray-900">{category}</h2>
            </div>
            <div className="divide-y divide-gray-50">
              {categoryEndpoints.map((endpoint, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <span className={`px-2 py-1 rounded text-xs font-bold ${methodColors[endpoint.method]}`}>
                    {endpoint.method}
                  </span>
                  <code className="flex-1 text-sm font-mono text-gray-700">{endpoint.path}</code>
                  <span className="text-sm text-gray-500">{endpoint.desc}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Example */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h2 className="font-semibold text-gray-900">Przykład zapytania</h2>
        </div>
        <div className="p-6">
          <pre className="bg-slate-900 text-slate-100 rounded-xl p-4 overflow-x-auto text-sm font-mono">
{`curl -X POST http://localhost:8000/api/v1/polls/create \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer test-key" \\
  -d '{
    "pollsterId": "cbos",
    "publishDate": "2026-02-01",
    "sampleSize": 1000,
    "methodology": "CATI",
    "results": [
      { "partyId": "pis", "percentage": 32.5 },
      { "partyId": "ko", "percentage": 28.0 },
      { "partyId": "td", "percentage": 12.0 }
    ]
  }'`}
          </pre>
        </div>
      </div>
    </div>
  );
}

// Icons
function PartyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

function PollsterIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  );
}

function KeyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
    </svg>
  );
}

function DocsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

function ImportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
  );
}
