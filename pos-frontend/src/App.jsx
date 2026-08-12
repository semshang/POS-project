import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Home, Auth, Orders, Tables, Menu, Dashboard, AdminMenu, NewOrder, OrderDetails, Inventory, Kitchen, Rooms, Reservations, Customers, Staff, Reports, Payments, Settings, Profile } from "./pages";
import RoomService from "./pages/RoomService";
import MainLayout from "./components/shared/MainLayout";
import { useSelector } from "react-redux";
import useLoadData from "./hooks/useLoadData";
import FullScreenLoader from "./components/shared/FullScreenLoader"

function Layout() {
  const isLoading = useLoadData();
  const { isAuth } = useSelector(state => state.user);

  if(isLoading) return <FullScreenLoader />

  return (
    <Routes>
      <Route path="/" element={isAuth ? <Navigate to="/dashboard" /> : <Auth />} />
      
      {/* Protected Routes wrapped in MainLayout */}
      <Route
        path="/orders"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Orders />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/orders/new"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <NewOrder />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <OrderDetails />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/tables"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Tables />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/menu"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Menu />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Dashboard />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/admin/menu"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <AdminMenu />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/inventory"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Inventory />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/kitchen"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Kitchen />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/rooms"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Rooms />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/reservations"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Reservations />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/room-service"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <RoomService />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/customers"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Customers />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/staff"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Staff />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Reports />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/payments"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Payments />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Settings />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoutes>
            <MainLayout>
              <Profile />
            </MainLayout>
          </ProtectedRoutes>
        }
      />
      <Route path="*" element={<div>Not Found</div>} />
    </Routes>
  );
}

function ProtectedRoutes({ children }) {
  const { isAuth } = useSelector((state) => state.user);
  if (!isAuth) {
    return <Navigate to="/" />;
  }
  return children;
}

function App() {
  return (
    <Router>
      <Layout />
    </Router>
  );
}

export default App;
