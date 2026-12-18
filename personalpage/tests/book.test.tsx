import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Book from '../pages/book';

vi.mock('next/head', () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock('../app/globals.css', () => ({}));

const sign = (name: string, message: string) => {
  fireEvent.change(screen.getByLabelText('name'), { target: { value: name } });
  fireEvent.change(screen.getByLabelText('message'), { target: { value: message } });
  fireEvent.click(screen.getByRole('button', { name: 'sign' }));
};

describe('Guestbook', () => {
  it('starts empty with a coming-soon heading', () => {
    render(<Book />);
    expect(screen.getByRole('heading', { name: 'guestbook coming soon' })).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('records entries in order and clears the form', () => {
    render(<Book />);

    sign('Elaine', 'Get out!');
    sign('George', 'Serenity now');

    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Elaine: Get out!',
      'George: Serenity now',
    ]);
    expect(screen.getByLabelText('name')).toHaveValue('');
    expect(screen.getByLabelText('message')).toHaveValue('');
  });

  it('renders entries as text, never as HTML', () => {
    render(<Book />);
    sign('<img src=x onerror=alert(1)>', '<b>bold</b>');
    expect(document.querySelector('li img, li b')).toBeNull();
    expect(screen.getByRole('listitem')).toHaveTextContent('<img src=x onerror=alert(1)>: <b>bold</b>');
  });

  it('enforces input limits', () => {
    render(<Book />);
    expect(screen.getByLabelText('name')).toHaveAttribute('maxLength', '30');
    expect(screen.getByLabelText('message')).toHaveAttribute('maxLength', '255');
    expect(screen.getByLabelText('name')).toBeRequired();
    expect(screen.getByLabelText('message')).toBeRequired();
  });

  it('grows the message box to fit its content', () => {
    vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockReturnValue(120);
    render(<Book />);
    fireEvent.change(screen.getByLabelText('message'), { target: { value: 'a\nb\nc' } });
    expect(screen.getByLabelText('message').style.height).toBe('120px');
    vi.restoreAllMocks();
  });
});
