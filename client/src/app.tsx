import React from 'react';
import { Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import MyOrdersPage from './pages/my-orders/MyOrdersPage';
import NotFound from './pages/NotFound/NotFound';
import OperationsPage from './pages/operations/OperationsPage';
import ProtectedOperationsRoute from './pages/operations/ProtectedOperationsRoute';
import ProtectedPurchaseRoute from './pages/ProtectedPurchaseRoute';
import StorefrontPage from './pages/storefront/StorefrontPage';
import ShippingPage from './pages/checkout/ShippingPage';

const RoutesComponent = () => {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route
          index
          element={<ProtectedPurchaseRoute><StorefrontPage /></ProtectedPurchaseRoute>}
        />
        <Route
          path="orders"
          element={<ProtectedPurchaseRoute><MyOrdersPage /></ProtectedPurchaseRoute>}
        />
        <Route
          path="orders/:id/shipping"
          element={<ProtectedPurchaseRoute><ShippingPage /></ProtectedPurchaseRoute>}
        />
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
