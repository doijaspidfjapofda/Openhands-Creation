import { NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../../state/useAppData';
import { HomeIcon, NoteIcon, ParentIcon, SettingsIcon, ShelfIcon } from '../ui/icons';

const NAV_ITEMS = [
  { to: '/', label: '首页', icon: HomeIcon, end: true },
  { to: '/shelf', label: '书架', icon: ShelfIcon, end: false },
  { to: '/notes', label: '笔记', icon: NoteIcon, end: false },
  { to: '/parent', label: '家长视图', icon: ParentIcon, end: false },
];

export function AppShell() {
  const { data } = useApp();

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="sidebar">
          <div className="sidebar__brand">
            <div className="sidebar__logo" aria-hidden="true">
              📚
            </div>
            <div>
              <div className="sidebar__name">课外阅读</div>
              <div className="sidebar__sub">
                {data.settings.studentName} · {data.settings.grade}
              </div>
            </div>
          </div>

          <nav className="sidebar__nav" aria-label="主导航">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    ['sidebar__link', isActive ? 'sidebar__link--active' : '']
                      .filter(Boolean)
                      .join(' ')
                  }
                >
                  <Icon />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="sidebar__nav">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                ['sidebar__link', isActive ? 'sidebar__link--active' : ''].filter(Boolean).join(' ')
              }
            >
              <SettingsIcon />
              <span>设置与数据</span>
            </NavLink>
          </div>

          <div className="sidebar__footer">
            本地原型 · 数据仅存当前浏览器
            <br />
            跨设备同步将在第二阶段实现
          </div>
        </div>
      </aside>

      <main className="app-main">
        <div className="app-content">
          <Outlet />
        </div>
      </main>

      <nav className="bottom-nav" aria-label="主导航">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                ['bottom-nav__item', isActive ? 'bottom-nav__item--active' : '']
                  .filter(Boolean)
                  .join(' ')
              }
            >
              <span className="bottom-nav__icon">
                <Icon size={20} />
              </span>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
