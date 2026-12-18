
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
    applicationNumberMr: "",
    applicationDate: new Date().toISOString().split("T")[0],
    applicationDateMr: new Date().toISOString().split("T")[0],
    ulbName: "",
    ulbNameMr: "",

    // A. Applicant Details
    aadhaarNumber: "",
    aadhaarNumberMr: "",
    gender: "",
    applicantName: "",
    applicantNameMr: "",
    applicantMobile: "",
    applicantMobileMr: "",

    // B. Company / Organization Details
    companyName: "",
    companyNameMr: "",
    companyContact: "",
    companyContactMr: "",
    companyEmail: "",
    companyEmailMr: "",

    // C. Excavation Details
    excavationNature: [],
    otherExcavationNature: "",
    otherExcavationNatureMr: "",
    excavationSite: "",
    excavationSiteMr: "",
    originPoint: "",
    originPointMr: "",
    destinationPoint: "",
    destinationPointMr: "",
    excavationLength: "",
    excavationLengthMr: "",
    excavationWidth: "",
    excavationWidthMr: "",
    excavationDepth: "",
    excavationDepthMr: "",
    excavationMethod: "",

    // D. Site Supervisor / Engineer Details
    supervisorName: "",
    supervisorNameMr: "",
    supervisorContact: "",
    supervisorContactMr: "",

    // E. Payment and Road Reinstatement
    paymentMode: "",
    reinstatementAgency: "",

    // F. Self Declaration and Undertaking
    workStartDate: "",
    workStartDateMr: "",
    workEndDate: "",
    workEndDateMr: "",
    applicantAcceptance: false,
    declarationDate: "",
    declarationDateMr: "",
    applicantSignature: "",
    applicantSignatureMr: ""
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
        // Clearing the Marathi field resumes automatic transliteration.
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
                    disabled={disabled}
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
                            className="accent-blue-600"
                        />
                        {item.en}
                    </label>
                ))}
            </div>
        </div>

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
                            className="accent-blue-600"
                        />
                        {item.mr}
                    </label>
                ))}
            </div>
        </div>
    </div>
);

// -------------------- Checkbox Group Pair --------------------

const CheckboxGroupPair = ({
    label,
    marathiLabel,
    name,
    values,
    setFieldValue,
    options,
    required = false
}) => {
    const selectedValues = values[name] || [];

    const handleChange = (optionValue, checked) => {
        const updatedValues = checked
            ? [...selectedValues, optionValue]
            : selectedValues.filter((item) => item !== optionValue);

        setFieldValue(name, updatedValues);
    };

    return (
        <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
            {/* English */}
            <div className="space-y-2">
                <Label className="font-medium whitespace-normal">
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                    {options.map((item) => (
                        <label
                            key={item.value}
                            className="flex items-center gap-2 text-sm"
                        >
                            <input
                                type="checkbox"
                                checked={selectedValues.includes(item.value)}
                                onChange={(e) =>
                                    handleChange(item.value, e.target.checked)
                                }
                                className="h-4 w-4 accent-blue-600"
                            />
                            {item.en}
                        </label>
                    ))}
                </div>
            </div>

            {/* Marathi */}
            <div className="space-y-2">
                <Label className="font-medium whitespace-normal">
                    {marathiLabel}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                    {options.map((item) => (
                        <label
                            key={item.value}
                            className="flex items-center gap-2 text-sm"
                        >
                            <input
                                type="checkbox"
                                checked={selectedValues.includes(item.value)}
                                onChange={(e) =>
                                    handleChange(item.value, e.target.checked)
                                }
                                className="h-4 w-4 accent-blue-600"
                            />
                            {item.mr}
                        </label>
                    ))}
                </div>
            </div>
        </div>
    );
};

// -------------------- Declaration Pair --------------------

