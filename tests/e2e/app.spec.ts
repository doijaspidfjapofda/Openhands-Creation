import { expect, test, type Page } from '@playwright/test';

const pad = (value: number) => String(value).padStart(2, '0');

function localISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function loadDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: '加载示例数据' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '加载示例数据' }).click();
  await expect(page.locator('.demo-banner')).toBeVisible();
  await expect(page.locator('.stat-card').filter({ hasText: '推荐书目' })).toContainText('8');
}

test('书架展示推荐书单，并可按购书状态和来源筛选', async ({ page }) => {
  await loadDemo(page);
  await page.locator('.bottom-nav').getByRole('link', { name: '书架' }).click();
  await expect(page.locator('.book-card')).toHaveCount(8);
  await expect(page.locator('.book-card').filter({ hasText: '西游记' })).toBeVisible();
  await page.getByRole('button', { name: /筛选与排序/ }).click();
  await expect(page.locator('#shelf-filters')).toBeVisible();

  const purchaseRow = page.locator('.chip-row').filter({
    has: page.getByRole('button', { name: '未购买' }),
  });
  await purchaseRow.getByRole('button', { name: '未购买' }).click();
  await expect(page.locator('.book-card')).toHaveCount(1);
  await expect(page.locator('.book-card')).toContainText('水浒传');

  await purchaseRow.getByRole('button', { name: '全部', exact: true }).click();
  await expect(page.locator('.book-card')).toHaveCount(8);

  const sourceRow = page.locator('.chip-row').filter({
    has: page.getByRole('button', { name: '老师指定' }),
  });
  await sourceRow.getByRole('button', { name: '老师指定' }).click();
  await expect(page.locator('.book-card')).toHaveCount(2);
  await expect(page.locator('.book-card').filter({ hasText: '水浒传' })).toBeVisible();
  await expect(page.locator('.book-card').filter({ hasText: '西游记' })).toBeVisible();

  await sourceRow.getByRole('button', { name: '全部', exact: true }).click();
  await page.getByLabel('搜索书名或作者').fill('西游');
  await expect(page.locator('.book-card')).toHaveCount(1);
  await page.getByRole('button', { name: '清除筛选' }).click();
  await expect(page.locator('.book-card')).toHaveCount(8);
});

test('逐次阅读生成独立记录，并正确处理倒退、超限、重复和更正', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: '添加第一本书' }).click();
  await page.getByLabel(/书名/).fill('E2E 测试书');
  await page.getByLabel(/总页数/).fill('100');
  await page.getByLabel(/购书状态/).selectOption('bought');
  await page.getByRole('button', { name: '添加书籍' }).click();
  await expect(page.getByText('0 / 100 页')).toBeVisible();

  const addPage = async (endPage: number) => {
    await page.getByRole('link', { name: '更新进度' }).click();
    await page.getByLabel(/当前结束页码/).fill(String(endPage));
    await page.getByRole('button', { name: '保存阅读记录' }).click();
    await expect(page.getByText(`${endPage} / 100 页`)).toBeVisible();
  };

  await addPage(20);
  await addPage(50);
  await addPage(75);

  await expect(page.getByRole('tab', { name: '阅读历史 (3)' })).toBeVisible();
  await expect(page.locator('.session-item')).toHaveCount(3);
  const sessionText = (await page.locator('.session-item').allTextContents()).join('\n');
  expect(sessionText).toContain('新增 20 页');
  expect(sessionText).toContain('新增 30 页');
  expect(sessionText).toContain('新增 25 页');

  await page.getByRole('link', { name: '更新进度' }).click();
  await page.getByLabel(/当前结束页码/).fill('101');
  await expect(page.getByText(/不能超过总页数/)).toBeVisible();
  await expect(page.getByRole('button', { name: '保存阅读记录' })).toBeDisabled();
  await page.getByRole('button', { name: '取消' }).click();

  await page.getByRole('link', { name: '更新进度' }).click();
  await page.getByLabel(/当前结束页码/).fill('75');
  await expect(page.getByText(/页码未变化，不生成阅读记录/)).toBeVisible();
  await expect(page.getByRole('button', { name: '保存阅读记录' })).toBeDisabled();
  await page.getByRole('button', { name: '取消' }).click();

  await page.getByRole('link', { name: '更新进度' }).click();
  await page.getByLabel(/当前结束页码/).fill('70');
  const saveCorrection = page.getByRole('button', { name: '保存更正' });
  await expect(saveCorrection).toBeDisabled();
  await page.getByLabel(/更正原因/).fill('之前把页码记错了');
  await expect(saveCorrection).toBeEnabled();
  await saveCorrection.click();
  await expect(page.getByText('70 / 100 页')).toBeVisible();
  await expect(page.getByRole('tab', { name: '阅读历史 (4)' })).toBeVisible();
  await expect(page.locator('.session-item--correction')).toHaveCount(1);
  await expect(page.locator('.session-item--correction')).toContainText('不计入阅读页数');

  await page.locator('.bottom-nav').getByRole('link', { name: '家长视图' }).click();
  const cumulative = page.locator('.stat-card').filter({ hasText: '累计阅读页数' });
  await expect(cumulative).toContainText('75');

  await page.locator('.bottom-nav').getByRole('link', { name: '书架' }).click();
  await page.locator('.book-card').filter({ hasText: 'E2E 测试书' }).click();
  await page.getByRole('link', { name: '更新进度' }).click();
  await page.getByLabel(/当前结束页码/).fill('100');
  await page.getByRole('button', { name: '保存阅读记录' }).click();
  await expect(page.getByRole('dialog', { name: '已经读到最后一页了' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: '稍后再确认' }).click();
  await expect(page.getByText('100 / 100 页')).toBeVisible();
  await expect(page.getByText(/已读到最后一页/)).toBeVisible();
  await page.getByRole('button', { name: '确认已读完' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '确认已读完' }).click();
  await expect(page.locator('.badge').filter({ hasText: '已读完' })).toBeVisible();
});

