import React from 'react';
import './Header.css';

function Header() {
  return (
    <header className="header">
      <h1>Application Header</h1>
      <nav>
        <a href="/">Home</a>
        <a href="/about">About</a>
      </nav>
    </header>
  );
}

export default Header;
