import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaJava, FaAws } from 'react-icons/fa';
import { TbBrandReactNative } from 'react-icons/tb';
import {
  SiPython,
  SiJavascript,
  SiC,
  SiReact,
  SiThreedotjs,
  SiNodedotjs,
  SiExpress,
  SiFastapi,
  SiMongodb,
  SiPostgresql,
  SiDocker,
  SiGit,
  SiVercel,
} from 'react-icons/si';

const TECH_ITEMS = [
  {
    name: 'Java',
    role: 'DSA & OOP',
    category: 'Languages',
    color: '#f89820',
    icon: FaJava,
  },
  {
    name: 'Python',
    role: 'AI & Automation',
    category: 'Languages',
    color: '#3776ab',
    icon: SiPython,
  },
  {
    name: 'JavaScript',
    role: 'Full-Stack Core',
    category: 'Languages',
    color: '#f7df1e',
    icon: SiJavascript,
  },
  {
    name: 'C',
    role: 'Systems & IoT',
    category: 'Languages',
    color: '#659ad2',
    icon: SiC,
  },
  {
    name: 'React',
    role: 'Web Interfaces',
    category: 'Frontend',
    color: '#61dafb',
    icon: SiReact,
  },
  {
    name: 'React Native',
    role: 'Mobile Apps',
    category: 'Frontend',
    color: '#38bdf8',
    icon: TbBrandReactNative,
  },
  {
    name: 'Three.js',
    role: '3D WebGL',
    category: 'Frontend',
    color: '#e2e8f0',
    icon: SiThreedotjs,
  },
  {
    name: 'Node.js',
    role: 'Runtime Engine',
    category: 'Backend & DB',
    color: '#5fa04e',
    icon: SiNodedotjs,
  },
  {
    name: 'Express.js',
    role: 'REST APIs',
    category: 'Backend & DB',
    color: '#cbd5e1',
    icon: SiExpress,
  },
  {
    name: 'FastAPI',
    role: 'Python APIs',
    category: 'Backend & DB',
    color: '#009688',
    icon: SiFastapi,
  },
  {
    name: 'MongoDB',
    role: 'NoSQL Database',
    category: 'Backend & DB',
    color: '#47a248',
    icon: SiMongodb,
  },
  {
    name: 'PostgreSQL',
    role: 'Relational DB',
    category: 'Backend & DB',
    color: '#4169e1',
    icon: SiPostgresql,
  },
  {
    name: 'Docker',
    role: 'Containers',
    category: 'Cloud & Tools',
    color: '#2496ed',
    icon: SiDocker,
  },
  {
    name: 'AWS',
    role: 'Cloud Infra',
    category: 'Cloud & Tools',
    color: '#ff9900',
    icon: FaAws,
  },
  {
    name: 'Git',
    role: 'Version Control',
    category: 'Cloud & Tools',
    color: '#f05032',
    icon: SiGit,
  },
  {
    name: 'Vercel',
    role: 'Edge Deploy',
    category: 'Cloud & Tools',
    color: '#f8fafc',
    icon: SiVercel,
  },
];

const CATEGORIES = ['All', 'Languages', 'Frontend', 'Backend & DB', 'Cloud & Tools'];

const TechStack = () => {
  const [activeCategory, setActiveCategory] = useState('All');

  const visibleItems =
    activeCategory === 'All'
      ? TECH_ITEMS
      : TECH_ITEMS.filter((item) => item.category === activeCategory);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div className="techstack-showcase">
      <div className="techstack-toolbar animate-on-scroll">
        <p className="techstack-tagline">
          Core technologies I ship full-stack, mobile, and AI-powered products with.
        </p>

        <div className="techstack-filters" role="tablist" aria-label="Tech stack categories">
          {CATEGORIES.map((category) => {
            const count =
              category === 'All'
                ? TECH_ITEMS.length
                : TECH_ITEMS.filter((i) => i.category === category).length;
            const isActive = activeCategory === category;

            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`tech-filter-pill ${isActive ? 'active' : ''}`}
                onClick={() => setActiveCategory(category)}
              >
                {isActive && (
                  <motion.span
                    layoutId="techFilterGlow"
                    className="tech-filter-bg"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <span className="tech-filter-label">{category}</span>
                <span className="tech-filter-count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <motion.div layout className="techstack-bento-grid">
        <AnimatePresence mode="popLayout">
          {visibleItems.map((tech) => {
            const IconComponent = tech.icon;
            return (
              <motion.div
                key={tech.name}
                layout
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -8 }}
                transition={{ duration: 0.25 }}
                className="tech-tile"
                style={{ '--tech-color': tech.color }}
                onMouseMove={handleMouseMove}
              >
                <div className="tech-tile-spotlight" />
                <div className="tech-tile-icon">
                  <IconComponent />
                </div>
                <div className="tech-tile-info">
                  <h4>{tech.name}</h4>
                  <span>{tech.role}</span>
                </div>
                <span className="tech-tile-dot" title={tech.category} />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default TechStack;
