import { chromium, expect, test, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE_URL = 'http://127.0.0.1:12000/';
const pad = (value: number) => String(value).padStart(2, '0');

function localISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function loadDemo(page: Page, url = '/') {
  await page.goto(url);
  await page.getByRole('button', { name: '加载示例数据' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '加载示例数据' }).click();
  await expect(page.locator('.demo-banner')).toBeVisible();
  await expect(page.locator('.stat-card').filter({ hasText: '推荐书目' })).toContainText('8');
}

function cardFor(page: Page, label: string) {
  return page
    .locator('.stat-card')
    .filter({ has: page.locator('.stat-card__label', { hasText: label }) })
    .first();
}

async function cardValue(page: Page, label: string): Promise<string> {
  return (await cardFor(page, label).locator('.stat-card__value').innerText()).trim();
}

async function assertCardDrilldown(
  page: Page,
  label: string,
  kind: 'shelf' | 'reading' | 'reading-date' | 'notes',
): Promise<string> {
  const card = cardFor(page, label);
  await expect(card, `统计卡「${label}」应存在`).toBeVisible();
  const value = await cardValue(page, label);
  const href = await card.getAttribute('href');
  expect(href, `统计卡「${label}」应有链接`).toBeTruthy();
  await card.click();
  await expect(page.locator('.page-title').first()).toBeVisible();

  if (kind === 'shelf') {
    const expected = Number(value.replace(/\D/g, ''));
    await expect(page.locator('.book-card')).toHaveCount(expected);
  } else if (kind === 'notes') {
    const expected = Number(value.replace(/\D/g, ''));
    await expect(page.locator('.note-card')).toHaveCount(expected);
  } else if (kind === 'reading') {
    const expected = Number(value.replace(/\D/g, ''));
    const subtitle = await page.locator('.page-subtitle').first().innerText();
    const match = subtitle.match(/(\d+) 页/);
    expect(match, `阅读记录页数摘要应存在：${subtitle}`).not.toBeNull();
    expect(Number(match?.[1]), `统计卡「${label}」与阅读记录页数应一致`).toBe(expected);
  } else {
    const title = await page.locator('.page-title').first().innerText();
    expect(title).toContain(value);
  }

  return href ?? '';
}

test('首页与家长视图全部统计卡片可钻取，目标页与卡片数字一致', async ({ page }) => {
  await loadDemo(page);

  const homeCards: Array<[string, 'shelf' | 'reading' | 'notes', string]> = [
    ['推荐书目', 'shelf', '/shelf'],
    ['已购', 'shelf', '/shelf?purchase=owned'],
    ['未购', 'shelf', '/shelf?purchase=not_bought'],
    ['已读完', 'shelf', '/shelf?reading=finished'],
    ['在读', 'shelf', '/shelf?reading=reading'],
    ['未开始', 'shelf', '/shelf?reading=not_started'],
    ['累计阅读页数', 'reading', '/reading?range=all'],
    ['笔记数', 'notes', '/notes'],
  ];

  for (const [label, kind, target] of homeCards) {
    await page.goto('/#/');
    const href = await assertCardDrilldown(page, label, kind);
    expect(href, `首页「${label}」链接目标`).toContain(target);
  }

  const parentCards: Array<[string, 'shelf' | 'reading' | 'reading-date' | 'notes', string]> = [
    ['推荐书目', 'shelf', '/shelf?readonly=1'],
    ['已购', 'shelf', '/shelf?purchase=owned&readonly=1'],
    ['未购', 'shelf', '/shelf?purchase=not_bought&readonly=1'],
    ['已读完', 'shelf', '/shelf?reading=finished&readonly=1'],
    ['在读', 'shelf', '/shelf?reading=reading&readonly=1'],
    ['未开始', 'shelf', '/shelf?reading=not_started&readonly=1'],
    ['暂时搁置', 'shelf', '/shelf?reading=shelved&readonly=1'],
    ['累计阅读页数', 'reading', '/reading?range=all&readonly=1'],
    ['本周阅读页数', 'reading', '/reading?range=week&readonly=1'],
    ['本月阅读页数', 'reading', '/reading?range=month&readonly=1'],
    ['笔记数', 'notes', '/notes?readonly=1'],
    ['最近阅读日期', 'reading-date', '/reading?date='],
  ];

  for (const [label, kind, target] of parentCards) {
    await page.goto('/#/parent');
    const href = await assertCardDrilldown(page, label, kind);
    expect(href, `家长视图「${label}」链接目标`).toContain(target);
  }
});

test('书架筛选、书籍详情徽标和购书状态筛选完整可用', async ({ page }) => {
  await loadDemo(page);
  await page.goto('/#/shelf');
  await page.getByRole('button', { name: /筛选与排序/ }).click();

  const purchaseGroup = page.locator('.filter-panel > div').filter({ hasText: '购书状态' });
  const sourceGroup = page.locator('.filter-panel > div').filter({ hasText: '推荐来源' });
  const requirementGroup = page.locator('.filter-panel > div').filter({ hasText: '阅读要求' });
  const readingGroup = page.locator('.filter-panel > div').filter({ hasText: '阅读状态' });

  for (const [label, count] of [
    ['未购买', 1],
    ['已购买', 5],
    ['借阅', 1],
    ['电子版', 1],
    ['已购全部', 7],
  ] as const) {
    await purchaseGroup.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.book-card'), `购书状态「${label}」`).toHaveCount(count);
  }
  await purchaseGroup.getByRole('button', { name: '全部', exact: true }).click();
  await expect(page.locator('.book-card')).toHaveCount(8);

  for (const [label, count] of [
    ['老师指定', 2],
    ['老师推荐', 3],
    ['教材配套', 1],
    ['自主拓展', 2],
  ] as const) {
    await sourceGroup.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.book-card'), `推荐来源「${label}」`).toHaveCount(count);
  }
  await sourceGroup.getByRole('button', { name: '全部', exact: true }).click();

  for (const [label, count] of [
    ['必读', 3],
    ['推荐', 3],
    ['选读', 2],
  ] as const) {
    await requirementGroup.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.book-card'), `阅读要求「${label}」`).toHaveCount(count);
  }
  await requirementGroup.getByRole('button', { name: '全部', exact: true }).click();

  for (const [label, count] of [
    ['未开始', 3],
    ['正在阅读', 3],
    ['已读完', 1],
    ['暂时搁置', 1],
  ] as const) {
    await readingGroup.getByRole('button', { name: label, exact: true }).click();
    await expect(page.locator('.book-card'), `阅读状态「${label}」`).toHaveCount(count);
  }
  await readingGroup.getByRole('button', { name: '全部', exact: true }).click();

  await page.getByLabel('搜索书名或作者').fill('西游');
  await expect(page.locator('.book-card')).toHaveCount(1);
  await page.getByRole('button', { name: '清除筛选' }).click();
  await expect(page.locator('.book-card')).toHaveCount(8);

  await page.locator('.book-card').filter({ hasText: '水浒传' }).click();
  await expect(page.locator('.page-title')).toHaveText('书籍详情');
  await page.getByRole('link', { name: '查看购书状态为未购买的书籍' }).click();
  await expect(page).toHaveURL(/purchase=not_bought/);
  await expect(page.locator('.book-card')).toHaveCount(1);

  await page.locator('.book-card').filter({ hasText: '水浒传' }).click();
  await page.getByRole('link', { name: '查看推荐来源为老师指定的书籍' }).click();
  await expect(page).toHaveURL(/source=teacher_required/);
  await expect(page.locator('.book-card')).toHaveCount(2);
});

test('同一本书连续多条阅读记录：进度、累计、首页、家长和日历完全一致', async ({ page }) => {
  await loadDemo(page);
  await page.goto('/#/shelf');
  await page.getByRole('link', { name: '添加书籍' }).click();
  await page.getByLabel(/书名/).fill('一致性回归书');
  await page.getByLabel(/总页数/).fill('100');
  await page.getByLabel(/购书状态/).selectOption('bought');
  await page.getByRole('button', { name: '添加书籍' }).click();
  await expect(page.getByText('0 / 100 页')).toBeVisible();

  const today = localISO(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localISO(yesterdayDate);
  const canUseYesterday = new Date().getDate() > 1;

  const addReading = async (endPage: number, date = today) => {
    await page.getByRole('link', { name: '更新进度' }).click();
    await page.getByLabel(/当前结束页码/).fill(String(endPage));
    await page.getByLabel(/阅读日期/).fill(date);
    await page.getByRole('button', { name: '保存阅读记录' }).click();
    await expect(page.getByText(`${endPage} / 100 页`)).toBeVisible();
  };

  await addReading(20);
  await addReading(50);
  await addReading(75);

  await expect(page.getByRole('tab', { name: '阅读历史 (3)' })).toBeVisible();
  await expect(page.locator('.session-item')).toHaveCount(3);
  const firstThree = await page.locator('.session-list').innerText();
  expect(firstThree).toContain('新增 20 页');
  expect(firstThree).toContain('新增 30 页');
  expect(firstThree).toContain('新增 25 页');
  await expect(cardFor(page, '本书累计阅读')).toContainText('75 页');
  await expect(cardFor(page, '本书阅读天数')).toContainText('1 天');

  await page.goto('/#/');
  await expect(cardFor(page, '累计阅读页数')).toContainText('785');
  await expect(cardFor(page, '推荐书目')).toContainText('9');
  await expect(cardFor(page, '已购')).toContainText('8');
  await expect(cardFor(page, '在读')).toContainText('4');

  await page.goto('/#/parent');
  await expect(cardFor(page, '累计阅读页数')).toContainText('785');
  await expect(cardFor(page, '推荐书目')).toContainText('9');
  await expect(cardFor(page, '已购')).toContainText('8');
  await expect(cardFor(page, '在读')).toContainText('4');

  for (const label of ['本周阅读页数', '本月阅读页数']) {
    const value = Number((await cardValue(page, label)).replace(/\D/g, ''));
    await cardFor(page, label).click();
    await expect(page.locator('.page-subtitle').first()).toContainText(`${value} 页`);
    await page.goto('/#/parent');
  }

  await page.goto('/#/calendar');
  const todayCell = page.getByRole('gridcell', { name: new RegExp(`${today}，阅读 75 页`) });
  await expect(todayCell).toBeVisible();
  await todayCell.click();
  await expect(page.locator('.section-title__hint').first()).toContainText('75 页');
  await expect(page.locator('.session-list')).toContainText('一致性回归书');
  await expect(page.locator('.session-list')).toContainText('新增 20 页');
  await expect(page.locator('.session-list')).toContainText('新增 30 页');
  await expect(page.locator('.session-list')).toContainText('新增 25 页');

  if (canUseYesterday) {
    await page.goto('/#/shelf');
    await page.locator('.book-card').filter({ hasText: '一致性回归书' }).click();
    await addReading(90, yesterday);
    await expect(cardFor(page, '本书累计阅读')).toContainText('90 页');
    await expect(cardFor(page, '本书阅读天数')).toContainText('2 天');
    await expect(page.getByRole('tab', { name: '阅读历史 (4)' })).toBeVisible();

    await page.goto('/#/');
    await expect(cardFor(page, '累计阅读页数')).toContainText('800');
    await page.goto('/#/parent');
    await expect(cardFor(page, '累计阅读页数')).toContainText('800');

    await page.goto('/#/calendar');
    const yesterdayCell = page.getByRole('gridcell', { name: new RegExp(`${yesterday}，阅读 115 页`) });
    await expect(yesterdayCell).toBeVisible();
    await yesterdayCell.click();
    await expect(page.locator('.section-title__hint').first()).toContainText('115 页');
    await expect(page.locator('.session-list')).toContainText('一致性回归书');
    await expect(page.locator('.session-list')).toContainText('新增 15 页');
  }
});

test('笔记与书籍双向关联，JSON 备份恢复后关联和统计保持', async ({ page }) => {
  await loadDemo(page);
  await page.locator('.bottom-nav').getByRole('link', { name: '笔记' }).click();
  await expect(page.locator('.note-card')).toHaveCount(8);

  await page.getByRole('link', { name: '新增笔记' }).click();
  await page.getByLabel(/关联书籍/).selectOption({ label: '西游记' });
  await page.getByLabel(/标题/).fill('关联回归笔记');
  await page.getByLabel(/个人理解/).fill('这条笔记用于验证书籍关联与备份恢复。');
  await page.getByRole('button', { name: '添加笔记' }).click();
  await expect(page.locator('.note-card')).toHaveCount(9);

  await page.goto('/#/shelf/book-xiyouji');
  await page.getByRole('tab', { name: /笔记/ }).click();
  await expect(page.locator('.note-card').filter({ hasText: '关联回归笔记' })).toBeVisible();

  await page.locator('.note-card').filter({ hasText: '关联回归笔记' }).click();
  await expect(page.locator('.page-title')).toHaveText('笔记详情');
  await expect(page.getByRole('link', { name: '《西游记》' })).toBeVisible();
  await page.getByRole('link', { name: '《西游记》' }).click();
  await expect(page.locator('.page-title')).toHaveText('书籍详情');

  await page.locator('.bottom-nav').getByRole('link', { name: '家长视图' }).click();
  await expect(cardFor(page, '笔记数')).toContainText('9');
  await cardFor(page, '笔记数').click();
  await expect(page.locator('.note-card')).toHaveCount(9);
  await expect(page.locator('.note-card').filter({ hasText: '关联回归笔记' })).toBeVisible();

  await page.goto('/#/settings');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /导出 JSON 备份/ }).click();
  const download = await downloadPromise;
  const backupPath = '/tmp/e2e-regression-backup.json';
  await download.saveAs(backupPath);

  await page.getByRole('button', { name: '清空全部数据' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '确认清空' }).click();
  await page.goto('/#/');
  await expect(page.getByText('还没有书籍')).toBeVisible();

  await page.goto('/#/settings');
  await page.getByRole('button', { name: /导入 JSON 备份/ }).click();
  await page.locator('input[type=file]').setInputFiles(backupPath);
  await expect(page.getByText('数据概要', { exact: true })).toBeVisible();
  await expect(page.getByText('8 本')).toBeVisible();
  await page.getByRole('button', { name: '覆盖导入' }).click();
  await expect(page.getByText('备份导入成功')).toBeVisible();

  await page.goto('/#/notes');
  await expect(page.locator('.note-card')).toHaveCount(9);
  await expect(page.locator('.note-card').filter({ hasText: '关联回归笔记' })).toBeVisible();
  await page.reload();
  await expect(page.locator('.note-card')).toHaveCount(9);
});

