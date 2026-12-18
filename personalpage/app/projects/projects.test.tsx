import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Projects from './projects';

const card = (title: string) => screen.getByRole('heading', { level: 3, name: title }).closest('div.rounded-2xl') as HTMLElement;

describe('<Projects />', () => {
  it('shows every featured project', () => {
    render(<Projects />);
    expect(screen.getByRole('heading', { level: 2, name: 'Featured Projects' })).toBeInTheDocument();
    for (const title of ['Abstractify', 'Tessellator']) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    }
  });

  it('keeps the Soupfeld card hidden for now', () => {
    render(<Projects />);
    expect(screen.queryByRole('heading', { level: 3, name: 'Soupfeld' })).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/projects/soupfeld"]')).toBeNull();
  });

  it.each([
    ['Abstractify', '/projects/randomwalk', 'randomwalk'],
    ['Tessellator', '/projects/tessellations', 'tessellations'],
  ])('links %s to its live page and its source', (title, live, folder) => {
    render(<Projects />);
    const c = within(card(title));

    expect(c.getByRole('link', { name: 'Live' })).toHaveAttribute('href', live);
    const source = c.getByRole('link', { name: 'GitHub' });
    expect(source).toHaveAttribute(
      'href',
      `https://github.com/Joseph-McGarry/personalpage/tree/main/personalpage/app/projects/${folder}`,
    );
    expect(source).toHaveAttribute('target', '_blank');
    expect(source).toHaveAttribute('rel', expect.stringContaining('noreferrer'));
  });

  it('gives each card a described preview image', () => {
    render(<Projects />);
    for (const title of ['Abstractify', 'Tessellator']) {
      expect(screen.getAllByAltText(`${title} preview`).length).toBeGreaterThan(0);
    }
  });
});
