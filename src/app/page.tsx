"use client";

import React, { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
  ChartData
} from "chart.js";

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface StockData {
  ticker: string;
  current_price: number;
  predicted_price: number;
  change: number;
  change_percent: number;
  historical_dates: string[];
  historical_prices: number[];
  // Phase 2 Technical Indicators (optional placeholders)
  volume?: number;
  rsi?: number;
  macd?: number;
  sma?: number;
  ema?: number;
}

export default function Dashboard() {
  const [ticker, setTicker] = useState("AAPL");
  const [searchQuery, setSearchQuery] = useState("AAPL");
  const [data, setData] = useState<StockData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>(["AAPL", "MSFT", "TSLA", "NVDA"]);

  const fetchData = async (symbol: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`http://127.0.0.1:8000/predict/${symbol.trim().toUpperCase()}`);
      if (!response.ok) {
        throw new Error(`Stock ticker "${symbol}" not found or invalid.`);
      }
      const result: StockData = await response.json();
      setData(result);
      
      // Add to recent searches if not already there
      const upperSymbol = symbol.toUpperCase();
      if (!recentSearches.includes(upperSymbol)) {
        setRecentSearches(prev => [upperSymbol, ...prev.slice(0, 4)]);
      }
    } catch (err: any) {
      setError(
        err.message.includes("Failed to fetch")
          ? "Cannot connect to the FastAPI prediction server. Please ensure the backend is running on http://127.0.0.1:8000"
          : err.message
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(searchQuery);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ticker.trim()) {
      setSearchQuery(ticker.toUpperCase());
      fetchData(ticker);
    }
  };

  const handleRecentClick = (symbol: string) => {
    setTicker(symbol);
    setSearchQuery(symbol);
    fetchData(symbol);
  };

  // Setup Chart Data & Design
  const getChartData = (): ChartData<"line"> => {
    if (!data) return { labels: [], datasets: [] };

    const dates = [...data.historical_dates];
    const prices = [...data.historical_prices];

    // Append the forecast date (T+1)
    const lastDate = new Date(dates[dates.length - 1]);
    const nextDate = new Date(lastDate);
    nextDate.setDate(nextDate.getDate() + 1);
    const forecastDateStr = nextDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }) + " (Forecast)";

    const extendedLabels = [...dates, forecastDateStr];
    
    // Dataset 1: Historical Prices (ends at index N)
    const historicalSeries = [...prices, null];
    
    // Dataset 2: Forecast line connecting last historical price to predicted price
    const forecastSeries = Array(prices.length - 1).fill(null);
    forecastSeries.push(prices[prices.length - 1]); // Connect point
    forecastSeries.push(data.predicted_price);     // Forecast point

    return {
      labels: extendedLabels,
      datasets: [
        {
          label: "Historical Price",
          data: historicalSeries as any,
          borderColor: "#3b82f6",
          borderWidth: 3,
          backgroundColor: (context) => {
            const chart = context.chart;
            const { ctx, chartArea } = chart;
            if (!chartArea) return "transparent";
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, "rgba(59, 130, 246, 0.2)");
            gradient.addColorStop(1, "rgba(59, 130, 246, 0.0)");
            return gradient;
          },
          fill: true,
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: "#3b82f6",
          pointHoverBorderColor: "#ffffff",
          pointHoverBorderWidth: 2,
        },
        {
          label: "Forecast Target",
          data: forecastSeries as any,
          borderColor: data.predicted_price >= data.current_price ? "#10b981" : "#f43f5e",
          borderWidth: 3,
          borderDash: [6, 6],
          backgroundColor: "transparent",
          tension: 0.1,
          pointRadius: (context) => {
            const index = context.dataIndex;
            return index === extendedLabels.length - 1 ? 6 : 0;
          },
          pointBackgroundColor: data.predicted_price >= data.current_price ? "#10b981" : "#f43f5e",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointHoverRadius: 8,
        },
      ],
    };
  };

  const chartOptions: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top",
        labels: {
          color: "#94a3b8",
          font: {
            family: "'Outfit', 'Inter', sans-serif",
            size: 12,
          },
          usePointStyle: true,
        },
      },
      tooltip: {
        enabled: true,
        backgroundColor: "#0d101b",
        titleColor: "#ffffff",
        bodyColor: "#94a3b8",
        borderColor: "rgba(255, 255, 255, 0.08)",
        borderWidth: 1,
        padding: 12,
        boxPadding: 6,
        usePointStyle: true,
        callbacks: {
          label: (context) => {
            const label = context.dataset.label || "";
            const value = context.parsed.y;
            return ` ${label}: $${value.toFixed(2)}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "#64748b",
          font: {
            size: 10,
          },
          maxTicksLimit: 10,
        },
      },
      y: {
        grid: {
          color: "rgba(255, 255, 255, 0.03)",
        },
        ticks: {
          color: "#64748b",
          font: {
            size: 11,
          },
          callback: (value) => `$${value}`,
        },
      },
    },
    interaction: {
      mode: "index",
      intersect: false,
    },
  };

  const isBullish = data ? data.predicted_price >= data.current_price : true;

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 py-8 md:px-8 flex flex-col gap-8">
      {/* Top Banner Navigation */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/5">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-xs uppercase tracking-widest text-emerald-500 font-semibold">Live System Online</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
            Stock Forecasting Lab
          </h1>
          <p className="text-sm text-slate-400 mt-1">Deep Learning LSTM Price Predictor & Indicator Suite</p>
        </div>

        {/* Search Input Container */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Enter ticker (e.g. AAPL)"
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              className="w-56 bg-slate-950/70 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
            />
            {loading && (
              <div className="absolute right-3 top-3">
                <svg className="animate-spin h-4.5 w-4.5 text-blue-500" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white rounded-xl px-5 py-2.5 text-sm font-bold shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 transition-all cursor-pointer"
          >
            Forecast
          </button>
        </form>
      </header>

      {/* Recent Tickers */}
      <div className="flex items-center gap-3 text-xs -mt-4">
        <span className="text-slate-500">Popular stocks:</span>
        <div className="flex gap-2">
          {recentSearches.map((sym) => (
            <button
              key={sym}
              onClick={() => handleRecentClick(sym)}
              className={`px-3 py-1 rounded-md border border-white/5 bg-slate-900/40 text-slate-300 hover:text-white hover:bg-slate-800/60 transition-all cursor-pointer font-bold ${
                searchQuery === sym ? "border-blue-500/50 bg-blue-950/20 text-blue-400" : ""
              }`}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Errors display */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/20 text-rose-300 text-sm flex gap-3 items-start animate-pulse">
          <svg className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <span className="font-bold">System Status Warning:</span> {error}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 glass-panel bg-slate-900/30 border-white/5 rounded-2xl"></div>
          ))}
          <div className="col-span-1 md:col-span-3 h-96 glass-panel bg-slate-900/30 border-white/5 rounded-2xl"></div>
        </div>
      )}

      {/* Dashboard Core Grid */}
      {data && !loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* CARD 1: Current Price */}
          <div className="glass-panel p-6 flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute right-0 top-0 h-24 w-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-all"></div>
            <div>
              <div className="flex justify-between items-start">
                <span className="text-sm font-bold text-slate-400 tracking-wider">CURRENT PRICE</span>
                <span className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </span>
              </div>
              <h2 className="text-4xl font-extrabold tracking-tight mt-4 text-slate-100 glow-blue">
                ${data.current_price.toFixed(2)}
              </h2>
            </div>
            <div className="mt-4 pt-4 border-t border-white/5 text-xs text-slate-400">
              Ticker Symbol: <span className="text-blue-400 font-bold">{data.ticker}</span>
            </div>
          </div>

          {/* CARD 2: Predicted Price & Trend */}
          <div className="glass-panel p-6 flex flex-col justify-between relative overflow-hidden group">
            <div className={`absolute right-0 top-0 h-24 w-24 rounded-full blur-2xl group-hover:opacity-100 transition-all ${
              isBullish ? "bg-emerald-500/5 group-hover:bg-emerald-500/10" : "bg-rose-500/5 group-hover:bg-rose-500/10"
            }`}></div>
            <div>
              <div className="flex justify-between items-start">
                <span className="text-sm font-bold text-slate-400 tracking-wider">LSTM TARGET FORECAST (T+1)</span>
                <span className={`p-2 rounded-xl ${
                  isBullish ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                }`}>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </span>
              </div>
              <h2 className={`text-4xl font-extrabold tracking-tight mt-4 ${
                isBullish ? "text-emerald-400 glow-green" : "text-rose-400 glow-red"
              }`}>
                ${data.predicted_price.toFixed(2)}
              </h2>
            </div>
            <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Trend Outlook:</span>
              <span className={`px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider text-[10px] shadow-sm ${
                isBullish 
                  ? "bg-emerald-950/40 text-emerald-400 border border-emerald-500/20" 
                  : "bg-rose-950/40 text-rose-400 border border-rose-500/20"
              }`}>
                {isBullish ? "▲ Bullish" : "▼ Bearish"}
              </span>
            </div>
          </div>

          {/* CARD 3: Forecasted Variance */}
          <div className="glass-panel p-6 flex flex-col justify-between relative overflow-hidden group">
            <div className={`absolute right-0 top-0 h-24 w-24 rounded-full blur-2xl group-hover:opacity-100 transition-all ${
              data.change >= 0 ? "bg-emerald-500/5" : "bg-rose-500/5"
            }`}></div>
            <div>
              <div className="flex justify-between items-start">
                <span className="text-sm font-bold text-slate-400 tracking-wider">PROJECTED PRICE DELTA</span>
                <span className={`p-2 rounded-xl ${
                  data.change >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                }`}>
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                </span>
              </div>
              <h2 className={`text-4xl font-extrabold tracking-tight mt-4 ${
                data.change >= 0 ? "text-emerald-400 glow-green" : "text-rose-400 glow-red"
              }`}>
                {data.change >= 0 ? "+" : ""}{data.change.toFixed(2)}
              </h2>
            </div>
            <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Percentage Shift:</span>
              <span className={`font-extrabold ${data.change_percent >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {data.change_percent >= 0 ? "+" : ""}{data.change_percent.toFixed(2)}%
              </span>
            </div>
          </div>

          {/* Chart Section */}
          <div className="col-span-1 md:col-span-3 glass-panel p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-lg font-bold text-slate-200">Historical & Forecast Projection</h3>
                <p className="text-xs text-slate-500 mt-0.5">Showing last 100 historical intervals and the LSTM model prediction target</p>
              </div>
              <span className="px-3 py-1 rounded-lg bg-slate-950 border border-white/5 text-[11px] text-slate-400 font-semibold">
                Daily Interval
              </span>
            </div>
            <div className="h-[380px] w-full">
              <Line data={getChartData()} options={chartOptions} />
            </div>
          </div>

          {/* Technical Indicators Panel (Phase 2 Upgrade Pre-configuration) */}
          <div className="col-span-1 md:col-span-3 border-t border-white/5 pt-8 mt-4">
            <div className="flex items-center gap-3 mb-6">
              <h3 className="text-xl font-extrabold tracking-tight text-slate-300">Phase 2: Live Technical Indicators</h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                data.rsi !== undefined
                  ? "bg-emerald-950/60 text-emerald-400 border border-emerald-500/20"
                  : "bg-slate-900 text-slate-500 border border-white/5"
              }`}>
                {data.rsi !== undefined ? "Active" : "Locked (Phase 2)"}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {/* INDICATOR 1: RSI */}
              <div className="glass-panel p-4 flex flex-col justify-between h-28 relative group overflow-hidden">
                <span className="text-[10px] font-extrabold text-slate-500 tracking-wider">RSI (14)</span>
                {data.rsi !== undefined ? (
                  <div>
                    <h4 className="text-2xl font-black text-slate-200 mt-2">{data.rsi.toFixed(1)}</h4>
                    <span className={`text-[10px] font-bold uppercase ${
                      data.rsi >= 70 ? "text-rose-400" : data.rsi <= 30 ? "text-emerald-400" : "text-blue-400"
                    }`}>
                      {data.rsi >= 70 ? "Overbought" : data.rsi <= 30 ? "Oversold" : "Neutral"}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 mt-2">
                    <span className="text-xs text-slate-600 italic">Locked</span>
                    <span className="text-[9px] text-slate-600">Price + Trend + Momentum</span>
                  </div>
                )}
              </div>

              {/* INDICATOR 2: MACD */}
              <div className="glass-panel p-4 flex flex-col justify-between h-28 relative group overflow-hidden">
                <span className="text-[10px] font-extrabold text-slate-500 tracking-wider">MACD (12, 26)</span>
                {data.macd !== undefined ? (
                  <div>
                    <h4 className="text-2xl font-black text-slate-200 mt-2">{data.macd.toFixed(2)}</h4>
                    <span className={`text-[10px] font-bold uppercase ${data.macd >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {data.macd >= 0 ? "Bullish Crossover" : "Bearish Crossover"}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 mt-2">
                    <span className="text-xs text-slate-600 italic">Locked</span>
                    <span className="text-[9px] text-slate-600">Price + Trend + Momentum</span>
                  </div>
                )}
              </div>

              {/* INDICATOR 3: SMA (50) */}
              <div className="glass-panel p-4 flex flex-col justify-between h-28 relative group overflow-hidden">
                <span className="text-[10px] font-extrabold text-slate-500 tracking-wider">SMA (50)</span>
                {data.sma !== undefined ? (
                  <div>
                    <h4 className="text-2xl font-black text-slate-200 mt-2">${data.sma.toFixed(2)}</h4>
                    <span className={`text-[10px] font-bold uppercase ${data.current_price >= data.sma ? "text-emerald-400" : "text-rose-400"}`}>
                      {data.current_price >= data.sma ? "Above SMA" : "Below SMA"}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 mt-2">
                    <span className="text-xs text-slate-600 italic">Locked</span>
                    <span className="text-[9px] text-slate-600">Price + Trend + Momentum</span>
                  </div>
                )}
              </div>

              {/* INDICATOR 4: EMA (20) */}
              <div className="glass-panel p-4 flex flex-col justify-between h-28 relative group overflow-hidden">
                <span className="text-[10px] font-extrabold text-slate-500 tracking-wider">EMA (20)</span>
                {data.ema !== undefined ? (
                  <div>
                    <h4 className="text-2xl font-black text-slate-200 mt-2">${data.ema.toFixed(2)}</h4>
                    <span className={`text-[10px] font-bold uppercase ${data.current_price >= data.ema ? "text-emerald-400" : "text-rose-400"}`}>
                      {data.current_price >= data.ema ? "Above EMA" : "Below EMA"}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 mt-2">
                    <span className="text-xs text-slate-600 italic">Locked</span>
                    <span className="text-[9px] text-slate-600">Price + Trend + Momentum</span>
                  </div>
                )}
              </div>

              {/* INDICATOR 5: Volume */}
              <div className="glass-panel p-4 flex flex-col justify-between h-28 relative group overflow-hidden">
                <span className="text-[10px] font-extrabold text-slate-500 tracking-wider">VOLUME</span>
                {data.volume !== undefined ? (
                  <div>
                    <h4 className="text-2xl font-black text-slate-200 mt-2">
                      {(data.volume / 1000000).toFixed(2)}M
                    </h4>
                    <span className="text-[10px] text-slate-400">24h Trade Activity</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1 mt-2">
                    <span className="text-xs text-slate-600 italic">Locked</span>
                    <span className="text-[9px] text-slate-600">Price + Trend + Momentum</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
