import { useEffect, useState } from 'react';
import { isDemoData } from '../domain/backup';
import { useApp } from '../state/useAppData';
import { backupFileName, downloadJSON } from '../data/download';
import { ImportDialog } from '../components/data/ImportDialog';
import { ConfirmDialog } from '../components/ui/overlay';
import { Button, DemoBanner, PageHeader, SectionTitle } from '../components/ui/primitives';
import { Field, TextInput } from '../components/ui/form';
import { DownloadIcon, UploadIcon } from '../components/ui/icons';

export function SettingsPage() {
  const { data, repo, run, notify } = useApp();
  const [studentName, setStudentName] = useState(data.settings.studentName);
  const [grade, setGrade] = useState(data.settings.grade);
  const [term, setTerm] = useState(data.settings.term ?? '');
  const [stagnationDays, setStagnationDays] = useState(String(data.settings.stagnationDays));
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [confirmLoad, setConfirmLoad] = useState(false);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    setStudentName(data.settings.studentName);
    setGrade(data.settings.grade);
    setTerm(data.settings.term ?? '');
    setStagnationDays(String(data.settings.stagnationDays));
  }, [
    data.settings.studentName,
    data.settings.grade,
    data.settings.term,
    data.settings.stagnationDays,
  ]);

  const demo = isDemoData(data);

  const saveSettings = async () => {
    setSaving(true);
    try {
      await run(
        () =>
          repo.updateSettings({
            studentName,
            grade,
            term,
            stagnationDays: Number(stagnationDays),
          }),
        '设置已保存',
      );
    } finally {
      setSaving(false);
    }
  };

  const exportData = async () => {
    setExporting(true);
    try {
      const backup = await repo.exportBackup();
      downloadJSON(backupFileName(), backup);
      notify('备份已导出', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : '导出失败', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async (payload: unknown) => {
    setImporting(true);
    try {
      const result = await run(() => repo.importBackup(payload), '备份导入成功');
      if (result) setImportOpen(false);
    } finally {
      setImporting(false);
    }
  };

  const loadDemo = async () => {
    const result = await run(() => repo.loadDemoData(), '已加载示例数据');
    if (result !== null) setConfirmLoad(false);
  };

  const clearDemo = async () => {
    const result = await run(() => repo.clearDemoData(), '已清除演示数据');
    if (result !== null) setConfirmClearDemo(false);
  };

  const clearAll = async () => {
    const result = await run(() => repo.clearAll(), '已清空全部数据');
    if (result !== null) setConfirmClearAll(false);
  };

  return (
    <div className="page">
      <PageHeader
        title="设置与数据"
        subtitle="本地原型 · 不接入 Supabase、不做云同步"
        backTo="/"
      />

      {demo ? <DemoBanner onClear={() => setConfirmClearDemo(true)} /> : null}

      <section className="card">
        <SectionTitle title="学生资料与判定规则" />
        <div className="form-grid form-grid--2">
          <Field label="学生姓名" htmlFor="settings-name" required>
            <TextInput
              id="settings-name"
              value={studentName}
              onChange={(event) => setStudentName(event.target.value)}
            />
          </Field>
          <Field label="年级" htmlFor="settings-grade" required>
            <TextInput
              id="settings-grade"
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
            />
          </Field>
          <Field label="学期" htmlFor="settings-term">
            <TextInput
              id="settings-term"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </Field>
          <Field
            label="停滞判定天数"
            htmlFor="settings-stagnation"
            hint="默认 14 天；未开始与暂时搁置不计入停滞"
          >
            <TextInput
              id="settings-stagnation"
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              value={stagnationDays}
              onChange={(event) => setStagnationDays(event.target.value)}
            />
          </Field>
        </div>
        <div className="form-footer">
          <Button variant="primary" onClick={() => void saveSettings()} disabled={saving}>
            {saving ? '保存中…' : '保存设置'}
          </Button>
        </div>
      </section>

      <section className="card">
        <SectionTitle title="数据管理" hint="JSON 全量备份与恢复" />
        <div className="stack">
          <div className="row row--wrap">
            <Button variant="secondary" onClick={() => void exportData()} disabled={exporting}>
              <DownloadIcon size={18} />
              {exporting ? '导出中…' : '导出 JSON 备份'}
            </Button>
            <Button variant="secondary" onClick={() => setImportOpen(true)} disabled={importing}>
              <UploadIcon size={18} />
              导入 JSON 备份
            </Button>
          </div>
          <div className="row row--wrap">
            <Button variant="secondary" size="sm" onClick={() => setConfirmLoad(true)}>
              加载示例数据
            </Button>
            {demo ? (
              <Button variant="secondary" size="sm" onClick={() => setConfirmClearDemo(true)}>
                清除演示数据
              </Button>
            ) : null}
            <Button variant="danger" size="sm" onClick={() => setConfirmClearAll(true)}>
              清空全部数据
            </Button>
          </div>
          <div className="small muted">
            导入会覆盖当前全部数据；清空和覆盖操作不可撤销。建议在操作前先导出备份。
          </div>
        </div>
      </section>

      <section className="card">
        <SectionTitle title="数据存储说明" />
        <dl className="kv">
          <dt>存储方式</dt>
          <dd>IndexedDB（当前浏览器/设备）</dd>
          <dt>schemaVersion</dt>
          <dd>{data.schemaVersion}</dd>
          <dt>演示数据</dt>
          <dd>{demo ? '包含演示数据' : '未包含演示数据'}</dd>
          <dt>同步范围</dt>
          <dd>仅当前浏览器/设备，不支持家庭跨设备同步</dd>
        </dl>
        <div className="inline-note" style={{ marginTop: 12 }}>
          清理浏览器网站数据可能导致本地记录丢失；换设备前请先导出 JSON 备份。本阶段不接入 Supabase，也不是云端共享数据。
        </div>
      </section>

      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onConfirm={(payload) => void handleImport(payload)}
        importing={importing}
      />

      <ConfirmDialog
        open={confirmLoad}
        title="加载示例数据？"
        message="将用 8 本示例书、阅读记录、笔记和计划替换当前全部数据。如果当前有真实数据，请先导出备份。"
        confirmLabel="加载示例数据"
        loading={importing}
        onCancel={() => setConfirmLoad(false)}
        onConfirm={() => void loadDemo()}
      />

      <ConfirmDialog
        open={confirmClearDemo}
        title="清除演示数据？"
        message="将删除所有标记为演示的书籍、阅读记录、笔记和计划，不影响真实数据。"
        confirmLabel="清除演示数据"
        danger
        onCancel={() => setConfirmClearDemo(false)}
        onConfirm={() => void clearDemo()}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="清空全部数据？"
        message="将删除所有书籍、阅读记录、笔记和阅读计划，且不可恢复。建议先导出 JSON 备份。"
        confirmLabel="确认清空"
        danger
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => void clearAll()}
      />
    </div>
  );
}
