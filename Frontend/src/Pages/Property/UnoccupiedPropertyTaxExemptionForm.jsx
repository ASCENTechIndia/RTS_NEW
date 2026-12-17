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

const initialValues = {
  // Application Details
  applicationNumber: "",
  applicationNumberMr: "",
  applicationDate: new Date().toISOString().split("T")[0],
  applicationDateMr: "",
  ulbName: "",
  ulbNameMr: "",

  // A. Owner Details
  ownerAadhaar: "",
  ownerAadhaarMr: "",
  ownerName: "",
  ownerNameMr: "",
  gender: "",
  genderMr: "",
  ownerMobile: "",
  ownerMobileMr: "",
  ownerEmail: "",
  ownerEmailMr: "",

  // B. Property Details
  propertyNumber: "",
  propertyNumberMr: "",
  waterNumber: "",
  waterNumberMr: "",
  propertyAddress: "",
  propertyAddressMr: "",
  propertyTypeConstruction: "",
  propertyTypeConstructionMr: "",
  propertyUsageType: "",
  propertyUsageTypeMr: "",
  electricityCompanyName: "",
  electricityCompanyNameMr: "",
  electricityConsumerNumber: "",
  electricityConsumerNumberMr: "",

  // C. Intimation and Vacancy Details
  acknowledgementNumber: "",
  acknowledgementNumberMr: "",
  nonOccupancyFrom: "",
  nonOccupancyFromMr: "",
  nonOccupancyTo: "",
  nonOccupancyToMr: "",

  // D. Self-Declaration - Intro
  declarantName: "",
  declarantNameMr: "",
  declarantAge: "",
  declarantAgeMr: "",
  declarantResidingAt: "",
  declarantResidingAtMr: "",

  // D.1 Property Details in Declaration
  upicNumber: "",
  upicNumberMr: "",
  declarationPropertyAddress: "",
  declarationPropertyAddressMr: "",
  declarationPropertyOwnerName: "",
  declarationPropertyOwnerNameMr: "",
  declarationPropertyType: "",
  declarationPropertyTypeMr: "",
  carpetArea: "",
  carpetAreaMr: "",

  // D. Footer / Acceptance
  declarationDate: new Date().toISOString().split("T")[0],
  declarationDateMr: "",
  declarationFullName: "",
  declarationFullNameMr: "",
  declarationMobile: "",
  declarationMobileMr: "",
  declarationPropertyNumber: "",
  declarationPropertyNumberMr: "",
  selfDeclarationAccepted: false,
};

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

