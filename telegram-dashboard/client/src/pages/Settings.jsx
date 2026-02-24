import React, { useEffect, useState } from 'react';
import { Save, Bot, Key, Lock, Eye, EyeOff, Shield, MessageSquare, Smartphone, CheckCircle2, XCircle } from 'lucide-react';
import { getConfig, updateConfig, setup2FA, verify2FA, disable2FA } from '../lib/api';

const Settings = () => {
  const [formData, setFormData] = useState({
    botToken: '',
    greeting: '',
    password: '',
    restrictAutomationsToAdmins: false,
    enableCatchAll: false,
    catchAllMessage: '',
    twoFactorEnabled: false,
    rateLimits: {
      subscribers: { perMinute: 20, perHour: 100, perDay: 1000 },
      nonSubscribers: { perMinute: 5, perHour: 20, perDay: 50 },
      invalidCommands: { cooldownSeconds: 5 }
    }
  });
  const [showToken, setShowToken] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 2FA Setup State
  const [isSettingUp2FA, setIsSettingUp2FA] = useState(false);
  const [setupData, setSetupData] = useState(null);
  const [verificationCode, setVerificationCode] = useState('');
  const [faError, setFaError] = useState('');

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

  const handleStart2FA = async () => {
    try {
      const { data } = await setup2FA();
      setSetupData(data);
      setIsSettingUp2FA(true);
      setFaError('');
    } catch (e) {
      alert('Failed to start 2FA setup');
    }
  };

  const handleVerify2FA = async () => {
    try {
      await verify2FA({ token: verificationCode, secret: setupData.secret });
      setFormData({ ...formData, twoFactorEnabled: true });
      setIsSettingUp2FA(false);
      setSetupData(null);
      setVerificationCode('');
      alert('2FA Enabled successfully!');
    } catch (e) {
      setFaError('Invalid code. Please try again.');
    }
  };

  const handleDisable2FA = async () => {
    if (!confirm('Are you sure you want to disable 2FA? This will remove 2FA protection from ALL your automations.')) return;
    try {
      await disable2FA();
      setFormData({ ...formData, twoFactorEnabled: false });
      alert('2FA Disabled.');
    } catch (e) {
      alert('Failed to disable 2FA');
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-12">
      <div>
        <h2 className="text-3xl font-bold">System Settings</h2>
        <p className="text-slate-400 mt-1">Manage bot configuration and security.</p>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-sm">
        <form onSubmit={handleSave} className="space-y-8">
          
          {/* 2FA Security Section (New) */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-lg font-medium text-slate-200">
              <Smartphone className="w-5 h-5 text-cyan-400" />
              <h3>Two-Factor Authentication (TOTP)</h3>
            </div>
            
            <div className="bg-slate-900 rounded-lg border border-slate-700 p-5">
              {formData.twoFactorEnabled ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-500/10 rounded-full text-emerald-500">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-semibold text-emerald-400">2FA is Active</p>
                      <p className="text-xs text-slate-500">Your commands can be protected with TOTP codes.</p>
                    </div>
                  </div>
                  <button 
                    type="button"
                    onClick={handleDisable2FA}
                    className="text-xs font-medium text-rose-400 hover:text-rose-300 transition-colors bg-rose-400/10 px-3 py-1.5 rounded-lg border border-rose-400/20"
                  >
                    Disable 2FA
                  </button>
                </div>
              ) : isSettingUp2FA ? (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="flex flex-col md:flex-row gap-6 items-center">
                    <div className="bg-white p-2 rounded-lg">
                      <img src={setupData.qrCode} alt="QR Code" className="w-40 h-40" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <p className="text-sm text-slate-300">
                        1. Scan this QR code with your authenticator app (Google Authenticator, Authy, etc).
                      </p>
                      <p className="text-sm text-slate-300">
                        2. Enter the 6-digit code from the app below to verify.
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength="6"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="000000"
                          className="w-32 bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-center text-lg font-mono tracking-widest text-white focus:ring-2 focus:ring-cyan-500/50"
                        />
                        <button
                          type="button"
                          onClick={handleVerify2FA}
                          className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        >
                          Verify & Enable
                        </button>
                      </div>
                      {faError && <p className="text-xs text-rose-400 flex items-center gap-1"><XCircle className="w-3 h-3" /> {faError}</p>}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-300">Enable 2FA Protection</p>
                    <p className="text-xs text-slate-500">Add an extra layer of security to sensitive automations.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStart2FA}
                    className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    Setup 2FA
                  </button>
                </div>
              )}
            </div>
          </div>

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
