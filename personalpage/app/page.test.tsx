import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import Home, { metadata } from './page';

// next/script only injects on the client router; render it as a plain script tag so we can inspect it.
vi.mock('next/script', () => ({
  default: ({ dangerouslySetInnerHTML, ...props }: { id: string; type: string; dangerouslySetInnerHTML: { __html: string } }) => (
    <script data-testid={props.id} type={props.type} dangerouslySetInnerHTML={dangerouslySetInnerHTML} />
  ),
}));
// About is client-only and covered by its own test.
vi.mock('./clients/AboutClient', () => ({ default: () => <p>About text</p> }));

describe('Home page', () => {
  it('renders the hero, sections, projects, and footer', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('GraphQL API Engineer');
    expect(screen.getByAltText('Joseph McGarry, Software Engineer')).toBeInTheDocument();
    for (const id of ['about', 'skills', 'projects']) {
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(screen.getByText('About text')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Tessellator' })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()} Joseph McGarry`))).toBeInTheDocument();
  });

  it('opens every external call-to-action in a new tab without leaking the referrer', () => {
    render(<Home />);
    const hero = screen.getByRole('heading', { level: 1 }).closest('section')!;
    const links = within(hero).getAllByRole('link');

    expect(links.map((l) => l.textContent)).toEqual(['GitHub', 'LinkedIn', 'BuQL', 'Medium', 'npm', 'YouTube']);
    for (const link of links) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\//);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noreferrer');
    }
  });

  it('does not request assets that do not exist', () => {
    const { container } = render(<Home />);
    expect(container.innerHTML).not.toContain('noise.png');
  });

  it('embeds valid Person structured data', () => {
    render(<Home />);
    const data = JSON.parse(screen.getByTestId('structured-data').innerHTML);
    expect(data).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Joseph McGarry',
      url: 'https://josephmcgarry.dev/',
    });
    expect(data.sameAs).toContain('https://github.com/Joseph-McGarry');
  });

  it('exports SEO metadata with a canonical URL', () => {
    expect(metadata.title).toContain('Joseph McGarry');
    expect(metadata.alternates.canonical).toBe('https://josephmcgarry.dev/');
    expect(metadata.openGraph.images[0].url).toBe('/joe.jpeg');
  });
});
