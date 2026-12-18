import React, { useState, useEffect, useRef } from 'react';
import { createSoup, type Modes } from './soupGen';
import Soup, { splitSoup } from './Soup';
import { fetchRecipe } from './recipeClient';

interface GenerateProps {
  modes: Modes;
}

export const recipeFileName = (soup: string): string => {
  const slug = splitSoup(soup)
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return `soupfeld-${slug || 'recipe'}.txt`;
};

const Generate: React.FC<GenerateProps> = ({ modes }) => {
  const [soup, setSoup] = useState('');
  const [recipe, setRecipe] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [copied, setCopied] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const inFlight = useRef<AbortController | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    audio.current = new Audio('/intro-1.mp3');
    return () => {
      inFlight.current?.abort();
      audio.current?.pause();
      clearTimeout(copiedTimer.current);
    };
  }, []);

  // The theme plays while the recipe cooks.
  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    if (isLoading && soundOn) {
      // play() rejects when the browser blocks autoplay; the recipe still loads
      player.play()?.catch(() => {});
    } else {
      player.pause();
      player.currentTime = 0;
    }
  }, [isLoading, soundOn]);

  const handleCreateSoup = () => {
    // A recipe still cooking for the previous soup must not land under the new one.
    inFlight.current?.abort();
    inFlight.current = null;
    setIsLoading(false);
    setSoup(createSoup(modes));
    setRecipe('');
    setError('');
    setCopied(false);
  };

  const handleGenerateRecipe = async () => {
    if (!soup || isLoading) return;
    const controller = new AbortController();
    inFlight.current = controller;
    setIsLoading(true);
    setError('');
    setRecipe('');

    const result = await fetchRecipe(soup, controller.signal);
    if (controller.signal.aborted) return;

    inFlight.current = null;
    setIsLoading(false);
    if (result.ok) setRecipe(result.recipe);
    else setError(result.error);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(recipe);
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy the recipe. Select the text and copy it instead.");
    }
  };

  const handleDownload = () => {
    const url = URL.createObjectURL(
      new Blob([`${splitSoup(soup).name}\n\n${recipe}\n`], { type: 'text/plain;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = recipeFileName(soup);
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoking synchronously can cancel the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <div className="sf-generate">
      <div className="sf-actions">
        <button type="button" className="sf-btn sf-btn-primary" onClick={handleCreateSoup}>
          {soup ? 'Another soup' : 'Make me a soup'}
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={soundOn}
          className="sf-sound"
          onClick={() => setSoundOn((on) => !on)}
        >
          {soundOn ? 'Theme music: on' : 'Theme music: off'}
        </button>
      </div>

      {soup && <Soup generatedSoup={soup} onGenerateRecipe={handleGenerateRecipe} isLoading={isLoading} />}

      <div aria-live="polite" className="sf-status">
        {isLoading && (
          <p className="sf-cooking">
            <span className="sf-steam" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Cooking up your recipe...
          </p>
        )}
        {error && (
          <p role="alert" className="sf-error">
            {error}
          </p>
        )}
      </div>

      {recipe && (
        <section className="sf-card sf-recipe" aria-labelledby="sf-recipe-heading">
          <h2 id="sf-recipe-heading">Recipe</h2>
          <pre>{recipe}</pre>
          <div className="sf-recipe-actions">
            <button type="button" className="sf-btn sf-btn-secondary" onClick={handleCopy}>
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button type="button" className="sf-btn sf-btn-secondary" onClick={handleDownload}>
              Download
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default Generate;
