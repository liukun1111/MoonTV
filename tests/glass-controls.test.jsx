/* eslint-env jest */
import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';

import DoubanCustomSelector from '@/components/DoubanCustomSelector';
import DoubanSelector from '@/components/DoubanSelector';
import MobileBottomNav from '@/components/MobileBottomNav';
import { SearchField } from '@/components/SearchField';
import Sidebar from '@/components/Sidebar';

jest.mock('next/navigation', () => ({ usePathname: () => '/' }));

test('首页搜索保留快捷键焦点和表单字段', () => {
  const input = createRef();
  const submit = jest.fn();
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget).get('q'));
      }}
    >
      <SearchField shortcut ref={input} />
    </form>
  );
  input.current.focus();
  expect(screen.getByRole('searchbox')).toHaveFocus();
  fireEvent.change(input.current, { target: { value: '海 & 风' } });
  fireEvent.click(screen.getByRole('button', { name: '搜索' }));
  expect(submit).toHaveBeenCalledWith('海 & 风');
});

test('搜索页清空受控输入后焦点留在搜索框，空白搜索不可提交', () => {
  function ControlledField() {
    const [value, setValue] = useState('星际穿越');
    return (
      <SearchField
        disableEmpty
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    );
  }
  render(<ControlledField />);
  fireEvent.click(screen.getByRole('button', { name: '清空搜索' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByRole('searchbox')).toHaveFocus();
  expect(screen.getByRole('button', { name: '搜索' })).toBeDisabled();
});

test('电影分类和地区独立切换，剧集和综艺沿用原查询值', () => {
  const onPrimaryChange = jest.fn();
  const onSecondaryChange = jest.fn();
  const props = { onPrimaryChange, onSecondaryChange };
  const { rerender } = render(<DoubanSelector {...props} type='movie' />);
  expect(
    screen.getByRole('button', { name: '热门电影', pressed: true })
  ).toBeVisible();
  fireEvent.click(screen.getByText('最新电影'));
  fireEvent.click(screen.getByText('华语'));
  expect(onPrimaryChange).toHaveBeenCalledWith('最新');
  expect(onSecondaryChange).toHaveBeenCalledWith('华语');
  rerender(<DoubanSelector {...props} type='tv' />);
  fireEvent.click(screen.getByText('纪录片'));
  expect(onSecondaryChange).toHaveBeenCalledWith('tv_documentary');
  rerender(<DoubanSelector {...props} type='show' />);
  fireEvent.click(screen.getByText('国内'));
  expect(onSecondaryChange).toHaveBeenCalledWith('show_domestic');
});

test('自定义片单显示名称，选中后使用原查询词', () => {
  const onSecondaryChange = jest.fn();
  render(
    <DoubanCustomSelector
      customCategories={[
        { type: 'tv', name: '精选剧集', query: 'tv_custom' },
        { type: 'movie', name: '推荐电影', query: 'film_custom' },
      ]}
      primarySelection='tv'
      onPrimaryChange={jest.fn()}
      onSecondaryChange={onSecondaryChange}
    />
  );
  expect(screen.queryByText('推荐电影')).toBeNull();
  fireEvent.click(screen.getByText('精选剧集'));
  expect(onSecondaryChange).toHaveBeenCalledWith('tv_custom');
});

test('桌面和移动端保持相同的导航及选中项，收起侧栏后仍可访问', () => {
  window.RUNTIME_CONFIG = { CUSTOM_CATEGORIES: [{}] };
  try {
    render(
      <>
        <Sidebar activePath='/douban?type=show' />
        <MobileBottomNav activePath='/douban?type=show' />
      </>
    );
    fireEvent.click(screen.getByLabelText('收起侧边栏'));
    expect(localStorage.getItem('sidebarCollapsed')).toBe('true');
    expect(
      screen.getAllByRole('link', { name: '综艺', current: 'page' })
    ).toHaveLength(2);
    const links = screen.getAllByRole('link', { name: '自定义' });
    expect(links).toHaveLength(2);
    for (const link of links)
      expect(link).toHaveAttribute('href', '/douban?type=custom');
  } finally {
    delete window.RUNTIME_CONFIG;
    localStorage.removeItem('sidebarCollapsed');
    delete window.__sidebarCollapsed;
    delete document.documentElement.dataset.sidebarCollapsed;
  }
});
