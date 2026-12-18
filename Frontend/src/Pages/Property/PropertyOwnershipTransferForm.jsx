
import React, { useRef, useEffect } from "react";
import { Formik, Form } from "formik";
import Swal from "sweetalert2";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// ----------------------------------------------------
// Initial Form Values
// ----------------------------------------------------

const initialValues = {
  applicationNumber: "",
  applicationDate: new Date().toISOString().split("T")[0],
  applicationDateMr: "",
  ulbName: "",
  ulbNameMr: "",

  // A. New Owner / Applicant Details
  identificationType: "AADHAAR",
  ownerId: "",
  ownerIdMr: "",
  ownerName: "",
  ownerNameMr: "",
  gender: "",
  mobileNumber: "",
  mobileNumberMr: "",
  email: "",
  emailMr: "",

  // B. Property and Transfer Details
  propertyTaxNumber: "",
  propertyTaxNumberMr: "",
  existingOwnerName: "",
  existingOwnerNameMr: "",
  transferType: "",
  registrationNumber: "",
  registrationNumberMr: "",
  existingDues: "",
  existingDuesMr: "",

  // C. Previous Owner Details
  previousOwnerId: "",
  previousOwnerIdMr: "",
  previousOwnerMobile: "",
  previousOwnerMobileMr: "",
  previousOwnerEmail: "",
  previousOwnerEmailMr: "",

  // D. Property Details
  zoneOffice: "",
  zoneOfficeMr: "",
  propertyUsage: "",
  propertyUsageMr: "",
  propertyAddress: "",
  propertyAddressMr: "",
  pinCode: "",
  pinCodeMr: "",
  landmark: "",
  landmarkMr: "",
  citySurveyNumber: "",
  citySurveyNumberMr: "",
  latitude: "",
  latitudeMr: "",
  longitude: "",
  longitudeMr: "",

  // E. Utility Connection Details
  electricityConsumerNumber: "",
  electricityConsumerNumberMr: "",
  waterConsumerNumber: "",
  waterConsumerNumberMr: "",
  waterConnectionType: "",

  // F. Documents
  saleDeed: null,
  tenementCertificate: null,
  legalHeirCertificate: null,
  deathCertificate: null,
  giftDeed: null,
  giftSupportingDocuments: null,
  authorityOrder: null,
  otherSupportingDocuments: null,
  additionalDocuments: [],

  // G. OTP Verification
  ownerOtp: "",
  ownerOtpMr: "",
  previousOwnerOtp: "",
  previousOwnerOtpMr: "",

  // H. Declaration
  declarationAccepted: false,
  declarationDate: "",
  declarationDateMr: "",
  applicantSignature: "",
  applicantSignatureMr: "",
};

// ----------------------------------------------------
// Marathi Transliteration Helpers
// ----------------------------------------------------

const DEVANAGARI_DIGITS = [
  "०", "१", "२", "३", "४",
  "५", "६", "७", "८", "९",
];

const toMarathiDigits = (str) =>
  String(str).replace(/\d/g, (digit) => DEVANAGARI_DIGITS[digit]);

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

    const response = await fetch(url);
    const data = await response.json();

    if (data[0] === "SUCCESS") {
      return data[1][0][1][0];
    }
  } catch (error) {
    console.error("Marathi transliteration failed:", error);
  }

  return null;
};

// ----------------------------------------------------
// Section Header
// ----------------------------------------------------

const SectionHeader = ({ english, marathi }) => (
  <div className="grid grid-cols-1 gap-2 border-b bg-[#eef4fb] px-4 py-3 md:grid-cols-2">
    <h3 className="font-semibold text-[#083c76]">
      {english}
    </h3>

    <h3 className="font-semibold text-[#083c76]">
      {marathi}
    </h3>
  </div>
);

// ----------------------------------------------------
// Reusable English / Marathi Field Pair
// ----------------------------------------------------

const FieldPair = ({
  label,
  marathiLabel,
  name,
  nameMr,
  values,
  setFieldValue,
  required = false,
  type = "text",
  multiline = false,
  maxLength,
  disabled = false,
  translit = "text",
  placeholder = "",
}) => {
  const timerRef = useRef(null);
  const requestIdRef = useRef(0);
  const marathiEditedRef = useRef(false);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const handleEnglishChange = (event) => {
    const value = event.target.value;

    setFieldValue(name, value);

    if (translit === "none" || disabled || marathiEditedRef.current) {
      return;
    }

    if (translit === "digits") {
      setFieldValue(nameMr, toMarathiDigits(value));
      return;
    }

    clearTimeout(timerRef.current);

    const currentId = ++requestIdRef.current;

    if (!value.trim()) {
      setFieldValue(nameMr, "");
      marathiEditedRef.current = false;
      return;
    }

    timerRef.current = setTimeout(async () => {
      const result = await transliterateToMarathi(value);

      if (
        result !== null &&
        currentId === requestIdRef.current
      ) {
        setFieldValue(nameMr, result);
      }
    }, 400);
  };

  const handleMarathiChange = (event) => {
    const value = event.target.value;

    setFieldValue(nameMr, value);
    marathiEditedRef.current = value.trim() !== "";
  };

  const Control = multiline ? Textarea : Input;

  return (
    <div className="grid grid-cols-1 gap-4 border-b py-3 md:grid-cols-2">

      {/* English Field */}

      <div className="min-w-0 space-y-2">
        <Label className="leading-5 whitespace-nowrap">
          {label}
          {required && (
            <span className="text-red-500"> *</span>
          )}
        </Label>

        <Control
          type={multiline ? undefined : type}
          value={values[name] || ""}
          disabled={disabled}
          maxLength={maxLength}
          placeholder={placeholder || `Enter ${label}`}
          onChange={handleEnglishChange}
          className="bg-white"
        />
      </div>

      {/* Marathi Field */}

      <div className="min-w-0 space-y-2">
        <Label className="leading-5 whitespace-nowrap">
          {marathiLabel}
          {required && (
            <span className="text-red-500"> *</span>
          )}
        </Label>

        <Control
          type={
            multiline
              ? undefined
              : type === "number"
                ? "text"
                : type
          }
          value={values[nameMr] || ""}
          disabled={disabled}
          maxLength={maxLength}
          placeholder={`${marathiLabel} प्रविष्ट करा`}
          onChange={handleMarathiChange}
          className="bg-white"
        />
      </div>
    </div>
  );
};

