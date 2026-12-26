import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from '../components/Pagination';

describe('Pagination', () => {
  it('переключает страницы и блокирует кнопку на границе списка', async () => {
    const onChange = vi.fn();
    render(<Pagination total={25} limit={10} offset={0} onChange={onChange} />);
    expect(screen.getByText('Страница 1 из 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '← Назад' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Вперёд →' }));
    expect(onChange).toHaveBeenCalledWith(10);
  });

  it('не отображается, если все записи помещаются на одной странице', () => {
    const { container } = render(<Pagination total={10} limit={10} offset={0} onChange={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