const DeclarationPair = ({ english, marathi, number }) => (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <p className="rounded-md bg-white p-3 text-sm leading-7">
            {number && <span className="mr-1 font-semibold">{number}.</span>}
            {english}
        </p>

        <p className="rounded-md bg-white p-3 text-sm leading-7">
            {number && <span className="mr-1 font-semibold">{number}.</span>}
            {marathi}
        </p>
    </div>
);

// -------------------- Main Component --------------------

const RoadCuttingPermissionForm = () => {

    const handleSubmit = async (values) => {
        const requiredFields = [
            ["ulbName", "Please enter ULB Name."],

            // A. Applicant Details
            ["aadhaarNumber", "Please enter Applicant Aadhaar Number."],
            ["gender", "Please select Applicant Gender."],
            ["applicantName", "Please enter Applicant Full Name."],
            ["applicantMobile", "Please enter Applicant Mobile Number."],

            // B. Company / Organization Details
            ["companyName", "Please enter Company / Organization Name."],
            ["companyContact", "Please enter Company / Organization Contact Number."],
            ["companyEmail", "Please enter Company / Organization Email ID."],

            // C. Excavation Details
            ["excavationSite", "Please enter Excavation Site."],
            ["originPoint", "Please enter Exact Origin Point."],
            ["destinationPoint", "Please enter Exact Destination Point."],
            ["excavationLength", "Please enter Excavation Length."],
            ["excavationWidth", "Please enter Excavation Width."],
            ["excavationDepth", "Please enter Excavation Depth."],
            ["excavationMethod", "Please select Excavation Method."],

            // D. Supervisor Details
            ["supervisorName", "Please enter Site Supervisor / Engineer Name."],
            ["supervisorContact", "Please enter Supervisor Contact Number."],

            // E. Payment Details
            ["paymentMode", "Please select Payment Mode."],
            ["reinstatementAgency", "Please select Road Reinstatement Agency."],

            // F. Work Period
            ["workStartDate", "Please select Work Start Date."],
            ["workEndDate", "Please select Work End Date."]
        ];

        for (const [field, message] of requiredFields) {
            if (!String(values[field] || "").trim()) {
                await Swal.fire({ text: message });
                return;
            }
        }

        // Aadhaar Validation
        if (!/^\d{12}$/.test(values.aadhaarNumber)) {
            await Swal.fire({
                text: "Please enter valid 12 digit Aadhaar Number."
            });
            return;
        }

        // Mobile Validation
        if (!/^\d{10}$/.test(values.applicantMobile)) {
            await Swal.fire({
                text: "Please enter valid 10 digit Applicant Mobile Number."
            });
            return;
        }

        // Company Contact Validation
        if (!/^\d{10}$/.test(values.companyContact)) {
            await Swal.fire({
                text: "Please enter valid 10 digit Company Contact Number."
            });
            return;
        }

        // Email Validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(values.companyEmail)) {
            await Swal.fire({
                text: "Please enter a valid Company / Organization Email ID."
            });
            return;
        }

        // Excavation Nature Validation
        if (!values.excavationNature.length) {
            await Swal.fire({
                text: "Please select at least one Nature of Excavation."
            });
            return;
        }

        if (
            values.excavationNature.includes("Other Similar Works") &&
            !values.otherExcavationNature.trim()
        ) {
            await Swal.fire({
                text: "Please specify Other Excavation Work."
            });
            return;
        }

        // Excavation Measurements Validation
        const measurements = [
            ["excavationLength", "Length"],
            ["excavationWidth", "Width"],
            ["excavationDepth", "Depth"]
        ];

        for (const [field, label] of measurements) {
            if (
                !Number.isFinite(Number(values[field])) ||
                Number(values[field]) <= 0
            ) {
                await Swal.fire({
                    text: `Please enter a valid Excavation ${label}.`
                });
                return;
            }
        }

        // Supervisor Contact Validation
        if (!/^\d{10}$/.test(values.supervisorContact)) {
            await Swal.fire({
                text: "Please enter valid 10 digit Supervisor Contact Number."
            });
            return;
        }

        // Work Period Validation
        if (values.workEndDate < values.workStartDate) {
            await Swal.fire({
                text: "Work End Date must be after or equal to Work Start Date."
            });
            return;
        }

        // Declaration Validation
        if (!values.applicantAcceptance) {
            await Swal.fire({
                text: "Please accept the Self-Declaration and Undertaking."
            });
            return;
        }

        console.log("Road Cutting Permission Application:", values);

        await Swal.fire({
            icon: "success",
            text: "UI validation completed successfully."
        });
    };

    const excavationOptions = [
        {
            value: "OFC Cable",
            en: "OFC Cable",
            mr: "ऑप्टिकल फायबर केबल"
        },
        {
            value: "Cable",
            en: "Cable",
            mr: "केबल"
        },
        {
            value: "Gas Pipeline",
            en: "Gas Pipeline",
            mr: "गॅस वाहिनी"
        },
        {
            value: "Electrical Line",
            en: "Electrical Line",
            mr: "विद्युत वाहिनी"
        },
        {
            value: "Sewerage Line",
            en: "Sewerage Line",
            mr: "मलनिःसारण वाहिनी"
        },
        {
            value: "Water Supply Pipeline",
            en: "Water Supply Pipeline",
            mr: "पाणीपुरवठा वाहिनी"
        },
        {
            value: "Other Similar Works",
            en: "Other Similar Works",
            mr: "इतर तत्सम कामे"
        }
    ];

    return (
        <Formik
            initialValues={initialValues}
            onSubmit={handleSubmit}
        >
            {({ values, setFieldValue, resetForm }) => (
                <Form className="w-full">
                    <Card className="w-full overflow-hidden">

                        {/* Main Heading */}
                        <CardHeader className="border-b bg-white">
                            <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                                ROAD CUTTING PERMISSION APPLICATION
                            </CardTitle>

                            <p className="text-center text-base font-semibold text-gray-700">
                                रस्ता खोदाई परवानगी अर्ज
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
                                        required
                                    />
                                </div>
                            </section>

                            {/* A. APPLICANT DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="A. APPLICANT DETAILS"
                                    marathi="अ. अर्जदाराचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
                                    <FieldPair
                                        label="Aadhaar Number / MahaSarathi ID of Applicant"
                                        marathiLabel="अर्जदाराचा आधार क्रमांक / महा-सारथी आयडी"
                                        name="aadhaarNumber"
                                        nameMr="aadhaarNumberMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        maxLength={12}
                                        translit="digits"
                                    />

                                    <RadioPair
                                        label="Gender"
                                        marathiLabel="लिंग"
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
                                        label="Applicant Full Name"
                                        marathiLabel="अर्जदाराचे संपूर्ण नाव"
                                        name="applicantName"
                                        nameMr="applicantNameMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />

                                    <FieldPair
                                        label="Applicant Mobile No."
                                        marathiLabel="अर्जदाराचा मोबाईल क्रमांक"
                                        name="applicantMobile"
                                        nameMr="applicantMobileMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        maxLength={10}
                                        translit="digits"
                                    />
                                </div>
                            </section>

                            {/* B. COMPANY / ORGANIZATION DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="B. COMPANY / ORGANIZATION DETAILS"
                                    marathi="ब. कंपनी / संस्थेचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
                                    <FieldPair
                                        label="Name of Company / Organization"
                                        marathiLabel="कंपनी / संस्थेचे नाव"
                                        name="companyName"
                                        nameMr="companyNameMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />

                                    <FieldPair
                                        label="Company / Organization Contact No."
                                        marathiLabel="कंपनी / संस्थेचा संपर्क क्रमांक"
                                        name="companyContact"
                                        nameMr="companyContactMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        maxLength={10}
                                        translit="digits"
                                    />

                                    <FieldPair
                                        label="Company / Organization Email ID"
                                        marathiLabel="कंपनी / संस्थेचा ई-मेल आयडी"
                                        name="companyEmail"
                                        nameMr="companyEmailMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        type="email"
                                        translit="none"
                                    />
                                </div>
                            </section>

                            {/* C. EXCAVATION DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="C. EXCAVATION DETAILS"
                                    marathi="क. रस्ता खोदाईचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
                                    <CheckboxGroupPair
                                        label="Nature of Excavation (Select)"
                                        marathiLabel="खोदाईचे स्वरूप (निवडा)"
                                        name="excavationNature"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        options={excavationOptions}
                                        required
                                    />

                                    {values.excavationNature.includes(
                                        "Other Similar Works"
                                    ) && (
                                        <FieldPair
                                            label="Specify Other Similar Works"
                                            marathiLabel="इतर तत्सम कामांचा तपशील"
                                            name="otherExcavationNature"
                                            nameMr="otherExcavationNatureMr"
                                            values={values}
                                            setFieldValue={setFieldValue}
                                            required
                                        />
                                    )}

                                    <FieldPair
                                        label="Excavation Site (Location)"
                                        marathiLabel="खोदाईचे ठिकाण"
                                        name="excavationSite"
                                        nameMr="excavationSiteMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        multiline
                                    />

                                    <FieldPair
                                        label="Exact Origin Point of Excavation"
                                        marathiLabel="खोदाईचा अचूक प्रारंभ बिंदू"
                                        name="originPoint"
                                        nameMr="originPointMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        multiline
                                    />

                                    <FieldPair
                                        label="Exact Destination / End Point of Excavation"
                                        marathiLabel="खोदाईचा अचूक अंतिम बिंदू"
                                        name="destinationPoint"
                                        nameMr="destinationPointMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        multiline
                                    />

                                    <FieldPair
                                        label="Length of Excavation (m)"
                                        marathiLabel="खोदाईची लांबी (मी.)"
                                        name="excavationLength"
                                        nameMr="excavationLengthMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        type="number"
                                        translit="digits"
                                    />

                                    <FieldPair
                                        label="Width of Excavation (m)"
                                        marathiLabel="खोदाईची रुंदी (मी.)"
                                        name="excavationWidth"
                                        nameMr="excavationWidthMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        type="number"
                                        translit="digits"
                                    />

                                    <FieldPair
                                        label="Depth of Excavation (m)"
                                        marathiLabel="खोदाईची खोली (मी.)"
                                        name="excavationDepth"
                                        nameMr="excavationDepthMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        type="number"
                                        translit="digits"
                                    />

                                    <RadioPair
                                        label="Method of Excavation"
                                        marathiLabel="खोदाईची पद्धत"
                                        name="excavationMethod"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "HDD",
                                                en: "HDD",
                                                mr: "एचडीडी"
                                            },
                                            {
                                                value: "Open Trenching",
                                                en: "Open Trenching",
                                                mr: "उघडा चर"
                                            },
                                            {
                                                value: "Pits",
                                                en: "Pits",
                                                mr: "खड्डे"
                                            },
                                            {
                                                value: "Duct",
                                                en: "Duct",
                                                mr: "डक्ट"
                                            }
                                        ]}
                                    />
                                </div>
                            </section>

                            {/* D. SITE SUPERVISOR / ENGINEER DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="D. SITE SUPERVISOR / ENGINEER DETAILS"
                                    marathi="ड. स्थळ पर्यवेक्षक / अभियंत्याचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
                                    <FieldPair
                                        label="Name of Company / Organization Site Supervisor / Engineer"
                                        marathiLabel="कंपनी / संस्थेच्या स्थळ पर्यवेक्षक / अभियंत्याचे नाव"
                                        name="supervisorName"
                                        nameMr="supervisorNameMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />

                                    <FieldPair
                                        label="Contact No. of Site Supervisor / Engineer"
                                        marathiLabel="स्थळ पर्यवेक्षक / अभियंत्याचा संपर्क क्रमांक"
                                        name="supervisorContact"
                                        nameMr="supervisorContactMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        maxLength={10}
                                        translit="digits"
                                    />
                                </div>
                            </section>

                            {/* E. PAYMENT AND ROAD REINSTATEMENT */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="E. PAYMENT AND ROAD REINSTATEMENT"
                                    marathi="इ. शुल्क भरणा व रस्ता पूर्ववत करण्याचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
                                    <RadioPair
                                        label="Payment Mode for Excavation Charges"
                                        marathiLabel="खोदाई शुल्क भरण्याची पद्धत"
                                        name="paymentMode"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "DD",
                                                en: "DD",
                                                mr: "धनाकर्ष (DD)"
                                            },
                                            {
                                                value: "RTGS",
                                                en: "RTGS",
                                                mr: "आरटीजीएस (RTGS)"
                                            }
                                        ]}
                                    />

                                    <RadioPair
                                        label="Agency Responsible for Quality Road Reinstatement"
                                        marathiLabel="रस्ता दर्जेदार पद्धतीने पूर्ववत करणारी यंत्रणा"
                                        name="reinstatementAgency"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "APPLICANT_AGENCY",
                                                en: "Applicant Agency",
                                                mr: "अर्जदार संस्था"
                                            },
                                            {
                                                value: "MUNICIPAL_ULB",
                                                en: "Municipal Corporation / ULB",
                                                mr: "महानगरपालिका / स्थानिक स्वराज्य संस्था"
                                            }
                                        ]}
                                    />
                                </div>
                            </section>

                            {/* F. SELF-DECLARATION AND UNDERTAKING */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="F. SELF-DECLARATION AND UNDERTAKING"
                                    marathi="फ. स्वयंघोषणापत्र व हमीपत्र"
                                />

                                <div className="space-y-4 bg-gray-50 p-4">

                                    <DeclarationPair
                                        english="I / We hereby consent, agree, undertake and declare as follows:"
                                        marathi="मी / आम्ही खालीलप्रमाणे संमती देतो / सहमती दर्शवितो / हमी देतो / घोषित करतो / करते की:"
                                    />

                                    <DeclarationPair
                                        number="1"
                                        english="Excavation of the public road in the area shall be restricted to the limits of the permission granted."
                                        marathi="परिसरातील सार्वजनिक रस्त्याची खोदाई परवानगीच्या मर्यादेत करण्यात येईल."
                                    />

                                    <DeclarationPair
                                        number="2"
                                        english="We shall take every precaution to ensure that the work does not cause inconvenience or obstruct traffic."
                                        marathi="सदर कामामुळे कोणत्याही प्रकारची गैरसोय होणार नाही व वाहतुकीस अडथळा येणार नाही याची आम्ही पूर्ण दक्षता घेऊ."
                                    />

                                    <DeclarationPair
                                        number="3"
                                        english="We undertake to restore the concerned road to its original condition after completion of the work and comply with all conditions and rules of the Municipal Corporation / Municipal Council / Nagar Panchayat."
                                        marathi="काम पूर्ण झाल्यानंतर संबंधित रस्ता पूर्ववत करून देण्याची तसेच महानगरपालिकेच्या / नगरपरिषदेच्या / नगरपंचायतीच्या सर्व अटी व नियमांचे पालन करण्याची आम्ही हमी देत आहोत."
                                    />

                                    <DeclarationPair
                                        number="4"
                                        english="If necessary, excavation shall be carried out through the concrete pavers on the roadside strip for laying the pipeline."
                                        marathi="आवश्यकता असल्यास खोदाई करताना साईडपट्टीमधील काँक्रीट पेव्हरमधून खोदाई करून पाईपलाईन टाकण्यात येईल."
                                    />

                                    <DeclarationPair
                                        number="5"
                                        english="We shall take care not to damage drinking water and wastewater pipelines, electrical and telephone cables or other utilities during excavation. If damage occurs, we shall be responsible for repairs."
                                        marathi="रस्ता खोदताना पिण्याच्या पाण्याच्या व सांडपाण्याच्या पाईपलाईन तसेच विद्युत व टेलिफोन केबल इत्यादींचे नुकसान होणार नाही याची काळजी घेण्यात येईल. नुकसान झाल्यास दुरुस्तीची जबाबदारी आमच्यावर राहील."
                                    />

                                    <DeclarationPair
                                        number="6"
                                        english="The excavated road shall be properly filled and restored using cement concrete. Any concrete broken in front of houses in the area shall also be restored."
                                        marathi="खोदलेला रस्ता सिमेंट काँक्रीटने चांगल्या प्रकारे बुजवून पूर्ववत करण्यात येईल. तसेच या भागातील घरांसमोरील काँक्रीट फोडल्यास तेही पूर्ववत करून देण्यात येईल."
                                    />

                                    <DeclarationPair
                                        number="7"
                                        english="We shall be responsible for any accidents during road excavation. If municipal development works are undertaken in future, we shall relocate the connections installed by us at our own expense."
                                        marathi="रस्ता खोदाईच्या दरम्यान काही अपघात झाल्यास आम्ही जबाबदार राहू. तसेच भविष्यात नगरपालिकेकडील विकासकामे करण्याचे ठरल्यास आम्ही केलेली जोडणी स्वखर्चाने स्थलांतरित करून घेऊ."
                                    />

                                    <DeclarationPair
                                        number="8"
                                        english="If cables are broken or damaged during future road or other works undertaken by the Municipal Council, we shall be responsible for repairing them."
                                        marathi="भविष्यात नगरपरिषदेची रस्ता अथवा इतर कामे सुरू असताना केबल तुटल्यास / नादुरुस्त झाल्यास त्याची दुरुस्ती करण्याची जबाबदारी आमची राहील."
                                    />

                                    <DeclarationPair
                                        english="We accept the above terms and conditions and request permission for road excavation, subject to these provisions, for the period mentioned below:"
                                        marathi="वरील अटी व शर्ती आम्हाला मान्य असून सदर तरतुदींच्या अधीन राहून खालील कालावधीसाठी रस्ता खोदाईस परवानगी देण्यात यावी, ही विनंती."
                                    />

                                    {/* Work Period */}
                                    <div className="rounded-md border bg-white p-4">
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                                            {/* Start Date English */}
                                            <div className="space-y-2">
                                                <Label className="font-medium whitespace-nowrap">
                                                    Work Period - From Date
                                                    <span className="text-red-500"> *</span>
                                                </Label>

                                                <Input
                                                    type="date"
                                                    value={values.workStartDate}
                                                    onChange={(e) =>
                                                        setFieldValue(
                                                            "workStartDate",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>

                                            {/* Start Date Marathi */}
                                            <div className="space-y-2">
                                                <Label className="font-medium whitespace-nowrap">
                                                    कामाचा कालावधी - पासून
                                                    <span className="text-red-500"> *</span>
                                                </Label>

                                                <Input
                                                    type="date"
                                                    value={values.workStartDateMr}
                                                    onChange={(e) =>
                                                        setFieldValue(
                                                            "workStartDateMr",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>

                                            {/* End Date English */}
                                            <div className="space-y-2">
                                                <Label className="font-medium whitespace-nowrap">
                                                    Work Period - To Date
                                                    <span className="text-red-500"> *</span>
                                                </Label>

                                                <Input
                                                    type="date"
                                                    value={values.workEndDate}
                                                    onChange={(e) =>
                                                        setFieldValue(
                                                            "workEndDate",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>

                                            {/* End Date Marathi */}
                                            <div className="space-y-2">
                                                <Label className="font-medium whitespace-nowrap">
                                                    कामाचा कालावधी - पर्यंत
                                                    <span className="text-red-500"> *</span>
                                                </Label>

                                                <Input
                                                    type="date"
                                                    value={values.workEndDateMr}
                                                    onChange={(e) =>
                                                        setFieldValue(
                                                            "workEndDateMr",
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Applicant Acceptance */}
                                    <div className="grid grid-cols-1 gap-3 rounded-md border bg-white p-4 md:grid-cols-2">

                                        <label className="flex items-start gap-3 text-sm">
                                            <input
                                                type="checkbox"
                                                checked={values.applicantAcceptance}
                                                onChange={(e) =>
                                                    setFieldValue(
                                                        "applicantAcceptance",
                                                        e.target.checked
                                                    )
                                                }
                                                className="mt-1 h-4 w-4 accent-blue-600"
                                            />

                                            <span>
                                                <span className="font-medium">
                                                    Applicant Acceptance
                                                    <span className="text-red-500"> *</span>
                                                </span>

                                                <span className="mt-1 block">
                                                    I / We accept the above undertaking.
                                                </span>
                                            </span>
                                        </label>

                                        <label className="flex items-start gap-3 text-sm">
                                            <input
                                                type="checkbox"
                                                checked={values.applicantAcceptance}
                                                onChange={(e) =>
                                                    setFieldValue(
                                                        "applicantAcceptance",
                                                        e.target.checked
                                                    )
                                                }
                                                className="mt-1 h-4 w-4 accent-blue-600"
                                            />

                                            <span>
                                                <span className="font-medium">
                                                    अर्जदाराची संमती
                                                    <span className="text-red-500"> *</span>
                                                </span>

                                                <span className="mt-1 block">
                                                    मी / आम्ही वरील हमीपत्र स्वीकारले आहे.
                                                </span>
                                            </span>
                                        </label>
                                    </div>

                                    {/* Date and Signature */}
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label className="font-medium">
                                                Date
                                            </Label>

                                            <Input
                                                type="date"
                                                value={values.declarationDate}
                                                onChange={(e) =>
                                                    setFieldValue(
                                                        "declarationDate",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium">
                                                दिनांक
                                            </Label>

                                            <Input
                                                type="date"
                                                value={values.declarationDateMr}
                                                onChange={(e) =>
                                                    setFieldValue(
                                                        "declarationDateMr",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                Applicant Signature
                                            </Label>

                                            <Input
                                                value={values.applicantSignature}
                                                onChange={(e) =>
                                                    setFieldValue(
                                                        "applicantSignature",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Applicant Signature"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium">
                                                अर्जदाराची स्वाक्षरी
                                            </Label>

                                            <Input
                                                value={values.applicantSignatureMr}
                                                onChange={(e) =>
                                                    setFieldValue(
                                                        "applicantSignatureMr",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="अर्जदाराची स्वाक्षरी"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* MANDATORY NOTE */}
                            <div className="rounded-md border border-yellow-200 bg-yellow-50 p-4">
                                <p className="text-sm font-medium text-red-600">
                                    Note: Fields marked with (*) are mandatory.
                                </p>

                                <p className="mt-1 text-sm font-medium text-red-600">
                                    टीप: (*) चिन्हांकित केलेली क्षेत्रे अनिवार्य आहेत.
                                </p>
                            </div>

                            {/* BUTTONS */}
                            <div className="flex flex-wrap justify-center gap-3 pt-3">
                                <Button type="submit">
                                    Submit
                                </Button>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={async () => {
                                        const result = await Swal.fire({
                                            title: "Reset Form?",
                                            text: "All entered details will be cleared.",
                                            icon: "warning",
                                            showCancelButton: true,
                                            confirmButtonText: "Yes, Reset",
                                            cancelButtonText: "Cancel"
                                        });

                                        if (result.isConfirmed) {
                                            resetForm();
                                        }
                                    }}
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

export default RoadCuttingPermissionForm;
