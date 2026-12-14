import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import RecuperarPassword from './pages/RecuperarPassword';
import Home from './pages/Home';
import AdminDashboard from './pages/AdminDashboard';
import VendedorDashboard from './pages/VendedorDashboard';
import ClienteDashboard from './pages/ClienteDashboard';
import AlmacenDashboard from './pages/AlmacenDashboard';
import GerenteDashboard from './pages/GerenteDashboard';
import Factura from './pages/Factura';
import FacturaCompra from './pages/FacturaCompra';
import SolicitudesAdmin from './pages/SolicitudesAdmin';
import ComprasProveedores from './pages/ComprasProveedores';
import Pedidos from './pages/Pedidos';

function PrivateRoute({ children, role }) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) return <Navigate to="/login" />;
  if (role && user.rol !== role) return <Navigate to={`/dashboard-${user.rol}`} />;
  return children;
}

function MultiRoleRoute({ children, roles }) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) return <Navigate to="/login" />;
  if (roles && !roles.includes(user.rol)) return <Navigate to={`/dashboard-${user.rol}`} />;
  return children;
}

function PublicRoute({ children }) {
  const user = JSON.parse(localStorage.getItem('user'));
  if (user) return <Navigate to={`/dashboard-${user.rol}`} />;
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route path="/recuperar-password" element={<PublicRoute><RecuperarPassword /></PublicRoute>} />

        <Route path="/dashboard-admin" element={<PrivateRoute role="admin"><AdminDashboard /></PrivateRoute>} />
        <Route path="/dashboard-vendedor" element={<PrivateRoute role="vendedor"><VendedorDashboard /></PrivateRoute>} />
        <Route path="/dashboard-cliente" element={<PrivateRoute role="cliente"><ClienteDashboard /></PrivateRoute>} />
        <Route path="/dashboard-almacen" element={<PrivateRoute role="almacen"><AlmacenDashboard /></PrivateRoute>} />
        <Route path="/dashboard-gerente" element={<PrivateRoute role="gerente"><GerenteDashboard /></PrivateRoute>} />

        <Route path="/dashboard-solicitudes-admin" element={<MultiRoleRoute roles={['admin', 'gerente']}><SolicitudesAdmin /></MultiRoleRoute>} />
        <Route path="/compras-proveedores" element={<MultiRoleRoute roles={['admin', 'gerente', 'almacen']}><ComprasProveedores /></MultiRoleRoute>} />
        <Route path="/pedidos" element={<MultiRoleRoute roles={['vendedor', 'admin']}><Pedidos /></MultiRoleRoute>} />

        <Route path="/factura" element={<Factura />} />
        <Route path="/factura-compra" element={<FacturaCompra />} />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
