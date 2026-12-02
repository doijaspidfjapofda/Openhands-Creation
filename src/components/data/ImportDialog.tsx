import { useEffect, useRef, useState } from 'react';
import { parseBackup } from '../../domain/backup';
import type { ImportPreview } from '../../domain/types';
import { Button } from '../ui/primitives';
import { Sheet } from '../ui/overlay';
import { UploadIcon } from '../ui/icons';

export function ImportDialog({
  open,
  onClose,
  onConfirm,
  importing,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (payload: unknown) => void;
  importing: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [payload, setPayload] = useState<unknown>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    setFileName('');
    setPayload(null);
    setPreview(null);
    setError(null);
  }, [open]);

  const handleFile = async (file: File) => {
    setError(null);
    setPreview(null);
    setPayload(null);
    setFileName(file.name);
    try {
      const text = await file.text();
      const json = JSON.parse(text) as unknown;
      const parsed = parseBackup(json);
      setPayload(json);
      setPreview(parsed.preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : '文件读取失败，请检查 JSON 格式');
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="导入 JSON 备份"
      subtitle="导入前会先校验并显示数据概要"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={importing}>
            取消
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (payload) onConfirm(payload);
            }}
            disabled={!payload || importing}
          >
            {importing ? '导入中…' : '覆盖导入'}
          </Button>
        </>
      }
    >
      <div className="stack">
        <div className="danger-note" role="alert">
          导入会覆盖当前全部数据，且不可撤销。建议先在“设置与数据”中导出当前备份。
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".json,application/json"
          className="visually-hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
            event.target.value = '';
          }}
        />

        <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={importing}>
          <UploadIcon size={18} />
          选择 JSON 文件
        </Button>

        {fileName ? <div className="small muted">已选择：{fileName}</div> : null}
        {error ? (
          <div className="danger-note" role="alert">
            {error}
          </div>
        ) : null}

        {preview ? (
          <div className="card card--flat">
            <div className="strong" style={{ marginBottom: 8 }}>
              数据概要
            </div>
            <dl className="kv">
              <dt>书籍</dt>
              <dd>{preview.books} 本</dd>
              <dt>阅读记录</dt>
              <dd>{preview.sessions} 条</dd>
              <dt>笔记</dt>
              <dd>{preview.notes} 条</dd>
              <dt>阅读计划</dt>
              <dd>{preview.goals} 个</dd>
              <dt>演示数据</dt>
              <dd>{preview.demo ? '是（导入后会显示演示标识）' : '否'}</dd>
            </dl>
          </div>
        ) : null}
      </div>
    </Sheet>
  );
}
