import React from 'react';
import type { Modes } from './soupGen';

interface ToggleButtonsProps {
  modes: Modes;
  onChange: (modes: Modes) => void;
}

const SWITCHES: { key: keyof Modes; label: string; hint: string }[] = [
  { key: 'seafoodMode', label: 'Seafood', hint: 'Swap the meat for something from the sea' },
  { key: 'veggieMode', label: 'Veggie', hint: 'Tofu, tempeh, or seitan instead of meat' },
  { key: 'bizarroMode', label: 'Bizarro', hint: 'Up to three of everything. Everything is opposite.' },
];

// Seafood and veggie can't both be on: turning one on turns the other off.
export const nextModes = (modes: Modes, key: keyof Modes): Modes => {
  const next = { ...modes, [key]: !modes[key] };
  if (key === 'seafoodMode' && next.seafoodMode) next.veggieMode = false;
  if (key === 'veggieMode' && next.veggieMode) next.seafoodMode = false;
  return next;
};

const ToggleButtons: React.FC<ToggleButtonsProps> = ({ modes, onChange }) => (
  <fieldset className="sf-switches">
    <legend className="sf-visually-hidden">Soup modes</legend>
    {SWITCHES.map(({ key, label, hint }) => (
      <button
        key={key}
        type="button"
        role="switch"
        aria-checked={modes[key]}
        title={hint}
        className="sf-switch"
        onClick={() => onChange(nextModes(modes, key))}
      >
        <span className="sf-switch-track" aria-hidden="true">
          <span className="sf-switch-thumb" />
        </span>
        <span className="sf-switch-label">{label}</span>
      </button>
    ))}
  </fieldset>
);

export default ToggleButtons;
