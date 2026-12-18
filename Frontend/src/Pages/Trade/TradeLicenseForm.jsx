import React, { useRef } from "react";
import { Formik, Form } from "formik";
import Swal from "sweetalert2";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const DEVANAGARI_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

const toMarathiDigits = (str) =>
  String(str || "").replace(/\d/g, (d) => DEVANAGARI_DIGITS[d]);

const transliterateToMarathi = async (text) => {
  if (!text.trim()) return "";
  try {
    const url =
      "https://inputtools.google.com/request?" +
      new URLSearchParams({
        text,
        itc: "mr-t-i0-und",
        num: "1",
        cp: "0",
        cs: "1",
        ie: "utf-8",
        oe: "utf-8",
        app: "demopage",
      });

    const res = await fetch(url);
    const data = await res.json();

    if (data[0] === "SUCCESS") {
      return data[1][0][1][0];
    }
  } catch (err) {
    console.error("Transliteration failed:", err);
  }
  return null;
};

/* ------------------------------------------------------------------ */
/*  Option constants                                                   */
/* ------------------------------------------------------------------ */
const APPLICATION_TYPE_OPTIONS = [
  ["New Trade License", "New Trade License", "नवीन व्यापार परवाना"],
  [
    "Renewal of Trade License",
    "Renewal of Trade License",
    "व्यापार परवान्याचे नूतनीकरण",
  ],
];

const GENDER_OPTIONS = [
  ["Male", "Male", "पुरुष"],
  ["Female", "Female", "महिला"],
  ["Other", "Other", "इतर"],
];

const BUSINESS_TYPE_OPTIONS = [
  ["Proprietorship", "Proprietorship", "एकमालकी"],
  ["Partnership", "Partnership", "भागीदारी"],
  ["Company", "Company", "कंपनी"],
  ["Other", "Other", "इतर"],
];

const SPACE_TYPE_OPTIONS = [
  ["Shed", "Shed", "शेड"],
  ["Shop", "Shop", "दुकान"],
  ["Godown", "Godown", "गोदाम"],
  ["Other", "Other", "इतर"],
];

const UNIT_OPTIONS = [
  ["Feet", "Feet", "फूट"],
  ["Meter", "Meter", "मीटर"],
  ["Inch", "Inch", "इंच"],
  ["Centimeter", "Centimeter", "सेंटीमीटर"],
];

