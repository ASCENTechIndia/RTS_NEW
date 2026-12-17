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

const REASSESSMENT_REASONS = [
  ["areaIncrease", "Area increase", "क्षेत्रफळात वाढ"],
  ["areaDecrease", "Area decrease", "क्षेत्रफळात घट"],
  ["changeInUse", "Change in use", "वापरात बदल"],
  ["subdivision", "Subdivision", "उपविभाजन"],
];

const PROPERTY_USAGE_OPTIONS = [
  ["Residential", "निवासी"],
  ["Commercial", "व्यावसायिक"],
  ["Industrial", "औद्योगिक"],
  ["Mixed Use", "मिश्र वापर"],
  ["Other", "इतर"],
];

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
  gender: "",
  genderMr: "",
  ownerFullName: "",
  ownerFullNameMr: "",
  ownerMobile: "",
  ownerMobileMr: "",
  email: "",
  emailMr: "",

  // B. Property and Reassessment Details
  propertyCategory: "",
  propertyCategoryMr: "",
  reassessmentReasons: [],
  reassessmentReasonsMr: [],
  propertyNumber: "",
  propertyNumberMr: "",
  propertyAddress: "",
  propertyAddressMr: "",
  latitude: "",
  latitudeMr: "",
  longitude: "",
  longitudeMr: "",
  previousArea: "",
  previousAreaMr: "",
  revisedArea: "",
  revisedAreaMr: "",
  igrOrderNumber: "",
  igrOrderNumberMr: "",

  // C. Change in Use (If Applicable)
  previousUsage: "",
  previousUsageMr: "",
  newUsage: "",
  newUsageMr: "",

  // D. Subdivision Details (If Applicable)
  numberOfSubdivisions: "",
  numberOfSubdivisionsMr: "",

  // E. Self-Declaration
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

