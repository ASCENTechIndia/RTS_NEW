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

  // Applicant / Business Owner Details
  ownerAadhaar: "",
  ownerAadhaarMr: "",
  gender: "",
  genderMr: "",
  applicantName: "",
  applicantNameMr: "",
  mobile: "",
  mobileMr: "",
  storageLicenseNumber: "",
  storageLicenseNumberMr: "",

  // Property Details
  propertyTaxNumber: "",
  propertyTaxNumberMr: "",
  propertyOwnerName: "",
  propertyOwnerNameMr: "",
  propertyOwnerContact: "",
  propertyOwnerContactMr: "",

  // Storage Item Details
  storageItemType: "",
  storageItemTypeMr: "",
  storageItemOtherType: "",
  storageItemOtherTypeMr: "",
  itemName: "",
  itemNameMr: "",
  storageQuantity: "",
  storageQuantityMr: "",

  // Declaration / Undertaking
  applicantSignature: "",
  applicantSignatureMr: "",
  declarationAccepted: false,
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

const StorageLicenseForm = () => {
  const handleSubmit = async (values) => {
    if (!String(values.ownerAadhaar || "").trim()) {
      await Swal.fire({
        text: "Please enter Aadhaar Number / MahaSarathi ID of Business Owner.",
      });
      return;
    }

    if (!/^\d{12}$/.test(values.ownerAadhaar)) {
      await Swal.fire({
        text: "Please enter valid 12 digit Aadhaar Number.",
      });
      return;
    }

    if (!values.gender) {
      await Swal.fire({ text: "Please select Gender." });
      return;
    }

    if (!String(values.applicantName || "").trim()) {
      await Swal.fire({
        text: "Please enter Name of Applicant / Authorized Person.",
      });
      return;
    }

    if (!/^\d{10}$/.test(values.mobile)) {
      await Swal.fire({
        text: "Please enter valid 10 digit Mobile Number.",
      });
      return;
    }

    if (!values.storageItemType) {
      await Swal.fire({ text: "Please select Storage Item Type." });
      return;
    }

    if (
      values.storageItemType === "Other" &&
      !String(values.storageItemOtherType || "").trim()
    ) {
      await Swal.fire({
        text: "Please specify the Other Storage Item Type.",
      });
      return;
    }

    if (!values.declarationAccepted) {
      await Swal.fire({
        text: "Please accept the declaration / undertaking.",
      });
      return;
    }

    console.log("Storage License Application:", values);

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
                APPLICATION FOR STORAGE LICENSE
              </CardTitle>
              <p className="text-center text-base font-semibold text-gray-700">
                साठवणूक परवान्यासाठी अर्ज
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
                    label="Application No. (System Generated)"
                    marathiLabel="अर्ज क्रमांक (प्रणालीद्वारे तयार होणारा)"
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

              {/* APPLICANT / BUSINESS OWNER DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="APPLICANT / BUSINESS OWNER DETAILS"
                  marathi="अर्जदार / व्यवसाय मालकाचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Aadhaar Number / MahaSarathi ID of Business Owner"
                    marathiLabel="व्यवसाय मालकाचा आधार क्रमांक / महा-सारथी आयडी"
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
                          ["Female", "स्त्री"],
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
                    label="Name of Applicant / Authorized Person"
                    marathiLabel="अर्जदाराचे / अधिकृत व्यक्तीचे नाव"
                    name="applicantName"
                    nameMr="applicantNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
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

                  <FieldPair
                    label="Storage License Number"
                    marathiLabel="साठवणूक परवाना क्रमांक"
                    name="storageLicenseNumber"
                    nameMr="storageLicenseNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />
                </div>
              </section>

              {/* PROPERTY DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="PROPERTY DETAILS"
                  marathi="मालमत्तेचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Property Tax Number"
                    marathiLabel="मालमत्ता कर क्रमांक"
                    name="propertyTaxNumber"
                    nameMr="propertyTaxNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />

                  <FieldPair
                    label="Property Owner Name"
                    marathiLabel="मालमत्ता मालकाचे नाव"
                    name="propertyOwnerName"
                    nameMr="propertyOwnerNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Property Owner Contact Number"
                    marathiLabel="मालमत्ता मालकाचा संपर्क क्रमांक"
                    name="propertyOwnerContact"
                    nameMr="propertyOwnerContactMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    maxLength={10}
                    translit="digits"
                  />
                </div>
              </section>

              {/* STORAGE ITEM DETAILS */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="STORAGE ITEM DETAILS"
                  marathi="साठवणूक वस्तूंचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  {/* Storage Item Type */}
                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="font-medium">
                        Storage Item Type{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {["Hazardous", "Flammable", "Other"].map((item) => (
                          <label
                            key={item}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="storageItemType"
                              checked={values.storageItemType === item}
                              onChange={() => {
                                setFieldValue("storageItemType", item);
                                if (item !== "Other") {
                                  setFieldValue("storageItemOtherType", "");
                                  setFieldValue("storageItemOtherTypeMr", "");
                                }
                              }}
                            />
                            {item}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="font-medium">
                        साठवणूक वस्तूचा प्रकार{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-5 pt-2">
                        {[
                          ["Hazardous", "धोकादायक"],
                          ["Flammable", "ज्वलनशील"],
                          ["Other", "इतर"],
                        ].map(([value, label]) => (
                          <label
                            key={value}
                            className="flex items-center gap-2 text-sm"
                          >
                            <input
                              type="radio"
                              name="storageItemTypeMr"
                              checked={values.storageItemTypeMr === value}
                              onChange={() =>
                                setFieldValue("storageItemTypeMr", value)
                              }
                            />
                            {label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Conditional Other Type */}
                  {values.storageItemType === "Other" && (
                    <FieldPair
                      label="Specify Other Storage Item Type"
                      marathiLabel="इतर साठवणूक वस्तूचा प्रकार नमूद करा"
                      name="storageItemOtherType"
                      nameMr="storageItemOtherTypeMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />
                  )}

                  <FieldPair
                    label="Name of Item"
                    marathiLabel="वस्तूचे नाव"
                    name="itemName"
                    nameMr="itemNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Unit / Quantity of Storage Item"
                    marathiLabel="साठवणूक वस्तूचे एकक / प्रमाण"
                    name="storageQuantity"
                    nameMr="storageQuantityMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />
                </div>
              </section>

              {/* DECLARATION / UNDERTAKING */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="DECLARATION / UNDERTAKING"
                  marathi="घोषणापत्र / हमीपत्र"
                />

                <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
                  <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                    I / We hereby consent, agree, undertake and declare that the
                    information and documents furnished in the above application
                    are true and correct. I / We am / are aware that I / we
                    shall be liable for action as per applicable rules if any
                    information or document is found to be incorrect or false.
                  </div>
                  <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                    मी / आम्ही खालीलप्रमाणे संमती देतो / सहमती दर्शवितो / हमी
                    देतो / घोषित करतो / करते की, वरील अर्जात दिलेली माहिती व
                    सादर केलेली कागदपत्रे खरी व बरोबर आहेत. सदर माहिती किंवा
                    कागदपत्रे चुकीची / खोटी आढळल्यास लागू नियमांनुसार होणाऱ्या
                    कारवाईस मी / आम्ही पात्र राहीन / राहू, याची मला / आम्हाला
                    जाणीव आहे.
                  </div>
                </div>

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Applicant / Authorized Person Signature"
                    marathiLabel="अर्जदार / अधिकृत व्यक्तीची स्वाक्षरी"
                    name="applicantSignature"
                    nameMr="applicantSignatureMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="none"
                  />
                </div>

                <div className="p-4">
                  <div className="flex items-start gap-3 rounded-md border p-4">
                    <input
                      type="checkbox"
                      id="declarationAccepted"
                      checked={values.declarationAccepted}
                      onChange={(e) =>
                        setFieldValue("declarationAccepted", e.target.checked)
                      }
                      className="mt-1 h-4 w-4"
                    />
                    <div className="grid flex-1 grid-cols-1 gap-2 text-sm md:grid-cols-2">
                      <label
                        htmlFor="declarationAccepted"
                        className="cursor-pointer"
                      >
                        I / We accept the declaration and undertaking.{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <label
                        htmlFor="declarationAccepted"
                        className="cursor-pointer"
                      >
                        मी / आम्ही घोषणापत्र व हमीपत्र स्वीकारले आहे.{" "}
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
      )}
    </Formik>
  );
};

export default StorageLicenseForm;