/* ------------------------------------------------------------------ */
/*  Self-declaration points (13 points, English + Marathi)             */
/* ------------------------------------------------------------------ */
const DECLARATION_POINTS = [
  {
    en: "1. That I have applied for grant of a Trade Licence from the concerned Municipal Corporation for carrying out the business/activity of ____________________ at the above-mentioned premises.",
    mr: "१. मी उपरोक्त नमूद केलेल्या ठिकाणी ____________________ हा व्यवसाय / व्यापार / उपक्रम चालविण्यासाठी संबंधित महानगरपालिकेकडे व्यापार परवाना मिळण्याकरिता अर्ज सादर केला आहे.",
  },
  {
    en: "2. That all the information and documents submitted along with the application are true, correct and complete to the best of my knowledge and belief.",
    mr: "२. सदर अर्जासोबत सादर केलेली सर्व माहिती व कागदपत्रे माझ्या माहितीप्रमाणे व विश्वासानुसार सत्य, अचूक व पूर्ण आहेत.",
  },
  {
    en: "3. That the premises shall be used only for the purpose and trade for which the licence is applied for.",
    mr: "३. सदर आस्थापनेच्या जागेचा वापर केवळ ज्या व्यवसायासाठी / व्यापारासाठी परवाना मागितला आहे, त्याच प्रयोजनासाठी करण्यात येईल.",
  },
  {
    en: "4. That I shall comply with the provisions of the Maharashtra Municipal Corporations Act, 1949, applicable rules, regulations, bye-laws, notifications and directions issued by the Municipal Corporation from time to time.",
    mr: "४. मी महाराष्ट्र महानगरपालिका अधिनियम, १९४९ तसेच त्याअंतर्गत लागू असलेले नियम, विनियम, उपविधी, अधिसूचना व महानगरपालिकेमार्फत वेळोवेळी निर्गमित करण्यात येणाऱ्या निर्देशांचे पालन करीन.",
  },
  {
    en: "5. That I shall obtain all other applicable statutory permissions, registrations, NOCs and approvals from the competent authorities, wherever required, including Fire Department, Maharashtra Pollution Control Board, Food Safety and Standards Authority of India and other concerned departments, as applicable to my business.",
    mr: "५. माझ्या व्यवसायास लागू असलेल्या आवश्यकतेनुसार अग्निशमन विभाग, महाराष्ट्र प्रदूषण नियंत्रण मंडळ, भारतीय अन्न सुरक्षा व मानक प्राधिकरण (FSSAI) तसेच इतर संबंधित सक्षम प्राधिकरणांकडून आवश्यक त्या सर्व वैधानिक परवानग्या, नोंदण्या, ना-हरकत प्रमाणपत्रे व मान्यता प्राप्त करून घेईन.",
  },
  {
    en: "6. That I shall maintain proper hygiene, sanitation, cleanliness and safety standards at the premises and shall ensure that no activity causing public nuisance, health hazards or inconvenience to the general public is carried out.",
    mr: "६. सदर आस्थापनेच्या ठिकाणी योग्य स्वच्छता, आरोग्यविषयक मानके, साफसफाई व सुरक्षिततेचे निकष राखीन. तसेच, सार्वजनिक उपद्रव, आरोग्यास धोका अथवा सर्वसामान्य नागरिकांना गैरसोय होईल, अशी कोणतीही कृती करणार नाही.",
  },
  {
    en: "7. That I shall not encroach upon any public road, footpath, open space or municipal property while conducting the business.",
    mr: "७. व्यवसाय करताना कोणत्याही सार्वजनिक रस्त्यावर, पदपथावर, मोकळ्या जागेवर अथवा महानगरपालिकेच्या मालमत्तेवर अतिक्रमण करणार नाही.",
  },
  {
    en: "8. That I shall not undertake any activity prohibited under applicable laws or carry out any activity beyond the scope of the licence granted by the Municipal Corporation.",
    mr: "८. लागू असलेल्या कायद्यांनुसार प्रतिबंधित असलेली कोणतीही कृती करणार नाही तसेच महानगरपालिकेमार्फत मंजूर करण्यात आलेल्या परवान्याच्या कार्यकक्षेबाहेर कोणताही व्यवसाय / उपक्रम करणार नाही.",
  },
  {
    en: "9. That I shall permit authorised Municipal Corporation officers to inspect the premises whenever required in accordance with the applicable provisions of law and shall provide necessary cooperation.",
    mr: "९. लागू कायदेशीर तरतुदींनुसार आवश्यकतेनुसार महानगरपालिकेच्या अधिकृत अधिकाऱ्यांना सदर आस्थापनेची तपासणी करण्यास परवानगी देईन व त्यासाठी आवश्यक ते सहकार्य करीन.",
  },
  {
    en: "10. That I shall inform the Municipal Corporation about any change in ownership, constitution, nature of business, address or other material particulars relating to the licence.",
    mr: "१०. सदर परवान्याशी संबंधित मालकी हक्क, आस्थापनेची रचना, व्यवसायाचे स्वरूप, पत्ता किंवा इतर महत्त्वाच्या तपशिलांमध्ये कोणताही बदल झाल्यास त्याबाबत महानगरपालिकेस कळवीन.",
  },
  {
    en: "11. That I shall renew the licence within the prescribed period and pay the applicable licence fees and other charges as prescribed by the Municipal Corporation.",
    mr: "११. महानगरपालिकेमार्फत निर्धारित करण्यात आलेल्या विहित मुदतीत परवान्याचे नूतनीकरण करून, लागू असलेले परवाना शुल्क व इतर विहित शुल्क नियमितपणे भरीन.",
  },
  {
    en: "12. That in case of any violation of the applicable laws, rules, licence conditions or if any information furnished by me is found to be false or misleading, I shall be liable for appropriate legal action, including suspension or cancellation of the licence, as per law.",
    mr: "१२. लागू कायदे, नियम, परवान्याच्या अटी व शर्तींचे उल्लंघन झाल्यास अथवा माझ्यामार्फत सादर केलेली कोणतीही माहिती खोटी किंवा दिशाभूल करणारी आढळल्यास, कायद्यानुसार परवाना निलंबित करणे किंवा रद्द करणे यासह योग्य त्या कायदेशीर कार्यवाहीस मी पात्र राहीन.",
  },
  {
    en: "13. I undertake that the Municipal Corporation shall be entitled to take appropriate action in accordance with law in case of breach of any of the above declarations or applicable statutory provisions.",
    mr: "१३. वरीलपैकी कोणत्याही घोषणेचा अथवा लागू वैधानिक तरतुदींचा भंग झाल्यास, महानगरपालिकेस प्रचलित कायद्यानुसार योग्य ती कार्यवाही करण्याचा अधिकार राहील, याची मला पूर्ण जाणीव आहे.",
  },
];

