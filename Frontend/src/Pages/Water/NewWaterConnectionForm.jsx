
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

const initialValues = {
  applicationNumber: "",
  applicationDate: "",
  ulbName: "",
  ulbNameMr: "",

  ownerAadhaar: "",
  ownerName: "",
  ownerNameMr: "",
  gender: "",

  mobileNumber: "",
  email: "",

  propertyNumber: "",
  propertyNumberMr: "",
  propertyAddress: "",
  propertyAddressMr: "",
  connectionUsage: "",
  connectionUsageMr: "",
  connectionPurpose: "",
  tapSize: "",
  plumberNumber: "",
  plumberNumberMr: "",

  declarationAccepted: false,
};

const DEVANAGARI_DIGITS = [
  "०", "१", "२", "३", "४",
  "५", "६", "७", "८", "९",
];

const toMarathiDigits = (str) =>
  String(str).replace(/\d/g, (d) => DEVANAGARI_DIGITS[d]);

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

const SectionHeader = ({ english, marathi }) => (
  <div className="grid grid-cols-1 gap-2 border-b bg-[#eef4fb] px-4 py-3 md:grid-cols-2">
    <h3 className="font-semibold text-[#083c76]">{english}</h3>
    <h3 className="font-semibold text-[#083c76]">{marathi}</h3>
  </div>
);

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
  translit = "text",
}) => {
  const timerRef = useRef(null);
  const requestIdRef = useRef(0);
  const marathiEditedRef = useRef(false);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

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
      marathiEditedRef.current = false;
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
    setFieldValue(nameMr, e.target.value);
    marathiEditedRef.current = e.target.value.trim() !== "";
  };

  const Control = multiline ? Textarea : Input;

  return (
    <div className="grid grid-cols-1 gap-4 py-3 md:grid-cols-2">
      <div className="space-y-2 min-w-0">
        <Label className="leading-5 whitespace-nowrap">
          {label} {required && <span className="text-red-500">*</span>}
        </Label>
        <Control
          type={type}
          value={values[name] || ""}
          disabled={disabled}
          maxLength={maxLength}
          placeholder={placeholder || `Enter ${label}`}
          onChange={handleEnglishChange}
          className="bg-white"
        />
      </div>

      <div className="space-y-2 min-w-0">
        <Label className="leading-5 whitespace-nowrap">{marathiLabel}</Label>
        <Control
          type={type === "number" ? "text" : type}
          value={values[nameMr] || ""}
          maxLength={maxLength}
          disabled={disabled}
          placeholder={`${marathiLabel} प्रविष्ट करा`}
          onChange={handleMarathiChange}
          className="bg-white"
        />
      </div>
    </div>
  );
};

