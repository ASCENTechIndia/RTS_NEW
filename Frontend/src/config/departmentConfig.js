
import {
    Landmark,
    Droplets,
    BriefcaseBusiness,
    ShieldCheck,
} from "lucide-react";

const createService = (
    formName,
    name,
    serviceUrl = "",
    serviceId = null
) => ({
    id: formName,
    serviceId,
    name,
    formName,
    documents: [],
    downloadDocs: [],
    instruction: "",
    serviceUrl,
    serviceRate: 0,
});

export const DEPARTMENT_CONFIG = [
    // PROPERTY
    {
        id: 7,
        key: "Property",
        name: "Property",
        icon: Landmark,
        ulbId: 3,
        services: [
            createService(
                "New_Property_Assessment_Bilingual",
                "New Property Assessment",
                "/app/FrmNewPropertyTaxAssessment",
                5001
            ),
            createService(
                "Property_Demolition_Permission_With_Undertaking",
                "Property Demolition Permission With Undertaking",
                "/app/FrmPropertyDemolitionPermission",
                5002
            ),
            createService(
                "Property_Ownership_Transfer_Bilingual_English_Marathi",
                "Property Ownership Transfer",
                "/app/FrmPropertyOwnershipTransfer",
                5003
            ),
            createService(
                "Property_Reassessment_Bilingual",
                "Property Reassessment",
                "/app/PropertyTaxReassessmentForm",
                5004
            ),
            createService(
                "Property_Tax_Exemption_Bilingual",
                "Property Tax Exemption",
                "/app/FrmPropertyTaxExemptionForm",
                5005
            ),
            createService(
                "Unoccupied_Property_Tax_Exemption_Bilingual",
                "Unoccupied Property Tax Exemption",
                "/app/UnoccupiedPropertyTaxExemptionForm",
                5006
            ),
        ],
    },

    // WATER
    {
        id: 24,
        key: "Water",
        name: "Water",
        icon: Droplets,
        ulbId: 3,
        services: [
            createService(
                "Drainage_Connection_Bilingual",
                "Drainage Connection",
                "/app/FrmDrainageConnection",
                513
            ),
            createService(
                "New_Water_Connection_Bilingual",
                "New Water Connection",
                "/app/FrmNewWaterConnection",
                5008
            ),
            createService(
                "Plumber_Empanelment_Application_Bilingual_English_Marathi",
                "Plumber Empanelment Application",
                "/app/PlumberEmpanelmentForm",
                5009
            ),
            createService(
                "Water_Disconnection_Bilingual",
                "Water Disconnection",
                "/app/WaterDisconnectionForm",
                5010
            ),
            createService(
                "Water_Reconnection_Bilingual",
                "Water Reconnection",
                "/app/WaterReconnectionForm",
                5011
            ),
        ],
    },

    // NOC
    {
        id: 290,
        key: "NOC",
        name: "NOC",
        icon: ShieldCheck,
        ulbId: 3,
        services: [
            createService(
                "Mandap_Stall_Permission_Bilingual",
                "Mandap / Stall Permission",
                "/app/FrmMandapStallPermission",
                5007
            ),
            createService(
                "Movie_Shooting_Permission_Bilingual_Application",
                "Movie Shooting Permission",
                "/app/MovieShootingPermissionForm",
                5017
            ),
            createService(
                "Road_Cutting_Permission_Bilingual",
                "Road Cutting Permission",
                "/app/FrmRoadCuttingPermissionForm",
                5015
            ),
            createService(
                "Tree_Branch_Cutting_Bilingual_Application",
                "Tree Branch Cutting",
                "/app/TreeFellingBranchCuttingForm",
                5016
            ),
        ],
    },

    // TRADE
    {
        id: 841,
        key: "TradeLicense",
        name: "Market / Trade License",
        icon: BriefcaseBusiness,
        ulbId: 3,
        services: [
            createService(
                "New_and_Renewal_Trade_License_Application_Bilingual_English_Marathi",
                "New and Renewal Trade License",
                "/app/TradeLicenseForm",
                5012
            ),
            createService(
                "Storage_License_Bilingual_Application_Updated",
                "Storage License",
                "/app/StorageLicenseForm",
                5013
            ),
            createService(
                "Trade_License_Modification_Bilingual_Application",
                "Trade License Modification",
                "/app/TradeLicenseModificationForm",
                5014
            ),
            createService(
                "Trade_License_Transfer_Application_Bilingual_English_Marathi",
                "Trade License Transfer",
                "/app/TradeLicenseTransferForm",
                5018
            ),
        ],
    },
];
