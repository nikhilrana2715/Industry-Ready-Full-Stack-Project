import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import './SearchBar.css';

const SearchBar = ({ placeholder = 'Search products...' }) => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/products?search=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <form className="search-bar-form" onSubmit={handleSearch}>
      <div className="search-input-wrapper">
        <button type="submit" className="search-icon-btn" aria-label="Search">
          <Search size={16} />
        </button>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="search-input-field"
        />
      </div>
    </form>
  );
};

export default SearchBar;