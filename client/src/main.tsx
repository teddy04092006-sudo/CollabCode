import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Room from './Room';
import './index.css';

function App() {
  const read = () => location.pathname.match(/^\/room\/([a-z0-9-]{1,40})$/)?.[1];
  const [name, setName] = useState(localStorage.getItem('name') ?? '');
  const [joined, setJoined] = useState(false);
  const [id, setId] = useState('');
  const [rooms, setRooms] = useState<{ id: string; online: number }[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/rooms').then((r) => r.json()).then(setRooms).catch(() => setError('Chưa kết nối được server.'));
  }, []);
  const room = read();
  if (joined && room) return <Room id={room} name={name} />;
  const enter = (r: string) => {
    if (!name.trim()) return setError('Nhập tên hiển thị trước.');
    localStorage.setItem('name', name.trim());
    history.pushState(null, '', `/room/${r}`);
    setJoined(true);
  };
  const create = async () => {
    const res = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id.trim() }) });
    const data = await res.json();
    res.ok ? enter(data.id) : setError(data.error);
  };
  return (
    <main className="mx-auto max-w-md space-y-4 p-6 pt-20">
      <h1 className="text-4xl font-bold">CollabCode</h1>
      <p className="text-slate-400">Cùng viết code và vẽ sơ đồ theo thời gian thực.</p>
      <input className="w-full" placeholder="Tên hiển thị" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
      {room ? <button className="on w-full" onClick={() => enter(room)}>Vào phòng {room}</button> : <>
        <div className="flex gap-2">
          <input className="flex-1" placeholder="Mã phòng mới (có thể bỏ trống)" value={id} onChange={(e) => setId(e.target.value)} />
          <button className="on" onClick={create}>Tạo phòng</button>
        </div>
        {rooms.map((r) => <button key={r.id} className="flex w-full justify-between" onClick={() => enter(r.id)}><span>{r.id}</span><span>{r.online} online</span></button>)}
      </>}
      <p className="text-rose-400">{error}</p>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
