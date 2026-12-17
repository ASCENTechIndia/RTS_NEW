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
  applicationNumber: "",
  applicationNumberMr: "",
  applicationDate: new Date().toISOString().split("T")[0],
  applicationDateMr: "",
  ulbName: "",
  ulbNameMr: "",

  ownerAadhaar: "",
  ownerAadhaarMr: "",
  gender: "",
  genderMr: "",
  ownerName: "",
  ownerNameMr: "",
  email: "",
  emailMr: "",
  mobile: "",
  mobileMr: "",

  waterConnectionNumber: "",
  waterConnectionNumberMr: "",
  propertyNumber: "",
  propertyNumberMr: "",
  propertyAddress: "",
  propertyAddressMr: "",
  disconnectionType: "",
  disconnectionTypeMr: "",
  disconnectionStartDate: "",
  disconnectionStartDateMr: "",
  disconnectionEndDate: "",
  disconnectionEndDateMr: "",
  plumberNumber: "",
  plumberNumberMr: "",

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

const WaterDisconnectionForm = () => {
  const handleSubmit = async (values) => {
    const requiredFields = [
      ["ownerAadhaar", "Please enter Aadhaar Number / MahaSarathi ID."],
      ["gender", "Please select Gender."],
      ["ownerName", "Please enter Owner Name (As per Aadhaar)."],
      ["mobile", "Please enter Mobile Number."],
      ["waterConnectionNumber", "Please enter Water Connection Number."],
      [
        "propertyAddress",
        "Please enter detailed address of property where water connection is taken.",
      ],
      ["disconnectionType", "Please select Disconnection Type."],
      ["disconnectionStartDate", "Please select Disconnection Start Date."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

    if (
      values.disconnectionType === "Temporary" &&
      !String(values.disconnectionEndDate || "").trim()
    ) {
      await Swal.fire({
        text: "Please select Disconnection End Date for temporary disconnection.",
      });
      return;
    }

    if (!/^\d{12}$/.test(values.ownerAadhaar)) {
      await Swal.fire({ text: "Please enter valid 12 digit Aadhaar Number." });
      return;
    }

    if (!/^\d{10}$/.test(values.mobile)) {
      await Swal.fire({ text: "Please enter valid 10 digit Mobile Number." });
      return;
    }

    if (!values.declarationAccepted) {
      await Swal.fire({
        text: "Please accept the declaration and undertaking.",
      });
      return;
    }

    console.log("Water Disconnection Application:", values);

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
        const isPermanent = values.disconnectionType === "Permanent";

        return (
          <Form className="w-full">
            <Card className="w-full overflow-hidden">
              <CardHeader className="border-b bg-white">
                <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                  APPLICATION FOR TEMPORARY / PERMANENT DISCONNECTION OF WATER
                  CONNECTION
                </CardTitle>
                <p className="text-center text-base font-semibold text-gray-700">
                  पाणी जोडणी तात्पुरती / कायमस्वरूपी खंडित करण्यासाठी अर्ज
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
                      label="Aadhaar Number / MahaSarathi ID"
                      marathiLabel="आधार क्रमांक / महा-सारथी आयडी"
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
                        <Label>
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
                        <Label>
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
                      label="Owner Name (As per Aadhaar)"
                      marathiLabel="मालकाचे नाव (आधार कार्डानुसार)"
                      name="ownerName"
                      nameMr="ownerNameMr"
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

                {/* B. PROPERTY AND WATER DISCONNECTION DETAILS */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="B. PROPERTY AND WATER DISCONNECTION DETAILS"
                    marathi="ब. मालमत्ता व पाणी जोडणी खंडित करण्याचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Water Connection Number"
                      marathiLabel="पाणी जोडणी क्रमांक"
                      name="waterConnectionNumber"
                      nameMr="waterConnectionNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      translit="digits"
                    />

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
                      label="Detailed address of property where water connection is taken"
                      marathiLabel="पाणी जोडणी घेतलेल्या मालमत्तेचा सविस्तर पत्ता"
                      name="propertyAddress"
                      nameMr="propertyAddressMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />

                    {/* Disconnection Type */}
                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label>
                          Disconnection Type{" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex flex-wrap gap-5 pt-2">
                          {["Temporary", "Permanent"].map((item) => (
                            <label
                              key={item}
                              className="flex items-center gap-2 text-sm"
                            >
                              <input
                                type="radio"
                                name="disconnectionType"
                                checked={values.disconnectionType === item}
                                onChange={() => {
                                  setFieldValue("disconnectionType", item);
                                  if (item === "Permanent") {
                                    setFieldValue("disconnectionEndDate", "");
                                    setFieldValue("disconnectionEndDateMr", "");
                                  }
                                }}
                              />
                              {item}
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>
                          जोडणी खंडित करण्याचा प्रकार{" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <div className="flex flex-wrap gap-5 pt-2">
                          {[
                            ["Temporary", "तात्पुरती"],
                            ["Permanent", "कायमस्वरूपी"],
                          ].map(([value, label]) => (
                            <label
                              key={value}
                              className="flex items-center gap-2 text-sm"
                            >
                              <input
                                type="radio"
                                name="disconnectionTypeMr"
                                checked={values.disconnectionTypeMr === value}
                                onChange={() =>
                                  setFieldValue("disconnectionTypeMr", value)
                                }
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <FieldPair
                      label="Disconnection Start Date"
                      marathiLabel="जोडणी खंडित करण्याचा प्रारंभ दिनांक"
                      name="disconnectionStartDate"
                      nameMr="disconnectionStartDateMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      type="date"
                      translit="none"
                    />

                    <FieldPair
                      label="Disconnection End Date (Temporary only)"
                      marathiLabel="जोडणी खंडित करण्याचा अंतिम दिनांक (फक्त तात्पुरती)"
                      name="disconnectionEndDate"
                      nameMr="disconnectionEndDateMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required={
                        !isPermanent && values.disconnectionType === "Temporary"
                      }
                      type="date"
                      disabled={isPermanent}
                      translit="none"
                    />

                    <FieldPair
                      label="Plumber Empanelment Number"
                      marathiLabel="नोंदणीकृत नळ कारागिराचा क्रमांक"
                      name="plumberNumber"
                      nameMr="plumberNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      translit="digits"
                    />
                  </div>
                </section>

                {/* C. SELF-DECLARATION AND UNDERTAKING */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="C. SELF-DECLARATION AND UNDERTAKING"
                    marathi="क. स्वयंघोषणापत्र व हमीपत्र"
                  />

                  <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      I / We hereby consent, agree, undertake and declare that
                      the information and documents provided in the above
                      application are true. I / We are aware that I / We shall
                      be liable for action if they are found to be incorrect or
                      false.
                    </div>
                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      मी / आम्ही खालीलप्रमाणे संमती देतो / सहमती दर्शवितो / हमी
                      देतो / घोषित करतो / करते की, उपरोक्त अर्जात दिलेली माहिती
                      व कागदपत्रे खरी असून चुकीची / खोटी आढळल्यास होणाऱ्या
                      कारवाईस मी / आम्ही पात्र राहू, याची मला / आम्हाला जाणीव
                      आहे.
                    </div>

                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      I / We undertake to use the said water connection only for
                      the aforesaid purposes and understand that any other use
                      may render me / us liable for action.
                    </div>
                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      सदर पाणी जोडणीचा वापर केवळ उपरोक्त उद्देशांसाठी करण्याची
                      मी / आम्ही हमी देतो. अन्य वापर आढळल्यास होणाऱ्या कारवाईस
                      मी / आम्ही पात्र राहू, याची मला / आम्हाला जाणीव आहे.
                    </div>
                  </div>

                  <div className="px-4 pb-4">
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
                          Applicant Acceptance{" "}
                          <span className="text-red-500">*</span> : I / We
                          accept the declaration and undertaking.
                        </label>
                        <label
                          htmlFor="declarationAccepted"
                          className="cursor-pointer"
                        >
                          अर्जदाराची संमती{" "}
                          <span className="text-red-500">*</span> : मी / आम्ही
                          स्वयंघोषणापत्र व हमीपत्र स्वीकारले आहे.
                        </label>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-gray-600 md:grid-cols-2">
                      <span>
                        Fields marked <span className="text-red-500">*</span>{" "}
                        are mandatory. End date is not applicable for permanent
                        disconnection.
                      </span>
                      <span>
                        <span className="text-red-500">*</span> अशी खूण असलेली
                        क्षेत्रे अनिवार्य आहेत. कायमस्वरूपी जोडणी खंडित
                        करण्यासाठी अंतिम दिनांक लागू नाही.
                      </span>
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

export default WaterDisconnectionForm;
