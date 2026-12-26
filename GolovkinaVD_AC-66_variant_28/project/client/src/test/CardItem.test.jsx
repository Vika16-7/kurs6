import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CardItem } from '../components/CardItem';

describe('CardItem', () => {
  it('отображает слово, перевод и действия', () => {
    const card = { id: 7, word: 'apple', translation: 'яблоко', status: 'new' };
    render(<MemoryRouter><CardItem card={card} onDelete={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'apple' })).toBeInTheDocument();
    expect(screen.getByText('яблоко')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Подробнее' })).toHaveAttribute('href', '/cards/7');
  });
});
