import React, { useRef } from "react";
import { Formik, Form } from "formik";
import Swal from "sweetalert2";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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
/*  Options for radio groups                                           */
/* ------------------------------------------------------------------ */
const GENDER_OPTIONS = [
  ["Male", "Male", "पुरुष"],
  ["Female", "Female", "महिला"],
  ["Other", "Other", "इतर"],
];

const SITE_INSPECTION_OPTIONS = [
  ["Yes", "Yes", "होय"],
  ["No", "No", "नाही"],
];

const RECOMMENDATION_OPTIONS = [
  ["Recommended", "Recommended", "शिफारस करण्यात येत आहे"],
  ["Not Recommended", "Not Recommended", "शिफारस करण्यात येत नाही"],
];

const DECISION_OPTIONS = [
  ["Approved", "Approved", "मंजूर"],
  ["Rejected", "Rejected", "नामंजूर"],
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

  // A. Producer / Applicant Details
  aadhaarOrMahaSarathi: "",
  aadhaarOrMahaSarathiMr: "",
  gender: "",
  genderMr: "",
  applicantName: "",
  applicantNameMr: "",
  mobileNumber: "",
  mobileNumberMr: "",
  email: "",
  emailMr: "",

  // B. Production House Details
  productionHouseName: "",
  productionHouseNameMr: "",
  institutionAddress: "",
  institutionAddressMr: "",

  // C. Shooting Details
  nocFromDate: "",
  nocFromDateMr: "",
  nocToDate: "",
  nocToDateMr: "",
  shootingTimeFrom: "",
  shootingTimeFromMr: "",
  shootingTimeTo: "",
  shootingTimeToMr: "",
  movieLanguage: "",
  movieLanguageMr: "",
  shootingLocation: "",
  shootingLocationMr: "",

  // D. Declaration and Undertaking
  declarationRepName: "",
  declarationRepNameMr: "",
  declarationProductionHouse: "",
  declarationProductionHouseMr: "",
  place: "",
  placeMr: "",
  declarationDate: "",
  declarationDateMr: "",
  applicantSignature: "",
  applicantSignatureMr: "",
  declarationApplicantName: "",
  declarationApplicantNameMr: "",

  // E. For Office Use Only
  scrutinizedBy: "",
  scrutinizedByMr: "",
  siteInspectionRequired: "",
  siteInspectionRequiredMr: "",
  remarks: "",
  remarksMr: "",
  recommendation: "",
  recommendationMr: "",
  competentAuthorityDecision: "",
  competentAuthorityDecisionMr: "",
  competentAuthoritySignature: "",
  competentAuthoritySignatureMr: "",
  competentAuthorityDate: "",
  competentAuthorityDateMr: "",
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
/*  Section headers                                                    */
/* ------------------------------------------------------------------ */
const SectionHeader = ({ english, marathi }) => (
  <div className="grid grid-cols-1 gap-2 border-b bg-[#eef4fb] px-4 py-3 md:grid-cols-2">
    <h3 className="font-semibold text-[#083c76]">{english}</h3>
    <h3 className="font-semibold text-[#083c76]">{marathi}</h3>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */
const MovieShootingPermissionForm = () => {
  const handleSubmit = async (values) => {
    const requiredFields = [
      ["aadhaarOrMahaSarathi", "Please enter Aadhaar Number / MahaSarathi ID."],
      ["gender", "Please select Gender."],
      ["applicantName", "Please enter Producer / Applicant Name."],
      ["mobileNumber", "Please enter Mobile Number."],
      ["nocFromDate", "Please select NOC From Date."],
      ["nocToDate", "Please select NOC To Date."],
      ["shootingTimeFrom", "Please select Shooting Time From."],
      ["shootingTimeTo", "Please select Shooting Time To."],
      ["movieLanguage", "Please enter Language of Movie."],
      ["shootingLocation", "Please enter Shooting Location."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

    // Mobile: 10 digits
    if (!/^\d{10}$/.test(values.mobileNumber)) {
      await Swal.fire({
        text: "Please enter valid 10 digit Mobile Number.",
      });
      return;
    }

    // Aadhaar / MahaSarathi: if purely numeric, expect 12 digits
    if (
      /^\d+$/.test(values.aadhaarOrMahaSarathi) &&
      values.aadhaarOrMahaSarathi.length !== 12
    ) {
      await Swal.fire({
        text: "Please enter valid 12 digit Aadhaar Number.",
      });
      return;
    }

    // NOC date range check
    if (
      values.nocFromDate &&
      values.nocToDate &&
      values.nocToDate < values.nocFromDate
    ) {
      await Swal.fire({
        text: "NOC To Date cannot be before NOC From Date.",
      });
      return;
    }

    console.log("Movie Shooting Permission Application:", values);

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
      {({ values, setFieldValue, resetForm }) => (
        <Form className="w-full">
          <Card className="w-full overflow-hidden">
            <CardHeader className="border-b bg-white">
              <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                APPLICATION FOR MOVIE SHOOTING PERMISSION
              </CardTitle>
              <p className="text-center text-base font-semibold text-gray-700">
                चित्रपट चित्रीकरण परवानगीसाठी अर्ज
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
                </div>
              </section>

              {/* ---------------------------------------------------- */}
              {/* A. PRODUCER / APPLICANT DETAILS                      */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="A. PRODUCER / APPLICANT DETAILS"
                  marathi="अ. निर्माता / अर्जदाराचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Aadhaar Number / MahaSarathi ID"
                    marathiLabel="आधार क्रमांक / महा-सारथी आयडी"
                    name="aadhaarOrMahaSarathi"
                    nameMr="aadhaarOrMahaSarathiMr"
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
                    label="Producer / Applicant Name"
                    marathiLabel="निर्माता / अर्जदाराचे नाव"
                    name="applicantName"
                    nameMr="applicantNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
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

              {/* ---------------------------------------------------- */}
              {/* B. PRODUCTION HOUSE DETAILS                          */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="B. PRODUCTION HOUSE DETAILS"
                  marathi="ब. निर्मिती संस्थेचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Name of Institution / Company / Studio / Production House"
                    marathiLabel="संस्था / कंपनी / स्टुडिओ / निर्मिती संस्थेचे नाव"
                    name="productionHouseName"
                    nameMr="productionHouseNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Institution Address"
                    marathiLabel="संस्थेचा पत्ता"
                    name="institutionAddress"
                    nameMr="institutionAddressMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />
                </div>
              </section>

              {/* ---------------------------------------------------- */}
              {/* C. SHOOTING DETAILS                                  */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="C. SHOOTING DETAILS"
                  marathi="क. चित्रीकरणाचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="NOC Requested Period – From Date"
                    marathiLabel="ना-हरकत प्रमाणपत्रासाठी विनंती केलेला कालावधी – दिनांक पासून"
                    name="nocFromDate"
                    nameMr="nocFromDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    type="date"
                    translit="none"
                  />

                  <FieldPair
                    label="NOC Requested Period – To Date"
                    marathiLabel="ना-हरकत प्रमाणपत्रासाठी विनंती केलेला कालावधी – दिनांक पर्यंत"
                    name="nocToDate"
                    nameMr="nocToDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    type="date"
                    translit="none"
                  />

                  <FieldPair
                    label="Shooting Time – From"
                    marathiLabel="चित्रीकरणाची वेळ – पासून"
                    name="shootingTimeFrom"
                    nameMr="shootingTimeFromMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    type="time"
                    translit="none"
                  />

                  <FieldPair
                    label="Shooting Time – To"
                    marathiLabel="चित्रीकरणाची वेळ – पर्यंत"
                    name="shootingTimeTo"
                    nameMr="shootingTimeToMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    type="time"
                    translit="none"
                  />

                  <FieldPair
                    label="Language of Movie"
                    marathiLabel="चित्रपटाची भाषा"
                    name="movieLanguage"
                    nameMr="movieLanguageMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                  />

                  <FieldPair
                    label="Shooting Location (Enter exact place and particulars of the site)"
                    marathiLabel="चित्रीकरणाचे ठिकाण (चित्रीकरण होणाऱ्या जागेचा अचूक पत्ता व तपशील नमूद करावा)"
                    name="shootingLocation"
                    nameMr="shootingLocationMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    multiline
                  />
                </div>
              </section>

              {/* ---------------------------------------------------- */}
              {/* D. DECLARATION AND UNDERTAKING                       */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="D. DECLARATION AND UNDERTAKING"
                  marathi="ड. घोषणापत्र व हमीपत्र"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Authorized Representative Name"
                    marathiLabel="अधिकृत प्रतिनिधीचे नाव"
                    name="declarationRepName"
                    nameMr="declarationRepNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Production House / Company Name"
                    marathiLabel="निर्मिती संस्था / कंपनीचे नाव"
                    name="declarationProductionHouse"
                    nameMr="declarationProductionHouseMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  {/* Declaration text with dynamic values */}
                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-md bg-gray-50 p-3 text-sm leading-7">
                      <p>
                        I,{" "}
                        <span className="font-medium underline decoration-dotted">
                          {values.declarationRepName || "____________"}
                        </span>
                        , the authorized representative of{" "}
                        <span className="font-medium underline decoration-dotted">
                          {values.declarationProductionHouse || "____________"}
                        </span>{" "}
                        (Production House / Company Name), hereby declare that
                        the information provided in this application is true and
                        correct.
                      </p>
                      <p>
                        I undertake to comply with all applicable laws, rules
                        and conditions of the shooting permission, obtain all
                        required approvals, ensure public safety, avoid any
                        damage or inconvenience to public or private property,
                        and accept full responsibility for any violation or
                        liability arising from the shooting activities.
                      </p>
                    </div>

                    <div className="space-y-2 rounded-md bg-gray-50 p-3 text-sm leading-7">
                      <p>
                        मी,{" "}
                        <span className="font-medium underline decoration-dotted">
                          {values.declarationRepNameMr || "____________"}
                        </span>
                        ,{" "}
                        <span className="font-medium underline decoration-dotted">
                          {values.declarationProductionHouseMr ||
                            "____________"}
                        </span>{" "}
                        (निर्मिती संस्था / कंपनीचे नाव) यांचा अधिकृत प्रतिनिधी,
                        या अर्जामध्ये दिलेली सर्व माहिती सत्य व बरोबर असल्याचे
                        घोषित करतो / करते.
                      </p>
                      <p>
                        चित्रीकरण परवानगीसंदर्भातील लागू असलेले सर्व कायदे, नियम
                        व अटींचे पालन करण्याची, आवश्यक त्या सर्व परवानग्या
                        प्राप्त करण्याची, सार्वजनिक सुरक्षितता सुनिश्चित
                        करण्याची, सार्वजनिक किंवा खाजगी मालमत्तेचे कोणतेही
                        नुकसान होणार नाही अथवा नागरिकांना कोणताही त्रास होणार
                        नाही याची दक्षता घेण्याची हमी देतो / देते. तसेच
                        चित्रीकरणादरम्यान कोणत्याही नियमभंगामुळे किंवा
                        उद्भवणाऱ्या दायित्वासाठी संपूर्ण जबाबदारी स्वीकारतो /
                        स्वीकारते.
                      </p>
                    </div>
                  </div>

                  <FieldPair
                    label="Place"
                    marathiLabel="ठिकाण"
                    name="place"
                    nameMr="placeMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Date"
                    marathiLabel="दिनांक"
                    name="declarationDate"
                    nameMr="declarationDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    translit="none"
                  />

                  <FieldPair
                    label="Applicant Signature (type full name)"
                    marathiLabel="अर्जदाराची स्वाक्षरी (संपूर्ण नाव टाइप करा)"
                    name="applicantSignature"
                    nameMr="applicantSignatureMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="none"
                  />

                  <FieldPair
                    label="Applicant Name"
                    marathiLabel="अर्जदाराचे नाव"
                    name="declarationApplicantName"
                    nameMr="declarationApplicantNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />
                </div>
              </section>

              {/* ---------------------------------------------------- */}
              {/* E. FOR OFFICE USE ONLY                               */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="E. FOR OFFICE USE ONLY"
                  marathi="इ. केवळ कार्यालयीन वापरासाठी"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Scrutinized By"
                    marathiLabel="छाननी करणारे अधिकारी"
                    name="scrutinizedBy"
                    nameMr="scrutinizedByMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <RadioPair
                    enLabel="Site Inspection Required"
                    mrLabel="स्थळ पाहणी आवश्यक आहे"
                    nameEn="siteInspectionRequired"
                    nameMr="siteInspectionRequiredMr"
                    options={SITE_INSPECTION_OPTIONS}
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Remarks"
                    marathiLabel="शेरा"
                    name="remarks"
                    nameMr="remarksMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <RadioPair
                    enLabel="Recommendation"
                    mrLabel="शिफारस"
                    nameEn="recommendation"
                    nameMr="recommendationMr"
                    options={RECOMMENDATION_OPTIONS}
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <RadioPair
                    enLabel="Competent Authority's Decision"
                    mrLabel="सक्षम प्राधिकाऱ्याचा निर्णय"
                    nameEn="competentAuthorityDecision"
                    nameMr="competentAuthorityDecisionMr"
                    options={DECISION_OPTIONS}
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Signature of Competent Authority"
                    marathiLabel="सक्षम प्राधिकाऱ्याची स्वाक्षरी"
                    name="competentAuthoritySignature"
                    nameMr="competentAuthoritySignatureMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="none"
                  />

                  <FieldPair
                    label="Date"
                    marathiLabel="दिनांक"
                    name="competentAuthorityDate"
                    nameMr="competentAuthorityDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    translit="none"
                  />
                </div>
              </section>

              {/* Applicant Guidance */}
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
      )}
    </Formik>
  );
};

export default MovieShootingPermissionForm;
