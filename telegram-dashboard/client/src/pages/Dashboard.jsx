import React, { useEffect, useState } from 'react';
import { Users, Activity, CheckCircle, Cpu, HardDrive, Thermometer, Server } from 'lucide-react';
import { getStatus, getSystemStats } from '../lib/api';

const StatCard = ({ title, value, icon: Icon, color, subtext }) => (
  <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-slate-400 text-sm font-medium uppercase tracking-wider">{title}</p>
        <h3 className="text-3xl font-bold mt-2">{value}</h3>
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
    {subtext && <p className="mt-4 text-sm text-slate-400">{subtext}</p>}
  </div>
);

const TimeCard = ({ clientTime, serverTime }) => (
  <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-semibold text-slate-200">System Time</h3>
      <div className="p-2 rounded-lg bg-indigo-500/20">
        <Activity className="w-5 h-5 text-indigo-400" />
      </div>
    </div>
    <div className="space-y-4">
        <div>
            <p className="text-slate-500 text-xs font-medium uppercase">Client Time</p>
            <p className="text-xl font-mono font-bold text-slate-100">{clientTime}</p>
        </div>
        <div>
            <p className="text-slate-500 text-xs font-medium uppercase">Server Time</p>
            <p className="text-xl font-mono font-bold text-slate-100">
                {serverTime ? new Date(serverTime).toLocaleTimeString() : 'Syncing...'}
            </p>
            {serverTime && <p className="text-xs text-slate-500">{new Date(serverTime).toLocaleDateString()}</p>}
        </div>
    </div>
  </div>
);

const ResourceCard = ({ label, value, subtext, icon: Icon, color }) => (
    <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700 flex items-center space-x-4">
        <div className={`p-2 rounded-lg ${color}`}>
            <Icon className="w-5 h-5 text-white" />
        </div>
        <div>
            <p className="text-slate-400 text-xs font-medium uppercase">{label}</p>
            <p className="text-lg font-bold text-slate-100">{value}</p>
            {subtext && <p className="text-xs text-slate-500">{subtext}</p>}
        </div>
    </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState({
    botRunning: false,
    subscriberCount: 0,
    botUsername: 'Loading...'
  });
  const [sysStats, setSysStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clientTime, setClientTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000); // Faster polling for resources
    const clockInterval = setInterval(() => {
        setClientTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => {
        clearInterval(interval);
        clearInterval(clockInterval);
    };
  }, []);

  const fetchStatus = async () => {
    try {
      const [statusRes, sysRes] = await Promise.all([
          getStatus(),
          getSystemStats().catch(() => ({ data: null }))
      ]);
      setStats(statusRes.data);
      if (sysRes.data) setSysStats(sysRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes) => {
      if (!bytes) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (seconds) => {
      if (!seconds) return '0h';
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds % 3600) / 60);
      return `${h}h ${m}m`;
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold">Dashboard</h2>
        <p className="text-slate-400 mt-1">System overview and real-time metrics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Total Subscribers"
          value={stats.subscriberCount}
          icon={Users}
          color="bg-blue-500"
          subtext="Active recipients"
        />
        <StatCard
          title="Bot Status"
          value={stats.botRunning ? "Online" : "Offline"}
          icon={Activity}
          color={stats.botRunning ? "bg-emerald-500" : "bg-rose-500"}
          subtext="Telegram connection"
        />
        <StatCard
          title="Server Uptime"
          value={sysStats ? formatUptime(sysStats.uptime) : "..."}
          icon={CheckCircle}
          color="bg-purple-500"
          subtext="Since last reboot"
        />
        <TimeCard 
            clientTime={clientTime} 
            serverTime={sysStats?.serverTime} 
        />
      </div>

      {sysStats && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Server className="w-5 h-5 text-telegram-primary" />
                Server Resources
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <ResourceCard 
                    label="CPU Load" 
                    value={Array.isArray(sysStats.cpu) ? sysStats.cpu.map(n => n.toFixed(2)).join(' / ') : sysStats.cpu}
                    subtext="1m / 5m / 15m avg"
                    icon={Cpu} 
                    color="bg-indigo-500" 
                />
                <ResourceCard 
                    label="Memory" 
                    value={formatBytes(sysStats.mem.used)} 
                    subtext={`of ${formatBytes(sysStats.mem.total)}`}
                    icon={Server} 
                    color="bg-emerald-500" 
                />
                <ResourceCard 
                    label="Disk Space" 
                    value={sysStats.disk.percent + '%'} 
                    subtext={`${sysStats.disk.used} / ${sysStats.disk.total}`}
                    icon={HardDrive} 
                    color="bg-amber-500" 
                />
                <ResourceCard 
                    label="Temperature" 
                    value={sysStats.temp !== 'N/A' ? `${sysStats.temp}°C` : 'N/A'} 
                    subtext="Thermal Zone 0"
                    icon={Thermometer} 
                    color="bg-rose-500" 
                />
            </div>
          </div>
      )}

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
        <h3 className="text-xl font-semibold mb-4">Quick Actions</h3>
        <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700 border-dashed flex items-center justify-center text-slate-500">
            Select a tab from the sidebar to manage subscribers or send alerts.
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
