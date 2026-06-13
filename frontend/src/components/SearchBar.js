import React, { useState } from "react";
import "../styles/SearchBar.css";

/**
 * Refined Search Bar Component
 * Premium, minimalist aesthetic with:
 * - Centered rounded-rectangle design
 * - Three equal sections (treatments, location, time)
 * - Clean SVG icons
 * - Lavender-to-pink gradient background
 * - Black "Search" button
 * - Statistics counter below
 */
function SearchBar() {
  const [searchData, setSearchData] = useState({
    treatment: "All treatments",
    location: "Current location",
    time: "Any time",
  });

  const handleSearch = () => {
    console.log("Search initiated:", searchData);
    // Add search logic here
  };

  return (
    <div className="search-container">
      {/* Lavender-to-Pink Gradient Background */}
      <div className="search-background"></div>

      {/* Main Search Bar */}
      <div className="search-bar-wrapper">
        <div className="search-bar">
          {/* Left Section: Treatments */}
          <div className="search-section left-section">
            <svg
              className="search-icon"
              viewBox="0 0 24 24"
              width="20"
              height="20"
            >
              <circle
                cx="9"
                cy="9"
                r="5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M 14 14 L 20 20"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span className="search-text">{searchData.treatment}</span>
          </div>

          {/* Vertical Separator */}
          <div className="search-separator"></div>

          {/* Middle Section: Location */}
          <div className="search-section middle-section">
            <svg
              className="search-icon"
              viewBox="0 0 24 24"
              width="20"
              height="20"
            >
              <path
                d="M 12 2 C 8 2 5 5 5 9 C 5 14 12 22 12 22 S 19 14 19 9 C 19 5 16 2 12 2 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle
                cx="12"
                cy="9"
                r="2"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            <span className="search-text">{searchData.location}</span>
          </div>

          {/* Vertical Separator */}
          <div className="search-separator"></div>

          {/* Right Section: Time */}
          <div className="search-section right-section">
            <svg
              className="search-icon"
              viewBox="0 0 24 24"
              width="20"
              height="20"
            >
              <rect
                x="4"
                y="2"
                width="16"
                height="20"
                rx="2"
                ry="2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <line
                x1="16"
                y1="2"
                x2="16"
                y2="8"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <line
                x1="8"
                y1="2"
                x2="8"
                y2="8"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <line
                x1="4"
                y1="8"
                x2="20"
                y2="8"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
            <span className="search-text">{searchData.time}</span>
          </div>
        </div>

        {/* Search Button */}
        <button className="search-button" onClick={handleSearch}>
          Search
        </button>
      </div>

      {/* Statistics Text */}
      <div className="search-stats">
        <span className="stats-text">
          <span className="stats-number">472,296</span> appointments booked
          today
        </span>
      </div>
    </div>
  );
}

export default SearchBar;