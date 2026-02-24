import React, { useEffect, useState } from 'react';
import { Trash2, UserPlus, Search, Check, X, RefreshCw, UserCheck, UserX, Clock, Shield, ShieldOff } from 'lucide-react';
import { getSubscribers, addSubscriber, removeSubscriber, updateSubscriberStatus, updateSubscriberRole } from '../lib/api';
import clsx from 'clsx';

const Subscribers = () => {
  const [subscribers, setSubscribers] = useState([]);
  const [activeTab, setActiveTab] = useState('active'); // active, pending, banned
  const [newId, setNewId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSubs();
  }, []);

  const loadSubs = async () => {
    try {
      const { data } = await getSubscribers();
      setSubscribers(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    console.log('Add subscriber submitted. Current ID:', newId);
    
    if (!newId) {
        alert("Please enter a Chat ID before adding.");
        return;
    }

    try {
      const response = await addSubscriber(newId, 'Manual User');
      if (response.data.success) {
        setNewId('');
        loadSubs();
        alert('User added successfully');
      } else {
        alert('Subscriber already exists in the system.');
      }
    } catch (e) {
      console.error("Add subscriber failed:", e);
      alert('Failed to add subscriber: ' + (e.response?.data?.error || e.message || 'Unknown error'));
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateSubscriberStatus(id, status);
      loadSubs();
    } catch (e) {
      alert('Failed to update status');
    }
  };

  const handleRoleChange = async (id, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      await updateSubscriberRole(id, newRole);
      loadSubs();
    } catch (e) {
      alert('Failed to update role');
    }
  };

  const handleRemove = async (id) => {
    if (!confirm('Are you sure you want to permanently delete this user data?')) return;
    try {
      await removeSubscriber(id);
      loadSubs();
    } catch (e) {
      alert('Failed to remove subscriber');
    }
  };

  const filtered = subscribers
    .filter(s => s.status === activeTab)
    .filter(s => 
      s.id.toString().includes(search) || 
      (s.name && s.name.toLowerCase().includes(search.toLowerCase())) ||
      (s.username && s.username.toLowerCase().includes(search.toLowerCase()))
    );

  const tabs = [
    { id: 'active', label: 'Active', icon: UserCheck, count: subscribers.filter(s => s.status === 'active').length },
    { id: 'pending', label: 'Pending', icon: Clock, count: subscribers.filter(s => s.status === 'pending').length },
    { id: 'banned', label: 'Banned', icon: UserX, count: subscribers.filter(s => s.status === 'banned').length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Subscribers</h2>
          <p className="text-slate-400 mt-1">Manage user access and approvals.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-slate-800 p-1 rounded-lg border border-slate-700 w-fit">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              "flex items-center px-4 py-2 rounded-md text-sm font-medium transition-all",
              activeTab === tab.id
                ? "bg-telegram-primary text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-700"
            )}
          >
            <tab.icon className="w-4 h-4 mr-2" />
            {tab.label}
            <span className={clsx("ml-2 px-1.5 py-0.5 rounded-full text-xs", activeTab === tab.id ? "bg-white/20" : "bg-slate-700 text-slate-400")}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-700 flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-800/50">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-telegram-primary/50"
            />
          </div>
          
          <form onSubmit={handleAdd} className="flex w-full sm:w-auto gap-2">
            <input
              type="number"
              placeholder="Add Chat ID directly"
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-telegram-primary/50"
            />
            <button
              type="submit"
              className="bg-telegram-primary hover:bg-telegram-dark text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Add
            </button>
          </form>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider">
                <th className="px-6 py-4 font-medium">User Details</th>
                <th className="px-6 py-4 font-medium">Role</th>
                <th className="px-6 py-4 font-medium">Chat ID</th>
                <th className="px-6 py-4 font-medium">Joined</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {loading ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">No users found in this tab.</td></tr>
              ) : (
                filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-slate-200">{user.name || 'Unknown User'}</span>
                        {user.username && <span className="text-xs text-telegram-primary">@{user.username}</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={clsx(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border",
                        user.role === 'admin' 
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
                          : "bg-slate-700/50 text-slate-400 border-slate-600"
                      )}>
                        {user.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 font-mono text-sm">{user.id}</td>
                    <td className="px-6 py-4 text-slate-400 text-sm">
                      {new Date(user.joinedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end items-center gap-2">
                        
                        {/* Role Toggle */}
                        {user.status === 'active' && (
                          <button
                            onClick={() => handleRoleChange(user.id, user.role)}
                            title={user.role === 'admin' ? "Demote to User" : "Promote to Admin"}
                            className={clsx(
                              "p-2 rounded-lg transition-colors",
                              user.role === 'admin' 
                                ? "text-amber-400 hover:bg-amber-500/10" 
                                : "text-slate-400 hover:text-slate-200 hover:bg-slate-700"
                            )}
                          >
                            {user.role === 'admin' ? <ShieldOff className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
                          </button>
                        )}

                        {/* Actions for Pending Users */}
                        {user.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleStatusChange(user.id, 'active')}
                              title="Approve"
                              className="p-2 text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                            >
                              <Check className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => handleStatusChange(user.id, 'banned')}
                              title="Deny"
                              className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </>
                        )}

                        {/* Actions for Active Users */}
                        {user.status === 'active' && (
                          <button
                            onClick={() => handleStatusChange(user.id, 'banned')}
                            title="Ban User"
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                          >
                            <UserX className="w-5 h-5" />
                          </button>
                        )}

                        {/* Actions for Banned Users */}
                        {user.status === 'banned' && (
                          <button
                            onClick={() => handleStatusChange(user.id, 'active')}
                            title="Unban (Reactivate)"
                            className="p-2 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                          >
                            <RefreshCw className="w-5 h-5" />
                          </button>
                        )}

                        {/* Delete Action (Always available) */}
                        <button
                          onClick={() => handleRemove(user.id)}
                          title="Delete Data"
                          className="p-2 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors ml-2 border-l border-slate-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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

export default Subscribers;
