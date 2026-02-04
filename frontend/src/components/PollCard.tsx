import type { PollWithResults } from '../../../shared/types';

interface PollCardProps {
  poll: PollWithResults;
  onDelete?: () => void;
  showActions?: boolean;
}

export default function PollCard({ poll, onDelete, showActions }: PollCardProps) {
  const sortedResults = [...poll.results]
    .filter((r) => r.partyId !== 'niezdecydowani')
    .sort((a, b) => b.percentage - a.percentage);

  const leader = sortedResults[0];
  const maxPercentage = Math.max(...sortedResults.map((r) => r.percentage));

  return (
    <div className="neo-box-sm overflow-hidden group">
      {/* Header */}
      <div className="relative px-4 py-3 border-b-2 border-black bg-white">
        <div
          className="absolute inset-0 opacity-10"
          style={{ backgroundColor: leader?.party?.color }}
        ></div>
        <div className="relative flex justify-between items-start">
          <div>
            <h3 className="font-bold uppercase tracking-tight text-gray-900">
              {poll.pollster?.name || poll.pollsterId}
            </h3>
            <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {poll.publishDate}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {poll.methodology && (
              <span className="badge-neo badge-light text-xs py-0.5">
                {poll.methodology}
              </span>
            )}
            {poll.sampleSize && (
              <span className="badge-neo badge-accent text-xs py-0.5">
                n={poll.sampleSize}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="p-4 space-y-2 bg-white">
        {sortedResults.slice(0, 5).map((result) => (
          <div key={result.partyId}>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 w-20">
                <div
                  className="w-4 h-4 border-2 border-black flex-shrink-0"
                  style={{ backgroundColor: result.party?.color || '#808080' }}
                />
                <span className="text-sm font-bold text-gray-700 truncate">
                  {result.party?.shortName || result.partyId}
                </span>
              </div>
              <div className="flex-1 h-6 bg-gray-100 border border-gray-200 overflow-hidden relative">
                <div
                  className="h-full flex items-center justify-end pr-2 transition-all duration-300"
                  style={{
                    width: `${(result.percentage / maxPercentage) * 100}%`,
                    backgroundColor: result.party?.color || '#808080',
                    minWidth: '40px',
                  }}
                >
                  <span className="text-xs font-bold text-white drop-shadow-sm">
                    {result.percentage.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
        {sortedResults.length > 5 && (
          <p className="text-xs text-gray-400 text-center pt-1 font-bold uppercase">
            +{sortedResults.length - 5} więcej partii
          </p>
        )}
      </div>

      {/* Footer */}
      {(poll.sourceUrl || showActions) && (
        <div className="px-4 py-2 bg-gray-50 border-t-2 border-black flex justify-between items-center">
          {poll.sourceUrl ? (
            <a
              href={poll.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:text-blue-700 font-bold uppercase flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              Źródło
            </a>
          ) : (
            <span></span>
          )}
          {showActions && (
            <button
              onClick={onDelete}
              className="text-xs text-red-500 hover:text-red-700 font-bold uppercase flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Usuń
            </button>
          )}
        </div>
      )}
    </div>
  );
}
