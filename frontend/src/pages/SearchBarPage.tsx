import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import SearchBar from "../components/SearchSection";
import ServiceCard from "../components/ServiceCard";
import { useAppContext } from "../context/AppContext";
import { Service } from "../types/service";
import TelFreshBrand from "../components/TelFreshBrand";
import "../styles/SearchBarPage.css";

/**
 * Search Bar Showcase Page
 * Displays the premium, refined search interface with search results
 * Clean, minimalist design with lavender-to-pink gradient
 */
function SearchBarPage() {
  const navigate = useNavigate();
  const { searchQuery, searchResults, searchLoading, t, performSearch } = useAppContext();
  const [currentPage, setCurrentPage] = useState(1);
  const servicesPerPage = 12;

  useEffect(() => {
    // If there's a search query, perform search
    if (searchQuery && searchQuery.trim()) {
      performSearch(searchQuery);
    }
  }, [searchQuery, performSearch]);

  const handleBooking = (serviceId: string) => {
    // Navigate to booking page or show booking modal
    navigate(`/booking/${serviceId}`);
  };

  const paginatedServices = searchResults.slice(
    (currentPage - 1) * servicesPerPage,
    currentPage * servicesPerPage
  );

  const totalPages = Math.ceil(searchResults.length / servicesPerPage);

  return (
    <div className="searchbar-page">
      {/* Navigation Bar */}
      <nav className="navbar-showcase">
        <div className="logo-container-showcase">
          <TelFreshBrand
            variant="light"
            iconSize={44}
            wordmarkSize="md"
            showTagline={false}
          />
        </div>
        <div className="nav-spacer"></div>
      </nav>

      {/* Main Search Bar Section */}
      <SearchBar />

      {/* Search Results Section */}
      {searchQuery && (
        <section className="search-results-section">
          <div className="search-results-header">
            <h2>
              {searchLoading
                ? t('search.searching')
                : searchResults.length > 0
                ? `${t('search.resultsFor')} "${searchQuery}" (${searchResults.length})`
                : `${t('search.noResultsFor')} "${searchQuery}"`}
            </h2>
          </div>

          {searchLoading && (
            <div className="loading-spinner">
              <div className="spinner"></div>
              <p>{t('search.searching')}</p>
            </div>
          )}

          {!searchLoading && searchResults.length > 0 && (
            <>
              <div className="services-grid">
                {paginatedServices.map((service: Service) => (
                  <ServiceCard
                    service={service}
                    onBookNow={() => handleBooking(service.id)}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="pagination-btn"
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    {t('common.previous')}
                  </button>
                  <span className="pagination-info">
                    {t('common.page')} {currentPage} {t('common.of')} {totalPages}
                  </span>
                  <button
                    className="pagination-btn"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    {t('common.next')}
                  </button>
                </div>
              )}
            </>
          )}

          {!searchLoading && searchResults.length === 0 && searchQuery && (
            <div className="no-results">
              <div className="no-results-icon">Q</div>
              <h3>{t('searchPage.noResults')}</h3>
              <p>{t('searchPage.tryDifferentSearch')}</p>
            </div>
          )}
        </section>
      )}

      {/* Featured Services Section - Show when no search */}
      {!searchQuery && (
        <section className="featured-section">
          <h2>{t('searchPage.featuredServices')}</h2>
          <div className="featured-grid">
            {[
              {
                title: t('services.hairStyling'),
                icon: "H",
                count: "2,450+",
              },
              {
                title: t('services.spaWellness'),
                icon: "S",
                count: "3,120+",
              },
              {
                title: t('services.massageTherapy'),
                icon: "Y",
                count: "1,890+",
              },
              {
                title: t('services.beautyTreatment'),
                icon: "B",
                count: "4,560+",
              },
            ].map((service, index) => (
              <div key={index} className="featured-card">
                <div className="featured-icon">{service.icon}</div>
                <h3>{service.title}</h3>
                <p>{service.count} {t('searchPage.services')}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default SearchBarPage;
