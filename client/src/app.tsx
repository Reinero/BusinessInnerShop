import React from 'react';
import { Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import MyOrdersPage from './pages/my-orders/MyOrdersPage';
import NotFound from './pages/NotFound/NotFound';
import OperationsPage from './pages/operations/OperationsPage';
import ProtectedOperationsRoute from './pages/operations/ProtectedOperationsRoute';
import StorefrontPage from './pages/storefront/StorefrontPage';
import ShippingPage from './pages/checkout/ShippingPage';
import ProtectedPurchaseRoute from './pages/ProtectedPurchaseRoute';

const RoutesComponent = () => {
  return (
    <Routes>
      <Route element={<ProtectedPurchaseRoute><Layout /></ProtectedPurchaseRoute>}>
        <Route index element={<StorefrontPage />} />
        <Route path="orders" element={<MyOrdersPage />} />
        <Route path="orders/:id/shipping" element={<ShippingPage />} />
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
