import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import AnnouncementBar from '../components/AnnouncementBar';
import Navbar from '../components/Navbar';
import ResultBoardSection from '../components/ResultBoardSection';
import Footer from '../components/Footer';
import ScrollToTop from '../components/ScrollToTop';

export default function ResultsPage() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    document.title = 'Published Results | Nalanda Concept School';
    let cancelled = false;

    apiRequest('/api/published-results')
      .then((data) => {
        if (!cancelled) {
          setResults(data.results || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main style={{ minHeight: '60vh', paddingTop: '1rem' }}>
        <ResultBoardSection results={results} loading={loading} error={error} />
      </main>
      <Footer />
      <ScrollToTop />
    </>
  );
}
