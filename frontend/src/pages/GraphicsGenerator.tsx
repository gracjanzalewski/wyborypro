import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPolls, getBarChartUrl, getPieChartUrl, getAnimatedBarChartUrl } from '../lib/api';

type ChartType = 'bar' | 'pie' | 'bar-animated';

const chartTypes = [
  { value: 'bar', label: 'Słupkowy', icon: BarChartIcon, description: 'Statyczny wykres słupkowy' },
  { value: 'bar-animated', label: 'Animowany', icon: VideoIcon, description: 'Animowany wykres (MP4/WebM)' },
  { value: 'pie', label: 'Kołowy', icon: PieChartIcon, description: 'Wykres kołowy/donut' },
] as const;

const presets = [
  { label: 'Twitter/X', width: 1200, height: 675 },
  { label: 'Instagram', width: 1080, height: 1080 },
  { label: 'Facebook', width: 1200, height: 630 },
  { label: 'Story', width: 1080, height: 1920 },
];

const easingOptions = [
  { value: 'easeOut', label: 'Płynny', description: 'Płynne wejście' },
  { value: 'easeOutBounce', label: 'Odbicie', description: 'Z efektem odbicia' },
  { value: 'snap', label: 'Mechaniczny', description: 'Ostre, mechaniczne' },
  { value: 'linear', label: 'Liniowy', description: 'Równomierny ruch' },
];

