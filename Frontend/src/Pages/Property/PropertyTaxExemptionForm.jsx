
import React, { useEffect, useRef } from "react";
import { Formik, Form } from "formik";
import Swal from "sweetalert2";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// -------------------- Marathi Transliteration --------------------

const DEVANAGARI_DIGITS = [
    "०", "१", "२", "३", "४",
    "५", "६", "७", "८", "९"
];

const toMarathiDigits = (str = "") =>
    String(str).replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)]);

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
                app: "demopage"
            });

        const response = await fetch(url);
        const data = await response.json();

        if (data[0] === "SUCCESS") {
            return data[1][0][1][0];
        }
    } catch (error) {
        console.error("Marathi transliteration failed:", error);
    }

    return null;
};

// -------------------- Initial Values --------------------

const initialValues = {
    applicationNumber: "",
    applicationDate: new Date().toISOString().split("T")[0],
    ulbName: "",
    ulbNameMr: "",

    ownerAadhaar: "",
    ownerAadhaarMr: "",
    gender: "",
    ownerName: "",
    ownerNameMr: "",
    mobile: "",
    mobileMr: "",
    email: "",
    emailMr: "",

    propertyNumber: "",
    propertyNumberMr: "",
    waterConnectionNumber: "",
    waterConnectionNumberMr: "",
    propertyAddress: "",
    propertyAddressMr: "",
    propertyType: "",
    propertyTypeMr: "",
    propertyUsage: "",
    propertyUsageMr: "",

    exemptionReason: "",
    exemptionReasonMr: "",
    otherReason: "",
    otherReasonMr: "",

    declarationAccepted: false
};

// -------------------- Common Field Pair --------------------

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
    placeholder = ""
}) => {
    const Control = multiline ? Textarea : Input;

    const timerRef = useRef(null);
    const requestIdRef = useRef(0);
    const marathiEditedRef = useRef(false);

    useEffect(() => {
        return () => clearTimeout(timerRef.current);
    }, []);

    const handleEnglishChange = (e) => {
        let value = e.target.value;

        if (translit === "digits") {
            value = value.replace(/\D/g, "");
        }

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

            if (
                result !== null &&
                currentId === requestIdRef.current
            ) {
                setFieldValue(nameMr, result);
            }
        }, 400);
    };

    const handleMarathiChange = (e) => {
        const value = e.target.value;

        setFieldValue(nameMr, value);

        // Manual Marathi editing stops automatic overwriting.
        // Clearing Marathi resumes automatic transliteration.
        marathiEditedRef.current = value.trim() !== "";
    };

    return (
        <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">

            {/* English Field */}
            <div className="min-w-0 space-y-2">
                <Label className="font-medium whitespace-nowrap">
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <Control
                    type={
                        multiline
                            ? undefined
                            : type === "number"
                                ? "text"
                                : type
                    }
                    value={values[name] || ""}
                    placeholder={placeholder || `Enter ${label}`}
                    maxLength={maxLength}
                    disabled={disabled}
                    onChange={handleEnglishChange}
                    className={multiline ? "min-h-20 resize-y" : "w-full"}
                />
            </div>

            {/* Marathi Field */}
            <div className="min-w-0 space-y-2">
                <Label className="font-medium whitespace-nowrap">
                    {marathiLabel}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <Control
                    type={
                        multiline
                            ? undefined
                            : type === "number"
                                ? "text"
                                : type
                    }
                    value={values[nameMr] || ""}
                    placeholder={`${marathiLabel} प्रविष्ट करा`}
                    maxLength={maxLength}
                    onChange={handleMarathiChange}
                    className={multiline ? "min-h-20 resize-y" : "w-full"}
                />
            </div>
        </div>
    );
};

// -------------------- Section Header --------------------

