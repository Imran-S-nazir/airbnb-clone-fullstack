import { useSearchParams } from 'react-router-dom';
import ListingGrid from '../components/ListingGrid';
import SearchBar from '../components/SearchBar';
import StatusMessage from '../components/StatusMessage';
import useListings from '../hooks/useListings';

const FILTER_KEYS = ['city', 'minPrice', 'maxPrice', 'guests'];

function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) ?? '']));
  const hasFilters = FILTER_KEYS.some((key) => filters[key] !== '');
  const { listings, loading, error } = useListings(filters);

  const handleSearch = (newFilters) => {
    const params = new URLSearchParams();
    FILTER_KEYS.forEach((key) => {
      const value = String(newFilters[key]).trim();
      if (value) params.set(key, value);
    });
    setSearchParams(params);
  };

  let content;
  if (loading) {
    content = <StatusMessage>Loading listings…</StatusMessage>;
  } else if (error) {
    content = <StatusMessage type="error">{error}</StatusMessage>;
  } else if (listings.length === 0) {
    content = (
      <StatusMessage>
        {hasFilters ? 'No stays match your search. Try different filters.' : 'No listings yet.'}
      </StatusMessage>
    );
  } else {
    content = (
      <>
        <p className="results-count">
          {listings.length} {listings.length === 1 ? 'stay' : 'stays'}
        </p>
        <ListingGrid listings={listings} />
      </>
    );
  }

  return (
    <section>
      <h1 className="page-title">Explore stays</h1>
      <SearchBar key={searchParams.toString()} initialFilters={filters} onSearch={handleSearch} />
      {content}
    </section>
  );
}

export default HomePage;