import React from 'react';
import './StarRating.css';

const StarRating = ({ rating, onChange = null, maxStars = 5 }) => {
  const stars = [];
  
  for (let i = 1; i <= maxStars; i++) {
    const isFilled = i <= rating;
    stars.push(
      <span
        key={i}
        className={`star ${isFilled ? 'filled' : ''} ${onChange ? 'interactive' : ''}`}
        onClick={() => onChange && onChange(i)}
      >
        ★
      </span>
    );
  }

  return <div className="star-rating">{stars}</div>;
};

export default StarRating;