const SectionHeader = ({ english, marathi }) => (
    <div className="grid grid-cols-1 gap-2 border-b bg-[#eef4fb] px-4 py-3 md:grid-cols-2">
        <h3 className="font-semibold text-[#083c76]">
            {english}
        </h3>

        <h3 className="font-semibold text-[#083c76]">
            {marathi}
        </h3>
    </div>
);

// -------------------- Radio Pair --------------------

const RadioPair = ({
    label,
    marathiLabel,
    name,
    values,
    setFieldValue,
    options,
    required = false
}) => (
    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">

        {/* English Radio */}
        <div className="space-y-2">
            <Label className="font-medium whitespace-nowrap">
                {label}
                {required && <span className="text-red-500"> *</span>}
            </Label>

            <div className="flex flex-wrap gap-5 pt-2">
                {options.map((item) => (
                    <label
                        key={item.value}
                        className="flex items-center gap-2 text-sm"
                    >
                        <input
                            type="radio"
                            name={name}
                            checked={values[name] === item.value}
                            onChange={() => setFieldValue(name, item.value)}
                        />
                        {item.en}
                    </label>
                ))}
            </div>
        </div>

        {/* Marathi Radio */}
        <div className="space-y-2">
            <Label className="font-medium whitespace-nowrap">
                {marathiLabel}
                {required && <span className="text-red-500"> *</span>}
            </Label>

            <div className="flex flex-wrap gap-5 pt-2">
                {options.map((item) => (
                    <label
                        key={item.value}
                        className="flex items-center gap-2 text-sm"
                    >
                        <input
                            type="radio"
                            name={`${name}Mr`}
                            checked={values[name] === item.value}
                            onChange={() => setFieldValue(name, item.value)}
                        />
                        {item.mr}
                    </label>
                ))}
            </div>
        </div>
    </div>
);

// -------------------- Exemption Reason Dropdown --------------------

const exemptionReasons = [
    {
        value: "PUBLIC_CHARITABLE_TRUST",
        en: "Public charitable trust",
        mr: "सार्वजनिक धर्मादाय न्यास"
    },
    {
        value: "ECOLOGICAL_SCHEME",
        en: "Ecologically beneficial scheme",
        mr: "पर्यावरणपूरक योजना",
        enDescription: "(Rainwater harvesting, vermicomposting, solar energy, etc.)",
        mrDescription: "(पर्जन्यजल संधारण, गांडूळखत निर्मिती, सौर ऊर्जा इ.)"
    },
    {
        value: "EX_SERVICEMAN",
        en: "Ex-serviceman or widow of ex-serviceman",
        mr: "माजी सैनिक किंवा माजी सैनिकाची विधवा पत्नी"
    },
    {
        value: "OTHER",
        en: "Other",
        mr: "इतर"
    }
];

