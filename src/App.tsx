import { MotionConfig } from 'motion/react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminConsole } from './components/admin/AdminConsole';
import { PublicPageView } from './components/public/PublicPageView';

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<PublicPageView explicitSlug="home" />} />
            <Route path="/about" element={<PublicPageView explicitSlug="about" />} />
            <Route path="/services" element={<PublicPageView explicitSlug="services" />} />
            <Route path="/portfolio" element={<PublicPageView explicitSlug="portfolio" />} />
            <Route path="/process" element={<PublicPageView explicitSlug="process" />} />
            <Route path="/contact" element={<PublicPageView explicitSlug="contact" />} />
            <Route path="/p/:slug" element={<PublicPageView />} />
            <Route path="/admin/*" element={<AdminConsole />} />
            <Route path="*" element={<PublicPageView />} />
          </Routes>
        </BrowserRouter>
      </MotionConfig>
    </ErrorBoundary>
  );
}
