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

  // A. Modification Type and Existing Trade Details
  modificationType: "",
  modificationTypeMr: "",
  tradeLicenseNumber: "",
  tradeLicenseNumberMr: "",
  businessName: "",
  businessNameMr: "",
  natureOfBusiness: "",
  natureOfBusinessMr: "",
  ownershipDetails: "",
  ownershipDetailsMr: "",
  propertyNumber: "",
  propertyNumberMr: "",

  // B. Applicant Details
  applicantAadhaar: "",
  applicantAadhaarMr: "",
  applicantGender: "",
  applicantGenderMr: "",
  applicantName: "",
  applicantNameMr: "",
  email: "",
  emailMr: "",
  mobile: "",
  mobileMr: "",

  // C. Updated / New Business Details
  updatedTradeName: "",
  updatedTradeNameMr: "",
  updatedNatureOfTrade: "",
  updatedNatureOfTradeMr: "",
  updatePartnerCount: "",
  updatePartnerCountMr: "",
  updatedPartnerCount: "",
  updatedPartnerCountMr: "",
  updatePartnerNames: "",
  updatePartnerNamesMr: "",
  partnerAadhaar: "",
  partnerAadhaarMr: "",
  partnerName: "",
  partnerNameMr: "",
  tradeLicenseValidUpto: "",
  tradeLicenseValidUptoMr: "",

  // D. Aadhaar-Based OTP Verification
  aadhaarMobile: "",
  aadhaarMobileMr: "",
  applicantOtp: "",
  applicantOtpMr: "",
  partnerOtp: "",
  partnerOtpMr: "",

  // E. Self-Declaration and Undertaking
  applicantConsent: false,
  applicantSignature: "",
  applicantSignatureMr: "",
  signatureDate: new Date().toISOString().split("T")[0],
  signatureDateMr: "",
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

