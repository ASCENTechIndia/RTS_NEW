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
const TRANSFER_TYPE_OPTIONS = [
  ["By Inheritance", "By Inheritance", "वारसाहक्काने"],
  ["By Transfer", "By Transfer", "हस्तांतरणाद्वारे"],
];

const GENDER_OPTIONS = [
  ["Male", "Male", "पुरुष"],
  ["Female", "Female", "महिला"],
  ["Other", "Other", "इतर"],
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

  // A. Trade License and Transfer Details
  transferType: "",
  transferTypeMr: "",
  tradeLicenseNumber: "",
  tradeLicenseNumberMr: "",
  oldLicenseHolderName: "",
  oldLicenseHolderNameMr: "",

  // B. Applicant Details
  applicantAadhaar: "",
  applicantAadhaarMr: "",
  applicantName: "",
  applicantNameMr: "",
  gender: "",
  genderMr: "",
  applicantAddress: "",
  applicantAddressMr: "",
  mobileNumber: "",
  mobileNumberMr: "",
  email: "",
  emailMr: "",

  // C. Updated Partner Details
  numberOfPartners: "",
  numberOfPartnersMr: "",

  // D. Self-Declaration and Undertaking
  applicantAcceptance: false,
  applicantAcceptanceMr: false,
  place: "",
  placeMr: "",
  declarationDate: "",
  declarationDateMr: "",
  applicantSignature: "",
  applicantSignatureMr: "",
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

const SubSectionHeader = ({ english, marathi }) => (
  <div className="grid grid-cols-1 gap-2 border-b bg-gray-100 px-4 py-2 md:grid-cols-2">
    <h4 className="text-sm font-semibold text-[#083c76]">{english}</h4>
    <h4 className="text-sm font-semibold text-[#083c76]">{marathi}</h4>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */
const TradeLicenseTransferForm = () => {
  const handleSubmit = async (values) => {
    /* ---------- required fields ---------- */
    const requiredFields = [
      ["transferType", "Please select Type of Transfer."],
      ["tradeLicenseNumber", "Please enter Trade License Number."],
      ["oldLicenseHolderName", "Please enter Old License Holder Name."],
      [
        "applicantAadhaar",
        "Please enter Applicant Aadhaar Number / MahaSarathi ID.",
      ],
      ["gender", "Please select Gender."],
      ["applicantAddress", "Please enter Applicant Address."],
      ["numberOfPartners", "Please enter Updated Number of Partners."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

    /* ---------- Aadhaar validation ---------- */
    if (
      /^\d+$/.test(values.applicantAadhaar) &&
      values.applicantAadhaar.length !== 12
    ) {
      await Swal.fire({
        text: "Please enter valid 12 digit Applicant Aadhaar Number.",
      });
      return;
    }

    /* ---------- Mobile (optional but validate if entered) ---------- */
    if (
      String(values.mobileNumber || "").trim() &&
      !/^\d{10}$/.test(values.mobileNumber)
    ) {
      await Swal.fire({
        text: "Please enter valid 10 digit Mobile Number.",
      });
      return;
    }

    /* ---------- Email (optional but validate if entered) ---------- */
    if (
      String(values.email || "").trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
    ) {
      await Swal.fire({
        text: "Please enter valid Email ID.",
      });
      return;
    }

    /* ---------- Partners ---------- */
    const partnerCount = parseInt(values.numberOfPartners, 10);
    if (isNaN(partnerCount) || partnerCount < 1) {
      await Swal.fire({
        text: "Please enter valid Updated Number of Partners (at least 1).",
      });
      return;
    }

    for (let i = 1; i <= Math.min(partnerCount, 20); i++) {
      if (!String(values[`partnerName_${i}`] || "").trim()) {
        await Swal.fire({
          text: `Please enter Partner Name for Sr. No. ${i}.`,
        });
        return;
      }
      const aadhaar = String(values[`partnerAadhaar_${i}`] || "").trim();
      if (!aadhaar) {
        await Swal.fire({
          text: `Please enter Aadhaar Number for Partner ${i}.`,
        });
        return;
      }
      if (/^\d+$/.test(aadhaar) && aadhaar.length !== 12) {
        await Swal.fire({
          text: `Please enter valid 12 digit Aadhaar Number for Partner ${i}.`,
        });
        return;
      }
    }

    /* ---------- Acceptance ---------- */
    if (!values.applicantAcceptance) {
      await Swal.fire({
        text: "Please read and accept the self-declaration.",
      });
      return;
    }

    console.log("Trade License Transfer Application:", values);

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

        return (
          <Form className="w-full">
            <Card className="w-full overflow-hidden">
              <CardHeader className="border-b bg-white">
                <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                  TRADE LICENSE TRANSFER APPLICATION
                </CardTitle>
                <p className="text-center text-base font-semibold text-gray-700">
                  व्यापार परवाना हस्तांतरण अर्ज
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
                {/* A. TRADE LICENSE AND TRANSFER DETAILS                */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="A. TRADE LICENSE AND TRANSFER DETAILS"
                    marathi="अ. व्यापार परवाना व हस्तांतरणाचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <RadioPair
                      enLabel="Type of Transfer (Select one)"
                      mrLabel="हस्तांतरणाचा प्रकार (एक पर्याय निवडा)"
                      nameEn="transferType"
                      nameMr="transferTypeMr"
                      options={TRANSFER_TYPE_OPTIONS}
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Trade License Number"
                      marathiLabel="व्यापार परवाना क्रमांक"
                      name="tradeLicenseNumber"
                      nameMr="tradeLicenseNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Old License Holder Name"
                      marathiLabel="जुन्या परवानाधारकाचे नाव"
                      name="oldLicenseHolderName"
                      nameMr="oldLicenseHolderNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />
                  </div>
                </section>

                {/* ---------------------------------------------------- */}
                {/* B. APPLICANT DETAILS                                 */}
                {/* ---------------------------------------------------- */}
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
                      required
                      maxLength={12}
                      translit="digits"
                    />

                    <FieldPair
                      label="Applicant Name"
                      marathiLabel="अर्जदाराचे नाव"
                      name="applicantName"
                      nameMr="applicantNameMr"
                      values={values}
                      setFieldValue={setFieldValue}
                    />

                    <RadioPair
                      enLabel="Gender"
                      mrLabel="लिंग"
                      nameEn="gender"
                      nameMr="genderMr"
                      options={GENDER_OPTIONS}
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Applicant Address"
                      marathiLabel="अर्जदाराचा पत्ता"
                      name="applicantAddress"
                      nameMr="applicantAddressMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />

                    <FieldPair
                      label="Mobile Number"
                      marathiLabel="मोबाईल क्रमांक"
                      name="mobileNumber"
                      nameMr="mobileNumberMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      maxLength={10}
                      translit="digits"
                    />

                    <FieldPair
                      label="Email ID (Optional)"
                      marathiLabel="ई-मेल आयडी (ऐच्छिक)"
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
                {/* C. UPDATED PARTNER DETAILS                           */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="C. UPDATED PARTNER DETAILS"
                    marathi="क. अद्ययावत भागीदारांचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Updated Number of Partners"
                      marathiLabel="अद्ययावत भागीदारांची संख्या"
                      name="numberOfPartners"
                      nameMr="numberOfPartnersMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={2}
                      translit="digits"
                    />

                    <SubSectionHeader
                      english="Aadhaar Number of every partner (add rows as required):"
                      marathi="प्रत्येक भागीदाराचा आधार क्रमांक (आवश्यकतेनुसार ओळी वाढवाव्यात):"
                    />

                    {partnerCount === 0 ? (
                      <div className="grid grid-cols-1 gap-2 border-b py-4 text-sm text-gray-500 md:grid-cols-2">
                        <span>
                          Enter the Updated Number of Partners above to add
                          partner details.
                        </span>
                        <span>
                          भागीदाराचा तपशील जोडण्यासाठी वर अद्ययावत भागीदारांची
                          संख्या प्रविष्ट करा.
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
                              label={`Partner Name (${i})`}
                              marathiLabel={`भागीदाराचे नाव (${toMarathiDigits(i)})`}
                              name={`partnerName_${i}`}
                              nameMr={`partnerNameMr_${i}`}
                              values={values}
                              setFieldValue={setFieldValue}
                              required
                            />

                            <FieldPair
                              label={`Aadhaar Number (${i})`}
                              marathiLabel={`आधार क्रमांक (${toMarathiDigits(i)})`}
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
                {/* D. SELF-DECLARATION AND UNDERTAKING                  */}
                {/* ---------------------------------------------------- */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="D. SELF-DECLARATION AND UNDERTAKING"
                    marathi="ड. स्वयंघोषणापत्र व हमीपत्र"
                  />

                  <div className="space-y-4 p-4">
                    {/* Declaration text */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                        I / We hereby consent, agree, undertake and declare that
                        the information and documents provided in this
                        application are true, correct and complete to the best
                        of my / our knowledge. I / We understand that if any
                        information or document is found to be false or
                        incorrect, I / We shall be liable for rejection /
                        cancellation of the application or transfer of the trade
                        license and for such action as may be taken under
                        applicable rules. I / We undertake to conduct the
                        business in accordance with the conditions of the trade
                        license and applicable ULB rules.
                      </p>
                      <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                        मी / आम्ही याद्वारे संमती देतो / देतो, सहमती दर्शवितो /
                        दर्शवितो, हमी देतो / देतो व घोषित करतो / करतो की, या
                        अर्जामध्ये दिलेली माहिती व सादर केलेली कागदपत्रे माझ्या
                        / आमच्या माहितीनुसार खरी, अचूक व पूर्ण आहेत. कोणतीही
                        माहिती किंवा कागदपत्र खोटी अथवा चुकीची आढळल्यास अर्ज
                        किंवा व्यापार परवान्याचे हस्तांतरण नाकारले / रद्द केले
                        जाऊ शकते आणि लागू नियमांनुसार योग्य ती कारवाई होऊ शकते,
                        याची मला / आम्हाला जाणीव आहे. व्यापार परवान्यातील अटी व
                        स्थानिक स्वराज्य संस्थेचे लागू नियम यांचे पालन करून
                        व्यवसाय करण्याची मी / आम्ही हमी देतो / देतो.
                      </p>
                    </div>

                    {/* Acceptance checkbox */}
                    <div className="grid grid-cols-1 gap-3 border-b pb-4 md:grid-cols-2">
                      <label className="flex items-start gap-3 rounded-md border p-3 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={values.applicantAcceptance}
                          onChange={(e) =>
                            setFieldValue(
                              "applicantAcceptance",
                              e.target.checked,
                            )
                          }
                          className="mt-1 h-4 w-4"
                        />
                        <span>
                          Applicant Acceptance — I / We have read and accepted
                          the above declaration.
                        </span>
                      </label>

                      <label className="flex items-start gap-3 rounded-md border p-3 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={values.applicantAcceptanceMr}
                          onChange={(e) =>
                            setFieldValue(
                              "applicantAcceptanceMr",
                              e.target.checked,
                            )
                          }
                          className="mt-1 h-4 w-4"
                        />
                        <span>
                          अर्जदाराची संमती — मी / आम्ही वरील स्वयंघोषणापत्र
                          वाचून स्वीकारले आहे.
                        </span>
                      </label>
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
                      label="Applicant Signature / Thumb Impression"
                      marathiLabel="अर्जदाराची स्वाक्षरी / अंगठ्याचा ठसा"
                      name="applicantSignature"
                      nameMr="applicantSignatureMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      translit="none"
                    />
                  </div>
                </section>

                {/* Applicant Guidance */}
                <p className="text-xs italic text-gray-500">
                  Applicant Guidance: Fields marked * are mandatory. Email ID,
                  applicant name and mobile number are not marked mandatory in
                  this format. Enter the Aadhaar number of each partner; add
                  additional partner rows if required. Attach readable copies of
                  relevant identity and supporting documents as prescribed by
                  the ULB.
                  <br />
                  अर्जदारांसाठी सूचना: * अशी खूण असलेली क्षेत्रे अनिवार्य आहेत.
                  या नमुन्यात ई-मेल आयडी, अर्जदाराचे नाव व मोबाईल क्रमांक
                  अनिवार्य म्हणून दर्शविलेले नाहीत. प्रत्येक भागीदाराचा आधार
                  क्रमांक नोंदवावा; आवश्यकतेनुसार अतिरिक्त ओळी वाढवाव्यात.
                  स्थानिक स्वराज्य संस्थेने विहित केलेली ओळख व पूरक
                  कागदपत्रांच्या स्पष्ट प्रती जोडाव्यात.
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

export default TradeLicenseTransferForm;
