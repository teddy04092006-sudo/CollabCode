import { useEffect, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import { MonacoBinding } from 'y-monaco';
import { Play, Download } from 'lucide-react';
import type { Session } from '../../Room';
import { runJS } from './runner';

self.MonacoEnvironment = { getWorker: (_: string, label: string) => /typescript|javascript/.test(label) ? new tsWorker() : new editorWorker() };
loader.config({ monaco });
const LANGS: Record<string, string> = { javascript: 'js', typescript: 'ts', python: 'py', java: 'java', cpp: 'cpp', html: 'html', css: 'css' };

export default function CodePane({ doc, provider, room }: Session & { room: string }) {
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor>();
  const [lang, setLang] = useState('javascript');
  const [out, setOut] = useState<string[]>([]);
  useEffect(() => {
    const meta = doc.getMap<string>('meta');
    const sync = () => setLang(meta.get('lang') ?? 'javascript');
    meta.observe(sync); sync();
    return () => meta.unobserve(sync);
  }, [doc]);
  useEffect(() => {
    if (!editor) return;
    editor.getModel()!.setEOL(monaco.editor.EndOfLineSequence.LF);
    const binding = new MonacoBinding(doc.getText('code'), editor.getModel()!, new Set([editor]), provider.awareness);
    return () => binding.destroy();
  }, [editor, doc, provider]);
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([doc.getText('code').toString()]));
    a.download = lang === 'java' ? 'Main.java' : `${room}.${LANGS[lang]}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-2 p-1">
        <select value={lang} onChange={(e) => doc.getMap('meta').set('lang', e.target.value)}>{Object.keys(LANGS).map((l) => <option key={l}>{l}</option>)}</select>
        <button className="flex items-center gap-1" disabled={lang !== 'javascript'} title="Chỉ chạy JavaScript" onClick={() => { setOut(['Đang chạy…']); runJS(doc.getText('code').toString(), setOut); }}><Play size={14} />Run Code</button>
        <button className="flex items-center gap-1" onClick={download}><Download size={14} />Export</button>
      </div>
      <div className="min-h-0 flex-1"><Editor theme="vs-dark" language={lang} onMount={setEditor} options={{ automaticLayout: true, minimap: { enabled: false }, fixedOverflowWidgets: true }} /></div>
      <pre className="h-36 overflow-auto border-t border-slate-700 bg-black p-2 text-xs">{out.join('\n') || 'Console: bấm Run Code để xem kết quả.'}</pre>
    </div>
  );
}
