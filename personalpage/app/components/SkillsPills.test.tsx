import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import SkillsPills from './SkillsPills';

describe('<SkillsPills />', () => {
  it('shows each skill group with its skills', () => {
    render(<SkillsPills />);
    for (const label of ['Languages', 'APIs & GraphQL', 'Cloud & Infrastructure', 'AI & ML', 'Testing']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText('TypeScript')).toBeInTheDocument();
    expect(screen.getByText('Terraform')).toBeInTheDocument();
    expect(screen.getByText('OpenAI API')).toBeInTheDocument();
  });

  it('puts a divider between groups but not after the last', () => {
    const { container } = render(<SkillsPills />);
    const groups = container.firstElementChild!.children;
    expect(container.querySelectorAll('hr')).toHaveLength(groups.length - 1);
    expect(groups[groups.length - 1].querySelector('hr')).toBeNull();
  });

  it('lists every skill once per group', () => {
    const { container } = render(<SkillsPills />);
    for (const group of Array.from(container.firstElementChild!.children)) {
      const names = Array.from(group.querySelectorAll('span')).map((s) => s.textContent);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});