// ----------------------------------------------------
// Reusable Radio / Choice Pair
// ----------------------------------------------------

const ChoicePair = ({
  label,
  marathiLabel,
  name,
  values,
  setFieldValue,
  options,
  required = false,
}) => (
  <div className="grid grid-cols-1 gap-4 border-b py-3 md:grid-cols-2">

    {/* English Options */}

    <div className="min-w-0 space-y-2">
      <Label className="leading-5 whitespace-nowrap">
        {label}
        {required && (
          <span className="text-red-500"> *</span>
        )}
      </Label>

      <div className="flex flex-wrap gap-4 rounded-md border bg-white p-3">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={values[name] === option.value}
              onChange={() => setFieldValue(name, option.value)}
            />

            {option.en}
          </label>
        ))}
      </div>
    </div>

    {/* Marathi Options */}

    <div className="min-w-0 space-y-2">
      <Label className="leading-5 whitespace-nowrap">
        {marathiLabel}
        {required && (
          <span className="text-red-500"> *</span>
        )}
      </Label>

      <div className="flex flex-wrap gap-4 rounded-md border bg-white p-3">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2 text-sm"
          >
            <input
              type="radio"
              name={`${name}-mr`}
              checked={values[name] === option.value}
              onChange={() => setFieldValue(name, option.value)}
            />

            {option.mr}
          </label>
        ))}
      </div>
    </div>
  </div>
);

// ----------------------------------------------------
// Reusable Select Pair
// ----------------------------------------------------

const SelectPair = ({
  label,
  marathiLabel,
  name,
  values,
  setFieldValue,
  options,
  required = false,
  disabled = false,
}) => (
  <div className="grid grid-cols-1 gap-4 border-b py-3 md:grid-cols-2">

    <div className="min-w-0 space-y-2">
      <Label className="leading-5">
        {label}
        {required && (
          <span className="text-red-500"> *</span>
        )}
      </Label>

      <select
        value={values[name] || ""}
        onChange={(event) =>
          setFieldValue(name, event.target.value)
        }
        disabled={disabled}
        className="h-10 w-full rounded-md border bg-white px-3 text-sm"
      >
        <option value="">Select</option>

        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.en}
          </option>
        ))}
      </select>
    </div>

    <div className="min-w-0 space-y-2">
      <Label className="leading-5">
        {marathiLabel}
        {required && (
          <span className="text-red-500"> *</span>
        )}
      </Label>

      <select
        value={values[name] || ""}
        onChange={(event) =>
          setFieldValue(name, event.target.value)
        }
        disabled={disabled}
        className="h-10 w-full rounded-md border bg-white px-3 text-sm"
      >
        <option value="">निवडा</option>

        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.mr}
          </option>
        ))}
      </select>
    </div>
  </div>
);

// ----------------------------------------------------
// Reusable Document Upload Pair
// ----------------------------------------------------

const DocumentUploadPair = ({
  label,
  marathiLabel,
  name,
  values,
  setFieldValue,
  required = false,
}) => (
  <div className="grid grid-cols-1 gap-4 border-b py-3 md:grid-cols-2">

    <div className="min-w-0 space-y-2">
      <Label className="leading-5">
        {label}
        {required && (
          <span className="text-red-500"> *</span>
        )}
      </Label>

      <Input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={(event) =>
          setFieldValue(
            name,
            event.currentTarget.files?.[0] || null
          )
        }
        className="bg-white"
      />

      {values[name] && (
        <p className="text-xs text-green-700">
          Selected: {values[name].name}
        </p>
      )}
    </div>

    <div className="min-w-0 space-y-2">
      <Label className="leading-5">
        {marathiLabel}
        {required && (
          <span className="text-red-500"> *</span>
        )}
      </Label>

      <div className="flex min-h-10 items-center rounded-md border bg-white px-3 text-sm text-gray-600">
        {values[name]
          ? values[name].name
          : "कागदपत्राची प्रत अपलोड करा"}
      </div>
    </div>
  </div>
);

// ----------------------------------------------------
// Declaration Row
// ----------------------------------------------------

