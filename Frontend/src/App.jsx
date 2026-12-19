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
import WaterReconnectionForm from "./Pages/Water/WaterReconnectionForm";
import WaterDisconnectionForm from "./Pages/Water/WaterDisconnectionForm";
import UnoccupiedPropertyTaxExemptionForm from "./Pages/Property/UnoccupiedPropertyTaxExemptionForm";
import TreeFellingBranchCuttingForm from "./Pages/NOC/TreeFellingBranchCuttingForm";
import TradeLicenseModificationForm from "./Pages/Trade/TradeLicenseModificationForm";
import StorageLicenseForm from "./Pages/NOC/StorageLicenseForm";
import PropertyTaxReassessmentForm from "./Pages/Property/PropertyTaxReassessmentForm";
import PropertyOwnershipTransferForm from "./Pages/Property/PropertyOwnershipTransferForm";
import PropertyTaxExemptionForm from "./Pages/Property/PropertyTaxExemptionForm";
import RoadCuttingPermissionForm from "./Pages/NOC/RoadCuttingPermissionForm";
import MovieShootingPermissionForm from "./Pages/NOC/MovieShootingPermissionForm";
import TradeLicenseForm from "./Pages/Trade/TradeLicenseForm";
import PlumberEmpanelmentForm from "./Pages/Water/PlumberEmpanelmentForm";
import FrmIntegrate from "./Pages/APP/FrmIntegrate";

function HomePage() {
  return <div>Welcome to Employee Portal</div>;
}

const router = createBrowserRouter([
  {
    path: "/FrmIntegrate",
    element: <FrmIntegrate />,
  },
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

        // ==================== PROPERTY DEPARTMENT ====================

        {
            path: "/app/FrmNewPropertyTaxAssessment",
            element: <NewPropertyTaxAssessmentForm />,
        },
        {
            path: "/app/FrmPropertyDemolitionPermission",
            element: <PropertyDemolitionPermissionForm />,
        },
        {
            path: "/app/FrmPropertyOwnershipTransfer",
            element: <PropertyOwnershipTransferForm />,
        },
        {
            path: "/app/PropertyTaxReassessmentForm",
            element: <PropertyTaxReassessmentForm />,
        },
        {
            path: "/app/FrmPropertyTaxExemptionForm",
            element: <PropertyTaxExemptionForm />,
        },
        {
            path: "/app/UnoccupiedPropertyTaxExemptionForm",
            element: <UnoccupiedPropertyTaxExemptionForm />,
        },


        // ==================== WATER DEPARTMENT ====================

        {
            path: "/app/FrmDrainageConnection",
            element: <DrainageConnectionForm />,
        },
        {
            path: "/app/FrmNewWaterConnection",
            element: <NewWaterConnectionForm />,
        },
        {
            path: "/app/PlumberEmpanelmentForm",
            element: <PlumberEmpanelmentForm />,
        },
        {
            path: "/app/WaterDisconnectionForm",
            element: <WaterDisconnectionForm />,
        },
        {
            path: "/app/WaterReconnectionForm",
            element: <WaterReconnectionForm />,
        },


        // ==================== NOC DEPARTMENT ====================

        {
            path: "/app/FrmMandapStallPermission",
            element: <MandapStallPermissionForm />,
        },
        {
            path: "/app/MovieShootingPermissionForm",
            element: <MovieShootingPermissionForm />,
        },
        {
            path: "/app/FrmRoadCuttingPermissionForm",
            element: <RoadCuttingPermissionForm />,
        },
        {
            path: "/app/TreeFellingBranchCuttingForm",
            element: <TreeFellingBranchCuttingForm />,
        },


        // ==================== TRADE DEPARTMENT ====================

        {
            path: "/app/TradeLicenseForm",
            element: <TradeLicenseForm />,
        },
        {
            path: "/app/StorageLicenseForm",
            element: <StorageLicenseForm />,
        },
        {
            path: "/app/TradeLicenseModificationForm",
            element: <TradeLicenseModificationForm />,
        },
        {
      path: "/app/TradeLicenseForm",
        element: <TradeLicenseForm />,
      },

        // Trade License Transfer route can be added when its component is available.

    ],
},

]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
