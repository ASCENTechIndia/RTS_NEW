import {
    Baby,
    Landmark,
    Map,
    Store,
    Heart,
    Flame,
    FileCheck,
    Droplets,
    BriefcaseBusiness,
    Wrench,
    Waves,
    TreePine,
    Megaphone,
    Trash2,
    HardHat,
} from "lucide-react";

// Reusable service configuration
const createService = (
    formName,
    name,
    serviceUrl = "",
    serviceId = null
) => ({
    id: formName, // Frontend unique ID
    serviceId,    // Numeric backend service ID
    name,
    formName,
    documents: [],
    downloadDocs: [],
    instruction: "",
    serviceUrl,
    serviceRate: 0,
});

export const DEPARTMENT_CONFIG = [
    {
        id: 7,
        key: "Property",
        name: "Property",
        icon: Landmark,
        services: [
            createService(
                "New_Property_Assessment_Bilingual",
                "New Property Assessment"
            ),
            createService(
                "Property_Demolition_Permission_With_Undertaking",
                "Property Demolition Permission With Undertaking"
            ),
            createService(
                "Property_Ownership_Transfer_Bilingual_English_Marathi",
                "Property Ownership Transfer"
            ),
            createService(
                "Property_Reassessment_Bilingual",
                "Property Reassessment"
            ),
            createService(
                "Property_Tax_Exemption_Bilingual",
                "Property Tax Exemption"
            ),
            createService(
                "Unoccupied_Property_Tax_Exemption_Bilingual",
                "Unoccupied Property Tax Exemption"
            ),
        ],
    },
    {
        id: 18,
        key: "Market",
        name: "Market",
        icon: Store,
        services: [
            createService(
                "Mandap_Stall_Permission_Bilingual",
                "Mandap / Stall Permission"
            ),
        ],
    },
    {
        id: 24,
        key: "Water",
        name: "Water",
        icon: Droplets,
        services: [
            createService(
                "New_Water_Connection_Bilingual",
                "New Water Connection"
            ),
            createService(
                "Plumber_Empanelment_Application_Bilingual_English_Marathi",
                "Plumber Empanelment Application"
            ),
            createService(
                "Water_Disconnection_Bilingual",
                "Water Disconnection"
            ),
            createService(
                "Water_Reconnection_Bilingual",
                "Water Reconnection"
            ),
        ],
    },
    {
        id: 841,
        key: "TradeLicense",
        name: "Market / Trade License",
        icon: BriefcaseBusiness,
        services: [
            createService(
                "New_and_Renewal_Trade_License_Application_Bilingual_English_Marathi",
                "New and Renewal Trade License"
            ),
            createService(
                "Storage_License_Bilingual_Application_Updated",
                "Storage License"
            ),
            createService(
                "Trade_License_Modification_Bilingual_Application",
                "Trade License Modification"
            ),
            createService(
                "Trade_License_Transfer_Application_Bilingual_English_Marathi",
                "Trade License Transfer"
            ),
        ],
    },
    {
        id: 26,
        key: "PWD",
        name: "PWD",
        icon: Wrench,
        services: [
            createService(
                "Road_Cutting_Permission_Bilingual",
                "Road Cutting Permission"
            ),
        ],
    },
    {
        id: 1041,
        key: "Sewerage",
        name: "Sewerage",
        icon: Waves,
        services: [
            createService(
                "Drainage_Connection_Bilingual",
                "Drainage Connection",
                "/app/FrmDrainageConnection",
                513
            ),
        ],
    },
    {
        id: 1042,
        key: "TreeCutting",
        name: "Tree Cutting",
        icon: TreePine,
        services: [
            createService(
                "Tree_Branch_Cutting_Bilingual_Application",
                "Tree Branch Cutting"
            ),
        ],
    },
    {
        id: 725,
        key: "InformationRelations",
        name: "Information Relations",
        icon: Megaphone,
        services: [
            createService(
                "Movie_Shooting_Permission_Bilingual_Application",
                "Movie Shooting Permission"
            ),
        ],
    },
];