const DeclarationRow = ({
  english,
  marathi,
  number,
}) => (
  <div className="grid grid-cols-1 gap-3 border-b py-3 md:grid-cols-2">

    <p className="text-sm leading-6">
      {number && (
        <span className="font-semibold">{number}. </span>
      )}
      {english}
    </p>

    <p className="text-sm leading-6">
      {number && (
        <span className="font-semibold">{number}. </span>
      )}
      {marathi}
    </p>
  </div>
);

// ----------------------------------------------------
// Document Configuration
// ----------------------------------------------------

const documentOptions = {
  SALE: [
    {
      name: "saleDeed",
      en: "Registered Sale Deed",
      mr: "नोंदणीकृत खरेदीखत / विक्रीखत",
      required: true,
    },
    {
      name: "tenementCertificate",
      en: "Tenement Certificate / P.R. Card / Base Mutation Evidence",
      mr: "भोगवटा प्रमाणपत्र / मालमत्ता पत्रक (P.R. Card) / फेरफारासाठी आधारभूत पुरावा",
      required: false,
    },
  ],

  INHERITANCE: [
    {
      name: "legalHeirCertificate",
      en: "Legal Heir Certificate",
      mr: "वारस प्रमाणपत्र",
      required: true,
    },
    {
      name: "deathCertificate",
      en: "Death Certificate / Supporting Evidence",
      mr: "मृत्यू प्रमाणपत्र / इतर पूरक पुरावा",
      required: false,
    },
  ],

  GIFT: [
    {
      name: "giftDeed",
      en: "Registered Gift Deed",
      mr: "नोंदणीकृत बक्षीसपत्र",
      required: true,
    },
    {
      name: "giftSupportingDocuments",
      en: "Supporting Documents",
      mr: "पूरक कागदपत्रे",
      required: false,
    },
  ],

  OTHER: [
    {
      name: "authorityOrder",
      en: "Court Order / Competent Authority Order",
      mr: "न्यायालयाचा आदेश / सक्षम प्राधिकाऱ्याचा आदेश",
      required: true,
    },
    {
      name: "otherSupportingDocuments",
      en: "Supporting Documents",
      mr: "पूरक कागदपत्रे",
      required: false,
    },
  ],
};

// ----------------------------------------------------
// Self Declaration
// ----------------------------------------------------

const declarations = [
  {
    en: "I/We declare that the information and documents submitted with this application are true, correct and complete to the best of my/our knowledge.",
    mr: "या अर्जासोबत सादर केलेली माहिती व कागदपत्रे माझ्या / आमच्या माहितीनुसार खरी, अचूक व पूर्ण आहेत, असे मी / आम्ही घोषित करतो / करतो.",
  },
  {
    en: "I/We confirm that I/We am/are the lawful owner(s) or legally authorised applicant(s) for the property for which ownership transfer is requested.",
    mr: "ज्या मालमत्तेच्या मालकी हक्क हस्तांतरणासाठी अर्ज केला आहे, त्या मालमत्तेचा / त्या मालमत्तेचे आम्ही कायदेशीर मालक किंवा अधिकृत अर्जदार आहोत, असे मी / आम्ही घोषित करतो / करतो.",
  },
  {
    en: "I/We have submitted all applicable documents relating to the transfer type selected in this application.",
    mr: "या अर्जामध्ये निवडलेल्या हस्तांतरणाच्या प्रकारानुसार लागू असलेली सर्व आवश्यक कागदपत्रे मी / आम्ही सादर केली आहेत.",
  },
  {
    en: "I/We understand that any pending property tax dues or other outstanding amounts shall be dealt with as per the applicable rules of the ULB.",
    mr: "मालमत्ता कराची थकबाकी किंवा इतर कोणतीही देय रक्कम स्थानिक स्वराज्य संस्थेच्या लागू नियमांनुसार भरावी लागेल, याची मला / आम्हाला जाणीव आहे.",
  },
  {
    en: "I/We shall be responsible for any incorrect, false or misleading information or documents submitted with this application.",
    mr: "या अर्जासोबत सादर केलेली कोणतीही माहिती किंवा कागदपत्रे चुकीची, खोटी किंवा दिशाभूल करणारी असल्यास त्याची संपूर्ण जबाबदारी माझी / आमची राहील.",
  },
  {
    en: "I/We understand that submission of this application does not automatically mean that the ownership transfer has been approved. The transfer will be recorded only after verification and approval by the competent ULB authority.",
    mr: "केवळ अर्ज सादर केल्याने मालकी हक्क हस्तांतरणास मंजुरी मिळाली असे समजले जाणार नाही. संबंधित स्थानिक स्वराज्य संस्थेच्या सक्षम प्राधिकाऱ्याकडून पडताळणी व मंजुरी मिळाल्यानंतरच हस्तांतरणाची नोंद केली जाईल, याची मला / आम्हाला जाणीव आहे.",
  },
  {
    en: "I/We agree to provide any additional information or documents required by the ULB for processing this application.",
    mr: "या अर्जाच्या प्रक्रियेसाठी स्थानिक स्वराज्य संस्थेने मागणी केल्यास आवश्यक ती अतिरिक्त माहिती किंवा कागदपत्रे सादर करण्यास मी / आम्ही सहमत आहोत.",
  },
  {
    en: "I/We understand that the ULB may reject or cancel this application if any discrepancy, misrepresentation or violation of applicable rules is found.",
    mr: "कोणतीही विसंगती, चुकीचे प्रतिपादन किंवा लागू नियमांचे उल्लंघन आढळल्यास स्थानिक स्वराज्य संस्था हा अर्ज नाकारू किंवा रद्द करू शकते, याची मला / आम्हाला जाणीव आहे.",
  },
  {
    en: "I/We have read and understood the above declaration and undertake to comply with all applicable rules, regulations and conditions prescribed by the ULB.",
    mr: "वरील स्वयंघोषणापत्र मी / आम्ही वाचून समजून घेतले आहे आणि स्थानिक स्वराज्य संस्थेने विहित केलेले सर्व लागू नियम, विनियम व अटींचे पालन करण्यास सहमत आहोत.",
  },
];

