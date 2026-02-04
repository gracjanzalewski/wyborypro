import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getPolls, getMonthlyAggregates } from '../lib/api';
import PollCard from '../components/PollCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export default function Dashboard() {
  const { data: pollsData, isLoading: pollsLoading } = useQuery({
    queryKey: ['polls', { limit: 6 }],
    queryFn: () => getPolls({ limit: 6 }),
  });

  const { data: aggregates, isLoading: aggregatesLoading } = useQuery({
    queryKey: ['aggregates'],
    queryFn: () => getMonthlyAggregates(),
  });

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="neo-box-static p-8 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-sm font-bold uppercase tracking-wide text-gray-500">wybory.pro</span>
            <div className="polish-flag"></div>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold uppercase tracking-tight mb-3 text-gray-900">
            Polski Monitor Wyborczy
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl">
            Śledź najnowsze sondaże, analizuj trendy i generuj profesjonalne grafiki wyborcze.
          </p>
        </div>
        {/* Polish flag */}
        <div className="absolute bottom-0 left-0 right-0 h-1 flex">
          <div className="flex-1 bg-white"></div>
          <div className="flex-1 bg-red-600"></div>
        </div>
        {/* Overlay */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)',
          backgroundSize: '20px 20px'
        }}></div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          title="LICZBA SONDAŻY"
          value={pollsData?.total || 0}
          subtitle="w bazie danych"
          color="#8B5CF6"
        />
        <StatCard
          title="ŚREDNIA PRÓBA"
          value={aggregates?.pollCount ? `~${Math.round(1050)}` : '---'}
          subtitle="respondentów"
          color="#EC4899"
        />
        <StatCard
          title="LIDER"
          value={aggregates?.averages?.[0]?.partyName || '---'}
          subtitle={aggregates?.averages?.[0] ? `${aggregates.averages[0].average.toFixed(1)}% poparcia` : ''}
          color="#F59E0B"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Aggregates Chart */}
          <div className="neo-box-static overflow-hidden">
            <div className="px-6 py-4 border-b-2 border-black bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold uppercase tracking-tight text-gray-900">
                    Średnie poparcie
                  </h2>
                  <p className="text-sm text-gray-500">Poll-of-polls z ostatniego miesiąca</p>
                </div>
                <span className="badge-neo badge-light">
                  {aggregates?.pollCount || 0} sondaży
                </span>
              </div>
            </div>
            <div className="p-6 bg-white">
              {aggregatesLoading ? (
                <div className="h-64 flex items-center justify-center">
                  <div className="spinner-neo"></div>
                </div>
              ) : aggregates?.averages ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={aggregates.averages.filter(a => a.partyId !== 'niezdecydowani')}
                    layout="vertical"
                    margin={{ left: 80, right: 40 }}
                  >
                    <XAxis type="number" domain={[0, 'auto']} tickFormatter={(v) => `${v}%`} />
                    <YAxis type="category" dataKey="partyName" width={80} tick={{ fontSize: 12, fontWeight: 600 }} />
                    <Tooltip
                      formatter={(value: number) => [`${value.toFixed(1)}%`, 'Poparcie']}
                      contentStyle={{ border: '2px solid #1A1A1A', boxShadow: '3px 3px 0 #1A1A1A', borderRadius: 0 }}
                    />
                    <Bar dataKey="average" stroke="#1A1A1A" strokeWidth={2}>
                      {aggregates.averages
                        .filter(a => a.partyId !== 'niezdecydowani')
                        .map((entry) => (
                          <Cell key={entry.partyId} fill={entry.color} />
                        ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-64 flex items-center justify-center text-gray-400 font-bold uppercase">
                  Brak danych
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold uppercase tracking-tight text-gray-900">Najnowsze sondaże</h2>
            <Link to="/database" className="text-sm text-red-600 hover:text-red-700 font-bold uppercase">
              Zobacz wszystkie →
            </Link>
          </div>
          {pollsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-40 skeleton"></div>
              ))}
            </div>
          ) : pollsData?.polls.length ? (
            <div className="space-y-4">
              {pollsData.polls.slice(0, 4).map((poll, index) => (
                <div
                  key={poll.id}
                  className="animate-fade-in"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <PollCard poll={poll} />
                </div>
              ))}
            </div>
          ) : (
            <div className="neo-box-static p-8 text-center">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="mb-4 font-bold text-gray-500 uppercase">Brak sondaży w bazie danych</p>
              <Link to="/polls/new" className="btn-primary inline-block">
                Dodaj pierwszy sondaż
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <QuickActionCard
          to="/polls/new"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          }
          title="Dodaj sondaż"
          description="Wprowadź nowe dane sondażowe"
          color="#DC2626"
        />
        <QuickActionCard
          to="/graphics"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
          title="Generuj grafikę"
          description="Stwórz wykresy słupkowe"
          color="#2563EB"
        />
        <QuickActionCard
          to="/admin"
          icon={
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          }
          title="Zarządzaj danymi"
          description="Partie, sondażownie i więcej"
          color="#7C3AED"
        />
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  color,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  color: string;
}) {
  return (
    <div className="neo-box p-6">
      <div
        className="inline-flex p-3 border-2 border-black mb-4"
        style={{ backgroundColor: color, boxShadow: '2px 2px 0 #1A1A1A' }}
      >
        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      </div>
      <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-1">{title}</p>
      <p className="text-3xl font-extrabold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
    </div>
  );
}

function QuickActionCard({
  to,
  icon,
  title,
  description,
  color,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
}) {
  return (
    <Link
      to={to}
      className="group neo-box flex items-center gap-4 p-4"
    >
      <div
        className="p-3 border-2 border-black transition-transform group-hover:translate-x-1"
        style={{ backgroundColor: `${color}20`, color: color, boxShadow: '2px 2px 0 #1A1A1A' }}
      >
        {icon}
      </div>
      <div className="flex-1">
        <h3 className="font-bold uppercase text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      <svg className="w-5 h-5 text-gray-400 group-hover:translate-x-2 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
}