const ExemptionReasonPair = ({
    values,
    setFieldValue
}) => {
    const handleReasonChange = (value) => {
        const selected = exemptionReasons.find(
            (item) => item.value === value
        );

        setFieldValue("exemptionReason", value);
        setFieldValue("exemptionReasonMr", selected?.mr || "");

        if (value !== "OTHER") {
            setFieldValue("otherReason", "");
            setFieldValue("otherReasonMr", "");
        }
    };

    return (
        <>
            <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">

                {/* English Dropdown */}
                <div className="min-w-0 space-y-2">
                    <Label className="font-medium">
                        Reason for Exemption
                    </Label>

                    <select
                        value={values.exemptionReason}
                        onChange={(e) => handleReasonChange(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm"
                    >
                        <option value="">Select Exemption Reason</option>

                        {exemptionReasons.map((item) => (
                            <option
                                key={item.value}
                                value={item.value}
                            >
                                {item.en}
                            </option>
                        ))}
                    </select>

                    <div className="space-y-3 rounded-md border bg-white p-3 text-sm">
                        {exemptionReasons.map((item) => (
                            <div key={item.value}>
                                <p>
                                    <span className="mr-2">
                                        {values.exemptionReason === item.value ? "☑" : "☐"}
                                    </span>
                                    {item.en}
                                </p>

                                {item.enDescription && (
                                    <p className="pl-6 text-xs text-gray-500">
                                        {item.enDescription}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Marathi Dropdown */}
                <div className="min-w-0 space-y-2">
                    <Label className="font-medium">
                        कर सवलतीचे कारण (निवड सूची)
                    </Label>

                    <select
                        value={values.exemptionReason}
                        onChange={(e) => handleReasonChange(e.target.value)}
                        className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-sm"
                    >
                        <option value="">कर सवलतीचे कारण निवडा</option>

                        {exemptionReasons.map((item) => (
                            <option
                                key={item.value}
                                value={item.value}
                            >
                                {item.mr}
                            </option>
                        ))}
                    </select>

                    <div className="space-y-3 rounded-md border bg-white p-3 text-sm">
                        {exemptionReasons.map((item) => (
                            <div key={item.value}>
                                <p>
                                    <span className="mr-2">
                                        {values.exemptionReason === item.value ? "☑" : "☐"}
                                    </span>
                                    {item.mr}
                                </p>

                                {item.mrDescription && (
                                    <p className="pl-6 text-xs text-gray-500">
                                        {item.mrDescription}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Other Reason */}
            {values.exemptionReason === "OTHER" && (
                <FieldPair
                    label="Specify Other Reason"
                    marathiLabel="इतर कारण नमूद करा"
                    name="otherReason"
                    nameMr="otherReasonMr"
                    values={values}
                    setFieldValue={setFieldValue}
                    required
                />
            )}
        </>
    );
};

// -------------------- Main Component --------------------

const PropertyTaxExemptionForm = () => {

    const handleSubmit = async (values) => {

        const requiredFields = [
            ["ownerAadhaar", "Please enter Owner Aadhaar Number."],
            ["gender", "Please select Applicant Gender."],
            ["ownerName", "Please enter Owner Full Name."],
            ["mobile", "Please enter Owner Mobile Number."],
            ["propertyNumber", "Please enter Property Number."],
            ["waterConnectionNumber", "Please enter Water Connection Number."],
            ["propertyAddress", "Please enter Property Address."],
            ["propertyType", "Please enter Property Type / Construction Type."],
            ["propertyUsage", "Please enter Property Usage Type."],
            ["exemptionReason", "Please select Reason for Exemption."]
        ];

        for (const [field, message] of requiredFields) {
            if (!String(values[field] || "").trim()) {
                await Swal.fire({
                    icon: "warning",
                    text: message
                });
                return;
            }
        }

        // Aadhaar Validation
        if (!/^\d{12}$/.test(values.ownerAadhaar)) {
            await Swal.fire({
                icon: "warning",
                text: "Please enter valid 12 digit Aadhaar Number."
            });
            return;
        }

        // Mobile Validation
        if (!/^\d{10}$/.test(values.mobile)) {
            await Swal.fire({
                icon: "warning",
                text: "Please enter valid 10 digit Mobile Number."
            });
            return;
        }

        // Email Validation (Optional)
        if (
            values.email &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
        ) {
            await Swal.fire({
                icon: "warning",
                text: "Please enter a valid Email ID."
            });
            return;
        }

        // Other Reason Validation
        if (
            values.exemptionReason === "OTHER" &&
            !values.otherReason.trim()
        ) {
            await Swal.fire({
                icon: "warning",
                text: "Please specify Other Exemption Reason."
            });
            return;
        }

        // Declaration Validation
        if (!values.declarationAccepted) {
            await Swal.fire({
                icon: "warning",
                text: "Please accept the declaration and undertaking."
            });
            return;
        }

        console.log("Property Tax Exemption Application:", values);

        await Swal.fire({
            icon: "success",
            title: "Validation Successful",
            text: "Property Tax Exemption Application UI validation completed successfully."
        });

        // Integrate your application submission API here.
    };

    return (
        <Formik
            initialValues={initialValues}
            onSubmit={handleSubmit}
        >
            {({
                values,
                setFieldValue,
                resetForm,
                isSubmitting
            }) => (
                <Form className="w-full">
                    <Card className="w-full overflow-hidden">

                        {/* Main Heading */}
                        <CardHeader className="border-b bg-white">
                            <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                                APPLICATION FOR GRANT OF PROPERTY TAX EXEMPTION
                            </CardTitle>

                            <p className="text-center text-base font-semibold text-gray-700">
                                मालमत्ता कर सवलत / करमाफी मंजूर करण्यासाठी अर्ज
                            </p>

                            <p className="text-center text-sm font-medium text-gray-600">
                                Municipal Corporation / Municipal Council
                                {" | "}
                                महानगरपालिका / नगरपरिषद
                            </p>
                        </CardHeader>

                        <CardContent className="space-y-6 p-4 sm:p-5">

                            {/* APPLICATION DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="APPLICATION DETAILS"
                                    marathi="अर्जाचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
                                    <FieldPair
                                        label="Application Number (System Generated)"
                                        marathiLabel="अर्ज क्रमांक (प्रणालीद्वारे तयार)"
                                        name="applicationNumber"
                                        nameMr="applicationNumber"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        disabled
                                        translit="none"
                                    />

                                    <FieldPair
                                        label="Application Date"
                                        marathiLabel="अर्ज दिनांक"
                                        name="applicationDate"
                                        nameMr="applicationDate"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        type="date"
                                        disabled
                                        translit="none"
                                    />

                                    <FieldPair
                                        label="ULB Name"
                                        marathiLabel="स्थानिक स्वराज्य संस्थेचे नाव"
                                        name="ulbName"
                                        nameMr="ulbNameMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        translit="none"
                                    />
                                </div>
                            </section>

                            {/* A. OWNER / APPLICANT DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="A. OWNER / APPLICANT DETAILS"
                                    marathi="अ. मालक / अर्जदाराचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">

                                    <FieldPair
                                        label="Owner's Aadhaar No. / MahaSarathi ID"
                                        marathiLabel="मालकाचा आधार क्रमांक / महा-सारथी आयडी"
                                        name="ownerAadhaar"
                                        nameMr="ownerAadhaarMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        maxLength={12}
                                        translit="digits"
                                    />

                                    <div className="grid grid-cols-1 gap-3 border-b py-3 md:grid-cols-2">
                                        <p className="text-xs leading-6 text-gray-600">
                                            For an institution / charitable trust, etc.,
                                            enter the authorized person's Aadhaar No. /
                                            MahaSarathi ID.
                                        </p>

                                        <p className="text-xs leading-6 text-gray-600">
                                            संस्था / धर्मादाय न्यास इत्यादींच्या बाबतीत
                                            अधिकृत व्यक्तीचा आधार क्रमांक /
                                            महा-सारथी आयडी नमूद करावा.
                                        </p>
                                    </div>

                                    <RadioPair
                                        label="Gender of Applicant"
                                        marathiLabel="अर्जदाराचे लिंग"
                                        name="gender"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "MALE",
                                                en: "Male",
                                                mr: "पुरुष"
                                            },
                                            {
                                                value: "FEMALE",
                                                en: "Female",
                                                mr: "महिला"
                                            },
                                            {
                                                value: "OTHER",
                                                en: "Other",
                                                mr: "इतर"
                                            }
                                        ]}
                                    />

                                    <FieldPair
                                        label="Owner's Full Name"
                                        marathiLabel="मालकाचे संपूर्ण नाव"
                                        name="ownerName"
                                        nameMr="ownerNameMr"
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

                            {/* B. PROPERTY AND TAX EXEMPTION DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="B. PROPERTY AND TAX EXEMPTION DETAILS"
                                    marathi="ब. मालमत्ता व कर सवलतीचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">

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
                                        label="Water Connection Number"
                                        marathiLabel="पाणी नळजोडणी क्रमांक"
                                        name="waterConnectionNumber"
                                        nameMr="waterConnectionNumberMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        translit="digits"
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
                                        label="Property Type / Construction Type"
                                        marathiLabel="मालमत्तेचा प्रकार / बांधकामाचा प्रकार"
                                        name="propertyType"
                                        nameMr="propertyTypeMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />

                                    <FieldPair
                                        label="Property Usage Type"
                                        marathiLabel="मालमत्तेच्या वापराचा प्रकार"
                                        name="propertyUsage"
                                        nameMr="propertyUsageMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />

                                    <ExemptionReasonPair
                                        values={values}
                                        setFieldValue={setFieldValue}
                                    />
                                </div>
                            </section>

                            {/* C. SELF-DECLARATION AND UNDERTAKING */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="C. SELF-DECLARATION AND UNDERTAKING"
                                    marathi="क. स्वयंघोषणापत्र व हमीपत्र"
                                />

                                <div className="space-y-4 bg-gray-50 p-4">

                                    {/* Declaration Introduction */}
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            I / We hereby consent, agree, undertake
                                            and declare that:
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            मी / आम्ही खालीलप्रमाणे संमती देतो /
                                            सहमती दर्शवितो / हमी देतो / घोषित करतो /
                                            करते की :
                                        </p>
                                    </div>

                                    {/* Declaration 1 */}
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            The said property is not being used for
                                            any commercial purpose or for deriving
                                            any commercial benefit.
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            सदर मालमत्तेचा कोणत्याही व्यावसायिक
                                            प्रयोजनासाठी अथवा व्यावसायिक लाभासाठी
                                            वापर केला जात नाही.
                                        </p>
                                    </div>

                                    {/* Declaration 2 */}
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            The information and documents furnished
                                            in the above application are true and
                                            correct. I / We are aware that I / We
                                            shall be liable for appropriate legal
                                            action if any information or document
                                            is found to be false or incorrect.
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            उपरोक्त अर्जात दिलेली माहिती व
                                            कागदपत्रे खरी व बरोबर आहेत. कोणतीही
                                            माहिती किंवा कागदपत्र चुकीचे / खोटे
                                            आढळल्यास योग्य त्या कायदेशीर कारवाईस
                                            मी / आम्ही पात्र राहू, याची मला /
                                            आम्हाला जाणीव आहे.
                                        </p>
                                    </div>

                                    {/* Applicant Acceptance */}
                                    <div className="flex items-start gap-3 rounded-md border bg-white p-4">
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

                                        <div className="grid flex-1 grid-cols-1 gap-2 text-sm md:grid-cols-2">
                                            <span>
                                                Applicant Acceptance
                                                <span className="text-red-500"> *</span>
                                                <br />
                                                I / We accept the declaration
                                                and undertaking.
                                            </span>

                                            <span>
                                                अर्जदाराची संमती
                                                <span className="text-red-500"> *</span>
                                                <br />
                                                मी / आम्ही स्वयंघोषणापत्र व
                                                हमीपत्र स्वीकारले आहे.
                                            </span>
                                        </div>
                                    </div>

                                    {/* Mandatory Note */}
                                    <div className="grid grid-cols-1 gap-3 border-t pt-3 md:grid-cols-2">
                                        <p className="text-sm leading-6 text-gray-600">
                                            Fields marked * are mandatory.
                                        </p>

                                        <p className="text-sm leading-6 text-gray-600">
                                            * अशी खूण असलेली क्षेत्रे अनिवार्य आहेत.
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {/* BUTTONS */}
                            <div className="flex flex-wrap justify-center gap-3 pt-3">
                                <Button
                                    type="submit"
                                    disabled={isSubmitting}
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

                        </CardContent>
                    </Card>
                </Form>
            )}
        </Formik>
    );
};

export default PropertyTaxExemptionForm;
