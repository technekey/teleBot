import React, { useState, useRef } from 'react';
import { Send, AlertCircle, CheckCircle2, Bold, Italic, Code, Link, Paperclip, X, Smile } from 'lucide-react';
import { sendMessage } from '../lib/api';

const Broadcast = () => {
  const [message, setMessage] = useState('');
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState(null);
  const textareaRef = useRef(null);

  const insertText = (before, after = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = message.substring(start, end);
    const newText = message.substring(0, start) + before + selectedText + after + message.substring(end);
    
    setMessage(newText);
    
    // Restore focus and selection
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, end + before.length);
    }, 0);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim() && !file) return;

    setSending(true);
    setStatus(null);

    const formData = new FormData();
    formData.append('message', message);
    if (file) {
      formData.append('file', file);
    }

    try {
      const { data } = await sendMessage(formData);
      setStatus({
        type: 'success',
        text: `Successfully sent to ${data.sent} subscribers (${data.failed} failed).`
      });
      setMessage('');
      setFile(null);
    } catch (e) {
      setStatus({
        type: 'error',
        text: 'Failed to send broadcast. Check server logs.'
      });
    } finally {
      setSending(false);
    }
  };

  const commonEmojis = ['😀', '😂', '👍', '❤️', '🔥', '🎉', '🚀', '⚠️', '✅', '❌'];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Broadcast Alert</h2>
        <p className="text-slate-400 mt-1">Send rich text messages and attachments.</p>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 shadow-sm">
        <form onSubmit={handleSend} className="space-y-6">
          
          <div className="space-y-2">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-2 p-2 bg-slate-900/50 rounded-t-lg border border-slate-700 border-b-0">
              <button type="button" onClick={() => insertText('*', '*')} className="p-2 hover:bg-slate-700 rounded text-slate-400 hover:text-white" title="Bold">
                <Bold className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => insertText('_', '_')} className="p-2 hover:bg-slate-700 rounded text-slate-400 hover:text-white" title="Italic">
                <Italic className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => insertText('`', '`')} className="p-2 hover:bg-slate-700 rounded text-slate-400 hover:text-white" title="Monospace">
                <Code className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => insertText('[Link Text](', ')')} className="p-2 hover:bg-slate-700 rounded text-slate-400 hover:text-white" title="Link">
                <Link className="w-4 h-4" />
              </button>
              
              <div className="w-px h-6 bg-slate-700 mx-1"></div>

              {commonEmojis.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => insertText(emoji)}
                  className="p-1 hover:bg-slate-700 rounded text-lg leading-none"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Text Area */}
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows="6"
              className="w-full bg-slate-900 border border-slate-700 rounded-b-lg p-4 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-telegram-primary/50 resize-none font-sans"
              placeholder="Type your message here... (Markdown supported)"
            />
          </div>

          {/* File Upload */}
          <div>
            <div className="flex items-center gap-4">
              <label className="cursor-pointer flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-200 px-4 py-2 rounded-lg transition-colors">
                <Paperclip className="w-4 h-4" />
                <span>{file ? 'Change File' : 'Attach File'}</span>
                <input type="file" onChange={handleFileChange} className="hidden" />
              </label>
              {file && (
                <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-700">
                  <span className="text-xs text-slate-300 truncate max-w-[200px]">{file.name}</span>
                  <button type="button" onClick={() => setFile(null)} className="text-slate-500 hover:text-rose-400">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Supported: Images (sent as Photo) and other files (sent as Document). Max 50MB.
            </p>
          </div>

          {status && (
            <div className={`p-4 rounded-lg flex items-start gap-3 ${
              status.type === 'success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
            }`}>
              {status.type === 'success' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
              <p className="text-sm">{status.text}</p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending || (!message.trim() && !file)}
              className="bg-telegram-primary hover:bg-telegram-dark disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-all shadow-lg shadow-telegram-primary/20"
            >
              {sending ? (
                <>Sending...</>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Broadcast
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Broadcast;