export default function GraphicsGenerator() {
  const [selectedPollId, setSelectedPollId] = useState<string>('');
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [options, setOptions] = useState({
    width: '1200',
    height: '675',
    format: 'png',
    showThreshold: 'true',
    showWatermark: 'true',
    title: '',
  });
  const [animOptions, setAnimOptions] = useState({
    fps: '30',
    duration: '2',
    holdDuration: '3',
    easing: 'easeOut',
    stagger: '0.1',
    format: 'mp4',
  });
  const [isDownloading, setIsDownloading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  const { data: pollsData } = useQuery({
    queryKey: ['polls', { limit: 50 }],
    queryFn: () => getPolls({ limit: 50 }),
  });

  const getChartUrl = () => {
    if (!selectedPollId) return null;

    const params: Record<string, string> = {
      width: options.width,
      height: options.height,
      showThreshold: options.showThreshold,
      showWatermark: options.showWatermark,
    };

    if (options.title) {
      params.title = options.title;
    }

    switch (chartType) {
      case 'bar':
        params.format = options.format;
        return getBarChartUrl(selectedPollId, params);
      case 'bar-animated':
        params.format = animOptions.format;
        params.fps = animOptions.fps;
        params.duration = animOptions.duration;
        params.holdDuration = animOptions.holdDuration;
        params.easing = animOptions.easing;
        params.stagger = animOptions.stagger;
        return getAnimatedBarChartUrl(selectedPollId, params);
      case 'pie':
        params.format = options.format;
        return getPieChartUrl(selectedPollId, params);
      default:
        return null;
    }
  };

  const isAnimated = chartType === 'bar-animated';

  const chartUrl = getChartUrl();

  useEffect(() => {
    if (!chartUrl) {
      setPreviewUrl(null);
      return;
    }

    let cancelled = false;
    setPreviewLoading(true);
    setPreviewError(false);

    const fetchPreview = async () => {
      try {
        const res = await fetch(chartUrl, {
          headers: { Authorization: 'Bearer test-key' },
        });
        if (!res.ok) throw new Error('Failed to load');
        const blob = await res.blob();
        if (cancelled) return;

        if (previewUrl) URL.revokeObjectURL(previewUrl);

        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setPreviewError(false);
      } catch {
        if (!cancelled) {
          setPreviewError(true);
          setPreviewUrl(null);
        }
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    };

    fetchPreview();

    return () => {
      cancelled = true;
    };
  }, [chartUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  const handleDownload = async () => {
    if (!chartUrl) return;
    setIsDownloading(true);
    try {
      const res = await fetch(chartUrl, {
        headers: { Authorization: 'Bearer test-key' },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ext = isAnimated ? animOptions.format : options.format;
      a.download = `poll-${selectedPollId}-${chartType}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  const applyPreset = (preset: typeof presets[number]) => {
    setOptions({ ...options, width: preset.width.toString(), height: preset.height.toString() });
  };

  const selectedPoll = pollsData?.polls.find((p) => p.id === selectedPollId);

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-blue-100 rounded-xl">
            <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Generator grafik</h1>
        </div>
        <p className="text-gray-500">Twórz grafiki sondażowe</p>
      </div>

      <div className="grid lg:grid-cols-5 gap-8">
        {/* Controls */}
        <div className="lg:col-span-2 space-y-6">
          {/* Poll Selection */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Wybierz sondaż
            </label>
            <select
              value={selectedPollId}
              onChange={(e) => setSelectedPollId(e.target.value)}
              className="input-field"
            >
              <option value="">-- Wybierz sondaż --</option>
              {pollsData?.polls.map((poll) => (
                <option key={poll.id} value={poll.id}>
                  {poll.pollster?.shortName || poll.pollsterId} • {poll.publishDate}
                </option>
              ))}
            </select>
            {selectedPoll && (
              <div className="mt-3 p-3 bg-gray-50 rounded-xl text-sm">
                <div className="font-medium text-gray-900">{selectedPoll.pollster?.name}</div>
                <div className="text-gray-500">n={selectedPoll.sampleSize} • {selectedPoll.methodology}</div>
              </div>
            )}
          </div>

          {/* Chart Type */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Typ wykresu
            </label>
            <div className="grid gap-3">
              {chartTypes.map((type) => {
                const Icon = type.icon;
                const isSelected = chartType === type.value;
                return (
                  <button
                    key={type.value}
                    onClick={() => setChartType(type.value)}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all ${
                      isSelected
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-100 hover:border-gray-200 bg-white'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${isSelected ? 'bg-red-100' : 'bg-gray-100'}`}>
                      <Icon className={`w-6 h-6 ${isSelected ? 'text-red-600' : 'text-gray-500'}`} />
                    </div>
                    <div>
                      <div className={`font-medium ${isSelected ? 'text-red-900' : 'text-gray-900'}`}>
                        {type.label}
                      </div>
                      <div className="text-sm text-gray-500">{type.description}</div>
                    </div>
                    {isSelected && (
                      <svg className="w-5 h-5 text-red-500 ml-auto" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size & Format */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Rozmiar
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => applyPreset(preset)}
                    className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                      options.width === preset.width.toString() && options.height === preset.height.toString()
                        ? 'border-red-500 bg-red-50 text-red-700'
                        : 'border-gray-200 hover:border-gray-300 text-gray-600'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Szerokość</label>
                  <input
                    type="number"
                    value={options.width}
                    onChange={(e) => setOptions({ ...options, width: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Wysokość</label>
                  <input
                    type="number"
                    value={options.height}
                    onChange={(e) => setOptions({ ...options, height: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Format</label>
              <div className="flex gap-2">
                {isAnimated ? (
                  <>
                    {['mp4', 'webm'].map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setAnimOptions({ ...animOptions, format: fmt })}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                          animOptions.format === fmt
                            ? 'bg-gray-900 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {fmt.toUpperCase()}
                      </button>
                    ))}
                  </>
                ) : (
                  <>
                    {['png', 'webp'].map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setOptions({ ...options, format: fmt })}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                          options.format === fmt
                            ? 'bg-gray-900 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {fmt.toUpperCase()}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tytuł</label>
              <input
                type="text"
                value={options.title}
                onChange={(e) => setOptions({ ...options, title: e.target.value })}
                placeholder="np. Sondaż poparcia partii"
                className="input-field"
              />
            </div>

            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.showThreshold === 'true'}
                  onChange={(e) => setOptions({ ...options, showThreshold: e.target.checked.toString() })}
                  className="w-5 h-5 text-red-600 rounded border-gray-300 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">Pokaż próg 5%</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.showWatermark === 'true'}
                  onChange={(e) => setOptions({ ...options, showWatermark: e.target.checked.toString() })}
                  className="w-5 h-5 text-red-600 rounded border-gray-300 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">Pokaż watermark</span>
              </label>
            </div>
          </div>

          {/* Animation Options (only show for animated charts) */}
          {isAnimated && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <VideoIcon className="w-5 h-5 text-red-600" />
                <h3 className="text-sm font-bold text-gray-900 uppercase">Opcje animacji</h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">Czas trwania (s)</label>
                  <input
                    type="number"
                    min="0.5"
                    max="10"
                    step="0.5"
                    value={animOptions.duration}
                    onChange={(e) => setAnimOptions({ ...animOptions, duration: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block">FPS</label>
                  <select
                    value={animOptions.fps}
                    onChange={(e) => setAnimOptions({ ...animOptions, fps: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="24">24</option>
                    <option value="30">30</option>
                    <option value="60">60</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500 mb-1 block">Czas zatrzymania (s)</label>
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.5"
                  value={animOptions.holdDuration}
                  onChange={(e) => setAnimOptions({ ...animOptions, holdDuration: e.target.value })}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-gray-500 mb-2 block">Styl animacji</label>
                <div className="grid grid-cols-2 gap-2">
                  {easingOptions.map((easing) => (
                    <button
                      key={easing.value}
                      onClick={() => setAnimOptions({ ...animOptions, easing: easing.value })}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        animOptions.easing === easing.value
                          ? 'border-red-500 bg-red-50'
                          : 'border-gray-100 hover:border-gray-200 bg-white'
                      }`}
                    >
                      <div className={`text-sm font-medium ${animOptions.easing === easing.value ? 'text-red-900' : 'text-gray-900'}`}>
                        {easing.label}
                      </div>
                      <div className="text-xs text-gray-500">{easing.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-gray-500 mb-1 block">Opóźnienie między słupkami (s)</label>
                <input
                  type="range"
                  min="0"
                  max="0.3"
                  step="0.05"
                  value={animOptions.stagger}
                  onChange={(e) => setAnimOptions({ ...animOptions, stagger: e.target.value })}
                  className="w-full accent-red-600"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>Razem</span>
                  <span>{animOptions.stagger}s</span>
                  <span>Sekwencyjnie</span>
                </div>
              </div>
            </div>
          )}

          {/* Download Button */}
          <button
            onClick={handleDownload}
            disabled={!selectedPollId || isDownloading}
            className="w-full btn-primary flex items-center justify-center gap-2 py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDownloading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Generowanie...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Pobierz grafikę
              </>
            )}
          </button>
        </div>

        {/* Preview */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Podgląd</h2>
              <span className="text-sm text-gray-500">{options.width} × {options.height} px</span>
            </div>
            <div className="p-6">
              {selectedPollId ? (
                isAnimated ? (
                  <div
                    className="relative bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl overflow-hidden flex flex-col items-center justify-center text-white"
                    style={{ aspectRatio: `${options.width}/${options.height}`, minHeight: '300px' }}
                  >
                    <VideoIcon className="w-16 h-16 mb-4 text-red-500" />
                    <p className="text-lg font-bold uppercase tracking-wide mb-2">Animowany wykres</p>
                    <p className="text-sm text-gray-400 mb-4">Podgląd niedostępny dla wideo</p>
                    <div className="flex gap-4 text-xs text-gray-400">
                      <span className="px-3 py-1 bg-gray-700 rounded-full">{animOptions.duration}s</span>
                      <span className="px-3 py-1 bg-gray-700 rounded-full">{animOptions.fps} FPS</span>
                      <span className="px-3 py-1 bg-gray-700 rounded-full uppercase">{animOptions.format}</span>
                    </div>
                  </div>
                ) : (
                  <div
                    className="relative bg-gray-100 rounded-xl overflow-hidden flex items-center justify-center"
                    style={{ aspectRatio: `${options.width}/${options.height}`, minHeight: '300px' }}
                  >
                    {previewLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-8 h-8 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
                          <span className="text-sm text-gray-500">Generowanie podglądu...</span>
                        </div>
                      </div>
                    )}
                    {previewError && !previewLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                        <div className="text-center text-gray-500">
                          <svg className="w-12 h-12 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          <p>Błąd ładowania podglądu</p>
                        </div>
                      </div>
                    )}
                    {previewUrl && !previewLoading && (
                      <img
                        src={previewUrl}
                        alt="Chart preview"
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>
                )
              ) : (
                <div className="bg-gray-50 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center py-20 text-gray-400">
                  <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-lg font-medium mb-1">Brak podglądu</p>
                  <p className="text-sm">Wybierz sondaż, aby zobaczyć podgląd grafiki</p>
                </div>
              )}
            </div>
            {chartUrl && (
              <div className="px-6 pb-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 font-mono break-all">{chartUrl}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function BarChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}

function PieChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
    </svg>
  );
}

function VideoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  );
}

