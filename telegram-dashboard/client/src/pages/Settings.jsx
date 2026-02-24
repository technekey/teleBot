import React, { useEffect, useState } from 'react';
import { Save, Bot, Key, Lock, Eye, EyeOff, Shield, MessageSquare } from 'lucide-react';
import { getConfig, updateConfig } from '../lib/api';

const Settings = () => {
  const [formData, setFormData] = useState({
    botToken: '',
    greeting: '',
    password: '',
    restrictAutomationsToAdmins: false,
    enableCatchAll: false,
    catchAllMessage: '',
    rateLimits: {
      subscribers: { perMinute: 20, perHour: 100, perDay: 1000 },
      nonSubscribers: { perMinute: 5, perHour: 20, perDay: 50 },
      invalidCommands: { cooldownSeconds: 5 }
    }
  });
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const { data } = await getConfig();
      setFormData(prev => ({ ...prev, ...data }));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData({ ...formData, [e.target.name]: value });
  };

  const handleRateLimitChange = (category, field, value) => {
    setFormData(prev => ({
      ...prev,
      rateLimits: {
        ...prev.rateLimits,
        [category]: {
          ...(prev.rateLimits?.[category] || {}),
          [field]: parseInt(value) || 0
        }
      }
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateConfig(formData);
      alert('Settings saved!');
      setFormData(prev => ({ ...prev, password: '' }));
    } catch (e) {
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-3xl font-bold">System Settings</h2>
        <p className="text-slate-400 mt-1">Manage bot configuration and security.</p>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-sm">
        <form onSubmit={handleSave} className="space-y-8">
          
          {/* Greeting Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <Bot className="w-5 h-5 text-telegram-primary" />
              <h3>Bot Greeting</h3>
            </div>
            <p className="text-sm text-slate-400">
              Message sent when users type <code className="bg-slate-900 px-1 py-0.5 rounded text-slate-300">/start</code>.
            </p>
            <textarea
              name="greeting"
              value={formData.greeting}
              onChange={handleChange}
              rows="3"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-4 text-slate-100 focus:ring-2 focus:ring-telegram-primary/50"
            />
          </div>

          {/* Catch-all Section */}
          <div className="border-t border-slate-700 pt-8 space-y-4">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <MessageSquare className="w-5 h-5 text-indigo-400" />
              <h3>Catch-all Message</h3>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-slate-900 rounded-lg border border-slate-700">
              <div>
                <label htmlFor="enableCatchAll" className="font-medium text-slate-200 cursor-pointer">
                  Enable Catch-all Response
                </label>
                <p className="text-sm text-slate-400 mt-1">
                  If enabled, the bot will respond to any unknown command with the message below.
                </p>
              </div>
              <div className="relative inline-block w-12 h-6 align-middle select-none transition duration-200 ease-in">
                <input
                  type="checkbox"
                  name="enableCatchAll"
                  id="enableCatchAll"
                  checked={formData.enableCatchAll}
                  onChange={handleChange}
                  className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer checked:right-0 right-6 checked:border-indigo-500 border-slate-500"
                />
                <label 
                  htmlFor="enableCatchAll" 
                  className={`toggle-label block overflow-hidden h-6 rounded-full cursor-pointer ${formData.enableCatchAll ? 'bg-indigo-500' : 'bg-slate-700'}`}
                ></label>
              </div>
            </div>

            {formData.enableCatchAll && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-sm font-medium text-slate-300 mb-2">Custom Catch-all Message</label>
                <textarea
                  name="catchAllMessage"
                  value={formData.catchAllMessage}
                  onChange={handleChange}
                  rows="2"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-4 text-slate-100 focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="Please type /help for valid options."
                />
              </div>
            )}
          </div>

          {/* Secret Code Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <Key className="w-5 h-5 text-purple-400" />
              <h3>Secret Invite Code</h3>
            </div>
            <p className="text-sm text-slate-400">
              Users who send <code className="bg-slate-900 px-1 py-0.5 rounded text-slate-300">/subscribe &lt;code&gt;</code> will be automatically approved.
            </p>
            <input
              type="text"
              name="secretCode"
              value={formData.secretCode || ''}
              onChange={handleChange}
              placeholder="e.g. MySecretPass123"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 focus:ring-2 focus:ring-telegram-primary/50"
            />
          </div>

          {/* Automation Security */}
          <div className="border-t border-slate-700 pt-8 space-y-4">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <Shield className="w-5 h-5 text-emerald-400" />
              <h3>Automation Security</h3>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-slate-900 rounded-lg border border-slate-700">
              <div>
                <label htmlFor="restrictAutomationsToAdmins" className="font-medium text-slate-200 cursor-pointer">
                  Restrict Automations to Admins
                </label>
                <p className="text-sm text-slate-400 mt-1">
                  If enabled, only users with the 'Admin' role can trigger automation scripts.
                </p>
              </div>
              <div className="relative inline-block w-12 h-6 align-middle select-none transition duration-200 ease-in">
                <input
                  type="checkbox"
                  name="restrictAutomationsToAdmins"
                  id="restrictAutomationsToAdmins"
                  checked={formData.restrictAutomationsToAdmins}
                  onChange={handleChange}
                  className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white border-4 appearance-none cursor-pointer checked:right-0 right-6 checked:border-emerald-500 border-slate-500"
                />
                <label 
                  htmlFor="restrictAutomationsToAdmins" 
                  className={`toggle-label block overflow-hidden h-6 rounded-full cursor-pointer ${formData.restrictAutomationsToAdmins ? 'bg-emerald-500' : 'bg-slate-700'}`}
                ></label>
              </div>
            </div>
          </div>

          {/* Rate Limits Section */}
          <div className="border-t border-slate-700 pt-8 space-y-6">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <Shield className="w-5 h-5 text-blue-400" />
              <h3>Rate Limits</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Subscribers */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700 space-y-4">
                <h4 className="font-medium text-slate-300">Subscribers</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Per Minute</label>
                    <input type="number" value={formData.rateLimits?.subscribers?.perMinute || 0} onChange={(e) => handleRateLimitChange('subscribers', 'perMinute', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Per Hour</label>
                    <input type="number" value={formData.rateLimits?.subscribers?.perHour || 0} onChange={(e) => handleRateLimitChange('subscribers', 'perHour', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Per Day</label>
                    <input type="number" value={formData.rateLimits?.subscribers?.perDay || 0} onChange={(e) => handleRateLimitChange('subscribers', 'perDay', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100" />
                  </div>
                </div>
              </div>

              {/* Non-Subscribers */}
              <div className="bg-slate-900 p-4 rounded-lg border border-slate-700 space-y-4">
                <h4 className="font-medium text-slate-300">Non-Subscribers</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Per Minute</label>
                    <input type="number" value={formData.rateLimits?.nonSubscribers?.perMinute || 0} onChange={(e) => handleRateLimitChange('nonSubscribers', 'perMinute', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Per Hour</label>
                    <input type="number" value={formData.rateLimits?.nonSubscribers?.perHour || 0} onChange={(e) => handleRateLimitChange('nonSubscribers', 'perHour', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Per Day</label>
                    <input type="number" value={formData.rateLimits?.nonSubscribers?.perDay || 0} onChange={(e) => handleRateLimitChange('nonSubscribers', 'perDay', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100" />
                  </div>
                </div>
              </div>
            </div>

            {/* Invalid Commands */}
            <div className="bg-slate-900 p-4 rounded-lg border border-slate-700">
                <div className="flex justify-between items-center">
                    <div>
                        <h4 className="font-medium text-slate-300">Invalid Command Cooldown</h4>
                        <p className="text-xs text-slate-400">Seconds to wait before replying to another invalid command.</p>
                    </div>
                    <div className="w-24">
                        <input type="number" value={formData.rateLimits?.invalidCommands?.cooldownSeconds || 0} onChange={(e) => handleRateLimitChange('invalidCommands', 'cooldownSeconds', e.target.value)} className="w-full bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm text-slate-100" />
                    </div>
                </div>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-8 space-y-4">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <Key className="w-5 h-5 text-amber-500" />
              <h3>Bot Configuration</h3>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Bot API Token</label>
              <div className="relative">
                <input
                  type={showToken ? "text" : "password"}
                  name="botToken"
                  value={formData.botToken}
                  onChange={handleChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-4 pr-12 py-3 focus:ring-2 focus:ring-telegram-primary/50"
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                Changing this will restart the bot. Get token from @BotFather.
              </p>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-8 space-y-4">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <Lock className="w-5 h-5 text-rose-500" />
              <h3>Security</h3>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Change Admin Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Leave blank to keep current password"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-telegram-primary/50"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-700 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="bg-telegram-primary hover:bg-telegram-dark text-white px-6 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Settings;
