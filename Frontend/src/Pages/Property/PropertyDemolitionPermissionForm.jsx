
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

  applicantAadhaar: "",
  applicantName: "",
  applicantNameMr: "",
  email: "",
  mobileNumber: "",
  address: "",
  addressMr: "",

  referMahaVastu: "",
  projectName: "",
  projectNameMr: "",
  siteAddress: "",
  siteAddressMr: "",
  grossPlotArea: "",
  netPlotArea: "",
  tikkaNumber: "",
  tikkaNumberMr: "",
  builtUpArea: "",
  plotNumber: "",
  plotNumberMr: "",
  finalPlotNumber: "",
  finalPlotNumberMr: "",
  sectorNumber: "",
  sectorNumberMr: "",
  villageName: "",
  villageNameMr: "",
  nodeVillage: "",
  nodeVillageMr: "",
  sectorGaothan: "",
  sectorGaothanMr: "",

  professionalNameAddress: "",
  professionalNameAddressMr: "",
  licenceNumber: "",
  licenceNumberMr: "",
  licenceIssueDate: "",

  pLineArea: "",
  demolitionReason: "",
  demolitionReasonMr: "",
  demolitionStartDate: "",
  demolitionEndDate: "",

  declarationAccepted: false,
  declarationDate: "",
  applicantSignature: "",
  applicantSignatureMr: "",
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
    const value = e.target.value;
    setFieldValue(nameMr, value);
    marathiEditedRef.current = value.trim() !== "";
  };

  const Control = multiline ? Textarea : Input;

  return (
    <div className="grid grid-cols-1 gap-4 py-3 md:grid-cols-2">
      <div className="min-w-0 space-y-2">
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

      <div className="min-w-0 space-y-2">
        <Label className="leading-5 whitespace-nowrap">{marathiLabel}</Label>
        <Control
          type={type === "number" ? "text" : type}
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
    <div className="min-w-0 space-y-2">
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

    <div className="min-w-0 space-y-2">
      <Label className="leading-5 whitespace-nowrap ">{marathiLabel}</Label>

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

const DeclarationRow = ({ english, marathi, number }) => (
  <div className="grid grid-cols-1 gap-3 border-b py-3 md:grid-cols-2">
    <p className="text-sm leading-6">
      {number && <span className="font-semibold">{number}. </span>}
      {english}
    </p>
    <p className="text-sm leading-6">
      {number && <span className="font-semibold">{number}. </span>}
      {marathi}
    </p>
  </div>
);

const declarations = [
  {
    en: "I am the lawful owner / authorised applicant of the property for which demolition permission is being sought, and I have the legal right and authority to undertake the proposed demolition.",
    mr: "ज्या मालमत्तेच्या पाडकामासाठी परवानगी मागितली जात आहे, त्या मालमत्तेचा मी कायदेशीर मालक / अधिकृत अर्जदार असून, सदर मालमत्तेचे प्रस्तावित पाडकाम करण्याचा मला कायदेशीर अधिकार आहे.",
  },
  {
    en: "All information and documents submitted along with this application are true, correct and authentic. No material information has been concealed.",
    mr: "या अर्जासोबत सादर केलेली सर्व माहिती व कागदपत्रे सत्य, अचूक व अस्सल आहेत. कोणतीही महत्त्वाची माहिती लपविण्यात आलेली नाही.",
  },
  {
    en: "The property is free from any legal dispute, court injunction or stay order restricting the proposed demolition. If any such dispute or restriction exists, I shall disclose the same to the Municipal Corporation / Municipal Council.",
    mr: "सदर मालमत्तेबाबत प्रस्तावित पाडकामास प्रतिबंध करणारा कोणताही कायदेशीर वाद, न्यायालयीन मनाई आदेश किंवा स्थगिती आदेश अस्तित्वात नाही. असा कोणताही वाद किंवा प्रतिबंध असल्यास त्याबाबतची माहिती मी संबंधित महानगरपालिका / नगरपरिषदेस देईन.",
  },
  {
    en: "I shall obtain the consent of all co-owners, joint owners or other persons having legal rights in the property, wherever applicable, before commencing demolition.",
    mr: "प्रस्तावित पाडकाम सुरू करण्यापूर्वी आवश्यकतेनुसार सर्व सहमालक, संयुक्त मालक किंवा सदर मालमत्तेवर कायदेशीर हक्क असलेल्या इतर संबंधित व्यक्तींची संमती प्राप्त करेन.",
  },
  {
    en: "I shall ensure that the building is vacated before commencement of demolition and that no occupants, tenants, workers or other persons are exposed to any risk.",
    mr: "पाडकामाचे काम सुरू करण्यापूर्वी इमारत पूर्णपणे रिकामी करून घेईन व रहिवासी, भाडेकरू, कामगार किंवा इतर कोणत्याही व्यक्तीच्या जीवितास अथवा सुरक्षिततेस धोका निर्माण होणार नाही याची दक्षता घेईन.",
  },
  {
    en: "I shall obtain necessary disconnection / clearance of electricity, water supply, gas, drainage and other utility connections before commencing demolition work.",
    mr: "पाडकामाचे काम सुरू करण्यापूर्वी वीज, पाणीपुरवठा, गॅस, मलनिःसारण व इतर संबंधित सेवा-सुविधांचे आवश्यकतेनुसार जोडणी विच्छेदन / ना-हरकत प्रमाणपत्र संबंधित यंत्रणेकडून प्राप्त करेन.",
  },
  {
    en: "I shall undertake demolition only after obtaining the requisite permission from the competent authority and strictly in accordance with the approved demolition plan and applicable rules and regulations.",
    mr: "सक्षम प्राधिकरणाची आवश्यक परवानगी प्राप्त झाल्यानंतरच आणि मंजूर पाडकाम आराखडा तसेच लागू असलेल्या नियम व विनियमांनुसारच पाडकामाचे काम करेन.",
  },
  {
    en: "I shall engage a qualified and competent engineer / structural engineer and ensure that demolition work is carried out using appropriate methods and safety precautions.",
    mr: "पाडकामाचे काम योग्य व सुरक्षित पद्धतीने करण्यासाठी पात्र व सक्षम अभियंता / संरचनात्मक अभियंता यांची नियुक्ती करेन आणि त्यांच्या मार्गदर्शनाखाली आवश्यक सुरक्षा उपाययोजना राबविण्याची दक्षता घेईन.",
  },
  {
    en: "I shall make adequate arrangements for barricading, safety signage, dust suppression and protection of adjoining buildings, public roads, footpaths and other public infrastructure.",
    mr: "पाडकामाच्या ठिकाणी आवश्यक ते बॅरिकेडिंग, सुरक्षा सूचना फलक, धूळ नियंत्रण उपाययोजना तसेच लगतच्या इमारती, सार्वजनिक रस्ते, पदपथ व इतर सार्वजनिक मालमत्तेच्या संरक्षणासाठी पुरेशी व्यवस्था करेन.",
  },
  {
    en: "I shall ensure that demolition debris and construction waste are collected, transported and disposed of only at authorised locations in accordance with applicable waste-management regulations.",
    mr: "पाडकामातून निर्माण होणारा मलबा व बांधकाम कचरा लागू असलेल्या कचरा व्यवस्थापन नियमांनुसार केवळ अधिकृत ठिकाणी संकलित करून, वाहतूक करून व त्याची विल्हेवाट लावेन.",
  },
  {
    en: "I shall not cause any obstruction to public roads, footpaths, drainage systems or neighbouring properties during demolition and removal of debris.",
    mr: "पाडकाम व मलबा हटविण्याच्या प्रक्रियेदरम्यान सार्वजनिक रस्ते, पदपथ, मलनिःसारण व्यवस्था किंवा लगतच्या मालमत्तांना कोणताही अडथळा अथवा नुकसान होणार नाही याची दक्षता घेईन.",
  },
  {
    en: "I shall be solely responsible for any accident, injury, loss of life, damage to adjoining properties or damage to public infrastructure arising out of the demolition work.",
    mr: "पाडकामाच्या कामामुळे उद्भवणाऱ्या कोणत्याही अपघातास, दुखापतीस, जीवितहानीस, लगतच्या मालमत्तेच्या नुकसानीस किंवा सार्वजनिक मालमत्तेच्या नुकसानीस मी स्वतः जबाबदार राहीन.",
  },
  {
    en: "I shall obtain all additional permissions / NOCs from concerned government departments and authorities, wherever applicable.",
    mr: "आवश्यकतेनुसार संबंधित शासकीय विभाग व प्राधिकरणांकडून आवश्यक त्या अतिरिक्त परवानग्या / ना-हरकत प्रमाणपत्रे प्राप्त करेन.",
  },
  {
    en: "I understand that permission for demolition shall not automatically entitle me to undertake reconstruction or redevelopment of the property. Separate development / building permission shall be obtained as required under applicable laws.",
    mr: "पाडकामासाठी मिळालेली परवानगी म्हणजे सदर मालमत्तेवर पुनर्बांधणी किंवा पुनर्विकास करण्याची परवानगी नाही, याची मला पूर्ण जाणीव आहे. लागू कायदे व नियमांनुसार पुनर्बांधणी / नवीन बांधकामासाठी स्वतंत्र विकास परवानगी / बांधकाम परवानगी प्राप्त करेन.",
  },
  {
    en: "I shall comply with all applicable provisions of municipal laws, the Maharashtra Regional and Town Planning Act, 1966, applicable Development Control Regulations and other relevant government rules and orders.",
    mr: "पाडकामाचे काम करताना लागू असलेल्या महानगरपालिका / नगरपरिषद अधिनियम, महाराष्ट्र प्रादेशिक व नगररचना अधिनियम, १९६६, लागू विकास नियंत्रण नियमावली तसेच शासनाचे इतर संबंधित नियम, विनियम व आदेशांचे पालन करेन.",
  },
  {
    en: "I understand that submission of this application or self-declaration does not itself constitute approval for demolition. I shall commence demolition only after receipt of formal permission from the competent authority.",
    mr: "केवळ अर्ज सादर केल्याने किंवा स्वयंघोषणापत्र दिल्याने पाडकामाची परवानगी प्राप्त होत नाही, याची मला जाणीव आहे. सक्षम प्राधिकरणाकडून अधिकृत पाडकाम परवानगी प्राप्त झाल्यानंतरच पाडकामाचे काम सुरू करेन.",
  },
  {
    en: "I undertake to comply with all conditions imposed by the Municipal Corporation / Municipal Council while granting demolition permission.",
    mr: "पाडकामाची परवानगी देताना महानगरपालिका / नगरपरिषदेमार्फत घालून देण्यात आलेल्या सर्व अटी व शर्तींचे पालन करेन.",
  },
  {
    en: "I understand that if any information or document submitted by me is found to be false, misleading or incorrect, the competent authority may take appropriate action as per applicable laws, including cancellation of permission and other legal proceedings.",
    mr: "माझ्याकडून सादर करण्यात आलेली कोणतीही माहिती किंवा कागदपत्रे खोटी, दिशाभूल करणारी किंवा चुकीची असल्याचे आढळून आल्यास, लागू कायद्यानुसार परवानगी रद्द करणे तसेच इतर कायदेशीर कारवाई करण्याचा अधिकार सक्षम प्राधिकरणास राहील, याची मला जाणीव आहे.",
  },
];

const PropertyDemolitionPermissionForm = () => {
  const handleSubmit = (values) => {
    const requiredFields = [
      ["Applicant Aadhaar Card Number", values.applicantAadhaar],
      ["Mobile Number", values.mobileNumber],
      ["Address", values.address],
      ["Property Tax Number", values.propertyTaxNumber],
      ["Licence Number", values.licenceNumber],
      ["Demolition Reason", values.demolitionReason],
      ["Demolition Start Date", values.demolitionStartDate],
      ["Demolition End Date", values.demolitionEndDate],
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
      values.demolitionEndDate < values.demolitionStartDate
    ) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Date",
        text: "Demolition end date cannot be earlier than start date.",
      });
      return;
    }

    if (!values.declarationAccepted) {
      Swal.fire({
        icon: "warning",
        title: "Declaration Required",
        text: "Please accept the self-declaration and undertaking.",
      });
      return;
    }

    console.log("Property Demolition Application:", values);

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
          PROPERTY DEMOLITION PERMISSION APPLICATION
          <div className="mt-2 text-base">
            मालमत्ता पाडण्याची परवानगी मिळण्यासाठी अर्ज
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

              {/* APPLICATION DETAILS */}
              <div className="overflow-hidden rounded-md border">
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
              </div>

              {/* APPLICANT DETAILS */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="A. APPLICANT DETAILS"
                  marathi="अ. अर्जदाराचा तपशील"
                />
                <div className="bg-gray-50 px-4">
                  <FieldPair
                    label="Applicant Aadhaar Card Number"
                    marathiLabel="अर्जदाराचा आधार कार्ड क्रमांक"
                    name="applicantAadhaar"
                    nameMr="applicantAadhaarMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    maxLength={12}
                    translit="digits"
                  />

                  <p className="pb-2 text-xs text-gray-500">
                    Only owner / authorised person can apply.
                    <br />
                    केवळ मालक / अधिकृत व्यक्ती अर्ज करू शकते.
                  </p>

                  <FieldPair
                    label="Applicant Name (as per Aadhaar)"
                    marathiLabel="अर्जदाराचे नाव (आधार कार्डनुसार)"
                    name="applicantName"
                    nameMr="applicantNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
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
              </div>

              {/* PROPERTY AND MAHAVASTU DETAILS */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="B. PROPERTY AND MAHAVASTU PROPOSAL DETAILS"
                  marathi="ब. मालमत्ता व महावास्तू प्रस्तावाचा तपशील"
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

                  <ChoicePair
                    label="Do you want to refer to an approved MahaVastu proposal?"
                    marathiLabel="मंजूर महावास्तू प्रस्तावाचा संदर्भ घ्यावयाचा आहे काय?"
                    name="referMahaVastu"
                    values={values}
                    setFieldValue={setFieldValue}
                    options={[
                      { value: "YES", en: "Yes", mr: "होय" },
                      { value: "NO", en: "No", mr: "नाही" },
                    ]}
                  />

                  <FieldPair
                    label="Project Name"
                    marathiLabel="प्रकल्पाचे नाव"
                    name="projectName"
                    nameMr="projectNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Site Address"
                    marathiLabel="स्थळाचा पत्ता"
                    name="siteAddress"
                    nameMr="siteAddressMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <FieldPair
                    label="Gross Plot Area (sq. m.)"
                    marathiLabel="भूखंडाचे एकूण क्षेत्रफळ (चौ. मी.)"
                    name="grossPlotArea"
                    nameMr="grossPlotAreaMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="number"
                    translit="digits"
                  />

                  <FieldPair
                    label="Net Plot Area (sq. m.)"
                    marathiLabel="भूखंडाचे निव्वळ क्षेत्रफळ (चौ. मी.)"
                    name="netPlotArea"
                    nameMr="netPlotAreaMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="number"
                    translit="digits"
                  />

                  <FieldPair
                    label="Tikka No. / City Survey No. / Survey No. / Khasara No. / Gut No."
                    marathiLabel="टिक्का क्र. / नगर भूमापन क्र. / सर्व्हे क्र. / खसरा क्र. / गट क्र."
                    name="tikkaNumber"
                    nameMr="tikkaNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Built-up Area (sq. m.)"
                    marathiLabel="बांधकाम क्षेत्रफळ (चौ. मी.)"
                    name="builtUpArea"
                    nameMr="builtUpAreaMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="number"
                    translit="digits"
                  />

                  <FieldPair
                    label="Plot No."
                    marathiLabel="भूखंड क्रमांक"
                    name="plotNumber"
                    nameMr="plotNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Final Plot No."
                    marathiLabel="अंतिम भूखंड क्रमांक"
                    name="finalPlotNumber"
                    nameMr="finalPlotNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Sector No."
                    marathiLabel="सेक्टर क्रमांक"
                    name="sectorNumber"
                    nameMr="sectorNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Village / Mouje Name"
                    marathiLabel="गाव / मौजेचे नाव"
                    name="villageName"
                    nameMr="villageNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Node / Village"
                    marathiLabel="नोड / गाव"
                    name="nodeVillage"
                    nameMr="nodeVillageMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />

                  <FieldPair
                    label="Sector / Gaothan"
                    marathiLabel="सेक्टर / गावठाण"
                    name="sectorGaothan"
                    nameMr="sectorGaothanMr"
                    values={values}
                    setFieldValue={setFieldValue}
                  />
                </div>
              </div>

              {/* TECHNICAL PROFESSIONAL DETAILS */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="C. TECHNICAL PROFESSIONAL DETAILS"
                  marathi="क. तांत्रिक व्यावसायिकाचा तपशील"
                />
                <div className="bg-gray-50 px-4">
                  <FieldPair
                    label="Name and Address of Architect / Licensed Engineer / Town Planner / Supervisor"
                    marathiLabel="वास्तुविशारद / परवानाधारक अभियंता / नगररचनाकार / पर्यवेक्षक यांचे नाव व पत्ता"
                    name="professionalNameAddress"
                    nameMr="professionalNameAddressMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <FieldPair
                    label="Licence Number"
                    marathiLabel="परवाना क्रमांक"
                    name="licenceNumber"
                    nameMr="licenceNumberMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    translit="digits"
                  />

                  <FieldPair
                    label="Licence Issue Date"
                    marathiLabel="परवाना जारी केल्याचा दिनांक"
                    name="licenceIssueDate"
                    nameMr="licenceIssueDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    required
                    translit="none"
                  />
                </div>
              </div>

              {/* DEMOLITION DETAILS */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="D. DEMOLITION DETAILS"
                  marathi="ड. मालमत्ता पाडण्याचा तपशील"
                />
                <div className="bg-gray-50 px-4">
                  <FieldPair
                    label="P-Line Area on Floor (sq. m.)"
                    marathiLabel="मजल्यावरील पी-लाईन क्षेत्रफळ (चौ. मी.)"
                    name="pLineArea"
                    nameMr="pLineAreaMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="number"
                    translit="digits"
                  />

                  <FieldPair
                    label="Reason for Demolition of Property"
                    marathiLabel="मालमत्ता पाडण्याचे कारण"
                    name="demolitionReason"
                    nameMr="demolitionReasonMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    multiline
                  />

                  <FieldPair
                    label="Demolition Start Date"
                    marathiLabel="मालमत्ता पाडण्याचा प्रारंभ दिनांक"
                    name="demolitionStartDate"
                    nameMr="demolitionStartDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    required
                    translit="none"
                  />

                  <FieldPair
                    label="Demolition End Date"
                    marathiLabel="मालमत्ता पाडण्याचा समाप्ती दिनांक"
                    name="demolitionEndDate"
                    nameMr="demolitionEndDateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    type="date"
                    required
                    translit="none"
                  />

                  <div className="border-t py-3 text-sm leading-6">
                    <p>
                      <strong>Applicant Guidance:</strong> Fields marked * are
                      mandatory. Dates are to be selected using calendar
                      controls on the online portal. This is a printable
                      template.
                    </p>
                    <p className="mt-2">
                      <strong>अर्जदारांसाठी सूचना:</strong> * अशी खूण असलेली
                      क्षेत्रे अनिवार्य आहेत. ऑनलाइन पोर्टलवर दिनदर्शिकेतून
                      दिनांक निवडावेत. हा छापील नमुना आहे.
                    </p>
                  </div>
                </div>
              </div>

              {/* SELF DECLARATION */}
              <div className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="E. SELF-DECLARATION AND UNDERTAKING"
                  marathi="इ. स्वयंघोषणापत्र व हमीपत्र"
                />

                <div className="bg-gray-50 px-4 py-3">
                  <DeclarationRow
                    english="I hereby declare and undertake that:"
                    marathi="मी याद्वारे खालीलप्रमाणे घोषित करतो / करते व हमी देतो / देते की:"
                  />

                  {declarations.slice(0, 9).map((item, index) => (
                    <DeclarationRow
                      key={index}
                      number={index + 1}
                      english={item.en}
                      marathi={item.mr}
                    />
                  ))}

                  <div className="border-y bg-[#eef4fb] px-3 py-3 text-sm font-semibold text-[#083c76]">
                    E. SELF-DECLARATION AND UNDERTAKING (CONTINUED)
                    <br />
                    इ. स्वयंघोषणापत्र व हमीपत्र (पुढे चालू)
                  </div>

                  {declarations.slice(9).map((item, index) => (
                    <DeclarationRow
                      key={index + 9}
                      number={index + 10}
                      english={item.en}
                      marathi={item.mr}
                    />
                  ))}

                  <DeclarationRow
                    english="I hereby accept full responsibility for compliance with the above declarations and conditions."
                    marathi="वरील सर्व घोषणांमधील अटी व शर्तींचे पालन करण्याची संपूर्ण जबाबदारी मी स्वीकारत असून, सदर स्वयंघोषणापत्रातील सर्व माहिती माझ्या माहिती व विश्वासानुसार सत्य व बरोबर असल्याचे घोषित करतो / करते."
                  />

                  {/* ACCEPTANCE */}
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
                        I have read and accepted the Self-Declaration and
                        Undertaking.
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
                        अर्जदाराची संमती{" "}
                        <span className="text-red-500">*</span>
                        <br />
                        मी स्वयंघोषणापत्र व हमीपत्र वाचून स्वीकारले आहे.
                      </span>
                    </label>
                  </div>

                  {/* DATE AND SIGNATURE */}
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
                    label="Signature"
                    marathiLabel="स्वाक्षरी"
                    name="applicantSignature"
                    nameMr="applicantSignatureMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    translit="none"
                  />
                </div>
              </div>

              {/* BUTTONS */}
              <div className="flex flex-wrap justify-center gap-3 pt-3">
                <Button
                  type="submit"
                  className="bg-[#083c76] hover:bg-[#062d5a]"
                >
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

export default PropertyDemolitionPermissionForm;