/* ------------------------------------------------------------------ */
/*  Initial values                                                     */
/* ------------------------------------------------------------------ */
const initialValues = {
  // Application Details
  applicationNumber: "",
  applicationNumberMr: "",
  applicationDate: new Date().toISOString().split("T")[0],
  applicationDateMr: "",
  ulbName: "",
  ulbNameMr: "",
  applicationType: "",
  applicationTypeMr: "",

  // A. Applicant Details
  applicantAadhaar: "",
  applicantAadhaarMr: "",
  gender: "",
  genderMr: "",
  applicantName: "",
  applicantNameMr: "",
  age: "",
  ageMr: "",
  mobileNumber: "",
  mobileNumberMr: "",
  address: "",
  addressMr: "",

  // B. Business Details
  businessName: "",
  businessNameMr: "",
  businessNature: "",
  businessNatureMr: "",
  businessType: "",
  businessTypeMr: "",
  businessTypeOther: "",
  businessTypeOtherMr: "",
  spaceType: "",
  spaceTypeMr: "",
  spaceTypeOther: "",
  spaceTypeOtherMr: "",

  // C. Business Premises Details
  length: "",
  lengthMr: "",
  lengthUnit: "",
  lengthUnitMr: "",
  width: "",
  widthMr: "",
  widthUnit: "",
  widthUnitMr: "",
  height: "",
  heightMr: "",
  heightUnit: "",
  heightUnitMr: "",
  propertyTaxNumber: "",
  propertyTaxNumberMr: "",
  businessPremisesAddress: "",
  businessPremisesAddressMr: "",

  // D. Business Partner Details
  numberOfPartners: "",
  numberOfPartnersMr: "",

  // E. Details for Renewal
  existingLicenseNumber: "",
  existingLicenseNumberMr: "",
  existingLicenseExpiryDate: "",
  existingLicenseExpiryDateMr: "",

  // F. Declaration – signature block (derived / read‑only)
  declarationDate: "",
  declarationDateMr: "",
  declarationApplicantName: "",
  declarationApplicantNameMr: "",
  declarationMobile: "",
  declarationMobileMr: "",
  declarationBusinessName: "",
  declarationBusinessNameMr: "",
  declarationTradeActivity: "",
  declarationTradeActivityMr: "",
};

