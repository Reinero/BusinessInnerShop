import React from 'react';
import { Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import MyOrdersPage from './pages/my-orders/MyOrdersPage';
import NotFound from './pages/NotFound/NotFound';
import OperationsPage from './pages/operations/OperationsPage';
import ProtectedOperationsRoute from './pages/operations/ProtectedOperationsRoute';
import StorefrontPage from './pages/storefront/StorefrontPage';

const RoutesComponent = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<StorefrontPage />} />
        <Route path="orders" element={<MyOrdersPage />} />
        <Route
          path="operations"
          element={(
            <ProtectedOperationsRoute>
              <OperationsPage />
            </ProtectedOperationsRoute>
          )}
        />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default RoutesComponent;
