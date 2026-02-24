import React, { useEffect, useState } from 'react';
import { LayoutGrid, Plus, Trash2, Save, GripVertical } from 'lucide-react';
import { getKeyboard, saveKeyboard } from '../lib/api';

const Keyboards = () => {
  const [rows, setRows] = useState([]); // Array of arrays of objects { label: "", command: "" }
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadKeyboard();
  }, []);

  const loadKeyboard = async () => {
    try {
      const { data } = await getKeyboard();
      if (data && data.keyboard) {
        // Migration: If old format { text: "..." }, convert to { label: "...", command: "..." }
        const formatted = data.keyboard.map(row => 
          row.map(btn => ({
            label: btn.label || btn.text || "Button",
            command: btn.command || btn.text || "/help"
          }))
        );
        setRows(formatted);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveKeyboard({ keyboard: rows });
      alert('Keyboard saved! Users will see it on /start or /menu.');
    } catch (e) {
      alert('Failed to save keyboard');
    } finally {
      setSaving(false);
    }
  };

  const addRow = () => {
    setRows([...rows, [{ label: "New Button", command: "/help" }]]);
  };

  const addButton = (rowIndex) => {
    const newRows = [...rows];
    newRows[rowIndex].push({ label: "New Button", command: "/help" });
    setRows(newRows);
  };

  const updateButton = (rowIndex, btnIndex, field, value) => {
    const newRows = [...rows];
    newRows[rowIndex][btnIndex][field] = value;
    setRows(newRows);
  };

  const removeButton = (rowIndex, btnIndex) => {
    const newRows = [...rows];
    newRows[rowIndex].splice(btnIndex, 1);
    if (newRows[rowIndex].length === 0) {
        newRows.splice(rowIndex, 1);
    }
    setRows(newRows);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Custom Keyboard</h2>
          <p className="text-slate-400 mt-1">Design the persistent menu for Telegram users.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-telegram-primary hover:bg-telegram-dark text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Layout'}
        </button>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 min-h-[400px]">
        {loading ? (
          <div className="text-center text-slate-500 py-10">Loading...</div>
        ) : (
          <div className="space-y-4">
            {/* Phone Simulator Header */}
            <div className="bg-slate-900 border border-slate-700 rounded-t-xl p-4 text-center text-slate-500 text-sm mb-4">
               Bot Keyboard Preview (Label vs Command)
            </div>

            {/* Rows */}
            <div className="space-y-2">
                {rows.map((row, rowIndex) => (
                    <div key={rowIndex} className="flex flex-wrap gap-2 p-2 bg-slate-900/50 rounded-lg border border-slate-700 border-dashed relative group">
                        {row.map((btn, btnIndex) => (
                            <div key={btnIndex} className="flex-1 min-w-[150px] relative group/btn bg-slate-800 p-2 rounded-lg border border-slate-700">
                                <div className="space-y-2">
                                    <input
                                        type="text"
                                        placeholder="Label"
                                        value={btn.label}
                                        onChange={(e) => updateButton(rowIndex, btnIndex, 'label', e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-center focus:ring-1 focus:ring-telegram-primary"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Command"
                                        value={btn.command}
                                        onChange={(e) => updateButton(rowIndex, btnIndex, 'command', e.target.value)}
                                        className="w-full bg-slate-900 border border-slate-600 rounded px-2 py-1 text-xs font-mono text-center text-telegram-primary focus:ring-1 focus:ring-telegram-primary"
                                    />
                                </div>
                                <button
                                    onClick={() => removeButton(rowIndex, btnIndex)}
                                    className="absolute -top-2 -right-2 bg-rose-500 text-white p-1 rounded-full opacity-0 group-hover/btn:opacity-100 transition-opacity shadow-sm"
                                >
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            </div>
                        ))}
                        <button
                            onClick={() => addButton(rowIndex)}
                            title="Add Button to Row"
                            className="bg-slate-800 hover:bg-slate-700 text-slate-400 p-2 rounded-md border border-slate-600 border-dashed"
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                ))}
            </div>

            {/* Add Row Button */}
            <button
                onClick={addRow}
                className="w-full py-3 border-2 border-dashed border-slate-700 rounded-lg text-slate-500 hover:text-telegram-primary hover:border-telegram-primary/50 hover:bg-slate-900/50 transition-all flex items-center justify-center gap-2"
            >
                <Plus className="w-5 h-5" />
                Add New Row
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Keyboards;
