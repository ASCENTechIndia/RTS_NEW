
import React, { useEffect, useRef } from "react";
import { Formik, Form, useFormikContext } from "formik";
import { useAuth } from "@/context/AuthContext";
import {
    PROPERTY_API_ENDPOINTS,
    handlePropertyFormSubmit,
} from "@/services/property.service";
import {
    blockDisallowedKeyDown,
    getFieldHtmlInputMode,
    newPropertyTaxAssessmentValidationSchema,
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

// Marathi transliteration helper imported from @/validations/global.validation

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
    placeholder = "",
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

        // Manual Marathi editing stops automatic overwriting.
        // Clearing the Marathi field resumes automatic transliteration.
        marathiEditedRef.current = value.trim() !== "";
    };

    return (
        <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
            {/* English Field */}
            <div className="min-w-0 space-y-2" data-field={name}>
                <Label className="font-medium whitespace-nowrap ">
                    {label}
                    {required && <span className="text-red-500"> *</span>}
                </Label>

                <Control
                    name={name}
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
                    inputMode={multiline ? undefined : getFieldHtmlInputMode(name, inputRule)}
                    onKeyDown={(e) => blockDisallowedKeyDown(e, name, inputRule)}
                    onChange={handleEnglishChange}
                    onBlur={() => setFieldTouched(name, true)}
                    className={`${multiline ? "min-h-20 resize-y" : "w-full"} ${errorClass}`}
                />
                <FieldError name={name} />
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

// -------------------- Main Component --------------------

const NewPropertyTaxAssessmentForm = () => {
    const { user, token, refreshAccessToken } = useAuth();

    const handleSubmit = async (values, formikHelpers) => {
        await handlePropertyFormSubmit({
            endpoint: PROPERTY_API_ENDPOINTS.newAssessment,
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
            validate={zodToFormikValidate(newPropertyTaxAssessmentValidationSchema)}
            onSubmit={handleSubmit}
        >
            {({ values, setFieldValue, resetForm, isSubmitting }) => (
                <Form noValidate className="w-full">
                    <FormValidationObserver />
                    <Card className="w-full overflow-hidden">

                        {/* Main Heading */}
                        <CardHeader className="border-b bg-white">
                            <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                                NEW PROPERTY TAX ASSESSMENT APPLICATION
                            </CardTitle>

                            <p className="text-center text-base font-semibold text-gray-700">
                                मालमत्ता कराची नवीन आकारणी करण्यासाठी अर्ज
                            </p>
                        </CardHeader>

                        <CardContent className="space-y-6 p-4 sm:p-5">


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
                                        translit="none"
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
                                        <div className="space-y-2" data-field="latitude">
                                            <Label className="font-medium whitespace-nowrap">
                                                Property Latitude
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                name="latitude"
                                                type="number"
                                                step="any"
                                                inputMode="decimal"
                                                value={values.latitude}
                                                onKeyDown={(e) => blockDisallowedKeyDown(e, "latitude")}
                                                onChange={(e) => {
                                                    const val = sanitizeFieldInput("latitude", e.target.value);
                                                    setFieldValue("latitude", val);
                                                    setFieldValue("latitudeMr", val);
                                                }}
                                                placeholder="Enter Latitude"
                                            />
                                            <FieldError name="latitude" />
                                        </div>

                                        <div className="space-y-2" data-field="longitude">
                                            <Label className="font-medium whitespace-nowrap">
                                                Property Longitude
                                                <span className="text-red-500"> *</span>
                                            </Label>
                                            <Input
                                                name="longitude"
                                                type="number"
                                                step="any"
                                                inputMode="decimal"
                                                value={values.longitude}
                                                onKeyDown={(e) => blockDisallowedKeyDown(e, "longitude")}
                                                onChange={(e) => {
                                                    const val = sanitizeFieldInput("longitude", e.target.value);
                                                    setFieldValue("longitude", val);
                                                    setFieldValue("longitudeMr", val);
                                                }}
                                                placeholder="Enter Longitude"
                                            />
                                            <FieldError name="longitude" />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">
                                                मालमत्तेचे अक्षांश <span className="text-red-500"> *</span>
                                                
                                            </Label>
                                            <Input
                                                type="number"
                                                step="any"
                                                inputMode="decimal"
                                                value={values.latitudeMr}
                                                onKeyDown={(e) => blockDisallowedKeyDown(e, "latitudeMr")}
                                                onChange={(e) =>
                                                    setFieldValue("latitudeMr", sanitizeFieldInput("latitudeMr", e.target.value))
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
                                                inputMode="decimal"
                                                value={values.longitudeMr}
                                                onKeyDown={(e) => blockDisallowedKeyDown(e, "longitudeMr")}
                                                onChange={(e) =>
                                                    setFieldValue("longitudeMr", sanitizeFieldInput("longitudeMr", e.target.value))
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
                                        translit="none"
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
                                        translit="none"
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
                                                translit="none"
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
                                                    translit="none"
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
                                                    I / We have read and accepted the declaration.
                                                    <span className="text-red-500"> *</span>
                                                </span>

                                                <span>
                                                    मी / आम्ही स्वयंघोषणापत्र वाचून स्वीकारले आहे.
                                                    <span className="text-red-500"> *</span>
                                                </span>
                                            </div>
                                        </div>
                                        <FieldError name="declarationAccepted" />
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

export default NewPropertyTaxAssessmentForm;
