'use client';

import { useState } from 'react';
import { Send, Loader2 } from 'lucide-react';

export function QuickTask() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || loading) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: text.trim(), description: text.trim(), priority: 'normal' }),
      });
      const data = await res.json();
      setResult(data.routing?.reasoning ?? data.error ?? 'Задача принята');
      setText('');
    } catch {
      setResult('Ошибка соединения');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-zinc-800/60 bg-[#111113] p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-lime-400" />
        <span className="text-sm font-medium text-zinc-100">Быстрая задача</span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Опишите задачу для Chief of Staff..."
          rows={3}
          className="w-full resize-none rounded-lg bg-zinc-900/80 border border-zinc-800 px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-lime-400/50 transition-colors"
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit(e as unknown as React.FormEvent);
          }}
        />
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-zinc-600">⌘ Enter для отправки</span>
          <button
            type="submit"
            disabled={!text.trim() || loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lime-400/10 text-lime-400 text-sm font-medium hover:bg-lime-400/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            Отправить
          </button>
        </div>
      </form>

      {result && (
        <div className="rounded-lg bg-zinc-900/60 border border-zinc-800/60 px-3 py-2.5 text-xs text-zinc-400 leading-relaxed">
          <span className="text-zinc-500 mr-1">→</span> {result}
        </div>
      )}
    </div>
  );
}