// ----------------------------------------------------
// Main Component
// ----------------------------------------------------

const PropertyOwnershipTransferForm = () => {

  // --------------------------------------------------
  // Submit Handler
  // --------------------------------------------------

  const handleSubmit = async (values) => {
    const requiredFields = [
      ["Owner ID", values.ownerId],
      ["Owner Name", values.ownerName],
      ["Owner Name in Marathi", values.ownerNameMr],
      ["Gender", values.gender],
      ["Mobile Number", values.mobileNumber],
      ["Property Tax Number", values.propertyTaxNumber],
      ["Transfer Type", values.transferType],
      ["Registration / Certificate / Order Number", values.registrationNumber],
      ["Previous Owner ID", values.previousOwnerId],
      ["Previous Owner Mobile Number", values.previousOwnerMobile],
      ["New Owner OTP", values.ownerOtp],
    ];

    for (const [label, value] of requiredFields) {
      if (!String(value || "").trim()) {
        await Swal.fire({
          icon: "warning",
          title: "Required Field",
          text: `Please enter ${label}.`,
        });
        return;
      }
    }

    // Mobile number validation
    if (!/^[6-9]\d{9}$/.test(values.mobileNumber)) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Mobile Number",
        text: "Please enter a valid 10-digit mobile number.",
      });
      return;
    }

    if (!/^[6-9]\d{9}$/.test(values.previousOwnerMobile)) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Previous Owner Mobile Number",
        text: "Please enter a valid 10-digit mobile number.",
      });
      return;
    }

    // Aadhaar validation only when Aadhaar is selected
    if (
      values.identificationType === "AADHAAR" &&
      !/^\d{12}$/.test(values.ownerId)
    ) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Aadhaar Number",
        text: "Please enter a valid 12-digit Aadhaar number.",
      });
      return;
    }

    // OTP validation
    if (!/^\d{6}$/.test(values.ownerOtp)) {
      Swal.fire({
        icon: "warning",
        title: "Invalid OTP",
        text: "Please enter a valid 6-digit New Owner OTP.",
      });
      return;
    }

    // Previous owner OTP for Sale / Gift
    if (
      ["SALE", "GIFT"].includes(values.transferType) &&
      values.previousOwnerOtp &&
      !/^\d{6}$/.test(values.previousOwnerOtp)
    ) {
      Swal.fire({
        icon: "warning",
        title: "Invalid OTP",
        text: "Please enter a valid 6-digit Previous Owner OTP.",
      });
      return;
    }

    // Mandatory transfer document validation
    const applicableDocuments =
      documentOptions[values.transferType] || [];

    const missingDocument = applicableDocuments.find(
      (document) =>
        document.required && !values[document.name]
    );

    if (missingDocument) {
      Swal.fire({
        icon: "warning",
        title: "Required Document Missing",
        text: `Please upload ${missingDocument.en}.`,
      });
      return;
    }

    if (!values.declarationAccepted) {
      Swal.fire({
        icon: "warning",
        title: "Declaration Required",
        text: "Please accept the Self-Declaration and Undertaking.",
      });
      return;
    }

    // ------------------------------------------------
    // API Integration Point
    // ------------------------------------------------
    //
    // Use FormData for document uploads.
    //
    // const formData = new FormData();
    //
    // Object.entries(values).forEach(([key, value]) => {
    //   if (
    //     value !== null &&
    //     key !== "additionalDocuments" &&
    //     !(value instanceof File)
    //   ) {
    //     formData.append(key, value);
    //   }
    // });
    //
    // Object.entries(documentOptions).forEach(() => {});
    //
    // applicableDocuments.forEach((document) => {
    //   if (values[document.name]) {
    //     formData.append(document.name, values[document.name]);
    //   }
    // });
    //
    // if (values.additionalDocuments.length) {
    //   values.additionalDocuments.forEach((file) => {
    //     formData.append("additionalDocuments", file);
    //   });
    // });
    //
    // Call your API here.
    // Example:
    // await apiClient.post("/property/ownership-transfer", formData);
    //

    console.log("Property Ownership Transfer Form:", values);

    Swal.fire({
      icon: "success",
      title: "Form Validated Successfully",
      text: "All required fields and documents have been validated. Connect the submission API to save the application.",
    });
  };

  // --------------------------------------------------
  // Reset Handler
  // --------------------------------------------------

  const handleReset = async (resetForm) => {
    const result = await Swal.fire({
      title: "Are you sure?",
      text: "All entered information will be cleared.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, Reset",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      resetForm();
    }
  };

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <Card className="w-full shadow-sm">

      <CardHeader className="border-b bg-white text-center">
        <CardTitle className="text-xl font-bold text-[#083c76] md:text-2xl">
          PROPERTY OWNERSHIP TRANSFER APPLICATION
        </CardTitle>

        <p className="text-lg font-semibold text-gray-700">
          मालमत्ता मालकी हक्क हस्तांतरण अर्ज
        </p>

        <p className="text-sm text-gray-600">
          Municipal Corporation / Municipal Council
        </p>

        <p className="text-sm text-gray-600">
          महानगरपालिका / नगरपरिषद
        </p>
      </CardHeader>

      <CardContent className="p-3 md:p-5">

        <Formik
          initialValues={initialValues}
          onSubmit={handleSubmit}
        >
          {({
            values,
            setFieldValue,
            resetForm,
          }) => {

            const currentDocuments =
              documentOptions[values.transferType] || [];

            return (
              <Form className="space-y-5">

                {/* APPLICATION DETAILS */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="APPLICATION DETAILS"
                    marathi="अर्जाचा तपशील"
                  />

                  <div className="bg-gray-50 px-4">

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

                  </div>
                </section>

                {/* A. NEW OWNER DETAILS */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="A. NEW OWNER / APPLICANT DETAILS"
                    marathi="अ. नवीन मालक / अर्जदाराचा तपशील"
                  />

                  <div className="bg-gray-50 px-4">

                    <ChoicePair
                      label="Identification Type"
                      marathiLabel="ओळखपत्राचा प्रकार"
                      name="identificationType"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      options={[
                        {
                          value: "AADHAAR",
                          en: "Aadhaar",
                          mr: "आधार",
                        },
                        {
                          value: "MAHASARATHI",
                          en: "MahaSarathi ID",
                          mr: "महा-सारथी आयडी",
                        },
                      ]}
                    />

                    <FieldPair
                      label="Aadhaar Number / MahaSarathi ID"
                      marathiLabel="आधार क्रमांक / महा-सारथी आयडी"
                      name="ownerId"
                      nameMr="ownerIdMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={
                        values.identificationType === "AADHAAR"
                          ? 12
                          : undefined
                      }
                      translit="digits"
                    />

                    <FieldPair
                      label="Owner's Full Name"
                      marathiLabel="मालकाचे संपूर्ण नाव"
                      name="ownerName"
                      nameMr="ownerNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <ChoicePair
                      label="Gender"
                      marathiLabel="लिंग"
                      name="gender"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      options={[
                        {
                          value: "MALE",
                          en: "Male",
                          mr: "पुरुष",
                        },
                        {
                          value: "FEMALE",
                          en: "Female",
                          mr: "महिला",
                        },
                        {
                          value: "OTHER",
                          en: "Other",
                          mr: "इतर",
                        },
                      ]}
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
                      label="Email ID"
                      marathiLabel="ई-मेल आयडी"
                      name="email"
                      nameMr="emailMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      type="email"
                      translit="none"
                    />

                  </div>
                </section>

                {/* B. PROPERTY AND TRANSFER DETAILS */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="B. PROPERTY AND TRANSFER DETAILS"
                    marathi="ब. मालमत्ता व हस्तांतरणाचा तपशील"
                  />

                  <div className="bg-gray-50 px-4">

                    <FieldPair
                      label="Property Tax Number"
                      marathiLabel="मालमत्ता कर क्रमांक"
                      name="propertyTaxNumber"
                      nameMr="propertyTaxNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

                    <FieldPair
                      label="Existing Owner Name (System Prefetched)"
                      marathiLabel="विद्यमान मालकाचे नाव (प्रणालीतून प्राप्त)"
                      name="existingOwnerName"
                      nameMr="existingOwnerNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                    />

                    <ChoicePair
                      label="Property Transfer Type"
                      marathiLabel="मालमत्ता हस्तांतरणाचा प्रकार"
                      name="transferType"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      options={[
                        {
                          value: "SALE",
                          en: "Sale",
                          mr: "विक्री",
                        },
                        {
                          value: "INHERITANCE",
                          en: "Inheritance",
                          mr: "वारसा",
                        },
                        {
                          value: "GIFT",
                          en: "Gift Deed",
                          mr: "बक्षीसपत्र",
                        },
                        {
                          value: "OTHER",
                          en: "Other",
                          mr: "इतर",
                        },
                      ]}
                    />

                    <FieldPair
                      label="IGR Registration / Legal Heir Certificate / Authority Order No."
                      marathiLabel="नोंदणी महानिरीक्षक (IGR) नोंदणी / वारस प्रमाणपत्र / प्राधिकरण आदेश क्र."
                      name="registrationNumber"
                      nameMr="registrationNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="none"
                    />

                    <FieldPair
                      label="Existing Property Tax Dues (System Prefetched)"
                      marathiLabel="मालमत्तेची विद्यमान कर थकबाकी (प्रणालीतून प्राप्त)"
                      name="existingDues"
                      nameMr="existingDuesMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      translit="none"
                    />

                  </div>
                </section>

                {/* C. PREVIOUS OWNER DETAILS */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="C. PREVIOUS OWNER DETAILS"
                    marathi="क. पूर्वीच्या मालकाचा तपशील"
                  />

                  <div className="bg-gray-50 px-4">

                    <FieldPair
                      label="Previous Owner Aadhaar / MahaSarathi ID"
                      marathiLabel="पूर्वीच्या मालकाचा आधार / महा-सारथी आयडी"
                      name="previousOwnerId"
                      nameMr="previousOwnerIdMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

                    <FieldPair
                      label="Previous Owner Mobile Number"
                      marathiLabel="पूर्वीच्या मालकाचा मोबाईल क्रमांक"
                      name="previousOwnerMobile"
                      nameMr="previousOwnerMobileMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={10}
                      translit="digits"
                    />

                    <FieldPair
                      label="Previous Owner Email ID"
                      marathiLabel="पूर्वीच्या मालकाचा ई-मेल आयडी"
                      name="previousOwnerEmail"
                      nameMr="previousOwnerEmailMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      type="email"
                      translit="none"
                    />

                  </div>
                </section>

                {/* D. PROPERTY DETAILS */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="D. PROPERTY DETAILS (PREFETCHED FROM MUNICIPAL RECORDS)"
                    marathi="ड. मालमत्तेचा तपशील (महानगरपालिका / नगरपरिषद अभिलेखातून प्राप्त)"
                  />

                  <div className="bg-gray-50 px-4">

                    <FieldPair
                      label="Zone Office"
                      marathiLabel="विभागीय कार्यालय / झोन कार्यालय"
                      name="zoneOffice"
                      nameMr="zoneOfficeMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                    />

                    <SelectPair
                      label="Property Usage"
                      marathiLabel="मालमत्तेचा वापर"
                      name="propertyUsage"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      options={[
                        {
                          value: "RESIDENTIAL",
                          en: "Residential",
                          mr: "निवासी",
                        },
                        {
                          value: "COMMERCIAL",
                          en: "Commercial",
                          mr: "व्यावसायिक",
                        },
                        {
                          value: "INDUSTRIAL",
                          en: "Industrial",
                          mr: "औद्योगिक",
                        },
                        {
                          value: "MIXED",
                          en: "Mixed Use",
                          mr: "मिश्र वापर",
                        },
                        {
                          value: "OTHER",
                          en: "Other",
                          mr: "इतर",
                        },
                      ]}
                    />

                    <FieldPair
                      label="Property Address"
                      marathiLabel="मालमत्तेचा पत्ता"
                      name="propertyAddress"
                      nameMr="propertyAddressMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      multiline
                      disabled
                    />

                    <FieldPair
                      label="PIN Code"
                      marathiLabel="पिन कोड"
                      name="pinCode"
                      nameMr="pinCodeMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      translit="digits"
                    />

                    <FieldPair
                      label="Landmark"
                      marathiLabel="जवळची प्रसिद्ध खूण"
                      name="landmark"
                      nameMr="landmarkMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                    />

                    <FieldPair
                      label="City Survey Number"
                      marathiLabel="सिटी सर्व्हे क्रमांक"
                      name="citySurveyNumber"
                      nameMr="citySurveyNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      translit="digits"
                    />

                    <FieldPair
                      label="Latitude"
                      marathiLabel="अक्षांश"
                      name="latitude"
                      nameMr="latitudeMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      translit="none"
                    />

                    <FieldPair
                      label="Longitude"
                      marathiLabel="रेखांश"
                      name="longitude"
                      nameMr="longitudeMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      translit="none"
                    />

                  </div>
                </section>

                {/* E. UTILITY CONNECTION DETAILS */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="E. UTILITY CONNECTION DETAILS"
                    marathi="इ. पायाभूत सुविधा / सेवा जोडणीचा तपशील"
                  />

                  <div className="bg-gray-50 px-4">

                    <FieldPair
                      label="Electricity Consumer Number"
                      marathiLabel="वीज ग्राहक क्रमांक"
                      name="electricityConsumerNumber"
                      nameMr="electricityConsumerNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      translit="digits"
                    />

                    <FieldPair
                      label="Water Consumer Number"
                      marathiLabel="पाणी ग्राहक क्रमांक"
                      name="waterConsumerNumber"
                      nameMr="waterConsumerNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

                    <ChoicePair
                      label="Water Connection Type"
                      marathiLabel="पाणी जोडणीचा प्रकार"
                      name="waterConnectionType"
                      values={values}
                      setFieldValue={setFieldValue}
                      options={[
                        {
                          value: "INDIVIDUAL",
                          en: "Individual",
                          mr: "वैयक्तिक",
                        },
                        {
                          value: "SOCIETY",
                          en: "High-rise Society",
                          mr: "उंच इमारत / गृहनिर्माण संस्था",
                        },
                        {
                          value: "OTHER",
                          en: "Other",
                          mr: "इतर",
                        },
                      ]}
                    />

                    <div className="grid grid-cols-1 gap-3 border-t py-3 md:grid-cols-2">
                      <p className="text-sm leading-6">
                        <strong>Note:</strong> For individual water
                        connections, the new owner's name may be updated
                        in the water database after approval. For
                        high-rise buildings / societies, only the
                        property tax bill owner's name may be changed,
                        as applicable under ULB rules.
                      </p>

                      <p className="border-t pt-3 text-sm leading-6 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                        <strong>टीप:</strong> वैयक्तिक पाणी जोडणीच्या
                        बाबतीत मंजुरीनंतर पाणी जोडणीच्या डेटाबेसमध्ये
                        नवीन मालकाचे नाव अद्ययावत केले जाऊ शकते.
                        उंच इमारती / गृहनिर्माण संस्थांच्या बाबतीत,
                        स्थानिक स्वराज्य संस्थेच्या लागू नियमांनुसार
                        केवळ मालमत्ता कर बिलावरील मालकाचे नाव बदलले
                        जाऊ शकते.
                      </p>
                    </div>

                  </div>
                </section>

                {/* F. DOCUMENT CHECKLIST AND UPLOAD */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="F. DOCUMENT CHECKLIST AND UPLOAD"
                    marathi="ई. कागदपत्रांची तपासणी सूची व अपलोड"
                  />

                  <div className="bg-gray-50 px-4">

                    {!values.transferType ? (
                      <div className="border-b py-4 text-sm text-gray-600">
                        <p>
                          Please select the Property Transfer Type
                          to view the applicable document checklist.
                        </p>

                        <p className="mt-2">
                          लागू कागदपत्रांची सूची पाहण्यासाठी
                          मालमत्ता हस्तांतरणाचा प्रकार निवडा.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="border-b py-3">
                          <p className="text-sm font-semibold text-[#083c76]">
                            Applicable Documents
                          </p>

                          <p className="text-sm text-gray-600">
                            लागू असलेली कागदपत्रे
                          </p>
                        </div>

                        {currentDocuments.map((document) => (
                          <DocumentUploadPair
                            key={document.name}
                            label={document.en}
                            marathiLabel={document.mr}
                            name={document.name}
                            values={values}
                            setFieldValue={setFieldValue}
                            required={document.required}
                          />
                        ))}
                      </>
                    )}

                    <DocumentUploadPair
                      label="Additional Supporting Documents"
                      marathiLabel="अतिरिक्त पूरक कागदपत्रे"
                      name="additionalSupportingDocument"
                      values={{
                        ...values,
                        additionalSupportingDocument:
                          values.additionalDocuments[0] || null,
                      }}
                      setFieldValue={(name, file) => {
                        setFieldValue(
                          "additionalDocuments",
                          file ? [file] : []
                        );
                      }}
                    />

                    <div className="grid grid-cols-1 gap-3 border-t py-3 md:grid-cols-2">
                      <p className="text-sm leading-6">
                        Upload clear and legible copies of all
                        applicable documents. The checklist should
                        change according to the selected transfer type.
                        Accepted formats: PDF, JPG and PNG.
                      </p>

                      <p className="border-t pt-3 text-sm leading-6 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                        लागू असलेल्या सर्व कागदपत्रांच्या स्पष्ट व
                        वाचनीय प्रती अपलोड कराव्यात. निवडलेल्या
                        हस्तांतरणाच्या प्रकारानुसार कागदपत्रांची
                        सूची बदलली पाहिजे. स्वीकार्य स्वरूप:
                        PDF, JPG आणि PNG.
                      </p>
                    </div>

                  </div>
                </section>

                {/* G. OTP VERIFICATION */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="G. OTP VERIFICATION"
                    marathi="फ. ओटीपी पडताळणी"
                  />

                  <div className="bg-gray-50 px-4">

                    <FieldPair
                      label="New Owner Mobile Number"
                      marathiLabel="नवीन मालकाचा मोबाईल क्रमांक"
                      name="mobileNumber"
                      nameMr="mobileNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      disabled
                      translit="none"
                    />

                    <FieldPair
                      label="New Owner OTP"
                      marathiLabel="नवीन मालकाचा ओटीपी"
                      name="ownerOtp"
                      nameMr="ownerOtpMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={6}
                      translit="digits"
                    />

                    {["SALE", "GIFT"].includes(values.transferType) && (
                      <>
                        <FieldPair
                          label="Previous Owner Mobile Number"
                          marathiLabel="पूर्वीच्या मालकाचा मोबाईल क्रमांक"
                          name="previousOwnerMobile"
                          nameMr="previousOwnerMobileMr"
                          values={values}
                          setFieldValue={setFieldValue}
                          disabled
                          translit="none"
                        />

                        <FieldPair
                          label="Previous Owner OTP (As per ULB Rules)"
                          marathiLabel="पूर्वीच्या मालकाचा ओटीपी (स्थानिक स्वराज्य संस्थेच्या नियमानुसार)"
                          name="previousOwnerOtp"
                          nameMr="previousOwnerOtpMr"
                          values={values}
                          setFieldValue={setFieldValue}
                          maxLength={6}
                          translit="digits"
                        />
                      </>
                    )}

                    <div className="grid grid-cols-1 gap-3 border-t py-3 md:grid-cols-2">
                      <p className="text-sm leading-6">
                        <strong>Important:</strong> New Owner OTP
                        verification is mandatory. Previous Owner OTP
                        may be applicable for Sale / Gift transfers
                        as per ULB rules. OTP must be verified through
                        the authorised service before submission.
                      </p>

                      <p className="border-t pt-3 text-sm leading-6 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                        <strong>महत्त्वाचे:</strong> नवीन मालकाची
                        ओटीपी पडताळणी अनिवार्य आहे. स्थानिक स्वराज्य
                        संस्थेच्या नियमानुसार विक्री / बक्षीसपत्र
                        हस्तांतरणासाठी पूर्वीच्या मालकाची ओटीपी
                        पडताळणी लागू असू शकते. अर्ज सादर करण्यापूर्वी
                        अधिकृत सेवेद्वारे ओटीपी पडताळणी करणे आवश्यक आहे.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 border-t py-3 md:grid-cols-2">
                      <p className="text-sm leading-6">
                        If the previous owner is deceased, unavailable
                        or legally exempt, the applicable ULB exception
                        procedure may be followed with supporting
                        documents.
                      </p>

                      <p className="border-t pt-3 text-sm leading-6 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                        पूर्वीचा मालक मृत असल्यास, उपलब्ध नसल्यास
                        किंवा कायदेशीररीत्या सूट असल्यास, आवश्यक
                        पूरक कागदपत्रांसह स्थानिक स्वराज्य संस्थेची
                        लागू अपवादात्मक प्रक्रिया अवलंबली जाऊ शकते.
                      </p>
                    </div>

                  </div>
                </section>

                {/* H. SELF DECLARATION */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="H. SELF-DECLARATION AND UNDERTAKING"
                    marathi="ग. स्वयंघोषणापत्र व हमीपत्र"
                  />

                  <div className="bg-gray-50 px-4">

                    <DeclarationRow
                      english="I/We hereby declare and undertake that:"
                      marathi="मी / आम्ही याद्वारे खालीलप्रमाणे घोषित करतो / करतो व हमी देतो / देतो की:"
                    />

                    {declarations.map((item, index) => (
                      <DeclarationRow
                        key={index}
                        number={index + 1}
                        english={item.en}
                        marathi={item.mr}
                      />
                    ))}

                    {/* Acceptance */}

                    <div className="grid grid-cols-1 gap-4 border-b py-4 md:grid-cols-2">

                      <label className="flex cursor-pointer items-start gap-2 text-sm leading-6">
                        <input
                          type="checkbox"
                          checked={values.declarationAccepted}
                          onChange={(event) =>
                            setFieldValue(
                              "declarationAccepted",
                              event.target.checked
                            )
                          }
                          className="mt-1 h-4 w-4"
                        />

                        <span>
                          <strong>Applicant Acceptance</strong>
                          <span className="text-red-500"> *</span>
                          <br />
                          I/We have read and accepted the
                          Self-Declaration and Undertaking.
                        </span>
                      </label>

                      <label className="flex cursor-pointer items-start gap-2 border-t pt-3 text-sm leading-6 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                        <input
                          type="checkbox"
                          checked={values.declarationAccepted}
                          onChange={(event) =>
                            setFieldValue(
                              "declarationAccepted",
                              event.target.checked
                            )
                          }
                          className="mt-1 h-4 w-4"
                        />

                        <span>
                          <strong>अर्जदाराची संमती</strong>
                          <span className="text-red-500"> *</span>
                          <br />
                          मी / आम्ही स्वयंघोषणापत्र व हमीपत्र
                          वाचून स्वीकारले आहे.
                        </span>
                      </label>

                    </div>

                    <FieldPair
                      label="Declaration Date"
                      marathiLabel="घोषणापत्राचा दिनांक"
                      name="declarationDate"
                      nameMr="declarationDateMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      type="date"
                      translit="none"
                    />

                    <FieldPair
                      label="Applicant Signature / Name"
                      marathiLabel="अर्जदाराची स्वाक्षरी / नाव"
                      name="applicantSignature"
                      nameMr="applicantSignatureMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      translit="none"
                    />

                  </div>
                </section>

                {/* APPLICANT GUIDANCE */}

                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="APPLICANT GUIDANCE"
                    marathi="अर्जदारांसाठी सूचना"
                  />

                  <div className="grid grid-cols-1 gap-3 bg-gray-50 px-4 py-3 md:grid-cols-2">

                    <p className="text-sm leading-6">
                      Fields marked * are mandatory. Verify all
                      prefetched property details before submitting
                      the application. Upload clear copies of
                      applicable documents. The application will
                      be processed after document and OTP
                      verification by the concerned authority.
                    </p>

                    <p className="border-t pt-3 text-sm leading-6 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                      * अशी खूण असलेली क्षेत्रे अनिवार्य आहेत.
                      अर्ज सादर करण्यापूर्वी प्रणालीतून प्राप्त
                      झालेला मालमत्तेचा तपशील तपासावा. लागू
                      असलेल्या कागदपत्रांच्या स्पष्ट प्रती अपलोड
                      कराव्यात. संबंधित प्राधिकरणाकडून कागदपत्रे
                      व ओटीपी पडताळणी झाल्यानंतर अर्जावर
                      कार्यवाही केली जाईल.
                    </p>

                  </div>
                </section>

                {/* SUBMIT AND RESET BUTTONS */}

                <div className="flex flex-wrap justify-center gap-3 pt-3">

                  <Button
                    type="submit"
                    className="bg-[#083c76] hover:bg-[#062d5a]"
                  >
                    Submit / सबमिट
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleReset(resetForm)}
                  >
                    Reset / रीसेट
                  </Button>

                </div>

              </Form>
            );
          }}
        </Formik>

      </CardContent>
    </Card>
  );
};

export default PropertyOwnershipTransferForm;