test('阅读日历只展示正常阅读记录，打开应用不产生打卡', async ({ page }) => {
  await loadDemo(page);
  await page.getByRole('link', { name: '查看阅读日历' }).click();
  await expect(page.getByText('阅读日历', { exact: true }).first()).toBeVisible();

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayISO = localISO(yesterday);
  const todayISO = localISO(today);

  await page.getByRole('gridcell', { name: new RegExp(`${yesterdayISO}，阅读 100 页`) }).click();
  await expect(page.getByText('270 → 320 页')).toBeVisible();
  await expect(page.getByText('220 → 270 页')).toBeVisible();

  await page.getByRole('gridcell', { name: new RegExp(`${todayISO}，无阅读记录`) }).click();
  await expect(page.getByText('这一天没有有效阅读记录。')).toBeVisible();
});

test('读书笔记可新增、编辑和删除', async ({ page }) => {
  await loadDemo(page);
  await page.locator('.bottom-nav').getByRole('link', { name: '笔记' }).click();
  await expect(page.locator('.note-card')).toHaveCount(8);

  await page.getByRole('link', { name: '新增笔记' }).click();
  await page.getByLabel(/关联书籍/).selectOption({ label: '西游记' });
  await page.getByLabel(/标题/).fill('E2E 笔记');
  await page.getByLabel(/个人理解/).fill('这是 E2E 笔记内容');
  await page.getByLabel(/标签/).fill('测试，成长');
  await page.getByRole('button', { name: '添加笔记' }).click();

  await expect(page.locator('.note-card')).toHaveCount(9);
  let card = page.locator('.note-card').filter({ hasText: 'E2E 笔记' });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('这是 E2E 笔记内容');

  await card.getByRole('button', { name: '编辑笔记' }).click();
  await page.getByLabel(/个人理解/).fill('更新后的 E2E 内容');
  await page.getByRole('button', { name: '保存修改' }).click();
  card = page.locator('.note-card').filter({ hasText: 'E2E 笔记' });
  await expect(card).toContainText('更新后的 E2E 内容');

  await card.getByRole('button', { name: '删除笔记' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '删除笔记' }).click();
  await expect(page.locator('.note-card')).toHaveCount(8);
  await expect(page.getByText('E2E 笔记')).toHaveCount(0);
});

