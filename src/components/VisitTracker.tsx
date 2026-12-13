import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { recordSiteVisit } from '../lib/blog';

export default function VisitTracker() {
  const location = useLocation();

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    recordSiteVisit(location.pathname).catch(() => {
      /* analytics must never break the visit */
    });
  }, [location.pathname]);

  return null;
}
