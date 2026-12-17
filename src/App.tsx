import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import { useFavicon } from './hooks/useFavicon';
import { PageSkeleton } from './components/Skeleton';

// pages other than the home page download only when someone opens them
const EditionPage = lazy(() => import('./pages/EditionPage'));
const Admin = lazy(() => import('./pages/admin/Admin'));

function ScrollToTop() {
    const { pathname, hash } = useLocation();
    useEffect(() => {
        if (!hash && pathname.replace(/\/$/, '') !== '/register') window.scrollTo(0, 0);
    }, [pathname, hash]);
    return null;
}

// /register opens the home page and scrolls to the registration form
function ScrollToRegister() {
    const { pathname } = useLocation();
    useEffect(() => {
        if (pathname.replace(/\/$/, '') !== '/register') return;
        let tries = 0;
        // the form may not exist yet (the page loads its data first), so keep looking for up to 6 seconds
        const t = window.setInterval(() => {
            const el = document.getElementById('register');
            if (el || ++tries > 40) {
                window.clearInterval(t);
                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 150);
        return () => window.clearInterval(t);
    }, [pathname]);
    return null;
}

export default function App() {
    useFavicon();
    return (
        <>
            <ScrollToTop />
            <ScrollToRegister />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/register" element={<Home />} />
                <Route
                    path="/edition/:slug"
                    element={
                        <Suspense fallback={<PageSkeleton />}>
                            <EditionPage />
                        </Suspense>
                    }
                />
                <Route
                    path="/admin/*"
                    element={
                        <Suspense fallback={<PageSkeleton />}>
                            <Admin />
                        </Suspense>
                    }
                />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </>
    );
}