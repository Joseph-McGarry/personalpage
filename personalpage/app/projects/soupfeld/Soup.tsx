import React from 'react';

interface SoupProps {
  generatedSoup: string;
  onGenerateRecipe: () => void;
  isLoading?: boolean;
}

const LEAD = 'You should make';

// "You should make \n\nKramer's ... on top!" -> lead line + the soup's name
export const splitSoup = (soup: string): { lead: string; name: string } =>
  soup.startsWith(LEAD) ? { lead: LEAD, name: soup.slice(LEAD.length).trim() } : { lead: '', name: soup.trim() };

const Soup: React.FC<SoupProps> = ({ generatedSoup, onGenerateRecipe, isLoading = false }) => {
  const { lead, name } = splitSoup(generatedSoup);
  return (
    <section className="sf-card sf-soup" aria-label="Your soup">
      {lead && <p className="sf-soup-lead">{lead}</p>}
      <h2 className="sf-soup-name">{name}</h2>
      <button
        type="button"
        className="sf-btn sf-btn-secondary"
        onClick={onGenerateRecipe}
        disabled={isLoading}
        aria-busy={isLoading}
      >
        {isLoading ? 'Cooking...' : 'Get the recipe'}
      </button>
    </section>
  );
};

export default Soup;
