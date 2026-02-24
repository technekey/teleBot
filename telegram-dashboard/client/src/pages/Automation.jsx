import React, { useEffect, useState } from 'react';
import { Terminal, Plus, Trash2, Power, Play, ShieldAlert, MessageSquare, Lock } from 'lucide-react';
import { api } from '../lib/api';

const Automation = () => {
  const [automations, setAutomations] = useState([]);
  const [formData, setFormData] = useState({ 
    command: '', 
    type: 'script', // 'script' or 'response'
    script: '', 
    response: '',
    requiresConfirmation: false,
    requires2FA: false 
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState({});

  useEffect(() => {
    loadAutomations();
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      setSettings(data);
    } catch (e) {}
  };

  const loadAutomations = async () => {
    try {
      const { data } = await api.get('/automations');
      setAutomations(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (formData.type === 'script' && !formData.script) {
        setError('Script path is required');
        return;
    }
    if (formData.type === 'response' && !formData.response) {
        setError('Response text is required');
        return;
    }

    try {
      await api.post('/automations', formData);
      setFormData({ 
        command: '', 
        type: 'script', 
        script: '', 
        response: '', 
        requiresConfirmation: false,
        requires2FA: false 
      });
      loadAutomations();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add automation');
    }
  };

  const handleToggle = async (id, currentStatus) => {
    try {
      await api.put(`/automations/${id}`, { enabled: !currentStatus });
      loadAutomations();
    } catch (e) {
      alert('Failed to toggle status');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return;
    try {
      await api.delete(`/automations/${id}`);
      loadAutomations();
    } catch (e) {
      alert('Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Automation</h2>
        <p className="text-slate-400 mt-1">Configure how the bot responds to commands.</p>
      </div>

      {/* Add New Form */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-telegram-primary" />
          Add New Command
        </h3>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Telegram Command</label>
                    <input
                        type="text"
                        value={formData.command}
                        onChange={(e) => setFormData({ ...formData, command: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-telegram-primary/50 placeholder-slate-600"
                        placeholder="/lighton"
                        required
                    />
                </div>
                
                <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Action Type</label>
                    <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
                        <button
                            type="button"
                            onClick={() => setFormData({ ...formData, type: 'script' })}
                            className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${
                                formData.type === 'script' 
                                    ? 'bg-slate-700 text-white shadow' 
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <Terminal className="w-4 h-4" /> Run Script
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData({ ...formData, type: 'response' })}
                            className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-all ${
                                formData.type === 'response' 
                                    ? 'bg-slate-700 text-white shadow' 
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            <MessageSquare className="w-4 h-4" /> Send Response
                        </button>
                    </div>
                </div>
            </div>

            <div>
                {formData.type === 'script' ? (
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">Script Path (Absolute)</label>
                        <input
                            type="text"
                            value={formData.script}
                            onChange={(e) => setFormData({ ...formData, script: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-telegram-primary/50 placeholder-slate-600"
                            placeholder="/home/user/scripts/light_on.sh"
                        />
                         <p className="mt-1 text-xs text-slate-500">Arguments passed: [chat_id, user_name, ...args]</p>
                    </div>
                ) : (
                    <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">Response Text</label>
                        <textarea
                            value={formData.response}
                            onChange={(e) => setFormData({ ...formData, response: e.target.value })}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-telegram-primary/50 placeholder-slate-600 h-[84px] resize-none"
                            placeholder="Hello! This is an automated response."
                        />
                    </div>
                )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="reqConfirm"
                checked={formData.requiresConfirmation}
                onChange={(e) => setFormData({ ...formData, requiresConfirmation: e.target.checked })}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-telegram-primary focus:ring-telegram-primary"
              />
              <label htmlFor="reqConfirm" className="text-sm text-slate-300 select-none cursor-pointer">
                Require Confirmation
              </label>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="req2FA"
                checked={formData.requires2FA}
                onChange={(e) => setFormData({ ...formData, requires2FA: e.target.checked })}
                disabled={!settings.twoFactorEnabled}
                className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-telegram-primary focus:ring-telegram-primary disabled:opacity-30"
              />
              <label htmlFor="req2FA" className={`text-sm select-none cursor-pointer ${settings.twoFactorEnabled ? 'text-slate-300' : 'text-slate-600'}`}>
                Require 2FA (TOTP) {!settings.twoFactorEnabled && <span className="text-[10px] italic">(Enable in Settings)</span>}
              </label>
            </div>
          </div>
          
          {error && <p className="text-rose-400 text-sm">{error}</p>}

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-telegram-primary hover:bg-telegram-dark text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Save Automation
            </button>
          </div>
        </form>
      </div>

      {/* List */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left whitespace-nowrap min-w-[800px]">
            <thead>
              <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-medium">Command</th>
                <th className="px-6 py-4 font-medium">Action</th>
                <th className="px-6 py-4 font-medium">Details</th>
                <th className="px-6 py-4 font-medium">Flags</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : automations.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-slate-500">No automations configured.</td></tr>
              ) : (
                automations.map((auto) => (
                  <tr key={auto.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-mono text-telegram-primary bg-telegram-primary/10 px-2 py-1 rounded text-sm">
                        {auto.command}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {auto.type === 'response' ? (
                          <span className="flex items-center gap-2 text-xs font-medium text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full w-fit">
                              <MessageSquare className="w-3 h-3" /> Response
                          </span>
                      ) : (
                          <span className="flex items-center gap-2 text-xs font-medium text-indigo-400 bg-indigo-400/10 px-2 py-1 rounded-full w-fit">
                              <Terminal className="w-3 h-3" /> Script
                          </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-300 font-mono text-xs truncate max-w-xs" title={auto.type === 'response' ? auto.response : auto.script}>
                      {auto.type === 'response' ? auto.response : auto.script}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {auto.requiresConfirmation && (
                          <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full w-fit">
                            <ShieldAlert className="w-3 h-3" /> Confirm
                          </span>
                        )}
                        {auto.requires2FA && (
                          <span className="flex items-center gap-1 text-[10px] text-cyan-400 bg-cyan-400/10 px-2 py-0.5 rounded-full w-fit">
                            <Lock className="w-3 h-3" /> 2FA
                          </span>
                        )}
                        {!auto.requiresConfirmation && !auto.requires2FA && (
                          <span className="text-slate-600 italic text-[10px]">None</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggle(auto.id, auto.enabled)}
                        className={`flex items-center gap-2 px-2 py-1 rounded-full text-xs font-medium transition-colors ${
                          auto.enabled ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        {auto.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDelete(auto.id)}
                        className="text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 p-2 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Automation;