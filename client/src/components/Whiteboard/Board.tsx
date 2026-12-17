import { useEffect, useRef, useState } from 'react';
import * as Y from 'yjs';
import type { Session } from '../../Room';

type Shape = { id: string; type: string; pts: number[][]; color: string; width: number; text?: string; t: number };
const TOOLS = { pen: 'Bút', eraser: 'Tẩy', rect: 'Chữ nhật', arrow: 'Mũi tên', text: 'Ghi chú' };

export default function Board({ doc }: Session) {
  const map = doc.getMap<Shape>('shapes');
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#5eead4');
  const [width, setWidth] = useState(3);
  const [note, setNote] = useState('');
  const current = useRef<Shape>();
  const undo = useRef<Y.UndoManager>();
  useEffect(() => {
    const sync = () => setShapes([...map.values()].sort((a, b) => a.t - b.t));
    map.observe(sync); sync();
    undo.current = new Y.UndoManager(map);
    return () => { map.unobserve(sync); undo.current?.destroy(); };
  }, [map]);
  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    return [Math.round(e.clientX - b.left), Math.round(e.clientY - b.top)];
  };
  const erase = (e: React.PointerEvent) => {
    const id = document.elementFromPoint(e.clientX, e.clientY)?.getAttribute('data-id');
    if (id) map.delete(id);
  };
  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    undo.current?.stopCapturing();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'eraser') return erase(e);
    if (tool === 'text' && !note.trim()) return;
    const shape = { id: crypto.randomUUID?.() ?? `${doc.clientID}-${Date.now()}`, type: tool, pts: [point(e)], color, width, text: note, t: Date.now() };
    map.set(shape.id, shape);
    if (tool !== 'text') current.current = shape;
  };
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!e.buttons) return;
    if (tool === 'eraser') return erase(e);
    const c = current.current;
    if (!c || !map.has(c.id)) return;
    current.current = { ...c, pts: c.type === 'pen' ? [...c.pts, point(e)] : [c.pts[0], point(e)] };
    map.set(c.id, current.current);
  };
  const draw = (s: Shape) => {
    const [a, b = a] = s.pts;
    const p = { key: s.id, 'data-id': s.id, stroke: s.color, strokeWidth: s.width, fill: 'none', strokeLinecap: 'round' as const };
    if (s.type === 'text') return <text key={s.id} data-id={s.id} x={a[0]} y={a[1]} fill={s.color} fontSize={12 + s.width * 2}>{s.text}</text>;
    if (s.type === 'rect') return <rect {...p} key={s.id} x={Math.min(a[0], b[0])} y={Math.min(a[1], b[1])} width={Math.abs(b[0] - a[0])} height={Math.abs(b[1] - a[1])} />;
    if (s.type === 'arrow') {
      const g = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const head = (d: number) => `${b[0] - 12 * Math.cos(g + d)},${b[1] - 12 * Math.sin(g + d)}`;
      return <path {...p} key={s.id} d={`M${a}L${b}M${head(0.5)}L${b}L${head(-0.5)}`} />;
    }
    return <polyline {...p} key={s.id} points={s.pts.join(' ')} />;
  };
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap gap-1 p-1">
        {Object.entries(TOOLS).map(([k, v]) => <button key={k} className={tool === k ? 'on' : ''} onClick={() => setTool(k)}>{v}</button>)}
        <input type="color" aria-label="Màu" value={color} onChange={(e) => setColor(e.target.value)} />
        <input type="range" aria-label="Độ dày" min={1} max={12} value={width} onChange={(e) => setWidth(+e.target.value)} />
        <button onClick={() => undo.current?.undo()}>Undo</button>
        <button onClick={() => { undo.current?.stopCapturing(); map.clear(); }}>Clear All</button>
        {tool === 'text' && <input placeholder="Nhập chữ rồi bấm lên bảng" value={note} onChange={(e) => setNote(e.target.value)} />}
      </div>
      <svg className="min-h-0 w-full flex-1 touch-none select-none bg-slate-950" onPointerDown={down} onPointerMove={move} onPointerUp={() => (current.current = undefined)}>{shapes.map(draw)}</svg>
    </div>
  );
}