const ChoicePair = ({
  label,
  marathiLabel,
  name,
  values,
  setFieldValue,
  options,
  required = false,
}) => (
  <div className="grid grid-cols-1 gap-4 py-3 md:grid-cols-2">
    <div className="space-y-2">
      <Label className="leading-5 whitespace-nowrap">
        {label} {required && <span className="text-red-500">*</span>}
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

    <div className="space-y-2">
      <Label className="leading-5 whitespace-nowrap">{marathiLabel}</Label>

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

const DeclarationRow = ({ english, marathi }) => (
  <div className="grid grid-cols-1 gap-3 border-b py-3 md:grid-cols-2">
    <p className="text-sm leading-6">{english}</p>
    <p className="text-sm leading-6">{marathi}</p>
  </div>
);

const NewWaterConnectionForm = () => {
  const handleSubmit = async (values, { resetForm }) => {
    const requiredFields = [
      ["Owner Aadhaar Number / MahaSarathi ID", values.ownerAadhaar],
      ["Owner Name", values.ownerName],
      ["Gender", values.gender],
      ["Mobile Number", values.mobileNumber],
      ["Property Number", values.propertyNumber],
      ["Property Address", values.propertyAddress],
      ["Connection Usage", values.connectionUsage],
      ["Connection Purpose", values.connectionPurpose],
      ["Tap Size", values.tapSize],
    ];

    const missing = requiredFields.find(
      ([, value]) => !String(value || "").trim()
    );

    if (missing) {
      Swal.fire({
        icon: "warning",
        title: "Required Field",
        text: `Please enter ${missing[0]}.`,
      });
      return;
    }

    if (!/^\d{10}$/.test(values.mobileNumber)) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Mobile Number",
        text: "Please enter a valid 10-digit mobile number.",
      });
      return;
    }

    if (
      values.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
    ) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Email",
        text: "Please enter a valid email address.",
      });
      return;
    }

    if (!values.declarationAccepted) {
      Swal.fire({
        icon: "warning",
        title: "Declaration Required",
        text: "Please accept the declaration and undertaking.",
      });
      return;
    }

    console.log("Water Connection Application:", values);

    Swal.fire({
      icon: "success",
      title: "Success",
      text: "Application UI validation completed successfully.",
    });
  };

  return (
    <Card className="mx-auto w-full shadow-md">
      <CardHeader className="bg-white">
        <CardTitle className="text-center text-lg font-bold text-[#083c76] sm:text-xl">
          APPLICATION FOR NEW WATER CONNECTION AND UNAVAILABILITY OF WATER
          <div className="mt-2 text-base">
            नवीन पाणी नळजोडणी व पाणी अनुपलब्धतेबाबत अर्ज
          </div>
          <div className="mt-2 text-sm font-medium text-gray-600">
            Municipal Corporation / Municipal Council
            <br />
            महानगरपालिका / नगरपरिषद
          </div>
        </CardTitle>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        <Formik
          initialValues={initialValues}
          onSubmit={handleSubmit}
          enableReinitialize
        >
          {({ values, setFieldValue, resetForm }) => (
            <Form className="space-y-5">

              {/* OWNER DETAILS */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="A. OWNER DETAILS"
                  marathi="अ. मालकाचा तपशील"
                />

                <div className="bg-gray-50 px-4">
                  <FieldPair
                    label="Owner's Aadhaar Number / MahaSarathi ID"
                    marathiLabel="मालकाचा आधार क्रमांक / महा-सारथी आयडी"
                    name="ownerAadhaar"
                    nameMr="ownerAadhaarMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    maxLength={20}
                    translit="digits"
                  />

                  <FieldPair
                    label="Owner's Name"
                    marathiLabel="मालकाचे नाव"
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
                      { value: "MALE", en: "Male", mr: "पुरुष" },
                      { value: "FEMALE", en: "Female", mr: "महिला" },
                      { value: "OTHER", en: "Other", mr: "इतर" },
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
                    translit="none"
                  />
                </div>
              </div>

              {/* PROPERTY AND WATER CONNECTION DETAILS */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="B. PROPERTY AND WATER CONNECTION DETAILS"
                  marathi="ब. मालमत्ता व पाणी नळजोडणीचा तपशील"
                />

                <div className="bg-gray-50 px-4">
                  <FieldPair
                    label="Property Number for which Water Connection is Sought"
                    marathiLabel="ज्या मालमत्तेसाठी पाणी नळजोडणी हवी आहे तिचा क्रमांक"
                    name="propertyNumber"
                    nameMr="propertyNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                  />

                  <FieldPair
                    label="Property Address"
                    marathiLabel="मालमत्तेचा पत्ता"
                    name="propertyAddress"
                    nameMr="propertyAddressMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    multiline
                  />

                  <FieldPair
                    label="Connection Usage"
                    marathiLabel="नळजोडणीचा वापर"
                    name="connectionUsage"
                    nameMr="connectionUsageMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                  />

                  <div className="grid grid-cols-1 gap-4 py-3 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="whitespace-nowrap">
                        Purpose of Water Connection{" "}
                        <span className="text-red-500">*</span>
                      </Label>
                      <select
                        className="h-10 w-full rounded-md border bg-white px-3 text-sm"
                        value={values.connectionPurpose}
                        onChange={(e) =>
                          setFieldValue("connectionPurpose", e.target.value)
                        }
                      >
                        <option value="">Select Purpose</option>
                        <option value="SIZE_CHANGE">
                          New connection due to change in connection size
                        </option>
                        <option value="FIRST_TIME">
                          First-time connection
                        </option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label className="whitespace-nowrap">पाणी नळजोडणीचा उद्देश</Label>
                      <select
                        className="h-10 w-full rounded-md border bg-white px-3 text-sm"
                        value={values.connectionPurpose}
                        onChange={(e) =>
                          setFieldValue("connectionPurpose", e.target.value)
                        }
                      >
                        <option value="">उद्देश निवडा</option>
                        <option value="SIZE_CHANGE">
                          नळजोडणीचा आकार बदलण्यासाठी नवीन जोडणी
                        </option>
                        <option value="FIRST_TIME">
                          प्रथमच नळजोडणी
                        </option>
                      </select>
                    </div>
                  </div>

                  <FieldPair
                    label="Tap Size (in inches)"
                    marathiLabel="नळजोडणीचा आकार (इंचांमध्ये)"
                    name="tapSize"
                    nameMr="tapSizeMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    translit="digits"
                  />

                  <FieldPair
                    label="Plumber Empanelment Number"
                    marathiLabel="सूचीबद्ध नळ कारागिराचा नोंदणी क्रमांक"
                    name="plumberNumber"
                    nameMr="plumberNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="digits"
                  />
                </div>
              </div>

              {/* SELF DECLARATION */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="C. SELF-DECLARATION AND UNDERTAKING"
                  marathi="क. स्वयंघोषणापत्र व हमीपत्र"
                />

                <div className="bg-gray-50 px-4 py-3">
                  <DeclarationRow
                    english="I / We hereby consent, agree, undertake and declare that:"
                    marathi="मी / आम्ही खालीलप्रमाणे संमती देतो / सहमती दर्शवितो / हमी देतो / घोषित करतो / करते की :"
                  />

                  <DeclarationRow
                    english="The information and documents provided in the above application are true. I / We are aware that I / We shall be liable for action if they are found to be incorrect or false."
                    marathi="उपरोक्त अर्जात दिलेली माहिती व कागदपत्रे खरी असून चुकीची / खोटी आढळल्यास होणाऱ्या कारवाईस मी / आम्ही पात्र राहू, याची मला / आम्हाला जाणीव आहे."
                  />

                  <DeclarationRow
                    english="I / We undertake to use the said water connection only for the aforesaid purposes and not to misuse it. I / We are aware that any misuse may render me / us liable for action."
                    marathi="देण्यात आलेल्या नळजोडणीचा वापर केवळ उपरोक्त उद्देशांसाठी करेन / करू व तिचा गैरवापर करणार नाही. गैरवापर आढळल्यास होणाऱ्या कारवाईस मी / आम्ही पात्र राहू, याची मला / आम्हाला जाणीव आहे."
                  />

                  <DeclarationRow
                    english="I / We also undertake to pay water tax and property tax dues within the stipulated time."
                    marathi="तसेच पाणीपट्टी व मालमत्ता कर विहित वेळेत भरेन / भरू, याची मी / आम्ही ग्वाही देतो."
                  />

                  <div className="grid grid-cols-1 gap-4 border-t py-4 md:grid-cols-2">
                    <label className="flex items-start gap-2 text-sm leading-6">
                      <input
                        type="checkbox"
                        checked={values.declarationAccepted}
                        onChange={(e) =>
                          setFieldValue(
                            "declarationAccepted",
                            e.target.checked
                          )
                        }
                        className="mt-1 h-4 w-4"
                      />
                      <span>
                        Applicant Acceptance{" "}
                        <span className="text-red-500">*</span>
                        <br />
                        I / We accept the declaration and undertaking.
                      </span>
                    </label>

                    <label className="flex items-start gap-2 text-sm leading-6">
                      <input
                        type="checkbox"
                        checked={values.declarationAccepted}
                        onChange={(e) =>
                          setFieldValue(
                            "declarationAccepted",
                            e.target.checked
                          )
                        }
                        className="mt-1 h-4 w-4"
                      />
                      <span>
                        अर्जदाराची संमती <span className="text-red-500">*</span>
                        <br />
                        मी / आम्ही स्वयंघोषणापत्र व हमीपत्र स्वीकारले आहे.
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* BUTTONS */}
              <div className="flex flex-wrap justify-center gap-3 pt-3">
                <Button type="submit" className="bg-[#083c76] hover:bg-[#062d5a]">
                  Submit
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => resetForm()}
                >
                  Reset
                </Button>
              </div>

            </Form>
          )}
        </Formik>
      </CardContent>
    </Card>
  );
};

export default NewWaterConnectionForm;