test('家长统计来自真实数据，JSON 备份可导出、清空后恢复并持久化', async ({ page }) => {
  await loadDemo(page);
  await page.locator('.bottom-nav').getByRole('link', { name: '家长视图' }).click();

  const stat = (label: string) => page.locator('.stat-card').filter({ hasText: label });
  await expect(stat('推荐书目')).toContainText('8');
  await expect(stat('已购')).toContainText('7');
  await expect(stat('未购')).toContainText('1');
  await expect(stat('已读完')).toContainText('1');
  await expect(stat('在读')).toContainText('3');
  await expect(stat('未开始')).toContainText('3');
  await expect(stat('累计阅读页数')).toContainText('710');
  await expect(stat('笔记数')).toContainText('8');

  await page.goto('/#/settings');
  await expect(page.locator('.page-title')).toHaveText('设置与数据');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /导出 JSON 备份/ }).click();
  const download = await downloadPromise;
  const backupPath = '/tmp/e2e-reading-backup.json';
  await download.saveAs(backupPath);

  await page.getByRole('button', { name: '清空全部数据' }).click();
  await page.getByRole('dialog').getByRole('button', { name: '确认清空' }).click();
  await expect(page.getByText('已清空全部数据')).toBeVisible();
  await page.goto('/#/');
  await expect(page.getByText('还没有书籍')).toBeVisible();

  await page.goto('/#/settings');
  await page.getByRole('button', { name: /导入 JSON 备份/ }).click();
  await page.locator('input[type=file]').setInputFiles(backupPath);
  await expect(page.getByText('数据概要', { exact: true })).toBeVisible();
  await expect(page.getByText('8 本')).toBeVisible();
  await page.getByRole('button', { name: '覆盖导入' }).click();
  await expect(page.getByText('备份导入成功')).toBeVisible();

  await page.goto('/#/');
  await expect(page.locator('.stat-card').filter({ hasText: '推荐书目' })).toContainText('8');
  await expect(page.getByText('西游记').first()).toBeVisible();
  await page.reload();
  await expect(page.getByText('西游记').first()).toBeVisible();
});

test('响应式矩阵：375/390/430/768/1024/1366 自动切换手机、平板和桌面布局', async ({ page }) => {
  await loadDemo(page);
  const viewports = [
    { width: 375, height: 812, mobileNav: true, bookColumns: 1, statColumns: 2 },
    { width: 390, height: 844, mobileNav: true, bookColumns: 1, statColumns: 2 },
    { width: 430, height: 932, mobileNav: true, bookColumns: 1, statColumns: 2 },
    { width: 768, height: 1024, mobileNav: true, bookColumns: 2, statColumns: 4 },
    { width: 1024, height: 768, mobileNav: false, bookColumns: 3, statColumns: 4 },
    { width: 1366, height: 900, mobileNav: false, bookColumns: 3, statColumns: 4 },
  ];
  const routes = ['/', '/shelf', '/calendar', '/notes', '/parent', '/settings'];

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    for (const route of routes) {
      await page.goto(route === '/' ? '/#/' : `/#${route}`);
      await expect(page.locator('.page-title').first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `${route} 在 ${viewport.width}px 下横向溢出`).toBeLessThanOrEqual(1);
    }

    await page.goto('/#/');
    const statColumns = await page
      .locator('.stat-grid')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(statColumns, `${viewport.width}px 统计卡片列数`).toBe(viewport.statColumns);

    if (viewport.mobileNav) {
      await expect(page.locator('.bottom-nav')).toBeVisible();
      await expect(page.locator('.app-sidebar')).toBeHidden();
      await expect(page.locator('.bottom-nav__item')).toHaveCount(4);
      const labels = (await page.locator('.bottom-nav__item').allTextContents())
        .map((label) => label.trim())
        .filter(Boolean);
      expect(labels).toEqual(['首页', '书架', '笔记', '家长视图']);
    } else {
      await expect(page.locator('.bottom-nav')).toBeHidden();
      await expect(page.locator('.app-sidebar')).toBeVisible();
    }

    await page.goto('/#/shelf');
    await expect(page.locator('.book-card')).toHaveCount(8);
    const bookColumns = await page
      .locator('.book-grid')
      .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(bookColumns, `${viewport.width}px 书架列数`).toBe(viewport.bookColumns);

    if (viewport.width < 768) {
      await expect(page.locator('.filter-toggle')).toBeVisible();
      await expect(page.locator('#shelf-filters')).toBeHidden();
      await page.locator('.filter-toggle').click();
      await expect(page.locator('.filter-toggle')).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('#shelf-filters')).toBeVisible();
      await expect(page.getByRole('button', { name: '电子版' })).toBeVisible();
      await expect(page.getByRole('button', { name: '暂时搁置' })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        `${viewport.width}px 展开筛选后横向溢出`,
      ).toBeLessThanOrEqual(1);
    } else {
      await expect(page.locator('.filter-toggle')).toBeHidden();
      await expect(page.locator('#shelf-filters')).toBeVisible();
    }

    if (viewport.mobileNav) {
      await page.locator('.bottom-nav').getByRole('link', { name: '笔记' }).click();
      await expect(page.locator('.page-title')).toHaveText('读书笔记');
      await expect(page.locator('.note-card').first()).toBeVisible();
    } else {
      await page.locator('.app-sidebar').getByRole('link', { name: '笔记' }).click();
      await expect(page.locator('.page-title')).toHaveText('读书笔记');
      await expect(page.locator('.note-card').first()).toBeVisible();
    }
  }
});

