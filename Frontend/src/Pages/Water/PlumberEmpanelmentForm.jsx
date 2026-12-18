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

  // A. Applicant Details
  aadhaarOrMahaSarathi: "",
  aadhaarOrMahaSarathiMr: "",
  applicantFullName: "",
  applicantFullNameMr: "",
  gender: "",
  genderMr: "",
  address: "",
  addressMr: "",
  mobileNumber: "",
  mobileNumberMr: "",
  email: "",
  emailMr: "",
  technicalQualification: "",
  technicalQualificationMr: "",

  // B. Documents / Qualification Details
  qualificationCertificate: "",
  qualificationCertificateMr: "",
  workExperience: "",
  workExperienceMr: "",

  // C. Aadhaar-based OTP Verification
  aadhaarLinkedMobile: "",
  aadhaarLinkedMobileMr: "",
  otp: "",
  otpMr: "",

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
/*  Section header                                                     */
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
const PlumberEmpanelmentForm = () => {
  const handleSubmit = async (values) => {
    /* ---------- required fields ---------- */
    const requiredFields = [
      ["aadhaarOrMahaSarathi", "Please enter Aadhaar Number / MahaSarathi ID."],
      ["applicantFullName", "Please enter Applicant's Full Name."],
      ["gender", "Please select Gender."],
      ["address", "Please enter Address."],
      ["mobileNumber", "Please enter Mobile Number."],
      ["technicalQualification", "Please enter Technical Qualification."],
      ["aadhaarLinkedMobile", "Please enter Aadhaar-linked Mobile Number."],
      ["otp", "Please enter OTP."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

    /* ---------- numeric validations ---------- */
    if (!/^\d{10}$/.test(values.mobileNumber)) {
      await Swal.fire({
        text: "Please enter valid 10 digit Mobile Number.",
      });
      return;
    }

    if (
      /^\d+$/.test(values.aadhaarOrMahaSarathi) &&
      values.aadhaarOrMahaSarathi.length !== 12
    ) {
      await Swal.fire({
        text: "Please enter valid 12 digit Aadhaar Number.",
      });
      return;
    }

    if (!/^\d{10}$/.test(values.aadhaarLinkedMobile)) {
      await Swal.fire({
        text: "Please enter valid 10 digit Aadhaar-linked Mobile Number.",
      });
      return;
    }

    if (!/^\d{4,8}$/.test(values.otp)) {
      await Swal.fire({
        text: "Please enter valid OTP (4 to 8 digits).",
      });
      return;
    }

    /* ---------- optional email validation ---------- */
    if (
      String(values.email || "").trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
    ) {
      await Swal.fire({
        text: "Please enter valid Email ID.",
      });
      return;
    }

    /* ---------- acceptance checkbox ---------- */
    if (!values.applicantAcceptance) {
      await Swal.fire({
        text: "Please read and accept the self-declaration.",
      });
      return;
    }

    console.log("Plumber Empanelment Application:", values);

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
                PLUMBER EMPANELMENT APPLICATION
              </CardTitle>
              <p className="text-center text-base font-semibold text-gray-700">
                प्लंबर पॅनेलवरील नोंदणीसाठी अर्ज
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
              {/* A. APPLICANT DETAILS                                 */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="A. APPLICANT DETAILS"
                  marathi="अ. अर्जदाराचा तपशील"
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

                  <FieldPair
                    label="Applicant's Full Name"
                    marathiLabel="अर्जदाराचे संपूर्ण नाव"
                    name="applicantFullName"
                    nameMr="applicantFullNameMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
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
                    label="Address"
                    marathiLabel="पत्ता"
                    name="address"
                    nameMr="addressMr"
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
                    required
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

                  <FieldPair
                    label="Technical Qualification (Trade certificate / ITI / other relevant qualification)"
                    marathiLabel="तांत्रिक पात्रता (व्यवसाय प्रमाणपत्र / आयटीआय / इतर संबंधित पात्रता)"
                    name="technicalQualification"
                    nameMr="technicalQualificationMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    multiline
                  />
                </div>
              </section>

              {/* ---------------------------------------------------- */}
              {/* B. DOCUMENTS / QUALIFICATION DETAILS                 */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="B. DOCUMENTS / QUALIFICATION DETAILS"
                  marathi="ब. कागदपत्रे / पात्रतेचा तपशील"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Qualification Certificate / Details"
                    marathiLabel="पात्रता प्रमाणपत्र / तपशील"
                    name="qualificationCertificate"
                    nameMr="qualificationCertificateMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />

                  <FieldPair
                    label="Relevant Work Experience (if any)"
                    marathiLabel="संबंधित कामाचा अनुभव (असल्यास)"
                    name="workExperience"
                    nameMr="workExperienceMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    multiline
                  />
                </div>
              </section>

              {/* ---------------------------------------------------- */}
              {/* C. AADHAAR-BASED OTP VERIFICATION                    */}
              {/* ---------------------------------------------------- */}
              <section className="overflow-hidden rounded-md border">
                <SectionHeader
                  english="C. AADHAAR-BASED OTP VERIFICATION"
                  marathi="क. आधार-आधारित ओटीपी पडताळणी"
                />

                <div className="px-4 bg-gray-50">
                  <FieldPair
                    label="Aadhaar-linked Mobile Number"
                    marathiLabel="आधारशी संलग्न मोबाईल क्रमांक"
                    name="aadhaarLinkedMobile"
                    nameMr="aadhaarLinkedMobileMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    maxLength={10}
                    translit="digits"
                  />

                  <FieldPair
                    label="OTP"
                    marathiLabel="ओटीपी"
                    name="otp"
                    nameMr="otpMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                    maxLength={8}
                    translit="digits"
                  />

                  <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                    <p className="rounded-md bg-blue-50 p-3 text-sm text-gray-700">
                      OTP verification shall be completed through the authorised
                      authentication service.
                    </p>
                    <p className="rounded-md bg-blue-50 p-3 text-sm text-gray-700">
                      ओटीपी पडताळणी अधिकृत प्रमाणीकरण सेवेद्वारे पूर्ण केली
                      जाईल.
                    </p>
                  </div>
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
                      the information and documents provided in this application
                      are true, correct and complete to the best of my / our
                      knowledge. I / We understand that if any information or
                      document is found to be false, incorrect or misleading, I
                      / We shall be liable for rejection / cancellation of
                      empanelment and for such action as may be taken under
                      applicable rules. I / We undertake to carry out plumbing
                      work in accordance with the applicable ULB rules,
                      technical requirements and directions issued by the
                      competent authority.
                    </p>
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      मी / आम्ही याद्वारे संमती देतो / देतो, सहमती दर्शवितो /
                      दर्शवितो, हमी देतो / देतो व घोषित करतो / करतो की, या
                      अर्जामध्ये दिलेली माहिती व सादर केलेली कागदपत्रे माझ्या /
                      आमच्या माहितीनुसार खरी, अचूक व पूर्ण आहेत. कोणतीही माहिती
                      किंवा कागदपत्र खोटी, चुकीची अथवा दिशाभूल करणारी आढळल्यास
                      माझी / आमची नोंदणी / पॅनेलवरील समावेश नाकारला / रद्द केला
                      जाऊ शकतो आणि लागू नियमांनुसार योग्य ती कारवाई होऊ शकते,
                      याची मला / आम्हाला जाणीव आहे. सक्षम प्राधिकाऱ्याने
                      दिलेल्या निर्देशांनुसार तसेच स्थानिक स्वराज्य संस्थेचे
                      लागू नियम व तांत्रिक निकष यांचे पालन करून प्लंबिंगचे काम
                      करण्याची मी / आम्ही हमी देतो / देतो.
                    </p>
                  </div>

                  {/* Acceptance checkbox */}
                  <div className="grid grid-cols-1 gap-3 border-b pb-4 md:grid-cols-2">
                    <label className="flex items-start gap-3 rounded-md border p-3 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={values.applicantAcceptance}
                        onChange={(e) =>
                          setFieldValue("applicantAcceptance", e.target.checked)
                        }
                        className="mt-1 h-4 w-4"
                      />
                      <span>
                        Applicant Acceptance{" "}
                        <span className="text-red-500">*</span> — I / We have
                        read and accepted the above declaration.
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
                        अर्जदाराची संमती <span className="text-red-500">*</span>{" "}
                        — मी / आम्ही वरील स्वयंघोषणापत्र वाचून स्वीकारले आहे.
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
                Applicant Guidance: Fields marked * are mandatory. Email ID and
                work experience are optional. Attach / upload readable copies of
                identity proof and technical qualification certificate as
                required by the ULB.
                <br />
                अर्जदारांसाठी सूचना: * अशी खूण असलेली क्षेत्रे अनिवार्य आहेत.
                ई-मेल आयडी व कामाचा अनुभव ऐच्छिक आहे. स्थानिक स्वराज्य
                संस्थेच्या आवश्यकतेनुसार ओळखपत्र व तांत्रिक पात्रता
                प्रमाणपत्राच्या स्पष्ट व वाचनीय प्रती जोडाव्यात / अपलोड
                कराव्यात.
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

export default PlumberEmpanelmentForm;