const TradeLicenseModificationForm = () => {
  const handleSubmit = async (values) => {
    const requiredFields = [
      ["modificationType", "Please select Type of Modification."],
      ["tradeLicenseNumber", "Please enter Trade License Number."],
      ["businessName", "Please enter Name of Business."],
      ["natureOfBusiness", "Please enter Nature of Business."],
      ["ownershipDetails", "Please enter Ownership Details of Business."],
      ["applicantGender", "Please select Gender of Applicant."],
      ["applicantName", "Please enter Name of Applicant."],
      ["mobile", "Please enter Mobile Number."],
      ["updatedTradeName", "Please enter Updated / New Trade Name."],
      ["updatedNatureOfTrade", "Please enter Updated Nature of Trade."],
      [
        "updatePartnerCount",
        "Please select whether you want to update Partner Count.",
      ],
      [
        "updatePartnerNames",
        "Please select whether you want to update Partner Name(s).",
      ],
      ["tradeLicenseValidUpto", "Please select Trade License Valid Upto date."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

    if (
      values.updatePartnerCount === "Yes" &&
      !String(values.updatedPartnerCount || "").trim()
    ) {
      await Swal.fire({
        text: "Please enter Updated Partner Count.",
      });
      return;
    }

    if (values.applicantAadhaar && !/^\d{12}$/.test(values.applicantAadhaar)) {
      await Swal.fire({
        text: "Please enter valid 12 digit Applicant Aadhaar Number.",
      });
      return;
    }

    if (!/^\d{10}$/.test(values.mobile)) {
      await Swal.fire({ text: "Please enter valid 10 digit Mobile Number." });
      return;
    }

    if (!values.applicantConsent) {
      await Swal.fire({
        text: "Please read and accept the self-declaration and undertaking.",
      });
      return;
    }

    console.log("Trade License Modification Application:", values);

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
                APPLICATION FOR TRADE LICENSE MODIFICATION
              </CardTitle>
              <p className="text-center text-base font-semibold text-gray-700">
                व्यापार परवाना तपशील दुरुस्ती / बदल अर्ज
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

              {/* A. MODIFICATION TYPE AND EXISTING TRADE DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="A. MODIFICATION TYPE AND EXISTING TRADE DETAILS"
                  marathi="अ. बदलाचा प्रकार व विद्यमान व्यापाराचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  {/* Type of Modification */}
                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="font-medium">
                        Type of Modification{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-col gap-2 pt-2">
                        {[
                          [
                            "Change in Name of Business",
                            "Change in Name of Business",
                          ],
                          ["Change in Business", "Change in Business"],
                          [
                            "Change in Ownership Details of Trade",
                            "Change in Ownership Details of Trade",
                          ],
                        ].map(([value, label]) => (
                          <label
                            key={value}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="modificationType"
                              checked={values.modificationType === value}
                              onChange={() =>
                                setFieldValue("modificationType", value)
                              }
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="font-medium">
                        बदलाचा प्रकार <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-col gap-2 pt-2">
                        {[
                          [
                            "Change in Name of Business",
                            "व्यवसायाच्या नावात बदल",
                          ],
                          ["Change in Business", "व्यवसायाच्या स्वरूपात बदल"],
                          [
                            "Change in Ownership Details of Trade",
                            "व्यापाराच्या मालकी तपशीलात बदल",
                          ],
                        ].map(([value, label]) => (
                          <label
                            key={value}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="modificationTypeMr"
                              checked={values.modificationTypeMr === value}
                              onChange={() =>
                                setFieldValue("modificationTypeMr", value)
                              }
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <FieldPair
                    label="Trade License Number"
                    marathiLabel="व्यापार परवाना क्रमांक"
                    name="tradeLicenseNumber"
                    nameMr="tradeLicenseNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    translit="digits"
                  />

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
                    label="Nature of Business"
                    marathiLabel="व्यवसायाचे स्वरूप"
                    name="natureOfBusiness"
                    nameMr="natureOfBusinessMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                  />

                  <FieldPair
                    label="Ownership Details of Business"
                    marathiLabel="व्यवसायाच्या मालकीचे तपशील"
                    name="ownershipDetails"
                    nameMr="ownershipDetailsMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                  />

                  <FieldPair
                    label="Property Number for which Trade License was Granted"
                    marathiLabel="ज्या मालमत्तेसाठी व्यापार परवाना मंजूर आहे तो मालमत्ता क्रमांक"
                    name="propertyNumber"
                    nameMr="propertyNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />
                </div>
              </section>

              {/* B. APPLICANT DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="B. APPLICANT DETAILS"
                  marathi="ब. अर्जदाराचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Applicant Aadhaar Number / MahaSarathi ID"
                    marathiLabel="अर्जदाराचा आधार क्रमांक / महा-सारथी आयडी"
                    name="applicantAadhaar"
                    nameMr="applicantAadhaarMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={12}
                    translit="digits"
                  />

                  {/* Gender of Applicant */}
                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="font-medium">
                        Gender of Applicant{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {["Male", "Female", "Other"].map((item) => (
                          <label
                            key={item}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="applicantGender"
                              checked={values.applicantGender === item}
                              onChange={() =>
                                setFieldValue("applicantGender", item)
                              }
                            />
                            {item}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="font-medium">
                        अर्जदाराचे लिंग <span className="text-red-500">*</span>
                      </Label>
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
                              name="applicantGenderMr"
                              checked={values.applicantGenderMr === value}
                              onChange={() =>
                                setFieldValue("applicantGenderMr", value)
                              }
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <FieldPair
                    label="Name of Applicant"
                    marathiLabel="अर्जदाराचे नाव"
                    name="applicantName"
                    nameMr="applicantNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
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

                  <FieldPair
                    label="Mobile Number"
                    marathiLabel="मोबाईल क्रमांक"
                    name="mobile"
                    nameMr="mobileMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    maxLength={10}
                    translit="digits"
                  />
                </div>
              </section>

              {/* C. UPDATED / NEW BUSINESS DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="C. UPDATED / NEW BUSINESS DETAILS"
                  marathi="क. अद्ययावत / नवीन व्यवसायाचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Updated / New Trade Name"
                    marathiLabel="अद्ययावत / नवीन व्यापाराचे नाव"
                    name="updatedTradeName"
                    nameMr="updatedTradeNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                  />

                  <FieldPair
                    label="Updated Nature of Trade (e.g., Oil Mill, Lodging, Saloon)"
                    marathiLabel="व्यवसायाचे अद्ययावत स्वरूप (उदा. तेल गिरणी, लॉजिंग, सलून)"
                    name="updatedNatureOfTrade"
                    nameMr="updatedNatureOfTradeMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                  />

                  {/* Want to Update Partner Count? */}
                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="font-medium">
                        Want to Update Partner Count?{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {["Yes", "No"].map((item) => (
                          <label
                            key={item}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="updatePartnerCount"
                              checked={values.updatePartnerCount === item}
                              onChange={() => {
                                setFieldValue("updatePartnerCount", item);
                                if (item === "No") {
                                  setFieldValue("updatedPartnerCount", "");
                                  setFieldValue("updatedPartnerCountMr", "");
                                }
                              }}
                            />
                            {item}
                          </label>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500">
                        (If Yes, fill next field; if No, proceed to partner
                        details)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label className="font-medium">
                        भागीदारांची संख्या अद्ययावत करायची आहे का?{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {[
                          ["Yes", "होय"],
                          ["No", "नाही"],
                        ].map(([value, label]) => (
                          <label
                            key={value}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="updatePartnerCountMr"
                              checked={values.updatePartnerCountMr === value}
                              onChange={() =>
                                setFieldValue("updatePartnerCountMr", value)
                              }
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500">
                        (होय असल्यास पुढील तपशील भरा; नाही असल्यास भागीदारांच्या
                        तपशीलाकडे जा)
                      </p>
                    </div>
                  </div>

                  <FieldPair
                    label="If Yes, Enter Updated Partner Count"
                    marathiLabel="होय असल्यास, भागीदारांची अद्ययावत संख्या नमूद करा"
                    name="updatedPartnerCount"
                    nameMr="updatedPartnerCountMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required={values.updatePartnerCount === "Yes"}
                    disabled={values.updatePartnerCount !== "Yes"}
                    maxLength={3}
                    translit="digits"
                  />

                  {/* Want to Update Partner Name(s)? */}
                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="font-medium">
                        Want to Update Partner Name(s)?{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {["Yes", "No"].map((item) => (
                          <label
                            key={item}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="updatePartnerNames"
                              checked={values.updatePartnerNames === item}
                              onChange={() =>
                                setFieldValue("updatePartnerNames", item)
                              }
                            />
                            {item}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="font-medium">
                        भागीदारांची नावे अद्ययावत करायची आहेत का?{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {[
                          ["Yes", "होय"],
                          ["No", "नाही"],
                        ].map(([value, label]) => (
                          <label
                            key={value}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="updatePartnerNamesMr"
                              checked={values.updatePartnerNamesMr === value}
                              onChange={() =>
                                setFieldValue("updatePartnerNamesMr", value)
                              }
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <FieldPair
                    label="Aadhaar Number of Each Partner (attach additional sheet if required)"
                    marathiLabel="प्रत्येक भागीदाराचा आधार क्रमांक (आवश्यक असल्यास अतिरिक्त पत्रक जोडा)"
                    name="partnerAadhaar"
                    nameMr="partnerAadhaarMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                    translit="digits"
                  />

                  <FieldPair
                    label="Name of Each Partner (attach additional sheet if required)"
                    marathiLabel="प्रत्येक भागीदाराचे नाव (आवश्यक असल्यास अतिरिक्त पत्रक जोडा)"
                    name="partnerName"
                    nameMr="partnerNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <FieldPair
                    label="Trade License Valid Upto"
                    marathiLabel="व्यापार परवान्याची वैधता दिनांक"
                    name="tradeLicenseValidUpto"
                    nameMr="tradeLicenseValidUptoMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    type="date"
                    translit="none"
                  />
                </div>
              </section>

              {/* D. AADHAAR-BASED OTP VERIFICATION */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="D. AADHAAR-BASED OTP VERIFICATION"
                  marathi="ड. आधार-आधारित ओटीपी पडताळणी"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Applicant Aadhaar-Linked Mobile Number"
                    marathiLabel="अर्जदाराचा आधार-संलग्न मोबाईल क्रमांक"
                    name="aadhaarMobile"
                    nameMr="aadhaarMobileMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={10}
                    translit="digits"
                  />

                  <FieldPair
                    label="OTP"
                    marathiLabel="ओटीपी"
                    name="applicantOtp"
                    nameMr="applicantOtpMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={6}
                    translit="digits"
                  />

                  <FieldPair
                    label="Partner Aadhaar OTP Verification (if applicable)"
                    marathiLabel="भागीदारांची आधार ओटीपी पडताळणी (लागू असल्यास)"
                    name="partnerOtp"
                    nameMr="partnerOtpMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />
                </div>
              </section>

              {/* E. SELF-DECLARATION AND UNDERTAKING */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="E. SELF-DECLARATION AND UNDERTAKING"
                  marathi="इ. स्वयंघोषणापत्र व हमीपत्र"
                />

                <div className="space-y-4 p-4">
                  {/* Intro */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                      I / We hereby consent, agree, undertake and declare that:
                    </p>
                    <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                      मी / आम्ही खालीलप्रमाणे संमती देतो / देते, सहमती दर्शवितो
                      / दर्शविते, हमी देतो / देते व घोषित करतो / करते की:
                    </p>
                  </div>

                  {/* Clause 1 */}
                  <div className="grid grid-cols-1 gap-3 border-b pb-3 md:grid-cols-2">
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      The information and documents provided in this application
                      are true and correct. I / We understand that if any
                      information or document is found to be incorrect or false,
                      I / We shall be liable for action as per applicable rules
                      and laws.
                    </p>
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      या अर्जामध्ये दिलेली माहिती व सादर केलेली कागदपत्रे खरी व
                      अचूक आहेत. कोणतीही माहिती किंवा कागदपत्रे चुकीची / खोटी
                      आढळल्यास लागू नियम व कायद्यांनुसार होणाऱ्या कारवाईस मी /
                      आम्ही पात्र राहू, याची मला / आम्हाला जाणीव आहे.
                    </p>
                  </div>

                  {/* Clause 2 */}
                  <div className="grid grid-cols-1 gap-3 border-b pb-3 md:grid-cols-2">
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      I / We undertake to use the trade premises and conduct the
                      business only for the purpose and nature stated in the
                      trade license / approved modification. If any unauthorised
                      use or deviation is noticed, I / We shall be liable for
                      action under applicable rules and laws.
                    </p>
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      व्यापार परवान्यात / मंजूर बदलामध्ये नमूद केलेल्या
                      उद्देशासाठी व व्यवसायाच्या स्वरूपानुसारच व्यापाराच्या
                      जागेचा वापर व व्यवसाय केला जाईल, अशी मी / आम्ही हमी देतो /
                      देते. अनधिकृत वापर किंवा मंजूर तपशीलांपासून विचलन आढळल्यास
                      लागू नियम व कायद्यांनुसार होणाऱ्या कारवाईस मी / आम्ही
                      पात्र राहू.
                    </p>
                  </div>

                  {/* Consent Checkbox */}
                  <div className="flex items-start gap-3 rounded-md border p-4">
                    <input
                      type="checkbox"
                      id="applicantConsent"
                      checked={values.applicantConsent}
                      onChange={(e) =>
                        setFieldValue("applicantConsent", e.target.checked)
                      }
                      className="mt-1 h-4 w-4"
                    />
                    <div className="grid flex-1 grid-cols-1 gap-2 text-sm md:grid-cols-2">
                      <label
                        htmlFor="applicantConsent"
                        className="cursor-pointer"
                      >
                        Applicant Consent{" "}
                        <span className="text-red-500">*</span> : I / We have
                        read and accepted the above declaration.
                      </label>
                      <label
                        htmlFor="applicantConsent"
                        className="cursor-pointer"
                      >
                        अर्जदाराची संमती <span className="text-red-500">*</span>{" "}
                        : मी / आम्ही वरील घोषणापत्र वाचून स्वीकारले आहे.
                      </label>
                    </div>
                  </div>

                  {/* OTP Verification Note */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      <span className="font-semibold">
                        Aadhaar-based OTP Verification:
                      </span>{" "}
                      The applicant shall authenticate the application through
                      OTP sent to the Aadhaar-linked mobile number, as enabled
                      by the authorised service.
                    </p>
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      <span className="font-semibold">
                        आधार-आधारित ओटीपी पडताळणी:
                      </span>{" "}
                      अधिकृत सेवेद्वारे उपलब्ध करून दिल्यानुसार आधार-संलग्न
                      मोबाईल क्रमांकावर पाठविलेल्या ओटीपीद्वारे अर्जदाराने
                      प्रमाणीकरण करावे.
                    </p>
                  </div>

                  {/* Signature & Date */}
                  <div className="px-4 bg-gray-50 rounded-md border">
                    <FieldPair
                      label="Applicant Signature"
                      marathiLabel="अर्जदाराची स्वाक्षरी"
                      name="applicantSignature"
                      nameMr="applicantSignatureMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      translit="none"
                    />

                    <FieldPair
                      label="Date"
                      marathiLabel="दिनांक"
                      name="signatureDate"
                      nameMr="signatureDateMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      type="date"
                      translit="none"
                    />
                  </div>

                  {/* Guidance Note */}
                  <div className="grid grid-cols-1 gap-3 pt-2 text-xs text-gray-600 md:grid-cols-2">
                    <p className="rounded-md bg-gray-100 p-3 leading-6">
                      <span className="font-semibold">Applicant Guidance:</span>{" "}
                      Fields marked <span className="text-red-500">*</span> are
                      mandatory. Where partner details are more than the space
                      provided, attach an additional signed sheet. The online
                      portal may display partner fields based on the selected
                      Yes / No responses.
                    </p>
                    <p className="rounded-md bg-gray-100 p-3 leading-6">
                      <span className="font-semibold">
                        अर्जदारांसाठी सूचना:
                      </span>{" "}
                      <span className="text-red-500">*</span> अशी खूण असलेली
                      क्षेत्रे अनिवार्य आहेत. भागीदारांचे तपशील दिलेल्या
                      जागेपेक्षा अधिक असल्यास स्वाक्षरी केलेले अतिरिक्त पत्रक
                      जोडावे. होय / नाही या निवडीनुसार ऑनलाइन पोर्टलवर
                      भागीदारांची क्षेत्रे दर्शविली जाऊ शकतात.
                    </p>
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

export default TradeLicenseModificationForm;