const PropertyTaxReassessmentForm = () => {
  const handleSubmit = async (values) => {
    const requiredFields = [
      ["ownerAadhaar", "Please enter Owner Aadhaar No. / MahaSarathi ID."],
      ["gender", "Please select Gender."],
      ["ownerFullName", "Please enter Owner Full Name."],
      ["ownerMobile", "Please enter Owner Mobile No."],
      ["propertyCategory", "Please select Property category."],
      ["propertyNumber", "Please enter Property Number."],
      ["propertyAddress", "Please enter Full Address of Property."],
      ["previousArea", "Please enter Previous area of property."],
      ["revisedArea", "Please enter Total area of revised property."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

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

    if (
      !values.reassessmentReasons ||
      values.reassessmentReasons.length === 0
    ) {
      await Swal.fire({
        text: "Please select at least one Reason for reassessment.",
      });
      return;
    }

    // Conditional check: Change in Use
    if (values.reassessmentReasons.includes("changeInUse")) {
      if (!String(values.previousUsage || "").trim()) {
        await Swal.fire({
          text: "Please enter Previous usage of property.",
        });
        return;
      }
      if (!String(values.newUsage || "").trim()) {
        await Swal.fire({
          text: "Please select New usage of property.",
        });
        return;
      }
    }

    // Conditional check: Subdivision
    if (values.reassessmentReasons.includes("subdivision")) {
      const subCount = parseInt(values.numberOfSubdivisions, 10);
      if (isNaN(subCount) || subCount < 1) {
        await Swal.fire({
          text: "Please enter a valid Number of subdivisions.",
        });
        return;
      }

      for (let i = 1; i <= Math.min(subCount, 20); i++) {
        if (!String(values[`subdivisionNo_${i}`] || "").trim()) {
          await Swal.fire({
            text: `Please enter Subdivision No. ${i}.`,
          });
          return;
        }
        if (!String(values[`subdivisionArea_${i}`] || "").trim()) {
          await Swal.fire({
            text: `Please enter Area of subdivision ${i} (sq. m.).`,
          });
          return;
        }
        if (!String(values[`subdivisionIgr_${i}`] || "").trim()) {
          await Swal.fire({
            text: `Please enter IGR Order / Deed / Court Order details for subdivision ${i}.`,
          });
          return;
        }
      }
    }

    if (!values.selfDeclarationAccepted) {
      await Swal.fire({
        text: "Please read and accept the self-declaration.",
      });
      return;
    }

    console.log("Property Tax Reassessment Application:", values);

    Swal.fire({
      icon: "success",
      text: "UI validation completed successfully.",
    });
  };

  const toggleReason = (code, setFieldValue, currentList) => {
    const exists = currentList.includes(code);
    const updated = exists
      ? currentList.filter((item) => item !== code)
      : [...currentList, code];
    setFieldValue("reassessmentReasons", updated);
    setFieldValue("reassessmentReasonsMr", updated);
  };

  return (
    <Formik
      initialValues={initialValues}
      onSubmit={handleSubmit}
      enableReinitialize
    >
      {({ values, setFieldValue, resetForm }) => {
        const parsedSubCount = parseInt(values.numberOfSubdivisions, 10);
        const subdivisionCount =
          !isNaN(parsedSubCount) && parsedSubCount > 0
            ? Math.min(parsedSubCount, 20)
            : 0;

        return (
          <Form className="w-full">
            <Card className="w-full overflow-hidden">
              <CardHeader className="border-b bg-white">
                <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                  PROPERTY TAX REASSESSMENT APPLICATION
                </CardTitle>
                <p className="text-center text-base font-semibold text-gray-700">
                  मालमत्ता कराची फेरआकारणी करण्यासाठी अर्ज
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
                      required
                      maxLength={12}
                      translit="digits"
                    />

                    {/* Gender */}
                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="font-medium">
                          Gender <span className="text-red-500">*</span>
                        </Label>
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
                        <Label className="font-medium">
                          लिंग <span className="text-red-500">*</span>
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
                                name="genderMr"
                                checked={values.genderMr === value}
                                onChange={() =>
                                  setFieldValue("genderMr", value)
                                }
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <FieldPair
                      label="Owner Full Name"
                      marathiLabel="मालकाचे संपूर्ण नाव"
                      name="ownerFullName"
                      nameMr="ownerFullNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Owner Mobile No."
                      marathiLabel="मालकाचा मोबाईल क्रमांक"
                      name="ownerMobile"
                      nameMr="ownerMobileMr"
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

                {/* B. PROPERTY AND REASSESSMENT DETAILS */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="B. PROPERTY AND REASSESSMENT DETAILS"
                    marathi="ब. मालमत्ता व फेरआकारणीचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    {/* Property category */}
                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="font-medium">
                          Property category{" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex flex-wrap gap-5 pt-2">
                          {["Construction", "Land"].map((item) => (
                            <label
                              key={item}
                              className="flex items-center gap-2 text-sm"
                            >
                              <input
                                type="radio"
                                name="propertyCategory"
                                checked={values.propertyCategory === item}
                                onChange={() =>
                                  setFieldValue("propertyCategory", item)
                                }
                              />
                              {item}
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">
                          मालमत्तेचा प्रकार{" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex flex-wrap gap-5 pt-2">
                          {[
                            ["Construction", "बांधकाम"],
                            ["Land", "जमीन"],
                          ].map(([value, label]) => (
                            <label
                              key={value}
                              className="flex items-center gap-2 text-sm"
                            >
                              <input
                                type="radio"
                                name="propertyCategoryMr"
                                checked={values.propertyCategoryMr === value}
                                onChange={() =>
                                  setFieldValue("propertyCategoryMr", value)
                                }
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Reason for reassessment */}
                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="font-medium">
                          Reason for reassessment (select applicable){" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex flex-col gap-2 pt-2">
                          {REASSESSMENT_REASONS.map(([code, enLabel]) => (
                            <label
                              key={code}
                              className="flex items-center gap-2 text-sm"
                            >
                              <input
                                type="checkbox"
                                checked={values.reassessmentReasons.includes(
                                  code,
                                )}
                                onChange={() =>
                                  toggleReason(
                                    code,
                                    setFieldValue,
                                    values.reassessmentReasons,
                                  )
                                }
                              />
                              {enLabel}
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">
                          फेरआकारणीचे कारण (लागू पर्याय निवडा){" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex flex-col gap-2 pt-2">
                          {REASSESSMENT_REASONS.map(([code, , mrLabel]) => (
                            <label
                              key={code}
                              className="flex items-center gap-2 text-sm"
                            >
                              <input
                                type="checkbox"
                                checked={values.reassessmentReasonsMr.includes(
                                  code,
                                )}
                                onChange={() =>
                                  toggleReason(
                                    code,
                                    setFieldValue,
                                    values.reassessmentReasonsMr,
                                  )
                                }
                              />
                              {mrLabel}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <FieldPair
                      label="Property Number"
                      marathiLabel="मालमत्ता क्रमांक"
                      name="propertyNumber"
                      nameMr="propertyNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

                    <FieldPair
                      label="Full Address of Property"
                      marathiLabel="मालमत्तेचा संपूर्ण पत्ता"
                      name="propertyAddress"
                      nameMr="propertyAddressMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />

                    {/* Latitude & Longitude Row */}
                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="font-medium">Latitude</Label>
                        <Input
                          value={values.latitude}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFieldValue("latitude", val);
                            setFieldValue("latitudeMr", toMarathiDigits(val));
                          }}
                          placeholder="Enter Latitude"
                        />
                        <Label className="font-medium">Longitude</Label>
                        <Input
                          value={values.longitude}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFieldValue("longitude", val);
                            setFieldValue("longitudeMr", toMarathiDigits(val));
                          }}
                          placeholder="Enter Longitude"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">अक्षांश</Label>
                        <Input
                          value={values.latitudeMr}
                          onChange={(e) =>
                            setFieldValue("latitudeMr", e.target.value)
                          }
                          placeholder="अक्षांश प्रविष्ट करा"
                        />
                        <Label className="font-medium">रेखांश</Label>
                        <Input
                          value={values.longitudeMr}
                          onChange={(e) =>
                            setFieldValue("longitudeMr", e.target.value)
                          }
                          placeholder="रेखांश प्रविष्ट करा"
                        />
                      </div>
                    </div>

                    <FieldPair
                      label="Previous area of property (sq. m.)"
                      marathiLabel="मालमत्तेचे पूर्वीचे क्षेत्रफळ (चौ.मी.)"
                      name="previousArea"
                      nameMr="previousAreaMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

                    <FieldPair
                      label="Total area of revised property (sq. m.)"
                      marathiLabel="मालमत्तेचे एकूण सुधारित क्षेत्रफळ (चौ.मी.)"
                      name="revisedArea"
                      nameMr="revisedAreaMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

                    <FieldPair
                      label="IGR Order No. / Sale Deed / Gift Deed / Court Order"
                      marathiLabel="IGR आदेश क्र. / खरेदीखत / बक्षीसपत्र / न्यायालयीन आदेश"
                      name="igrOrderNumber"
                      nameMr="igrOrderNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                    />
                  </div>
                </section>

                {/* C. CHANGE IN USE (IF APPLICABLE) */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="C. CHANGE IN USE (IF APPLICABLE)"
                    marathi="क. वापरात बदल (लागू असल्यास)"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Previous usage of property"
                      marathiLabel="मालमत्तेचा पूर्वीचा वापर"
                      name="previousUsage"
                      nameMr="previousUsageMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required={values.reassessmentReasons.includes(
                        "changeInUse",
                      )}
                    />

                    {/* New usage dropdown */}
                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="font-medium">
                          New usage of property (Dropdown){" "}
                          {values.reassessmentReasons.includes(
                            "changeInUse",
                          ) && <span className="text-red-500">*</span>}
                        </Label>
                        <select
                          value={values.newUsage}
                          onChange={(e) =>
                            setFieldValue("newUsage", e.target.value)
                          }
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="">Select New Usage</option>
                          {PROPERTY_USAGE_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label className="font-medium">
                          मालमत्तेचा नवीन वापर (निवडसूची){" "}
                          {values.reassessmentReasons.includes(
                            "changeInUse",
                          ) && <span className="text-red-500">*</span>}
                        </Label>
                        <select
                          value={values.newUsageMr}
                          onChange={(e) =>
                            setFieldValue("newUsageMr", e.target.value)
                          }
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="">नवीन वापर निवडा</option>
                          {PROPERTY_USAGE_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </section>

                {/* D. SUBDIVISION DETAILS (IF APPLICABLE) */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="D. SUBDIVISION DETAILS (IF APPLICABLE)"
                    marathi="ड. उपविभाजनाचा तपशील (लागू असल्यास)"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Number of subdivisions"
                      marathiLabel="उपविभागांची संख्या"
                      name="numberOfSubdivisions"
                      nameMr="numberOfSubdivisionsMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required={values.reassessmentReasons.includes(
                        "subdivision",
                      )}
                      maxLength={2}
                      translit="digits"
                    />

                    <SubSectionHeader
                      english="For each subdivision, enter the following details. Repeat for the number of subdivisions entered."
                      marathi="नमूद केलेल्या उपविभागांच्या संख्येनुसार प्रत्येक उपविभागासाठी खालील तपशील भरा."
                    />

                    {subdivisionCount === 0 ? (
                      <div className="grid grid-cols-1 gap-2 border-b py-4 text-sm text-gray-500 md:grid-cols-2">
                        <span>
                          Enter the Number of subdivisions above to add
                          subdivision details.
                        </span>
                        <span>
                          उपविभागाचा तपशील जोडण्यासाठी वर उपविभागांची संख्या
                          प्रविष्ट करा.
                        </span>
                      </div>
                    ) : (
                      Array.from({ length: subdivisionCount }, (_, idx) => {
                        const i = idx + 1;
                        return (
                          <React.Fragment key={i}>
                            <div className="border-b bg-gray-100 px-4 py-2 text-sm font-semibold text-[#083c76]">
                              Subdivision #{toMarathiDigits(i)} / उपविभाग
                              क्रमांक {toMarathiDigits(i)}
                            </div>

                            <FieldPair
                              label={`Subdivision No. (${i})`}
                              marathiLabel={`उपविभाग क्रमांक (${toMarathiDigits(i)})`}
                              name={`subdivisionNo_${i}`}
                              nameMr={`subdivisionNoMr_${i}`}
                              values={values}
                              setFieldValue={setFieldValue}
                              required
                              translit="digits"
                            />

                            <FieldPair
                              label={`Area of subdivision (${i}) (sq. m.)`}
                              marathiLabel={`उपविभागाचे क्षेत्रफळ (${toMarathiDigits(i)}) (चौ.मी.)`}
                              name={`subdivisionArea_${i}`}
                              nameMr={`subdivisionAreaMr_${i}`}
                              values={values}
                              setFieldValue={setFieldValue}
                              required
                              translit="digits"
                            />

                            <FieldPair
                              label={`IGR Order No. / Sale Deed / Gift Deed / Court Order / Other for subdivision (${i})`}
                              marathiLabel={`उपविभाजनासाठी IGR आदेश क्र. / खरेदीखत / बक्षीसपत्र / न्यायालयीन आदेश / इतर (${toMarathiDigits(i)})`}
                              name={`subdivisionIgr_${i}`}
                              nameMr={`subdivisionIgrMr_${i}`}
                              values={values}
                              setFieldValue={setFieldValue}
                              required
                              multiline
                            />
                          </React.Fragment>
                        );
                      })
                    )}
                  </div>
                </section>

                {/* E. SELF-DECLARATION */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="E. SELF-DECLARATION"
                    marathi="इ. स्वयंघोषणापत्र"
                  />

                  <div className="space-y-3 p-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                        I hereby declare that:
                      </p>
                      <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                        मी याद्वारे घोषित करतो / करते की,
                      </p>
                    </div>

                    {[
                      {
                        en: "1. The information and particulars furnished above are true and correct to the best of my knowledge and belief.",
                        mr: "१. मी वर नमूद केलेली सर्व माहिती व तपशील माझ्या माहितीप्रमाणे व विश्वासानुसार सत्य व अचूक आहेत.",
                      },
                      {
                        en: "2. The details of the property’s area, construction, usage, occupancy and other relevant particulars have been correctly disclosed.",
                        mr: "२. सदर मालमत्तेचे क्षेत्रफळ, बांधकामाचा प्रकार, वापराचे स्वरूप, मालमत्तेचा प्रत्यक्ष वापर तसेच इतर संबंधित तपशील योग्यरीत्या नमूद केलेले आहेत.",
                      },
                      {
                        en: "3. Any additions, alterations, extensions or changes in the use of the property, if applicable, have been duly disclosed.",
                        mr: "३. सदर मालमत्तेमध्ये कोणतीही वाढ, फेरबदल, विस्तार अथवा मालमत्तेच्या वापराच्या स्वरूपात बदल करण्यात आला असल्यास, त्याबाबतची माहिती योग्यरीत्या घोषित केलेली आहे.",
                      },
                      {
                        en: "4. I request the ULB to reassess the property tax based on the actual area, nature of use, construction and other applicable assessment criteria.",
                        mr: "४. सदर मालमत्तेचे प्रत्यक्ष क्षेत्रफळ, वापराचे स्वरूप, बांधकामाचा प्रकार व लागू असलेल्या इतर मूल्यांकन निकषांच्या आधारे मालमत्ता कराची फेरआकारणी करण्यात यावी, अशी विनंती करतो / करते.",
                      },
                      {
                        en: "5. I undertake to pay the property tax as determined by the ULB after reassessment.",
                        mr: "५. स्थानिक स्वराज्य संस्थेमार्फत फेरआकारणीनंतर निश्चित करण्यात येणारा मालमत्ता कर भरण्याची मी हमी देतो / देते.",
                      },
                      {
                        en: "6. I understand that if any information furnished by me is found to be false, incomplete or misleading, the ULB may take appropriate action as per applicable laws and rules.",
                        mr: "६. माझ्यामार्फत सादर केलेली कोणतीही माहिती खोटी, अपूर्ण अथवा दिशाभूल करणारी आढळल्यास, स्थानिक स्वराज्य संस्थेस लागू असलेल्या कायदे व नियमांनुसार योग्य ती कार्यवाही करण्याचा अधिकार राहील, याची मला जाणीव आहे.",
                      },
                      {
                        en: "7. I undertake to furnish additional documents or information, if required by the ULB.",
                        mr: "७. स्थानिक स्वराज्य संस्थेमार्फत आवश्यक असल्यास, अतिरिक्त कागदपत्रे अथवा माहिती सादर करण्याची मी हमी देतो / देते.",
                      },
                      {
                        en: "8. I request the ULB to consider this declaration and initiate the necessary process for reassessment of the above-mentioned property.",
                        mr: "८. वरील नमूद मालमत्तेच्या फेरआकारणीबाबत सदर स्वयंघोषणापत्र विचारात घेऊन आवश्यक ती पुढील कार्यवाही करण्यात यावी, अशी विनंती करतो / करते.",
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

                    {/* Acceptance Checkbox */}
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
                          I have read and accepted the self-declaration.{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <label
                          htmlFor="selfDeclarationAccepted"
                          className="cursor-pointer"
                        >
                          मी स्वयंघोषणापत्र वाचून स्वीकारले आहे.{" "}
                          <span className="text-red-500">*</span>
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
        );
      }}
    </Formik>
  );
};

export default PropertyTaxReassessmentForm;