const UnoccupiedPropertyTaxExemptionForm = () => {
  const handleSubmit = async (values) => {
    if (!/^\d{12}$/.test(values.ownerAadhaar)) {
      await Swal.fire({
        text: "Please enter valid 12 digit Owner Aadhaar Number.",
      });
      return;
    }

    if (!/^\d{10}$/.test(values.ownerMobile)) {
      await Swal.fire({
        text: "Please enter valid 10 digit Owner Mobile Number.",
      });
      return;
    }

    if (!values.selfDeclarationAccepted) {
      await Swal.fire({
        text: "Please read and accept the self-declaration.",
      });
      return;
    }

    console.log("Unoccupied Property Tax Exemption Application:", values);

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
                UNOCCUPIED PROPERTY TAX EXEMPTION – INTIMATION AND APPLICATION
              </CardTitle>
              <p className="text-center text-base font-semibold text-gray-700">
                रिक्त व वापराविना असलेल्या मालमत्तेची सूचना व मालमत्ता कर सवलत
                मिळण्यासाठी अर्ज
              </p>
              <p className="text-center text-sm font-medium text-gray-600">
                Municipal Corporation / Municipal Council | महानगरपालिका /
                नगरपरिषद
              </p>
            </CardHeader>

            <CardContent className="space-y-6 p-4 sm:p-5">
              {/* APPLICATION DETAILS */}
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

              {/* A. OWNER DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="A. OWNER DETAILS"
                  marathi="अ. मालकाचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Owner Aadhaar No. / MahaSarathi ID"
                    marathiLabel="मालकाचा आधार क्रमांक / महा-सारथी आयडी"
                    name="ownerAadhaar"
                    nameMr="ownerAadhaarMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={12}
                    translit="digits"
                  />

                  <FieldPair
                    label="Owner Name"
                    marathiLabel="मालकाचे नाव"
                    name="ownerName"
                    nameMr="ownerNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  {/* Gender */}
                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="font-medium">Gender</Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {["Male", "Female", "Other"].map((item) => (
                          <label
                            key={item}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="gender"
                              checked={values.gender === item}
                              onChange={() => setFieldValue("gender", item)}
                            />
                            {item}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="font-medium">लिंग</Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {[
                          ["Male", "पुरुष"],
                          ["Female", "महिला"],
                          ["Other", "इतर"],
                        ].map(([value, label]) => (
                          <label
                            key={value}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="genderMr"
                              checked={values.genderMr === value}
                              onChange={() => setFieldValue("genderMr", value)}
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <FieldPair
                    label="Owner Mobile No."
                    marathiLabel="मालकाचा मोबाईल क्रमांक"
                    name="ownerMobile"
                    nameMr="ownerMobileMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={10}
                    translit="digits"
                  />

                  <FieldPair
                    label="Owner Email ID"
                    marathiLabel="मालकाचा ई-मेल आयडी"
                    name="ownerEmail"
                    nameMr="ownerEmailMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="email"
                    translit="none"
                  />
                </div>
              </section>

              {/* B. PROPERTY DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="B. PROPERTY DETAILS"
                  marathi="ब. मालमत्तेचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Property Number"
                    marathiLabel="मालमत्ता क्रमांक"
                    name="propertyNumber"
                    nameMr="propertyNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />

                  <FieldPair
                    label="Water Number"
                    marathiLabel="पाणी ग्राहक क्रमांक"
                    name="waterNumber"
                    nameMr="waterNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />

                  <FieldPair
                    label="Property Address"
                    marathiLabel="मालमत्तेचा पत्ता"
                    name="propertyAddress"
                    nameMr="propertyAddressMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <FieldPair
                    label="Property Type / Construction Type"
                    marathiLabel="मालमत्तेचा प्रकार / बांधकामाचा प्रकार"
                    name="propertyTypeConstruction"
                    nameMr="propertyTypeConstructionMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Property Usage Type"
                    marathiLabel="मालमत्तेच्या वापराचा प्रकार"
                    name="propertyUsageType"
                    nameMr="propertyUsageTypeMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Electricity Company Name"
                    marathiLabel="वीज वितरण कंपनीचे नाव"
                    name="electricityCompanyName"
                    nameMr="electricityCompanyNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Electricity Consumer Number"
                    marathiLabel="वीज ग्राहक क्रमांक"
                    name="electricityConsumerNumber"
                    nameMr="electricityConsumerNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />
                </div>
              </section>

              {/* C. INTIMATION AND VACANCY DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="C. INTIMATION AND VACANCY DETAILS"
                  marathi="क. पूर्वसूचना व रिक्त कालावधीचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Acknowledgement Number received for Intimation for Tax Exemption for Unoccupied Property (if already intimated)"
                    marathiLabel="रिक्त मालमत्तेच्या कर सवलतीसाठी दिलेल्या पूर्वसूचनेचा पोचपावती क्रमांक (पूर्वसूचना दिली असल्यास)"
                    name="acknowledgementNumber"
                    nameMr="acknowledgementNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />

                  <FieldPair
                    label="Non-occupancy Period – From Date"
                    marathiLabel="मालमत्ता रिक्त असण्याचा कालावधी – दिनांक पासून"
                    name="nonOccupancyFrom"
                    nameMr="nonOccupancyFromMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    translit="none"
                  />

                  <FieldPair
                    label="Non-occupancy Period – To Date"
                    marathiLabel="मालमत्ता रिक्त असण्याचा कालावधी – दिनांक पर्यंत"
                    name="nonOccupancyTo"
                    nameMr="nonOccupancyToMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    translit="none"
                  />
                </div>
              </section>

              {/* D. SELF-DECLARATION */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="D. SELF-DECLARATION"
                  marathi="ड. स्वयंघोषणापत्र"
                />

                {/* Declaration Sub-header */}
                <div className="grid grid-cols-1 gap-2 border-b bg-gray-50 px-4 py-3 md:grid-cols-2">
                  <p className="text-sm font-semibold text-gray-800">
                    Regarding Unoccupied and Vacant Property for Claiming
                    Property Tax Remission / Refund
                  </p>
                  <p className="text-sm font-semibold text-gray-800">
                    मालमत्ता रिक्त व वापराविना असल्यामुळे मालमत्ता करात सवलत /
                    परतावा मिळण्याबाबत
                  </p>
                </div>

                <div className="px-4 bg-gray-50">
                  {/* Declarant Intro Fields */}
                  <FieldPair
                    label="I, Shri / Smt."
                    marathiLabel="मी, श्री. / श्रीमती"
                    name="declarantName"
                    nameMr="declarantNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Aged (years)"
                    marathiLabel="वय (वर्षे)"
                    name="declarantAge"
                    nameMr="declarantAgeMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={3}
                    translit="digits"
                  />

                  <FieldPair
                    label="Residing at"
                    marathiLabel="राहणार"
                    name="declarantResidingAt"
                    nameMr="declarantResidingAtMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <p className="rounded-md bg-gray-100 p-3 text-sm leading-7">
                      being the owner / person primarily liable for payment of
                      property tax in respect of the property mentioned below,
                      hereby solemnly declare as follows:
                    </p>
                    <p className="rounded-md bg-gray-100 p-3 text-sm leading-7">
                      खाली नमूद केलेल्या मालमत्तेचा कायदेशीर मालक / मालमत्ता कर
                      भरण्यास प्राथमिकदृष्ट्या जबाबदार व्यक्ती असून, याद्वारे
                      खालीलप्रमाणे स्वयंघोषणा करतो / करते की:
                    </p>
                  </div>
                </div>

                {/* D.1 Property Details */}
                <SubSectionHeader
                  english="1. Property details"
                  marathi="१. मालमत्तेचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Property Identification Number (UPIC)"
                    marathiLabel="मालमत्ता ओळख क्रमांक (UPIC)"
                    name="upicNumber"
                    nameMr="upicNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />

                  <FieldPair
                    label="Property Address"
                    marathiLabel="मालमत्तेचा संपूर्ण पत्ता"
                    name="declarationPropertyAddress"
                    nameMr="declarationPropertyAddressMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <FieldPair
                    label="Name of Property Owner"
                    marathiLabel="मालमत्ता धारकाचे नाव"
                    name="declarationPropertyOwnerName"
                    nameMr="declarationPropertyOwnerNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Property Type: Residential / Commercial / Other"
                    marathiLabel="मालमत्तेचा प्रकार: निवासी / वाणिज्यिक / इतर"
                    name="declarationPropertyType"
                    nameMr="declarationPropertyTypeMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Carpet Area (sq. m.)"
                    marathiLabel="कार्पेट क्षेत्रफळ (चौ.मी.)"
                    name="carpetArea"
                    nameMr="carpetAreaMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />
                </div>

                {/* D.2 Declaration regarding vacancy */}
                <SubSectionHeader
                  english="2. Declaration regarding vacancy"
                  marathi="२. मालमत्ता रिक्त असल्याबाबतची घोषणा"
                />

                <div className="space-y-3 p-4">
                  {[
                    {
                      en: "1. That I am the lawful owner / authorised representative of the above-mentioned property.",
                      mr: "१. मी उपरोक्त नमूद केलेल्या मालमत्तेचा कायदेशीर मालक / अधिकृत प्रतिनिधी आहे.",
                    },
                    {
                      en: `2. That the above-mentioned property will remain / has remained completely vacant and unoccupied from ${values.nonOccupancyFrom || "____"} to ${values.nonOccupancyTo || "____"}.`,
                      mr: `२. उपरोक्त नमूद केलेली मालमत्ता दिनांक ${values.nonOccupancyFromMr || toMarathiDigits(values.nonOccupancyFrom) || "____"} ते दिनांक ${values.nonOccupancyToMr || toMarathiDigits(values.nonOccupancyTo) || "____"} या कालावधीत पूर्णतः रिक्त व वापराविना राहणार आहे / राहिली आहे.`,
                    },
                    {
                      en: "3. That during the above-mentioned period, the property will not be / has not been occupied or used by me, my family members, tenants, licensees or any other person.",
                      mr: "३. सदर कालावधीत माझ्याकडून, माझ्या कुटुंबातील सदस्यांकडून, भाडेकरूंकडून, परवानाधारकांकडून किंवा अन्य कोणत्याही व्यक्तीकडून सदर मालमत्तेचा वापर करण्यात येणार नाही / आलेला नाही.",
                    },
                    {
                      en: "4. That the property will remain / has remained unproductive of rent during the said period and no rent, licence fee or other consideration will be / has been received.",
                      mr: "४. सदर कालावधीत मालमत्तेपासून कोणतेही भाडे उत्पन्न, परवाना शुल्क किंवा अन्य मोबदला प्राप्त होणार नाही / झालेला नाही.",
                    },
                    {
                      en: "5. That the property has not been / will not be let out to any tenant having a continuing right of occupation during the said period.",
                      mr: "५. सदर कालावधीत सतत भोगवट्याचा हक्क असलेल्या कोणत्याही भाडेकरूस मालमत्ता भाड्याने दिलेली नाही / दिली जाणार नाही.",
                    },
                    {
                      en: "6. That the property has not been / will not be furnished or reserved for my own occupation whenever required.",
                      mr: "६. आवश्यकतेनुसार स्वतःच्या वापरासाठी सदर मालमत्ता सुसज्ज किंवा राखीव ठेवलेली नाही / ठेवली जाणार नाही.",
                    },
                    {
                      en: "7. That no commercial, residential, industrial or other activity will be / has been carried out in the property during the declared vacancy period.",
                      mr: "७. घोषित रिक्त कालावधीत सदर मालमत्तेमध्ये कोणताही व्यावसायिक, निवासी, औद्योगिक अथवा अन्य प्रकारचा उपक्रम किंवा वापर करण्यात येणार नाही / आलेला नाही.",
                    },
                    {
                      en: "8. I undertake to immediately inform the ULB if the property is occupied, rented out or put to use.",
                      mr: "८. सदर मालमत्तेचा वापर सुरू झाल्यास, मालमत्ता भाड्याने दिल्यास किंवा अन्य प्रकारे वापरात आणल्यास स्थानिक स्वराज्य संस्थेस तात्काळ कळविण्याची मी हमी देतो / देते.",
                    },
                    {
                      en: "9. I understand that the ULB is entitled to verify the actual vacancy status through inspection and verification of relevant records.",
                      mr: "९. सदर मालमत्ता प्रत्यक्षात रिक्त व वापराविना असल्याबाबत स्थानिक स्वराज्य संस्थेस स्थळपाहणी तसेच संबंधित अभिलेखांची तपासणी व पडताळणी करण्याचा अधिकार आहे, याची मला जाणीव आहे.",
                    },
                    {
                      en: "10. I understand that any false declaration or suppression of material facts may result in rejection or withdrawal of the claim and appropriate legal action as per applicable law.",
                      mr: "१०. माझ्यामार्फत सादर केलेली घोषणा खोटी आढळल्यास अथवा महत्त्वाची वस्तुस्थिती लपविल्याचे निदर्शनास आल्यास, मालमत्ता कर सवलत / परताव्याचा दावा नामंजूर करणे किंवा मंजूर केलेली सवलत / परतावा रद्द करणे तसेच लागू कायद्यानुसार योग्य ती कायदेशीर कार्यवाही करण्यात येऊ शकते, याची मला जाणीव आहे.",
                    },
                    {
                      en: "11. I request the ULB to consider my application for admissible remission / refund of property tax in accordance with the Maharashtra Municipal Corporations Act, 1949, where applicable, or other applicable municipal legislation and relevant Taxation Rules.",
                      mr: "११. महाराष्ट्र महानगरपालिका अधिनियम, १९४९ (लागू असल्यास) किंवा अन्य लागू नगरपालिका अधिनियम व संबंधित कर आकारणी नियमांमधील तरतुदींनुसार अनुज्ञेय मालमत्ता कर सवलत / परतावा मंजूर करण्याबाबत माझ्या अर्जाचा विचार करण्यात यावा, अशी मी विनंती करतो / करते.",
                    },
                  ].map((item, index) => (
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

                  {/* Closing Declaration */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <p className="rounded-md bg-gray-100 p-3 text-sm leading-7">
                      I hereby declare that the information furnished above is
                      true and correct to the best of my knowledge and belief
                      and no material information has been concealed.
                    </p>
                    <p className="rounded-md bg-gray-100 p-3 text-sm leading-7">
                      मी याद्वारे घोषित करतो / करते की, वरील नमूद केलेली सर्व
                      माहिती माझ्या माहितीप्रमाणे व विश्वासानुसार सत्य व अचूक
                      असून, कोणतीही महत्त्वाची माहिती लपविलेली नाही.
                    </p>
                  </div>
                </div>

                {/* D Footer Fields */}
                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Date (as per application date)"
                    marathiLabel="दिनांक (अर्ज सादर केल्याचा दिनांक)"
                    name="declarationDate"
                    nameMr="declarationDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    translit="none"
                  />

                  <FieldPair
                    label="Full Name (as per application details)"
                    marathiLabel="अर्जदाराचे संपूर्ण नाव (अर्जानुसार)"
                    name="declarationFullName"
                    nameMr="declarationFullNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Mobile Number (as per application details)"
                    marathiLabel="मोबाईल क्रमांक (अर्जानुसार)"
                    name="declarationMobile"
                    nameMr="declarationMobileMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={10}
                    translit="digits"
                  />

                  <FieldPair
                    label="Property Number (as per application details)"
                    marathiLabel="मालमत्ता क्रमांक (अर्जानुसार)"
                    name="declarationPropertyNumber"
                    nameMr="declarationPropertyNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />
                </div>

                {/* Declaration Checkbox */}
                <div className="p-4">
                  <div className="flex items-start gap-3 rounded-md border p-4">
                    <input
                      type="checkbox"
                      id="selfDeclarationAccepted"
                      checked={values.selfDeclarationAccepted}
                      onChange={(e) =>
                        setFieldValue(
                          "selfDeclarationAccepted",
                          e.target.checked,
                        )
                      }
                      className="mt-1 h-4 w-4"
                    />
                    <div className="grid flex-1 grid-cols-1 gap-2 text-sm md:grid-cols-2">
                      <label
                        htmlFor="selfDeclarationAccepted"
                        className="cursor-pointer"
                      >
                        I have read and accepted the self-declaration.
                      </label>
                      <label
                        htmlFor="selfDeclarationAccepted"
                        className="cursor-pointer"
                      >
                        मी स्वयंघोषणापत्र वाचून स्वीकारले आहे.
                      </label>
                    </div>
                  </div>
                </div>
              </section>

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

export default UnoccupiedPropertyTaxExemptionForm;
