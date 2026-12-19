
import React, { useEffect, useRef } from "react";
import { Formik, Form, useFormikContext } from "formik";
import { useAuth } from "@/context/AuthContext";
import { handleNocFormSubmit } from "@/services/noc.service";
import {
    blockDisallowedKeyDown,
    getFieldHtmlInputMode,
    mandapStallValidationSchema,
    sanitizeFieldInput,
    transliterateToMarathi,
    zodToFormikValidate,
} from "@/validations/global.validation";
import {
    FieldError,
    FormValidationObserver,
    useFieldError,
} from "@/components/validation/FormValidationHelpers";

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

// -------------------- Initial Values --------------------

const initialValues = {
    applicationNumber: "",
    applicationDate: new Date().toISOString().split("T")[0],
    ulbName: "",
    ulbNameMr: "",

    identificationType: "",
    applicantId: "",
    applicantIdMr: "",
    gender: "",
    applicantName: "",
    applicantNameMr: "",
    mobile: "",
    mobileMr: "",
    email: "",
    emailMr: "",

    mandapAddress: "",
    mandapAddressMr: "",
    googleMapsLink: "",
    googleMapsLinkMr: "",
    purpose: "",
    otherPurpose: "",
    otherPurposeMr: "",

    length: "",
    width: "",
    height: "",
    expectedPersons: "",

    startDate: "",
    endDate: "",

    onRoad: "",
    roadOccupiedPercentage: "",
    roadDigging: "",
    roadDiggingArea: "",
    flammableMaterials: "",
    fireNoc: "",

    declarationAccepted: false,
    place: "",
    placeMr: "",
    affidavitDate: new Date().toISOString().split("T")[0],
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
    placeholder = "",
    step,
    inputRule,
}) => {
    const Control = multiline ? Textarea : Input;
    const { setFieldTouched } = useFormikContext();
    const { errorClass } = useFieldError(name);

    const timerRef = useRef(null);
    const requestIdRef = useRef(0);
    const marathiEditedRef = useRef(false);

    useEffect(() => {
        return () => clearTimeout(timerRef.current);
    }, []);

    const handleEnglishChange = (e) => {
        const value = sanitizeFieldInput(name, e.target.value, inputRule);

        setFieldValue(name, value);

        if (marathiEditedRef.current) return;

        if (translit === "none") {
            setFieldValue(nameMr, value);
            return;
        }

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

    const marathiInputRule = inputRule === "letters" ? "marathiLetters" : inputRule;
    const marathiFieldName = nameMr || `${name}Mr`;

    const handleMarathiChange = (e) => {
        const value = sanitizeFieldInput(marathiFieldName, e.target.value, marathiInputRule);

        setFieldValue(nameMr, value);
        marathiEditedRef.current = value.trim() !== "";
    };

    return (
        <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">

            {/* English */}
            <div className="min-w-0 space-y-2" data-field={name}>
                <Label className="font-medium whitespace-nowrap">
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <Control
                    name={name}
                    type={multiline ? undefined : type}
                    step={step}
                    value={values[name] || ""}
                    placeholder={placeholder || `Enter ${label}`}
                    maxLength={maxLength}
                    disabled={disabled}
                    inputMode={multiline ? undefined : getFieldHtmlInputMode(name, inputRule)}
                    onKeyDown={(e) => blockDisallowedKeyDown(e, name, inputRule)}
                    onChange={handleEnglishChange}
                    onBlur={() => setFieldTouched(name, true)}
                    className={`${multiline ? "min-h-20 resize-y" : "w-full"} ${errorClass}`}
                />
                <FieldError name={name} />
            </div>

            {/* Marathi */}
            <div className="min-w-0 space-y-2">
                <Label className="font-medium whitespace-nowrap">
                    {marathiLabel}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <Control
                    type={multiline ? undefined : type}
                    step={step}
                    value={values[nameMr] || ""}
                    placeholder={`${marathiLabel} प्रविष्ट करा`}
                    maxLength={maxLength}
                    inputMode={multiline ? undefined : getFieldHtmlInputMode(marathiFieldName, marathiInputRule)}
                    onKeyDown={(e) => blockDisallowedKeyDown(e, marathiFieldName, marathiInputRule)}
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
        <h3 className="font-semibold text-[#083c76]">{english}</h3>
        <h3 className="font-semibold text-[#083c76]">{marathi}</h3>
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

        <div className="space-y-2" data-field={name}>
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
            <FieldError name={name} />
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

// -------------------- Select Pair --------------------

const SelectPair = ({
    label,
    marathiLabel,
    name,
    values,
    setFieldValue,
    options,
    required = false
}) => {
    const { setFieldTouched } = useFormikContext();
    const { errorClass } = useFieldError(name);

    return (
        <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">

            <div className="space-y-2" data-field={name}>
                <Label className="font-medium whitespace-nowrap">
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <select
                    name={name}
                    value={values[name]}
                    onChange={(e) => setFieldValue(name, e.target.value)}
                    onBlur={() => setFieldTouched(name, true)}
                    className={`h-10 w-full rounded-md border border-input bg-background px-3 text-sm ${errorClass}`}
                >
                    <option value="">Select {label}</option>
                    {options.map((item) => (
                        <option key={item.value} value={item.value}>
                            {item.en}
                        </option>
                    ))}
                </select>
                <FieldError name={name} />
            </div>

            <div className="space-y-2">
                <Label className="font-medium whitespace-nowrap">
                    {marathiLabel}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <select
                    value={values[name]}
                    onChange={(e) => setFieldValue(name, e.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                    <option value="">निवडा</option>
                    {options.map((item) => (
                        <option key={item.value} value={item.value}>
                            {item.mr}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
};

// -------------------- Main Component --------------------

const MandapStallPermissionForm = () => {
    const { user, token, refreshAccessToken } = useAuth();

    const handleSubmit = async (values, formikHelpers) => {
        await handleNocFormSubmit({
            formKey: "mandapStall",
            values,
            formikHelpers,
            token,
            refreshAccessToken,
            user,
        });
    };

    return (
        <Formik
            initialValues={initialValues}
            validate={zodToFormikValidate(mandapStallValidationSchema)}
            onSubmit={handleSubmit}
        >
            {({ values, setFieldValue, resetForm, isSubmitting }) => (
                <Form className="w-full">
                    <FormValidationObserver />
                    <Card className="w-full overflow-hidden">

                        {/* Main Heading */}
                        <CardHeader className="border-b bg-white">
                            <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                                MANDAP / STALL ERECTION PERMISSION APPLICATION
                            </CardTitle>

                            <p className="text-center text-base font-semibold text-gray-700">
                                मंडप / स्टॉल उभारणी परवानगी अर्ज
                            </p>
                        </CardHeader>

                        <CardContent className="space-y-6 p-4 sm:p-5">


                            {/* A. APPLICANT DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="A. APPLICANT / AUTHORISED PERSON DETAILS"
                                    marathi="अ. अर्जदार / अधिकृत व्यक्तीचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">

                                    <RadioPair
                                        label="Identification Type"
                                        marathiLabel="ओळखपत्राचा प्रकार"
                                        name="identificationType"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "AADHAAR",
                                                en: "Aadhaar",
                                                mr: "आधार"
                                            },
                                            {
                                                value: "MAHASARATHI",
                                                en: "MahaSarathi ID",
                                                mr: "महा-सारथी आयडी"
                                            }
                                        ]}
                                    />

                                    <FieldPair
                                        label="Aadhaar Number / MahaSarathi ID of Applicant / Authorised Person"
                                        marathiLabel="अर्जदार / अधिकृत व्यक्तीचा आधार क्रमांक / महा-सारथी आयडी"
                                        name="applicantId"
                                        nameMr="applicantIdMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        maxLength={
                                            values.identificationType === "AADHAAR"
                                                ? 12
                                                : undefined
                                        }
                                        inputRule={
                                            values.identificationType === "AADHAAR"
                                                ? "digits"
                                                : "mixed"
                                        }
                                        translit="none"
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
                                        label="Applicant Full Name (as per Aadhaar)"
                                        marathiLabel="अर्जदाराचे संपूर्ण नाव (आधार कार्डनुसार)"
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
                                        translit="none"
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

                            {/* B. MANDAP / STALL DETAILS */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="B. MANDAP / STALL DETAILS"
                                    marathi="ब. मंडप / स्टॉलचा तपशील"
                                />

                                <div className="bg-gray-50 px-4">

                                    <FieldPair
                                        label="Address of Mandap / Stall Location"
                                        marathiLabel="मंडप / स्टॉल उभारणीच्या ठिकाणाचा पत्ता"
                                        name="mandapAddress"
                                        nameMr="mandapAddressMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        multiline
                                    />

                                    <FieldPair
                                        label="Google Maps Pinpoint Location Link"
                                        marathiLabel="गूगल मॅपवरील अचूक ठिकाणाची लिंक"
                                        name="googleMapsLink"
                                        nameMr="googleMapsLinkMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        translit="none"
                                        placeholder="Paste Google Maps location link"
                                    />

                                    <SelectPair
                                        label="Purpose"
                                        marathiLabel="उद्देश"
                                        name="purpose"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "EXHIBITION",
                                                en: "Exhibition",
                                                mr: "प्रदर्शन"
                                            },
                                            {
                                                value: "FIRECRACKER_STALL",
                                                en: "Firecracker Stall",
                                                mr: "फटाके विक्री स्टॉल"
                                            },
                                            {
                                                value: "FESTIVAL",
                                                en: "Festival",
                                                mr: "उत्सव"
                                            },
                                            {
                                                value: "CULTURAL_PROGRAMME",
                                                en: "Cultural Programme",
                                                mr: "सांस्कृतिक कार्यक्रम"
                                            },
                                            {
                                                value: "OTHER",
                                                en: "Other",
                                                mr: "इतर"
                                            }
                                        ]}
                                    />

                                    {values.purpose === "OTHER" && (
                                        <FieldPair
                                            label="Other Purpose"
                                            marathiLabel="इतर उद्देश"
                                            name="otherPurpose"
                                            nameMr="otherPurposeMr"
                                            values={values}
                                            setFieldValue={setFieldValue}
                                            required
                                        />
                                    )}

                                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                Size of Mandap / Stall (Meters)
                                                <span className="text-red-500"> *</span>
                                            </Label>

                                            <div className="grid grid-cols-3 gap-2">
                                                <div data-field="length">
                                                    <Label className="text-xs">Length</Label>
                                                    <Input
                                                        name="length"
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        inputMode="decimal"
                                                        placeholder="Length"
                                                        value={values.length}
                                                        onKeyDown={(e) => blockDisallowedKeyDown(e, "length")}
                                                        onChange={(e) =>
                                                            setFieldValue("length", sanitizeFieldInput("length", e.target.value))
                                                        }
                                                    />
                                                    <FieldError name="length" />
                                                </div>

                                                <div data-field="width">
                                                    <Label className="text-xs">Width</Label>
                                                    <Input
                                                        name="width"
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        inputMode="decimal"
                                                        placeholder="Width"
                                                        value={values.width}
                                                        onKeyDown={(e) => blockDisallowedKeyDown(e, "width")}
                                                        onChange={(e) =>
                                                            setFieldValue("width", sanitizeFieldInput("width", e.target.value))
                                                        }
                                                    />
                                                    <FieldError name="width" />
                                                </div>

                                                <div data-field="height">
                                                    <Label className="text-xs">Height</Label>
                                                    <Input
                                                        name="height"
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        inputMode="decimal"
                                                        placeholder="Height"
                                                        value={values.height}
                                                        onKeyDown={(e) => blockDisallowedKeyDown(e, "height")}
                                                        onChange={(e) =>
                                                            setFieldValue("height", sanitizeFieldInput("height", e.target.value))
                                                        }
                                                    />
                                                    <FieldError name="height" />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                मंडप / स्टॉलचे आकारमान (मी.)
                                                <span className="text-red-500"> *</span>
                                            </Label>

                                            <div className="grid grid-cols-3 gap-2">
                                                <div>
                                                    <Label className="text-xs">लांबी</Label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        inputMode="decimal"
                                                        placeholder="लांबी"
                                                        value={values.length}
                                                        onKeyDown={(e) => blockDisallowedKeyDown(e, "length")}
                                                        onChange={(e) =>
                                                            setFieldValue("length", sanitizeFieldInput("length", e.target.value))
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <Label className="text-xs">रुंदी</Label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        inputMode="decimal"
                                                        placeholder="रुंदी"
                                                        value={values.width}
                                                        onKeyDown={(e) => blockDisallowedKeyDown(e, "width")}
                                                        onChange={(e) =>
                                                            setFieldValue("width", sanitizeFieldInput("width", e.target.value))
                                                        }
                                                    />
                                                </div>

                                                <div>
                                                    <Label className="text-xs">उंची</Label>
                                                    <Input
                                                        type="number"
                                                        min="0"
                                                        step="any"
                                                        inputMode="decimal"
                                                        placeholder="उंची"
                                                        value={values.height}
                                                        onKeyDown={(e) => blockDisallowedKeyDown(e, "height")}
                                                        onChange={(e) =>
                                                            setFieldValue("height", sanitizeFieldInput("height", e.target.value))
                                                        }
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <FieldPair
                                        label="Approximate Number of Persons Expected"
                                        marathiLabel="उपस्थित राहणाऱ्या व्यक्तींची अंदाजित संख्या"
                                        name="expectedPersons"
                                        nameMr="expectedPersonsMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        type="number"
                                        translit="none"
                                    />

                                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                                        <div className="space-y-2" data-field="startDate">
                                            <Label className="font-medium">
                                                Start Date
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                name="startDate"
                                                type="date"
                                                value={values.startDate}
                                                onChange={(e) =>
                                                    setFieldValue("startDate", e.target.value)
                                                }
                                            />
                                            <FieldError name="startDate" />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium">
                                                प्रारंभ दिनांक
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                type="date"
                                                value={values.startDate}
                                                onChange={(e) =>
                                                    setFieldValue("startDate", e.target.value)
                                                }
                                            />
                                        </div>

                                        <div className="space-y-2" data-field="endDate">
                                            <Label className="font-medium">
                                                End Date
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                name="endDate"
                                                type="date"
                                                min={values.startDate || undefined}
                                                value={values.endDate}
                                                onChange={(e) =>
                                                    setFieldValue("endDate", e.target.value)
                                                }
                                            />
                                            <FieldError name="endDate" />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium">
                                                समाप्ती दिनांक
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                type="date"
                                                min={values.startDate || undefined}
                                                value={values.endDate}
                                                onChange={(e) =>
                                                    setFieldValue("endDate", e.target.value)
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* C. ROAD OCCUPATION AND FIRE SAFETY */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="C. ROAD OCCUPATION AND FIRE SAFETY"
                                    marathi="क. रस्ता व्यापणे व अग्निसुरक्षा"
                                />

                                <div className="bg-gray-50 px-4">

                                    <RadioPair
                                        label="Mandap / Stall on Road?"
                                        marathiLabel="मंडप / स्टॉल रस्त्यावर आहे काय?"
                                        name="onRoad"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            { value: "YES", en: "Yes", mr: "होय" },
                                            { value: "NO", en: "No", mr: "नाही" }
                                        ]}
                                    />

                                    {values.onRoad === "YES" && (
                                        <FieldPair
                                            label="Percentage of Road Width Occupied (%)"
                                            marathiLabel="व्यापलेल्या रस्त्याच्या रुंदीची टक्केवारी (%)"
                                            name="roadOccupiedPercentage"
                                            nameMr="roadOccupiedPercentageMr"
                                            values={values}
                                            setFieldValue={setFieldValue}
                                            required
                                            type="number"
                                            translit="none"
                                        />
                                    )}

                                    <RadioPair
                                        label="Road Digging Required?"
                                        marathiLabel="रस्ता खोदकाम आवश्यक आहे काय?"
                                        name="roadDigging"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            { value: "YES", en: "Yes", mr: "होय" },
                                            { value: "NO", en: "No", mr: "नाही" }
                                        ]}
                                    />

                                    {values.roadDigging === "YES" && (
                                        <FieldPair
                                            label="Area of Road Digging (sq. m.)"
                                            marathiLabel="रस्ता खोदकामाचे क्षेत्रफळ (चौ. मी.)"
                                            name="roadDiggingArea"
                                            nameMr="roadDiggingAreaMr"
                                            values={values}
                                            setFieldValue={setFieldValue}
                                            required
                                            type="number"
                                            translit="none"
                                        />
                                    )}

                                    <RadioPair
                                        label="Will flammable materials / explosives be stored?"
                                        marathiLabel="ज्वलनशील पदार्थ / स्फोटके साठविण्यात येणार आहेत काय?"
                                        name="flammableMaterials"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            { value: "YES", en: "Yes", mr: "होय" },
                                            { value: "NO", en: "No", mr: "नाही" }
                                        ]}
                                    />

                                    <RadioPair
                                        label="Fire NOC (if applicable)"
                                        marathiLabel="अग्निशमन ना-हरकत प्रमाणपत्र (लागू असल्यास)"
                                        name="fireNoc"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        options={[
                                            {
                                                value: "ATTACHED",
                                                en: "Attached",
                                                mr: "जोडले आहे"
                                            },
                                            {
                                                value: "NOT_AVAILABLE",
                                                en: "Not Available",
                                                mr: "उपलब्ध नाही"
                                            },
                                            {
                                                value: "NOT_APPLICABLE",
                                                en: "Not Applicable",
                                                mr: "लागू नाही"
                                            }
                                        ]}
                                    />
                                </div>
                            </section>

                            {/* D. AFFIDAVIT / UNDERTAKING */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="D. AFFIDAVIT / UNDERTAKING"
                                    marathi="ड. शपथपत्र / हमीपत्र"
                                />

                                <div className="space-y-4 bg-gray-50 p-4">

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            I / We hereby consent, agree, undertake and declare as follows:
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            मी / आम्ही खालीलप्रमाणे संमती देतो / सहमती दर्शवितो / हमी देतो / घोषित करतो / करते की:
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            I, the applicant / authorised representative of the organisation, holding Aadhaar Card No. (Details to be fetched online), Mobile No. and E-mail ID, hereby declare and undertake that:
                                        </p>

                                        <p className="rounded-md bg-white p-3 text-sm leading-7">
                                            मी, अर्जदार / व्यवसायाचा अधिकृत प्रतिनिधी, आधार कार्ड क्र. (तपशील ऑनलाइन प्राप्त करावा), मोबाईल क्र. व ई-मेल आयडी, याद्वारे खालीलप्रमाणे घोषित करतो / करते व हमी देतो / देते की:
                                        </p>
                                    </div>

                                    {[
                                        {
                                            en: "1. I am willing to pay the prescribed fees applicable for obtaining the Mandap No Objection Certificate (NOC).",
                                            mr: "१. मंडप ना-हरकत प्रमाणपत्र (NOC) प्राप्त करण्यासाठी लागणारे विहित शुल्क भरण्यास मी तयार आहे."
                                        },
                                        {
                                            en: "2. I undertake that the mandap shall not be retained or kept beyond the period specified in the permission granted by the concerned authority.",
                                            mr: "२. संबंधित प्राधिकरणाने दिलेल्या परवानगीमध्ये नमूद केलेल्या कालावधीपेक्षा अधिक काळ मंडप ठेवला जाणार नाही, याची मी हमी देतो / देते."
                                        },
                                        {
                                            en: "3. I further undertake to restore the road to its original condition upon removal of the mandap.",
                                            mr: "३. मंडप हटविल्यानंतर रस्ता मूळ स्थितीत पूर्ववत करून देण्याची मी हमी देतो / देते."
                                        },
                                        {
                                            en: "4. I am aware that, in the event of any damage, loss or harm caused to the road or any other public property belonging to the Local Self-Government Institution, the necessary amount towards such damage shall be deducted from the security deposit furnished by me.",
                                            mr: "४. स्थानिक स्वराज्य संस्थेच्या रस्त्यास किंवा इतर सार्वजनिक मालमत्तेस नुकसान, हानी किंवा अपाय झाल्यास, त्यापोटी आवश्यक रक्कम मी जमा केलेल्या अनामत रकमेतून वजा करण्यात येईल, याची मला जाणीव आहे."
                                        },
                                        {
                                            en: "5. I hereby declare that all the information furnished by me is true and correct. In case any information is found to be false or incorrect, I shall be liable for appropriate legal action as per the applicable laws and rules.",
                                            mr: "५. मी सादर केलेली सर्व माहिती खरी व अचूक आहे. सदर माहिती खोटी किंवा चुकीची आढळल्यास लागू कायदे व नियमांनुसार योग्य त्या कायदेशीर कारवाईस मी पात्र राहीन."
                                        }
                                    ].map((item, index) => (
                                        <div
                                            key={index}
                                            className="grid grid-cols-1 gap-3 border-b pb-3 md:grid-cols-2"
                                        >
                                            <p className="rounded-md bg-white p-3 text-sm leading-7">
                                                {item.en}
                                            </p>

                                            <p className="rounded-md bg-white p-3 text-sm leading-7">
                                                {item.mr}
                                            </p>
                                        </div>
                                    ))}

                                    <div className="rounded-md border bg-white p-4" data-field="declarationAccepted">
                                        <div className="flex items-start gap-3">
                                            <input
                                                type="checkbox"
                                                name="declarationAccepted"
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
                                                    Applicant Acceptance: I / We have read and accepted the above undertaking.
                                                    <span className="text-red-500"> *</span>
                                                </span>

                                                <span>
                                                    अर्जदाराची संमती: वरील हमीपत्र मी / आम्ही वाचून स्वीकारले आहे.
                                                    <span className="text-red-500"> *</span>
                                                </span>
                                            </div>
                                        </div>
                                        <FieldError name="declarationAccepted" />
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label className="font-medium">Place</Label>
                                            <Input
                                                value={values.place}
                                                onChange={(e) =>
                                                    setFieldValue("place", e.target.value)
                                                }
                                                placeholder="Enter Place"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium">ठिकाण</Label>
                                            <Input
                                                value={values.placeMr}
                                                onChange={(e) =>
                                                    setFieldValue("placeMr", e.target.value)
                                                }
                                                placeholder="ठिकाण प्रविष्ट करा"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium">Date</Label>
                                            <Input
                                                type="date"
                                                value={values.affidavitDate}
                                                onChange={(e) =>
                                                    setFieldValue("affidavitDate", e.target.value)
                                                }
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium">दिनांक</Label>
                                            <Input
                                                type="date"
                                                value={values.affidavitDate}
                                                onChange={(e) =>
                                                    setFieldValue("affidavitDate", e.target.value)
                                                }
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                Applicant / Authorised Person Signature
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
                                            <Label className="font-medium whitespace-nowrap">
                                                अर्जदार / अधिकृत व्यक्तीची स्वाक्षरी
                                            </Label>
                                            <Input
                                                value={values.applicantSignatureMr}
                                                onChange={(e) =>
                                                    setFieldValue(
                                                        "applicantSignatureMr",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="स्वाक्षरी"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* BUTTONS */}
                            <div className="flex flex-wrap justify-center gap-3 pt-3">
                                <Button type="submit" disabled={isSubmitting}>
                                    {isSubmitting ? "Submitting..." : "Submit"}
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

export default MandapStallPermissionForm;
