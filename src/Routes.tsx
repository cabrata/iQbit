import React, { useEffect, useRef } from "react";
import {
  MemoryRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import DefaultLayout from "./layout/default";
import { Pages } from "./Pages";
import { TransferStateProvider } from "./components/TransferStateProvider";

export const LoggedInRoutes = () => {
  return (
    <MemoryRouter>
      <TransferStateProvider>
        <Rescroller />
        <Routes>
          {Pages.map((page) => (
            <Route
              key={page.url}
              path={page.url}
              element={
                page.layout ? (
                  page.layout({ children: page.component })
                ) : (
                  <DefaultLayout>{page.component}</DefaultLayout>
                )
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </TransferStateProvider>
    </MemoryRouter>
  );
};

export const Rescroller = () => {
  const router = useLocation();
  const lastPathname = useRef(router.pathname);

  useEffect(() => {
    if (lastPathname.current === router.pathname) return;
    lastPathname.current = router.pathname;
    window.scrollTo(0, 0);
  }, [router.pathname]);

  return null;
};
