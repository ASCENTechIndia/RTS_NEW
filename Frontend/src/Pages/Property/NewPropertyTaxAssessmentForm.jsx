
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

    assessmentType: "",
    propertyAddress: "",
    propertyAddressMr: "",
    latitude: "",
    latitudeMr: "",
    longitude: "",
    longitudeMr: "",
    citySurveyNumber: "",
    citySurveyNumberMr: "",
    propertyArea: "",
    propertyAreaMr: "",
    propertyUsage: "",
    propertyUsageMr: "",

    ocOrderNumber: "",
    ocOrderNumberMr: "",
    ocOrderDate: "",
    ccAvailable: "",
    ccNumber: "",
    ccNumberMr: "",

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
                <Label className="font-medium whitespace-nowrap ">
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

// -------------------- Main Component --------------------

const NewPropertyTaxAssessmentForm = () => {

    const handleSubmit = async (values) => {
        const requiredFields = [
            ["ownerAadhaar", "Please enter Owner Aadhaar Number."],
            ["gender", "Please select Owner Gender."],
            ["ownerName", "Please enter Owner Full Name."],
            ["mobile", "Please enter Owner Mobile Number."],
            ["assessmentType", "Please select Assessment Type."],
            ["propertyAddress", "Please enter Property Address."],
            ["latitude", "Please enter Property Latitude."],
            ["longitude", "Please enter Property Longitude."],
            ["propertyArea", "Please enter Property Area."],
            ["propertyUsage", "Please enter Use of Property."]
        ];

        for (const [field, message] of requiredFields) {
            if (!String(values[field] || "").trim()) {
                await Swal.fire({ text: message });
                return;
            }
        }

        if (!/^\d{12}$/.test(values.ownerAadhaar)) {
            await Swal.fire({
                text: "Please enter valid 12 digit Aadhaar Number."
            });
            return;
        }

        if (!/^\d{10}$/.test(values.mobile)) {
            await Swal.fire({
                text: "Please enter valid 10 digit Mobile Number."
            });
            return;
        }

        if (
            values.assessmentType === "OC_RECEIVED" &&
            (!values.ocOrderNumber.trim() || !values.ocOrderDate)
        ) {
            await Swal.fire({
                text: "Please enter OC Order Number and Date."
            });
            return;
        }

        if (
            values.assessmentType === "OC_NOT_RECEIVED" &&
            !values.ccAvailable
        ) {
            await Swal.fire({
                text: "Please select whether CC is available."
            });
            return;
        }

        if (
            values.assessmentType === "OC_NOT_RECEIVED" &&
            values.ccAvailable === "YES" &&
            !values.ccNumber.trim()
        ) {
            await Swal.fire({
                text: "Please enter CC Number."
            });
            return;
        }

        if (!values.declarationAccepted) {
            await Swal.fire({
                text: "Please accept the declaration."
            });
            return;
        }

        console.log("Property Tax Assessment Application:", values);

        await Swal.fire({
            icon: "success",
            text: "UI validation completed successfully."
        });
    };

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
                                NEW PROPERTY TAX ASSESSMENT APPLICATION
                            </CardTitle>

                            <p className="text-center text-base font-semibold text-gray-700">
                                मालमत्ता कराची नवीन आकारणी करण्यासाठी अर्ज
                            </p>

                            <p className="text-center text-sm font-medium text-gray-600">
                                Municipal Corporation / Municipal Council
                                {" | "}
                                महानगरपालिका / नगरपरिषद
                            </p>
                        </CardHeader>

                        <CardContent className="space-y-6 p-4 sm:p-5">

                            {/* APPLICATION DETAILS */}
                            {/* <section className="overflow-hidden rounded-md border">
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
                            </section> */}

                            {/* A. OWNER DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="A. OWNER DETAILS"
                                    marathi="अ. मालकाचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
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

                                    <RadioPair
                                        label="Gender of Owner"
                                        marathiLabel="मालकाचे लिंग"
                                        name="gender"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            { value: "MALE", en: "Male", mr: "पुरुष" },
                                            { value: "FEMALE", en: "Female", mr: "महिला" },
                                            { value: "OTHER", en: "Other", mr: "इतर" }
                                        ]}
                                    />

                                    <FieldPair
                                        label="Owner Full Name"
                                        marathiLabel="मालकाचे संपूर्ण नाव"
                                        name="ownerName"
                                        nameMr="ownerNameMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />

                                    <FieldPair
                                        label="Owner Mobile No."
                                        marathiLabel="मालकाचा मोबाईल क्रमांक"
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

                            {/* B. PROPERTY DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="B. PROPERTY DETAILS"
                                    marathi="ब. मालमत्तेचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">
                                    <RadioPair
                                        label="Assessment Type"
                                        marathiLabel="कर आकारणीचा प्रकार"
                                        name="assessmentType"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "OC_RECEIVED",
                                                en: "OC received",
                                                mr: "भोगवटा प्रमाणपत्र प्राप्त"
                                            },
                                            {
                                                value: "OC_NOT_RECEIVED",
                                                en: "OC not received",
                                                mr: "भोगवटा प्रमाणपत्र प्राप्त नाही"
                                            },
                                            {
                                                value: "LAND",
                                                en: "Land",
                                                mr: "जमीन"
                                            }
                                        ]}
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

                                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                Property Latitude
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                type="number"
                                                step="any"
                                                value={values.latitude}
                                                onChange={(e) =>
                                                    setFieldValue("latitude", e.target.value)
                                                }
                                                placeholder="Enter Latitude"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                Property Longitude
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                type="number"
                                                step="any"
                                                value={values.longitude}
                                                onChange={(e) =>
                                                    setFieldValue("longitude", e.target.value)
                                                }
                                                placeholder="Enter Longitude"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                मालमत्तेचे अक्षांश <span className="text-red-500"> *</span>
                                                
                                            </Label>
                                            <Input
                                                type="number"
                                                step="any"
                                                value={values.latitudeMr}
                                                onChange={(e) =>
                                                    setFieldValue("latitudeMr", e.target.value)
                                                }
                                                placeholder="अक्षांश प्रविष्ट करा"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                मालमत्तेचे रेखांश
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                type="number"
                                                step="any"
                                                value={values.longitudeMr}
                                                onChange={(e) =>
                                                    setFieldValue("longitudeMr", e.target.value)
                                                }
                                                placeholder="रेखांश प्रविष्ट करा"
                                            />
                                        </div>
                                    </div>

                                    <FieldPair
                                        label="City Survey Number / 7/12"
                                        marathiLabel="नगर भूमापन क्रमांक / ७/१२"
                                        name="citySurveyNumber"
                                        nameMr="citySurveyNumberMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        translit="digits"
                                    />

                                    <FieldPair
                                        label="Area of Property (sq. m.)"
                                        marathiLabel="मालमत्तेचे क्षेत्रफळ (चौ.मी.)"
                                        name="propertyArea"
                                        nameMr="propertyAreaMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        type="number"
                                        translit="digits"
                                    />

                                    <FieldPair
                                        label="Use of Property"
                                        marathiLabel="मालमत्तेचा वापर"
                                        name="propertyUsage"
                                        nameMr="propertyUsageMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />
                                </div>
                            </section>

                            {/* C. OC / CC DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="C. OC / CC DETAILS (AS APPLICABLE)"
                                    marathi="क. भोगवटा / बांधकाम प्रारंभ प्रमाणपत्राचा तपशील (लागू असल्यास)"
                                />

                                <div className="bg-gray-50 px-4">

                                    {values.assessmentType === "OC_RECEIVED" && (
                                        <>
                                            <FieldPair
                                                label="OC Order No."
                                                marathiLabel="भोगवटा प्रमाणपत्र आदेश क्रमांक"
                                                name="ocOrderNumber"
                                                nameMr="ocOrderNumberMr"
                                                values={values}
                                                setFieldValue={setFieldValue}
                                                required
                                                translit="digits"
                                            />

                                            <FieldPair
                                                label="OC Order Date"
                                                marathiLabel="भोगवटा प्रमाणपत्र आदेश दिनांक"
                                                name="ocOrderDate"
                                                nameMr="ocOrderDateMr"
                                                values={values}
                                                setFieldValue={setFieldValue}
                                                type="date"
                                                required
                                                translit="none"
                                            />
                                        </>
                                    )}

                                    {values.assessmentType === "OC_NOT_RECEIVED" && (
                                        <>
                                            <RadioPair
                                                label="Is CC available?"
                                                marathiLabel="बांधकाम प्रारंभ प्रमाणपत्र उपलब्ध आहे का?"
                                                name="ccAvailable"
                                                values={values}
                                                setFieldValue={setFieldValue}
                                                required
                                                options={[
                                                    {
                                                        value: "YES",
                                                        en: "Yes",
                                                        mr: "होय"
                                                    },
                                                    {
                                                        value: "NO",
                                                        en: "No",
                                                        mr: "नाही"
                                                    }
                                                ]}
                                            />

                                            {values.ccAvailable === "YES" && (
                                                <FieldPair
                                                    label="CC Number"
                                                    marathiLabel="बांधकाम प्रारंभ प्रमाणपत्र क्रमांक"
                                                    name="ccNumber"
                                                    nameMr="ccNumberMr"
                                                    values={values}
                                                    setFieldValue={setFieldValue}
                                                    required
                                                    translit="digits"
                                                />
                                            )}
                                        </>
                                    )}

                                    {values.assessmentType === "LAND" && (
                                        <div className="grid grid-cols-1 gap-3 py-4 md:grid-cols-2">
                                            <p className="rounded-md bg-white p-3 text-sm leading-7">
                                                For Land, OC and CC fields are not applicable.
                                            </p>
                                            <p className="rounded-md bg-white p-3 text-sm leading-7">
                                                जमिनीच्या कर आकारणीसाठी भोगवटा व बांधकाम प्रारंभ प्रमाणपत्राची क्षेत्रे लागू नाहीत.
                                            </p>
                                        </div>
                                    )}

                                    {!values.assessmentType && (
                                        <p className="py-4 text-sm text-gray-500">
                                            Please select Assessment Type to display applicable OC / CC fields.
                                        </p>
                                    )}
                                </div>
                            </section>

                            {/* D. SELF DECLARATION */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="D. SELF-DECLARATION AND UNDERTAKING"
                                    marathi="ड. स्वयंघोषणापत्र व हमीपत्र"
                                />

                                <div className="space-y-4 bg-gray-50 p-4">

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            I / We hereby consent, agree, undertake and declare that:
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            मी / आम्ही खालीलप्रमाणे संमती देतो / सहमती दर्शवितो / हमी देतो / घोषित करतो / करते की:
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            The information and documents provided in the above application form are true, and I am aware that I shall be liable for penal action if they are found to be incorrect or false.
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            उपरोक्त अर्जात दिलेली माहिती व कागदपत्रे खरी असून चुकीची / खोटी आढळल्यास होणाऱ्या दंडात्मक कारवाईस मी पात्र असेन, याची मला जाणीव आहे.
                                        </p>
                                    </div>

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
                                                I / We have read and accepted the declaration.
                                                <span className="text-red-500"> *</span>
                                            </span>

                                            <span>
                                                मी / आम्ही स्वयंघोषणापत्र वाचून स्वीकारले आहे.
                                                <span className="text-red-500"> *</span>
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            * Fields marked * are mandatory, subject to applicability. OC = Occupancy Certificate; CC = Commencement Certificate.
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            * अशी खूण असलेली क्षेत्रे लागू असल्यास अनिवार्य आहेत. OC = भोगवटा प्रमाणपत्र; CC = बांधकाम प्रारंभ प्रमाणपत्र.
                                        </p>
                                    </div>
                                </div>
                            </section>

                            {/* BUTTONS */}
                            <div className="flex flex-wrap justify-center gap-3 pt-3">
                                <Button type="submit">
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

export default NewPropertyTaxAssessmentForm;