test('390px 手机与桌面布局均无横向溢出', async ({ page }) => {
  await loadDemo(page);
  const routes = ['/', '/shelf', '/notes', '/parent', '/calendar', '/plan', '/settings'];

  for (const route of routes) {
    await page.goto(route === '/' ? '/#/' : `/#${route}`);
    await expect(page.locator('.page-title').first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `${route} 在 390px 下横向溢出`).toBeLessThanOrEqual(1);
  }

  await expect(page.locator('.app-sidebar')).toBeHidden();
  await expect(page.locator('.bottom-nav')).toBeVisible();

  await page.goto('/#/notes');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.locator('.bottom-nav').getByRole('link', { name: '家长视图' }).click();
  await expect(page.locator('.page-title')).toHaveText('家长视图');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/');
  await expect(page.locator('.app-sidebar')).toBeVisible();
  await expect(page.locator('.bottom-nav')).toBeHidden();
  const desktopOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(desktopOverflow).toBeLessThanOrEqual(1);
});

test('统计卡片、状态标签和摘要数字均可钻取，并保持只读上下文', async ({ page }) => {
  await loadDemo(page);

  await page.locator('.hero-card__title a').click();
  await expect(page).toHaveURL(/#\/reading\?range=month/);
  await expect(page.getByRole('heading', { name: '本月阅读记录' })).toBeVisible();

  await page.locator('.bottom-nav').getByRole('link', { name: '家长视图' }).click();
  const purchased = page.locator('.stat-card').filter({ hasText: '已购' });
  await expect(purchased).toBeVisible();
  await purchased.click();
  await expect(page).toHaveURL(/#\/shelf\?.*readonly=1/);
  await expect(page.getByText(/家长只读/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: '添加书籍' })).toHaveCount(0);

  await page.locator('.bottom-nav').getByRole('link', { name: '家长视图' }).click();
  await page.getByRole('link', { name: /查看未购买书籍/ }).click();
  await expect(page).toHaveURL(/#\/shelf\?purchase=not_bought&readonly=1/);
  await expect(page.locator('.book-card')).toHaveCount(1);

  await page.locator('.book-card').first().click();
  await expect(page).toHaveURL(/#\/shelf\/[^?]+\?readonly=1/);
  await expect(
    page.getByText('家长视图只读模式：可查看书籍、阅读记录和笔记，不能修改进度或删除数据。'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: '更新进度' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '编辑' })).toHaveCount(0);

  await page.getByRole('link', { name: /查看阅读状态为/ }).first().click();
  await expect(page).toHaveURL(/#\/shelf\?reading=.*readonly=1/);

  await page.goto('/#/calendar');
  await page.getByRole('link', { name: /本月阅读/ }).first().click();
  await expect(page).toHaveURL(/#\/reading\?range=month/);
});
