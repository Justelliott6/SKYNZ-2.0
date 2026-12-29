import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';

import { API } from '../api';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const AnalyticsPage = () => {
  const { pageId } = useParams();
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const { token } = useAuthStore();

  useEffect(() => {
    let active = true;
    setStats(null);
    setIsLoading(true);
    fetch(`${API}/api/analytics/${pageId}/summary`, {headers:{Authorization:`Bearer ${token}`}})
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => { if (active) setStats(data); })
      .catch(() => { if (active) toast.error('Failed to load analytics'); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active=false; };
  }, [pageId, token]);

  const days = stats?.days || [];
  const chartData = {
    labels: days.map(d => new Date(d.day+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})),
    datasets: [
      {
        label: 'Page Views',
        data: days.map(d => d.views),
        borderColor: '#9333ea',
        backgroundColor: 'rgba(147, 51, 234, 0.1)',
        tension: 0.4
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        labels: { color: '#ffffff' }
      }
    },
    scales: {
      y: {
        ticks: { color: '#9ca3af' },
        grid: { color: 'rgba(147, 51, 234, 0.1)' }
      },
      x: {
        ticks: { color: '#9ca3af' },
        grid: { color: 'rgba(147, 51, 234, 0.1)' }
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-purple-900 to-black p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-white text-3xl font-bold mb-8">Analytics</h1>

        {isLoading ? (
          <p className="text-gray-400">Loading analytics...</p>
        ) : !stats ? (
          <p className="text-gray-400">Analytics unavailable.</p>
        ) : (
          <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-purple-900/20 to-black border border-purple-500/30 rounded-xl p-6">
                <p className="text-gray-400 text-sm">Total Views</p>
                <p className="text-white text-3xl font-bold mt-2">
                  {stats.total}
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-900/20 to-black border border-purple-500/30 rounded-xl p-6">
                <p className="text-gray-400 text-sm">Today</p>
                <p className="text-white text-3xl font-bold mt-2">
                  {days[6].views}
                </p>
              </div>
              <div className="bg-gradient-to-br from-purple-900/20 to-black border border-purple-500/30 rounded-xl p-6">
                <p className="text-gray-400 text-sm">Last 7 Days</p>
                <p className="text-white text-3xl font-bold mt-2">{stats.week}</p>
              </div>
            </div>

            {/* Chart */}
            <div className="bg-gradient-to-br from-purple-900/20 to-black border border-purple-500/30 rounded-xl p-6">
              <h2 className="text-white text-xl font-bold mb-4">Views Over Time</h2>
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;
