import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import NavBar from './NavBar';

describe('<NavBar />', () => {
  it('links home and to each section', () => {
    render(<NavBar />);
    expect(screen.getByRole('link', { name: 'Joseph McGarry' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Projects' })).toHaveAttribute('href', '#projects');
    expect(screen.getByRole('link', { name: 'Skills' })).toHaveAttribute('href', '#skills');
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '#about');
  });

  it('offers the resume as a download', () => {
    render(<NavBar />);
    const resume = screen.getByRole('link', { name: 'Resume' });
    expect(resume).toHaveAttribute('href', '/joseph-mcgarry-resume.pdf');
    expect(resume).toHaveAttribute('download');
  });
});
