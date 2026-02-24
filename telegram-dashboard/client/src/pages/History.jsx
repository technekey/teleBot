import React, { useEffect, useState } from 'react';
import { Clock, MessageSquare, Terminal, AlertCircle, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { api } from '../lib/api';

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    loadHistory();
    const interval = setInterval(loadHistory, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadHistory = async () => {
    try {
      const { data } = await api.get('/history');
      setHistory(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = async () => {
    if (!confirm('Are you sure you want to clear all history? This cannot be undone.')) return;
    try {
      await api.delete('/history');
      setHistory([]);
      setCurrentPage(1);
    } catch (e) {
      alert('Failed to clear history');
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'message': return <MessageSquare className="w-4 h-4 text-blue-400" />;
      case 'automation': return <Terminal className="w-4 h-4 text-emerald-400" />;
      case 'error': return <AlertCircle className="w-4 h-4 text-rose-400" />;
      default: return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  // Pagination Logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = history.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(history.length / itemsPerPage);

  const nextPage = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const prevPage = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Activity Log</h2>
          <p className="text-slate-400 mt-1">Real-time log of messages and automations.</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handleClear}
            disabled={history.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-rose-500/10 text-rose-500 hover:bg-rose-500 hover:text-white rounded-lg transition-all text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            Clear All
          </button>
          <div className="text-sm text-slate-500 hidden md:block">
            Showing {history.length > 0 ? indexOfFirstItem + 1 : 0}-{Math.min(indexOfLastItem, history.length)} of {history.length} events
          </div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-medium">Time</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">User</th>
                <th className="px-6 py-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {loading ? (
                <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : currentItems.length === 0 ? (
                <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">No history yet.</td></tr>
              ) : (
                currentItems.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4 text-slate-400 text-xs whitespace-nowrap">
                      {new Date(event.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getIcon(event.type)}
                        <span className="capitalize text-sm">{event.type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm text-slate-200">{event.user.name}</span>
                        <span className="text-xs text-slate-500 font-mono">{event.user.id}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-slate-300 break-all">
                      {event.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {history.length > itemsPerPage && (
          <div className="p-4 border-t border-slate-700 flex justify-between items-center bg-slate-800/50">
            <button
              onClick={prevPage}
              disabled={currentPage === 1}
              className="flex items-center px-3 py-1.5 text-sm font-medium text-slate-300 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </button>
            
            <span className="text-sm text-slate-400">
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={nextPage}
              disabled={currentPage === totalPages}
              className="flex items-center px-3 py-1.5 text-sm font-medium text-slate-300 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
