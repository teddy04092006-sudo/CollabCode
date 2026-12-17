import { useEffect, useState } from 'react';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { Link } from 'lucide-react';
import CodePane from './components/Editor/CodePane';
import Board from './components/Whiteboard/Board';

export type Session = { doc: Y.Doc; provider: WebsocketProvider };
type User = { id: number; name: string; color: string };
const COLORS = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#f472b6'];

export default function Room({ id, name }: { id: string; name: string }) {
  const [s, setS] = useState<Session>();
  const [users, setUsers] = useState<User[]>([]);
  const [chat, setChat] = useState<{ name: string; text: string }[]>([]);
  const [msg, setMsg] = useState('');
  const [view, setView] = useState<'code' | 'split' | 'board'>('split');
  const [split, setSplit] = useState(55);
  const [status, setStatus] = useState('connecting');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const doc = new Y.Doc();
    const ws = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    const provider = new WebsocketProvider(ws, id, doc);
    const aw = provider.awareness;
    aw.setLocalStateField('user', { name, color: COLORS[doc.clientID % COLORS.length] });
    const onUsers = () => setUsers([...aw.getStates()].flatMap(([cid, v]) => (v.user ? [{ id: cid, ...v.user }] : [])));
    const messages = doc.getArray<{ name: string; text: string }>('chat');
    aw.on('change', onUsers);
    messages.observe(() => setChat(messages.toArray()));
    provider.on('status', (e: { status: string }) => setStatus(e.status));
    onUsers();
    setS({ doc, provider });
    return () => { provider.destroy(); doc.destroy(); };
  }, [id, name]);
  if (!s) return null;

  const send = () => {
    if (!msg.trim()) return;
    s.doc.getArray('chat').push([{ name, text: msg.trim() }]);
    setMsg('');
  };
  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.buttons) return;
    const box = e.currentTarget.parentElement!.getBoundingClientRect();
    setSplit(Math.min(80, Math.max(20, ((e.clientX - box.left) / box.width) * 100)));
  };
  const css = users.map((u) => `.yRemoteSelection-${u.id}{background:${u.color}44}.yRemoteSelectionHead-${u.id}{border-color:${u.color}}.yRemoteSelectionHead-${u.id}::after{content:${JSON.stringify(u.name.replace(/[<>\\\n]/g, ''))};position:absolute;top:-1.1em;left:-2px;background:${u.color};color:#000;font-size:11px;padding:0 3px;white-space:nowrap;z-index:10}`).join('');

  return (
    <div className="flex h-full flex-col">
      <style>{css}</style>
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-700 p-2">
        <a href="/" className="font-bold">CollabCode</a><span>/ {id}</span>
        <span className="text-xs text-slate-400">{status === 'connected' ? 'Đã kết nối' : 'Đang kết nối lại…'}</span>
        <div className="ml-auto flex gap-1">
          {([['code', 'Only Code'], ['split', 'Split View'], ['board', 'Only Whiteboard']] as const).map(([v, label]) =>
            <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>{label}</button>)}
          <button className="flex items-center gap-1" onClick={() => navigator.clipboard?.writeText(location.href).then(() => setCopied(true))}><Link size={14} />{copied ? 'Đã copy' : 'Copy Room Link'}</button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1">
          <section className={view === 'board' ? 'hidden' : 'min-w-0'} style={{ width: view === 'split' ? `${split}%` : '100%' }}><CodePane {...s} room={id} /></section>
          {view === 'split' && <div className="w-1.5 cursor-col-resize touch-none bg-slate-700" onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={drag} />}
          {view !== 'code' && <section className="min-w-0 flex-1"><Board {...s} /></section>}
        </div>
        <aside className="flex w-56 flex-col border-l border-slate-700 p-2 text-sm">
          <b>Đang online ({users.length})</b>
          {users.map((u) => <div key={u.id} style={{ color: u.color }}>{u.name}</div>)}
          <div className="my-2 flex-1 overflow-auto break-words border-t border-slate-700">{chat.map((c, i) => <p key={i}><b>{c.name}:</b> {c.text}</p>)}</div>
          <input placeholder="Nhắn tin, nhấn Enter" value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && send()} />
        </aside>
      </div>
    </div>
  );
}