/* ------------------------------------------------------------------ */
/*  FieldPair – bilingual field with auto‑transliteration              */
/* ------------------------------------------------------------------ */
const FieldPair = ({
  label,
  marathiLabel,
  name,
  nameMr,
  values,
  setFieldValue,
  required = false,
  type = "text",
  placeholder = "",
  multiline = false,
  maxLength,
  disabled = false,
  translit = "text", // "text" | "digits" | "none"
}) => {
  const Control = multiline ? Textarea : Input;

  const timerRef = useRef(null);
  const requestIdRef = useRef(0);
  const marathiEditedRef = useRef(false);

  const handleEnglishChange = (e) => {
    const value = e.target.value;
    setFieldValue(name, value);

    if (translit === "none" || marathiEditedRef.current) return;

    if (translit === "digits") {
      setFieldValue(nameMr, toMarathiDigits(value));
      return;
    }

    clearTimeout(timerRef.current);
    const currentId = ++requestIdRef.current;

    if (!value.trim()) {
      setFieldValue(nameMr, "");
      return;
    }

    timerRef.current = setTimeout(async () => {
      const result = await transliterateToMarathi(value);
      if (result !== null && currentId === requestIdRef.current) {
        setFieldValue(nameMr, result);
      }
    }, 400);
  };

  const handleMarathiChange = (e) => {
    const value = e.target.value;
    setFieldValue(nameMr, value);
    marathiEditedRef.current = value.trim() !== "";
  };

  return (
    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
      {/* English Field */}
      <div className="space-y-2">
        <Label className="font-medium whitespace-nowrap">
          {label} {required && <span className="text-red-500">*</span>}
        </Label>

        <Control
          type={multiline ? undefined : type}
          value={values[name] || ""}
          placeholder={placeholder || `Enter ${label}`}
          maxLength={maxLength}
          disabled={disabled}
          onChange={handleEnglishChange}
          className={multiline ? "min-h-20 resize-y" : "w-full"}
        />
      </div>

      {/* Marathi Field */}
      <div className="space-y-2 whitespace-nowrap">
        <Label className="font-medium">
          {marathiLabel} {required && <span className="text-red-500">*</span>}
        </Label>

        <Control
          type={multiline ? undefined : type === "number" ? "text" : type}
          value={values[nameMr] || ""}
          placeholder={`${marathiLabel} प्रविष्ट करा`}
          maxLength={maxLength}
          disabled={disabled}
          onChange={handleMarathiChange}
          className={multiline ? "min-h-20 resize-y" : "w-full"}
        />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  RadioPair – bilingual radio group                                  */
/* ------------------------------------------------------------------ */
const RadioPair = ({
  enLabel,
  mrLabel,
  nameEn,
  nameMr,
  options,
  values,
  setFieldValue,
  required = false,
}) => (
  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
    <div className="space-y-2">
      <Label className="font-medium">
        {enLabel} {required && <span className="text-red-500">*</span>}
      </Label>
      <div className="flex flex-wrap gap-5 pt-2">
        {options.map(([value, en]) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={nameEn}
              checked={values[nameEn] === value}
              onChange={() => setFieldValue(nameEn, value)}
            />
            {en}
          </label>
        ))}
      </div>
    </div>

    <div className="space-y-2">
      <Label className="font-medium">
        {mrLabel} {required && <span className="text-red-500">*</span>}
      </Label>
      <div className="flex flex-wrap gap-5 pt-2">
        {options.map(([value, , mr]) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={nameMr}
              checked={values[nameMr] === value}
              onChange={() => setFieldValue(nameMr, value)}
            />
            {mr}
          </label>
        ))}
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  DimensionRow – length/width/height with unit dropdown               */
/* ------------------------------------------------------------------ */
const DimensionRow = ({
  enLabel,
  mrLabel,
  name,
  nameMr,
  unitName,
  unitNameMr,
  values,
  setFieldValue,
  required = true,
}) => (
  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
    {/* English side */}
    <div className="flex items-end gap-2">
      <div className="flex-1 space-y-2">
        <Label className="font-medium whitespace-nowrap">
          {enLabel} {required && <span className="text-red-500">*</span>}
        </Label>
        <Input
          type="text"
          value={values[name] || ""}
          placeholder={`Enter ${enLabel}`}
          onChange={(e) => {
            const val = e.target.value;
            setFieldValue(name, val);
            setFieldValue(nameMr, toMarathiDigits(val));
          }}
          className="w-full"
        />
      </div>
      <div className="w-32 space-y-2">
        <Label className="font-medium">Unit</Label>
        <select
          value={values[unitName] || ""}
          onChange={(e) => setFieldValue(unitName, e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Select</option>
          {UNIT_OPTIONS.map(([val, en]) => (
            <option key={val} value={val}>
              {en}
            </option>
          ))}
        </select>
      </div>
    </div>

    {/* Marathi side */}
    <div className="flex items-end gap-2">
      <div className="flex-1 space-y-2">
        <Label className="font-medium whitespace-nowrap">
          {mrLabel} {required && <span className="text-red-500">*</span>}
        </Label>
        <Input
          type="text"
          value={values[nameMr] || ""}
          placeholder={`${mrLabel} प्रविष्ट करा`}
          onChange={(e) => setFieldValue(nameMr, e.target.value)}
          className="w-full"
        />
      </div>
      <div className="w-32 space-y-2">
        <Label className="font-medium">एकक</Label>
        <select
          value={values[unitNameMr] || ""}
          onChange={(e) => setFieldValue(unitNameMr, e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">निवडा</option>
          {UNIT_OPTIONS.map(([val, , mr]) => (
            <option key={val} value={val}>
              {mr}
            </option>
          ))}
        </select>
      </div>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Section headers                                                    */
/* ------------------------------------------------------------------ */
const SectionHeader = ({ english, marathi }) => (
  <div className="grid grid-cols-1 gap-2 border-b bg-[#eef4fb] px-4 py-3 md:grid-cols-2">
    <h3 className="font-semibold text-[#083c76]">{english}</h3>
    <h3 className="font-semibold text-[#083c76]">{marathi}</h3>
  </div>
);

const SubSectionHeader = ({ english, marathi }) => (
  <div className="grid grid-cols-1 gap-2 border-b bg-gray-100 px-4 py-2 md:grid-cols-2">
    <h4 className="text-sm font-semibold text-[#083c76]">{english}</h4>
    <h4 className="text-sm font-semibold text-[#083c76]">{marathi}</h4>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */
const TradeLicenseForm = () => {
  const handleSubmit = async (values) => {
    /* ---------- basic required fields ---------- */
    const requiredFields = [
      ["applicationType", "Please select Application Type."],
      [
        "applicantAadhaar",
        "Please enter Aadhaar Number / MahaSarathi ID of Applicant.",
      ],
      ["gender", "Please select Gender of Applicant."],
      ["applicantName", "Please enter Applicant Name."],
      ["age", "Please enter Age of Applicant."],
      ["mobileNumber", "Please enter Mobile Number."],
      ["address", "Please enter Address."],
      ["businessName", "Please enter Name of Business."],
      ["businessNature", "Please enter Nature of Business Details."],
      ["businessType", "Please select Business Type."],
      ["spaceType", "Please select Space Type."],
      ["length", "Please enter Length of business premises."],
      ["width", "Please enter Width of business premises."],
      ["height", "Please enter Height of business premises."],
      ["lengthUnit", "Please select Unit for Length."],
      ["widthUnit", "Please select Unit for Width."],
      ["heightUnit", "Please select Unit for Height."],
      [
        "propertyTaxNumber",
        "Please enter Property Tax Number (Business Premises).",
      ],
      [
        "businessPremisesAddress",
        "Please enter Address of Place Used for Business.",
      ],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

    /* ---------- numeric validations ---------- */
    if (!/^\d{10}$/.test(values.mobileNumber)) {
      await Swal.fire({ text: "Please enter valid 10 digit Mobile Number." });
      return;
    }

    if (
      /^\d+$/.test(values.applicantAadhaar) &&
      values.applicantAadhaar.length !== 12
    ) {
      await Swal.fire({
        text: "Please enter valid 12 digit Aadhaar Number.",
      });
      return;
    }

    if (!/^\d+$/.test(values.age) || Number(values.age) < 18) {
      await Swal.fire({ text: "Please enter valid Age (18 or above)." });
      return;
    }

    if (!/^\d+(\.\d+)?$/.test(values.length)) {
      await Swal.fire({ text: "Please enter valid numeric Length." });
      return;
    }
    if (!/^\d+(\.\d+)?$/.test(values.width)) {
      await Swal.fire({ text: "Please enter valid numeric Width." });
      return;
    }
    if (!/^\d+(\.\d+)?$/.test(values.height)) {
      await Swal.fire({ text: "Please enter valid numeric Height." });
      return;
    }

    /* ---------- conditional: Business Type "Other" ---------- */
    if (values.businessType === "Other" && !values.businessTypeOther.trim()) {
      await Swal.fire({
        text: "Please specify Business Type when 'Other' is selected.",
      });
      return;
    }

    /* ---------- conditional: Space Type "Other" ---------- */
    if (values.spaceType === "Other" && !values.spaceTypeOther.trim()) {
      await Swal.fire({
        text: "Please specify Space Type when 'Other' is selected.",
      });
      return;
    }

    /* ---------- Business Partners ---------- */
    const partnerCount = parseInt(values.numberOfPartners, 10);
    if (
      values.businessType === "Partnership" ||
      values.businessType === "Company"
    ) {
      if (isNaN(partnerCount) || partnerCount < 1) {
        await Swal.fire({
          text: "Please enter Number of Partners (at least 1 for Partnership/Company).",
        });
        return;
      }
    }

    if (!isNaN(partnerCount) && partnerCount > 0) {
      for (let i = 1; i <= Math.min(partnerCount, 20); i++) {
        if (!String(values[`partnerName_${i}`] || "").trim()) {
          await Swal.fire({
            text: `Please enter Business Partner Name for Sr. No. ${i}.`,
          });
          return;
        }
        if (!String(values[`partnerAadhaar_${i}`] || "").trim()) {
          await Swal.fire({
            text: `Please enter Aadhaar Number / MahaSarathi ID for Partner ${i}.`,
          });
          return;
        }
      }
    }

    /* ---------- Renewal fields ---------- */
    if (values.applicationType === "Renewal of Trade License") {
      if (!String(values.existingLicenseNumber || "").trim()) {
        await Swal.fire({
          text: "Please enter Existing Trade License Number.",
        });
        return;
      }
      if (!values.existingLicenseExpiryDate) {
        await Swal.fire({
          text: "Please select Existing Trade License Expiry Date.",
        });
        return;
      }
    }

    console.log("Trade License Application:", values);

    Swal.fire({
      icon: "success",
      text: "UI validation completed successfully.",
    });
  };

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={handleSubmit}
      enableReinitialize
    >
      {({ values, setFieldValue, resetForm }) => {
        const parsedPartners = parseInt(values.numberOfPartners, 10);
        const partnerCount =
          !isNaN(parsedPartners) && parsedPartners > 0
            ? Math.min(parsedPartners, 20)
            : 0;

        const isRenewal = values.applicationType === "Renewal of Trade License";

        return (
          <Form className="w-full">
            <Card className="w-full overflow-hidden">
              <CardHeader className="border-b bg-white">
                <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                  NEW TRADE LICENSE / TRADE LICENSE RENEWAL APPLICATION
                </CardTitle>
                <p className="text-center text-base font-semibold text-gray-700">
                  नवीन व्यापार परवाना / व्यापार परवाना नूतनीकरण अर्ज
                </p>
                <p className="text-center text-sm font-medium text-gray-600">
                  Municipal Corporation / Municipal Council | महानगरपालिका /
                  नगरपरिषद
                </p>
              </CardHeader>

              <CardContent className="space-y-6 p-4 sm:p-5">
                {/* ---------------------------------------------------- */}
                {/* APPLICATION DETAILS                                  */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="APPLICATION DETAILS"
                    marathi="अर्जाचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Application Number (System Generated)"
                      marathiLabel="अर्ज क्रमांक (प्रणालीद्वारे तयार)"
                      name="applicationNumber"
                      nameMr="applicationNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      translit="none"
                    />

                    <FieldPair
                      label="Application Date"
                      marathiLabel="अर्ज दिनांक"
                      name="applicationDate"
                      nameMr="applicationDateMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      type="date"
                      translit="none"
                    />

                    <FieldPair
                      label="ULB Name"
                      marathiLabel="स्थानिक स्वराज्य संस्थेचे नाव"
                      name="ulbName"
                      nameMr="ulbNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                    />

                    <RadioPair
                      enLabel="Application Type"
                      mrLabel="अर्जाचा प्रकार"
                      nameEn="applicationType"
                      nameMr="applicationTypeMr"
                      options={APPLICATION_TYPE_OPTIONS}
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />
                  </div>
                </section>

                {/* ---------------------------------------------------- */}
                {/* A. APPLICANT DETAILS                                 */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="A. APPLICANT DETAILS"
                    marathi="अ. अर्जदाराचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Aadhaar Number / MahaSarathi ID of Applicant"
                      marathiLabel="अर्जदाराचा आधार क्रमांक / महा-सारथी आयडी"
                      name="applicantAadhaar"
                      nameMr="applicantAadhaarMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={12}
                      translit="digits"
                    />

                    <RadioPair
                      enLabel="Gender of Applicant"
                      mrLabel="अर्जदाराचे लिंग"
                      nameEn="gender"
                      nameMr="genderMr"
                      options={GENDER_OPTIONS}
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Applicant Name"
                      marathiLabel="अर्जदाराचे नाव"
                      name="applicantName"
                      nameMr="applicantNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Age (years)"
                      marathiLabel="वय (वर्षे)"
                      name="age"
                      nameMr="ageMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={3}
                      translit="digits"
                    />

                    <FieldPair
                      label="Mobile Number"
                      marathiLabel="मोबाईल क्रमांक"
                      name="mobileNumber"
                      nameMr="mobileNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={10}
                      translit="digits"
                    />

                    <FieldPair
                      label="Address"
                      marathiLabel="पत्ता"
                      name="address"
                      nameMr="addressMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />
                  </div>
                </section>

                {/* ---------------------------------------------------- */}
                {/* B. BUSINESS DETAILS                                  */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="B. BUSINESS DETAILS"
                    marathi="ब. व्यवसायाचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Name of Business"
                      marathiLabel="व्यवसायाचे नाव"
                      name="businessName"
                      nameMr="businessNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Nature of Business Details"
                      marathiLabel="व्यवसायाचे स्वरूप / तपशील"
                      name="businessNature"
                      nameMr="businessNatureMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />

                    <RadioPair
                      enLabel="Business Type"
                      mrLabel="व्यवसायाचा प्रकार"
                      nameEn="businessType"
                      nameMr="businessTypeMr"
                      options={BUSINESS_TYPE_OPTIONS}
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    {values.businessType === "Other" && (
                      <FieldPair
                        label="Specify Business Type (Other)"
                        marathiLabel="व्यवसायाचा प्रकार स्पष्ट करा (इतर)"
                        name="businessTypeOther"
                        nameMr="businessTypeOtherMr"
                        values={values}
                        setFieldValue={setFieldValue}
                        required
                      />
                    )}

                    <RadioPair
                      enLabel="Space Type"
                      mrLabel="जागेचा प्रकार"
                      nameEn="spaceType"
                      nameMr="spaceTypeMr"
                      options={SPACE_TYPE_OPTIONS}
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    {values.spaceType === "Other" && (
                      <FieldPair
                        label="Specify Space Type (Other)"
                        marathiLabel="जागेचा प्रकार स्पष्ट करा (इतर)"
                        name="spaceTypeOther"
                        nameMr="spaceTypeOtherMr"
                        values={values}
                        setFieldValue={setFieldValue}
                        required
                      />
                    )}
                  </div>
                </section>

                {/* ---------------------------------------------------- */}
                {/* C. BUSINESS PREMISES DETAILS                         */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="C. BUSINESS PREMISES DETAILS"
                    marathi="क. व्यवसायाच्या जागेचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <DimensionRow
                      enLabel="Length"
                      mrLabel="लांबी"
                      name="length"
                      nameMr="lengthMr"
                      unitName="lengthUnit"
                      unitNameMr="lengthUnitMr"
                      values={values}
                      setFieldValue={setFieldValue}
                    />

                    <DimensionRow
                      enLabel="Width"
                      mrLabel="रुंदी"
                      name="width"
                      nameMr="widthMr"
                      unitName="widthUnit"
                      unitNameMr="widthUnitMr"
                      values={values}
                      setFieldValue={setFieldValue}
                    />

                    <DimensionRow
                      enLabel="Height"
                      mrLabel="उंची"
                      name="height"
                      nameMr="heightMr"
                      unitName="heightUnit"
                      unitNameMr="heightUnitMr"
                      values={values}
                      setFieldValue={setFieldValue}
                    />

                    <FieldPair
                      label="Property Tax Number (Business Premises)"
                      marathiLabel="व्यवसायाच्या जागेचा मालमत्ता कर क्रमांक"
                      name="propertyTaxNumber"
                      nameMr="propertyTaxNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

                    <FieldPair
                      label="Address of Place Used for Business"
                      marathiLabel="व्यवसायासाठी वापरल्या जाणाऱ्या जागेचा पत्ता"
                      name="businessPremisesAddress"
                      nameMr="businessPremisesAddressMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />
                  </div>
                </section>

                {/* ---------------------------------------------------- */}
                {/* D. BUSINESS PARTNER DETAILS                          */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="D. BUSINESS PARTNER DETAILS (WHERE APPLICABLE)"
                    marathi="ड. व्यावसायिक भागीदारांचा तपशील (लागू असल्यास)"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Enter Number of Partners"
                      marathiLabel="भागीदारांची संख्या"
                      name="numberOfPartners"
                      nameMr="numberOfPartnersMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required={
                        values.businessType === "Partnership" ||
                        values.businessType === "Company"
                      }
                      maxLength={2}
                      translit="digits"
                    />

                    <SubSectionHeader
                      english="Provide Business Partner Name and Aadhaar Number / MahaSarathi ID:"
                      marathi="व्यावसायिक भागीदाराचे नाव व आधार क्रमांक / महा-सारथी आयडी नमूद करा:"
                    />

                    {partnerCount === 0 ? (
                      <div className="grid grid-cols-1 gap-2 border-b py-4 text-sm text-gray-500 md:grid-cols-2">
                        <span>
                          Enter the Number of Partners above to add partner
                          details.
                        </span>
                        <span>
                          भागीदाराचा तपशील जोडण्यासाठी वर भागीदारांची संख्या
                          प्रविष्ट करा.
                        </span>
                      </div>
                    ) : (
                      Array.from({ length: partnerCount }, (_, idx) => {
                        const i = idx + 1;
                        return (
                          <React.Fragment key={i}>
                            <div className="border-b bg-gray-100 px-4 py-2 text-sm font-semibold text-[#083c76]">
                              Sr. No. {toMarathiDigits(i)} / अ.क्र.{" "}
                              {toMarathiDigits(i)}
                            </div>

                            <FieldPair
                              label={`Business Partner Name (${i})`}
                              marathiLabel={`भागीदाराचे नाव (${toMarathiDigits(i)})`}
                              name={`partnerName_${i}`}
                              nameMr={`partnerNameMr_${i}`}
                              values={values}
                              setFieldValue={setFieldValue}
                              required
                            />

                            <FieldPair
                              label={`Aadhaar Number / MahaSarathi ID (${i})`}
                              marathiLabel={`आधार क्रमांक / महा-सारथी आयडी (${toMarathiDigits(i)})`}
                              name={`partnerAadhaar_${i}`}
                              nameMr={`partnerAadhaarMr_${i}`}
                              values={values}
                              setFieldValue={setFieldValue}
                              required
                              maxLength={12}
                              translit="digits"
                            />
                          </React.Fragment>
                        );
                      })
                    )}
                  </div>
                </section>

                {/* ---------------------------------------------------- */}
                {/* E. DETAILS FOR RENEWAL (ONLY FOR RENEWAL)            */}
                {/* ---------------------------------------------------- */}
                {isRenewal && (
                  <section className="overflow-hidden rounded-md border">
                    <SectionHeader
                      english="E. DETAILS FOR RENEWAL (FILL ONLY FOR RENEWAL)"
                      marathi="इ. नूतनीकरणासाठी तपशील (फक्त नूतनीकरणासाठी)"
                    />

                    <div className="px-4 bg-gray-50">
                      <FieldPair
                        label="Existing Trade License Number"
                        marathiLabel="विद्यमान व्यापार परवाना क्रमांक"
                        name="existingLicenseNumber"
                        nameMr="existingLicenseNumberMr"
                        values={values}
                        setFieldValue={setFieldValue}
                        required
                      />

                      <FieldPair
                        label="Existing Trade License Expiry Date"
                        marathiLabel="विद्यमान व्यापार परवान्याची समाप्ती दिनांक"
                        name="existingLicenseExpiryDate"
                        nameMr="existingLicenseExpiryDateMr"
                        values={values}
                        setFieldValue={setFieldValue}
                        required
                        type="date"
                        translit="none"
                      />
                    </div>
                  </section>
                )}

                {/* ---------------------------------------------------- */}
                {/* F. SELF-DECLARATION AND UNDERTAKING                  */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="F. SELF-DECLARATION AND UNDERTAKING"
                    marathi="फ. स्वयं घोषणापत्र व हमीपत्र"
                  />

                  <div className="space-y-3 p-4">
                    {/* Intro paragraph – English */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                        <p className="mb-2 font-semibold">Self Declaration</p>
                        <p>
                          I, Shri/Smt./Ms.{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.applicantName || "____________"}
                          </span>
                          , aged{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.age || "____"}
                          </span>{" "}
                          years, residing at{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.address || "____________"}
                          </span>
                          , being the owner/proprietor/partner/authorised
                          representative of the establishment named{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.businessName || "____________"}
                          </span>
                          , situated at{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.businessPremisesAddress || "____________"}
                          </span>
                          , hereby solemnly declare as under:
                        </p>
                      </div>

                      {/* Intro paragraph – Marathi */}
                      <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                        <p className="mb-2 font-semibold">स्वयं घोषणापत्र</p>
                        <p>
                          मी, श्री. / श्रीमती / कु.{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.applicantNameMr || "____________"}
                          </span>
                          , वय{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.ageMr || "____"}
                          </span>{" "}
                          वर्षे, राहणार{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.addressMr || "____________"}
                          </span>
                          , हा / ही{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.businessNameMr || "____________"}
                          </span>{" "}
                          या आस्थापनेचा मालक / प्रोप्रायटर / भागीदार / अधिकृत
                          प्रतिनिधी असून, सदर आस्थापना{" "}
                          <span className="font-medium underline decoration-dotted">
                            {values.businessPremisesAddressMr || "____________"}
                          </span>{" "}
                          येथे स्थित आहे. याद्वारे मी खालीलप्रमाणे स्वयंघोषणा
                          करतो / करते की,
                        </p>
                      </div>
                    </div>

                    {/* 13 declaration points */}
                    {DECLARATION_POINTS.map((item, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 gap-3 border-b pb-3 md:grid-cols-2"
                      >
                        <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                          {item.en}
                        </p>
                        <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                          {item.mr}
                        </p>
                      </div>
                    ))}

                    {/* Closing line */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                        I hereby declare that the above statements are true and
                        correct to the best of my knowledge and belief and
                        nothing material has been concealed therefrom.
                      </p>
                      <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                        मी याद्वारे घोषित करतो / करते की, वरील सर्व विधाने
                        माझ्या माहितीप्रमाणे व विश्वासानुसार सत्य व अचूक असून,
                        कोणतीही महत्त्वाची माहिती लपवून ठेवलेली नाही.
                      </p>
                    </div>

                    {/* Signature block – auto‑populated from form values */}
                    <SubSectionHeader
                      english="Signature / Declaration Details (auto‑populated from the application above)"
                      marathi="स्वाक्षरी / घोषणा तपशील (वरील अर्जातील माहितीप्रमाणे स्वयंचलित)"
                    />

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="space-y-1 rounded-md border bg-gray-50 p-3 text-sm">
                        <p>
                          <span className="font-medium">Date:</span>{" "}
                          {values.applicationDate || "—"}
                        </p>
                        <p>
                          <span className="font-medium">
                            Name of Applicant:
                          </span>{" "}
                          {values.applicantName || "—"}
                        </p>
                        <p>
                          <span className="font-medium">Mobile Number:</span>{" "}
                          {values.mobileNumber || "—"}
                        </p>
                        <p>
                          <span className="font-medium">Name of Business:</span>{" "}
                          {values.businessName || "—"}
                        </p>
                        <p>
                          <span className="font-medium">
                            Trade / Business Activity Details:
                          </span>{" "}
                          {values.businessNature || "—"}
                        </p>
                      </div>

                      <div className="space-y-1 rounded-md border bg-gray-50 p-3 text-sm">
                        <p>
                          <span className="font-medium">दिनांक:</span>{" "}
                          {toMarathiDigits(values.applicationDate) || "—"}
                        </p>
                        <p>
                          <span className="font-medium">अर्जदाराचे नाव:</span>{" "}
                          {values.applicantNameMr || "—"}
                        </p>
                        <p>
                          <span className="font-medium">मोबाईल क्रमांक:</span>{" "}
                          {values.mobileNumberMr || "—"}
                        </p>
                        <p>
                          <span className="font-medium">
                            व्यवसाय / आस्थापनेचे नाव:
                          </span>{" "}
                          {values.businessNameMr || "—"}
                        </p>
                        <p>
                          <span className="font-medium">
                            व्यवसाय / व्यापार उपक्रमाचे स्वरूप व तपशील:
                          </span>{" "}
                          {values.businessNatureMr || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Guidance */}
                <p className="text-xs italic text-gray-500">
                  Applicant Guidance: Fields marked * are mandatory.
                  <br />
                  अर्जदारांसाठी सूचना: * अशी खूण असलेली क्षेत्रे अनिवार्य आहेत.
                </p>

                {/* Actions */}
                <div className="flex flex-wrap justify-center gap-3 pt-3">
                  <Button type="submit">Submit</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => resetForm()}
                  >
                    Reset
                  </Button>
                </div>
              </CardContent>
            </Card>
          </Form>
        );
      }}
    </Formik>
  );
};

export default TradeLicenseForm;
