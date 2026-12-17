import "./App.css";
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";
import Login from "./Pages/Login/UserID.Login";
import OTPLogin from "./Pages/Login/OTP.Login";
import Registration from "./Pages/Login/Registration";
import ForgotPassword from "./Pages/Login/ForgotPassword";
import LandingPage from "./Pages/LandingPage";
import Layout from "./layout/main-layout";
import PageLayout from "./layout/page-layout";
import FrmEmpLogin from "./Pages/Login/FrmEmpLogin";
import DrainageConnectionForm from "./Pages/Sewerage/Drainage_Connection";
import NewPropertyTaxAssessmentForm from "./Pages/Property/NewPropertyTaxAssessmentForm";
import MandapStallPermissionForm from "./Pages/NOC/MandapStallPermissionForm";
import NewWaterConnectionForm from "./Pages/Water/NewWaterConnectionForm";
import PropertyDemolitionPermissionForm from "./Pages/Property/PropertyDemolitionPermissionForm";
import PropertyOwnershipTransferForm from "./Pages/Property/PropertyOwnershipTransferForm";
import PropertyTaxExemptionForm from "./Pages/Property/PropertyTaxExemptionForm";
import RoadCuttingPermissionForm from "./Pages/NOC/RoadCuttingPermissionForm";

function HomePage() {
  return <div>Welcome to Employee Portal</div>;
}

const router = createBrowserRouter([
  {
    path: "app/frmEmpLogin",
    element: <FrmEmpLogin />,
  },
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        path: "/",
        element: <LandingPage />,
      },
    ],
  },
  {
    path: "/",
    element: <PageLayout allowPublic={true} />,
    children: [
      {
        path: "/login",
        element: <Login />,
      },
      {
        path: "/otp-login",
        element: <OTPLogin />,
      },
      {
        path: "/registration",
        element: <Registration />,
      },
      {
        path: "/forgot-password",
        element: <ForgotPassword />,
      },
    ],
  },
  {
    path: "/",
    element: <PageLayout />,
    children: [
      {
      path: "/app/FrmDrainageConnection",
        element: <DrainageConnectionForm />,
      },
      {
      path: "/app/FrmNewPropertyTaxAssessment",
        element: <NewPropertyTaxAssessmentForm />,
      },
      {
      path: "/app/FrmMandapStallPermission",
        element: <MandapStallPermissionForm />,
      },
      {
      path: "/app/FrmNewWaterConnection",
        element: <NewWaterConnectionForm />,
      },
      {
      path: "/app/FrmPropertyDemolitionPermission",
        element: <PropertyDemolitionPermissionForm />,
      },
      {
        path: "/app/FrmPropertyOwnershipTransfer",
        element: <PropertyOwnershipTransferForm />
      },
      {
        path: "/app/FrmPropertyTaxExemptionForm",
        element: <PropertyTaxExemptionForm />
      },
      {
        path: "/app/FrmRoadCuttingPermissionForm",
        element: <RoadCuttingPermissionForm />
      }
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