test('浏览器完全关闭并重新打开后，IndexedDB 数据仍然保留', async () => {
  const userDataDir = await mkdtemp(join(tmpdir(), 'reading-workbench-'));
  const launchOptions = {
    headless: true,
    ...(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  };

  let context = await chromium.launchPersistentContext(userDataDir, launchOptions);
  let page = context.pages()[0] ?? (await context.newPage());
  await loadDemo(page, BASE_URL);
  await context.close();

  context = await chromium.launchPersistentContext(userDataDir, launchOptions);
  page = context.pages()[0] ?? (await context.newPage());
  await page.goto(BASE_URL);
  await expect(page.locator('.demo-banner')).toBeVisible();
  await expect(page.locator('.stat-card').filter({ hasText: '推荐书目' })).toContainText('8');
  await expect(page.getByText('西游记').first()).toBeVisible();
  await context.close();

  await rm(userDataDir, { recursive: true, force: true });
});

test('采集 390px 手机、768px iPad、1366px 桌面最新截图', async ({ page }) => {
  await loadDemo(page);
  const outputDir = join(process.cwd(), 'screenshots', 'regression');
  await mkdir(outputDir, { recursive: true });

  const viewports = [
    { name: '390', width: 390, height: 844 },
    { name: '768', width: 768, height: 1024 },
    { name: '1366', width: 1366, height: 900 },
  ];
  const routes: Array<[string, string]> = [
    ['/', 'home'],
    ['/shelf', 'shelf'],
    ['/parent', 'parent'],
    ['/calendar', 'calendar'],
    ['/notes', 'notes'],
    ['/shelf/book-xiyouji', 'book-detail'],
  ];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    for (const [route, name] of routes) {
      await page.goto(route === '/' ? '/#/' : `/#${route}`);
      await expect(page.locator('.page-title').first()).toBeVisible();
      await page.addStyleTag({
        content:
          '.toast{display:none!important}.bottom-nav{position:static!important;left:auto!important;transform:none!important;width:100%!important;max-width:560px!important;margin:0 auto!important}.app-main{padding-bottom:16px!important}',
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${viewport.name}px ${route} 横向溢出`).toBeLessThanOrEqual(1);
      await page.screenshot({
        path: join(outputDir, `${viewport.name}-${name}.png`),
        fullPage: true,
      });
    }
  }
});
