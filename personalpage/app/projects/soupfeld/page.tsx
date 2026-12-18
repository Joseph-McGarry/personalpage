'use client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import './styles/soup.css';
import Generate from './Generate';
import ToggleButtons from './ToggleButtons';
import { DEFAULT_MODES, type Modes } from './soupGen';

const SoupfeldPage: React.FC = () => {
  const [modes, setModes] = useState<Modes>(DEFAULT_MODES);

  // The page owns the body background while it is mounted, and gives it back on the way out.
  useEffect(() => {
    document.body.classList.add('soupfeld-body');
    return () => document.body.classList.remove('soupfeld-body', 'bizarroMode-checkered');
  }, []);

  useEffect(() => {
    document.body.classList.toggle('bizarroMode-checkered', modes.bizarroMode);
  }, [modes.bizarroMode]);

  return (
    <main className="soupfeld">
      <nav className="sf-nav">
        <Link href="/#projects">&larr; Back to projects</Link>
      </nav>

      <header className="sf-header">
        <h1>Vandelay Industries Presents</h1>
        <Image
          src="/soup2.png"
          alt="Soupfeld logo"
          width={500}
          height={300}
          priority
          className="sf-logo w-72 md:w-[28rem] lg:w-[32rem] h-auto"
        />
        <p className="sf-tagline">A random soup, a Seinfeld character, and a recipe to go with it.</p>
      </header>

      <ToggleButtons modes={modes} onChange={setModes} />
      <Generate modes={modes} />
    </main>
  );
};

export default SoupfeldPage;
