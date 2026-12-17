
import React from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {useRef} from "react";
const DEVANAGARI_DIGITS = ["०","१","२","३","४","५","६","७","८","९"];
const toMarathiDigits = (str) =>
    str.replace(/\d/g, (d) => DEVANAGARI_DIGITS[d]);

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

        const res = await fetch(url);
        const data = await res.json();

        if (data[0] === "SUCCESS") {
            // data[1] = [[ "original", ["मराठी", ...] ]]
            return data[1][0][1][0];
        }
    } catch (err) {
        console.error("Transliteration failed:", err);
    }
    return null; // null = failed, don't overwrite Marathi field
};

const initialValues = {
    applicationNumber: "",
    applicationDate: new Date().toISOString().split("T")[0],
    ulbName: "",
    ulbNameMr: "",

    ownerAadhaar: "",
    ownerAadhaarMr: "",
    ownerName: "",
    ownerNameMr: "",
    gender: "",
    genderMr: "",
    mobile: "",
    mobileMr: "",
    email: "",
    emailMr: "",

    approvalNumber: "",
    approvalNumberMr: "",
    propertyTaxNumber: "",
    propertyTaxNumberMr: "",
    buildingUsage: "",
    buildingUsageMr: "",
    plumberNumber: "",
    plumberNumberMr: "",
    drainageAddress: "",
    drainageAddressMr: "",
    connectionDiameter: "",
    connectionDiameterMr: "",

    declarationAccepted: false,
    applicantSignature: "",
    applicantSignatureMr: "",
    affidavitDate: new Date().toISOString().split("T")[0],

    gatSurveyCtsNumber: "",
    gatSurveyCtsNumberMr: "",
    propertyLocation: "",
    propertyLocationMr: ""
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
    translit = "text" // "text" | "digits" | "none"
}) => {
    const Control = multiline ? Textarea : Input;

    const timerRef = useRef(null);
    const requestIdRef = useRef(0);
    const marathiEditedRef = useRef(false); // true if user manually edited Marathi

    const handleEnglishChange = (e) => {
        const value = e.target.value;
        setFieldValue(name, value);

        if (translit === "none" || marathiEditedRef.current) return;

        if (translit === "digits") {
            setFieldValue(nameMr, toMarathiDigits(value));
            return;
        }

        // Text: debounce + ignore stale responses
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
        // If Marathi is cleared, resume auto-fill; otherwise stop overwriting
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

const DrainageConnectionForm = () => {

    const handleSubmit = async (values, { resetForm }) => {
        const requiredFields = [
            ["ownerAadhaar", "Please enter Owner Aadhaar Number."],
            ["ownerName", "Please enter Owner Name."],
            ["gender", "Please select Gender."],
            ["mobile", "Please enter Mobile Number."],
            ["propertyTaxNumber", "Please enter Property Tax Number."],
            ["buildingUsage", "Please select Building Usage."],
            ["drainageAddress", "Please enter Drainage Connection Address."],
            ["connectionDiameter", "Please enter Connection Diameter."]
        ];

        for (const [field, message] of requiredFields) {
            if (!String(values[field] || "").trim()) {
                await Swal.fire({ text: message });
                return;
            }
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
                text: "Please accept the declaration and affidavit."
            });
            return;
        }

        console.log("Drainage Application:", values);

        Swal.fire({
            icon: "success",
            text: "UI validation completed successfully."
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
                                APPLICATION FOR PROVISION OF DRAINAGE CONNECTION
                            </CardTitle>
                            <p className="text-center text-base font-semibold text-gray-700">
                                जलनिस्सारण (ड्रेनेज) जोडणी मिळण्याकरिता अर्ज
                            </p>
                        </CardHeader>

                        <CardContent className="space-y-6 p-4 sm:p-5">

                            {/* Application Details */}
                            {/* <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="APPLICATION DETAILS"
                                    marathi="अर्जाचा तपशील"
                                />

                                <div className="px-4">
                                    <FieldPair
                                        label="Application Number (System Generated)"
                                        marathiLabel="अर्ज क्रमांक (प्रणालीद्वारे तयार)"
                                        name="applicationNumber"
                                        nameMr="applicationNumber"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        disabled
                                    />

                                    <FieldPair
                                        label="Application Date"
                                        marathiLabel="अर्ज दिनांक"
                                        name="applicationDate"
                                        nameMr="applicationDate"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        type="date"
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

                            {/* Owner Details */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="A. OWNER DETAILS"
                                    marathi="अ. मालकाचा तपशील"
                                />

                                <div className="px-4 bg-gray-50" >
                                    <FieldPair
                                        label="Owner's Aadhaar Number / MahaSarathi ID"
                                        marathiLabel="मालकाचा आधार क्रमांक / महा-सारथी आयडी"
                                        name="ownerAadhaar"
                                        nameMr="ownerAadhaarMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        maxLength={12}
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

                                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label>Gender <span className="text-red-500">*</span></Label>
                                            <div className="flex flex-wrap gap-5 pt-2">
                                                {["Male", "Female", "Other"].map((item) => (
                                                    <label key={item} className="flex items-center gap-2 text-sm">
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
                                            <Label>लिंग <span className="text-red-500">*</span></Label>
                                            <div className="flex flex-wrap gap-5 pt-2">
                                                {[
                                                    ["Male", "पुरुष"],
                                                    ["Female", "महिला"],
                                                    ["Other", "इतर"]
                                                ].map(([value, label]) => (
                                                    <label key={value} className="flex items-center gap-2 text-sm">
                                                        <input
                                                            type="radio"
                                                            name="genderMr"
                                                            checked={values.genderMr === value}
                                                            onChange={() => setFieldValue("genderMr", value)}
                                                        />
                                                        {label}
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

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

                            {/* Property and Drainage Details */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="B. PROPERTY AND DRAINAGE CONNECTION DETAILS"
                                    marathi="ब. मालमत्ता व जलनिस्सारण जोडणीचा तपशील"
                                />

                                <div className="px-4 bg-gray-50">
                                    <FieldPair
                                        label="Building Construction Permission / Approval Number"
                                        marathiLabel="इमारत बांधकाम परवानगी / मंजुरी क्रमांक"
                                        name="approvalNumber"
                                        nameMr="approvalNumberMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        translit="digits"
                                    />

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

                                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label>Building Usage <span className="text-red-500">*</span></Label>
                                            <div className="flex flex-wrap gap-5 pt-2">
                                                {["Residential", "Commercial"].map((item) => (
                                                    <label key={item} className="flex items-center gap-2 text-sm">
                                                        <input
                                                            type="radio"
                                                            name="buildingUsage"
                                                            checked={values.buildingUsage === item}
                                                            onChange={() => setFieldValue("buildingUsage", item)}
                                                        />
                                                        {item}
                                                    </label>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label>इमारतीचा वापर <span className="text-red-500">*</span></Label>
                                            <div className="flex flex-wrap gap-5 pt-2">
                                                {[
                                                    ["Residential", "निवासी"],
                                                    ["Commercial", "व्यावसायिक"]
                                                ].map(([value, label]) => (
                                                    <label key={value} className="flex items-center gap-2 text-sm">
                                                        <input
                                                            type="radio"
                                                            name="buildingUsageMr"
                                                            checked={values.buildingUsageMr === value}
                                                            onChange={() => setFieldValue("buildingUsageMr", value)}
                                                        />
                                                        {label}
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <FieldPair
                                        label="Plumber Empanelment Number"
                                        marathiLabel="नोंदणीकृत प्लंबरचा सूचीबद्धता क्रमांक"
                                        name="plumberNumber"
                                        nameMr="plumberNumberMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        translit="digits"
                                    />

                                    <FieldPair
                                        label="Address of Location Where Drainage Connection is Required"
                                        marathiLabel="जलनिस्सारण जोडणी आवश्यक असलेल्या ठिकाणाचा पत्ता"
                                        name="drainageAddress"
                                        nameMr="drainageAddressMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        multiline
                                    />

                                    <FieldPair
                                        label="Diameter of New Connection (mm)"
                                        marathiLabel="नवीन जोडणीचा व्यास (मि.मी.)"
                                        name="connectionDiameter"
                                        nameMr="connectionDiameterMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                        type="number"
                                        translit="digits"
                                    />
                                </div>
                            </section>

                            {/* Declaration */}
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="SELF-DECLARATION AND UNDERTAKING"
                                    marathi="स्वयंघोषणापत्र व हमीपत्र"
                                />

                                <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
                                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                                        I / We hereby consent, agree, undertake and declare that the information and documents provided in the above application are true. I am aware that I shall be liable for action if they are found incorrect or false.
                                    </div>
                                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                                        मी / आम्ही खालीलप्रमाणे संमती देतो / सहमती दर्शवितो / हमी देतो / घोषित करतो / करते की, उपरोक्त अर्जात दिलेली माहिती व कागदपत्रे खरी असून चुकीची / खोटी आढळल्यास होणाऱ्या कारवाईस मी पात्र असेन याची मला जाणीव आहे.
                                    </div>

                                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                                        I undertake to use the drainage connection only for the stated purposes and understand that misuse may attract action.
                                    </div>
                                    <div className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                                        सदर जलनिस्सारण जोडणीचा वापर केवळ नमूद उद्देशासाठी करीन व अन्य वापर आढळल्यास कारवाईस पात्र राहीन, याची मला जाणीव आहे.
                                    </div>
                                </div>
                            </section>

                            {/* Affidavit
                            <section className="overflow-hidden rounded-md border">
                                <SectionHeader
                                    english="AFFIDAVIT"
                                    marathi="शपथपत्र"
                                />

                                <div className="space-y-3 p-4">
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div className="rounded-md bg-gray-50 p-3 text-sm font-medium">
                                            I solemnly declare on oath as follows:
                                        </div>
                                        <div className="rounded-md bg-gray-50 p-3 text-sm font-medium">
                                            शपथेवर खालीलप्रमाणे जाहीर करतो / करते की –
                                        </div>
                                    </div>

                                    {[
                                        {
                                            en: "1. My property bearing Gat No. / Survey No. / CTS No. is situated at the following location.",
                                            mr: "१. माझ्या मालकीची मालमत्ता गट क्र. / सर्व्हे क्र. / सी.टी.एस. क्र. येथे असून खालील ठिकाणी स्थित आहे."
                                        },
                                        {
                                            en: "2. I have applied for a connection to the drainage scheme of the Municipal Council / Municipal Corporation for the said property.",
                                            mr: "२. सदर मालमत्तेस नगरपरिषद / महानगरपालिका यांच्या जलनिस्सारण (ड्रेनेज) योजनेतून जोडणी घेण्यासाठी मी अर्ज केलेला आहे."
                                        },
                                        {
                                            en: "3. I agree to comply with all rules and conditions and pay the prescribed fees for the drainage connection.",
                                            mr: "३. जलनिस्सारण जोडणीसाठी नगरपरिषद / महानगरपालिकेने ठरविलेले सर्व नियम व अटी पाळण्यास आणि शुल्क भरण्यास मी तयार आहे."
                                        },
                                        {
                                            en: "4. I shall be fully responsible for ensuring that the main drainage line is not damaged during connection work.",
                                            mr: "४. ड्रेनेज जोडणी करताना मुख्य ड्रेनेज लाईनला कोणतीही हानी होणार नाही याची संपूर्ण जबाबदारी माझी राहील."
                                        },
                                        {
                                            en: "5. I shall not discharge solid waste, plastic, hazardous chemicals or prohibited substances into the drainage line.",
                                            mr: "५. ड्रेनेज लाईनमध्ये घनकचरा, प्लास्टिक, घातक रसायने किंवा प्रतिबंधित पदार्थ टाकणार नाही."
                                        },
                                        {
                                            en: "6. I shall not make any illegal connection without permission of the Municipal Council / Municipal Corporation.",
                                            mr: "६. नगरपरिषद / महानगरपालिकेच्या परवानगीशिवाय बेकायदेशीर जोडणी करणार नाही."
                                        },
                                        {
                                            en: "7. I shall be responsible for carrying out necessary repairs in case of any future problem or damage to the drainage line.",
                                            mr: "७. भविष्यात ड्रेनेज लाईनमध्ये कोणतीही अडचण / नुकसान झाल्यास त्यासाठी आवश्यक ती दुरुस्ती करण्यास मी जबाबदार राहीन."
                                        },
                                        {
                                            en: "8. The above information is true and correct to the best of my knowledge. If found incorrect, the concerned authority shall have the right to take legal action. I give this affidavit voluntarily and without pressure.",
                                            mr: "८. वरील नमूद केलेली माहिती माझ्या माहितीनुसार खरी व बरोबर आहे. चुकीची माहिती आढळल्यास संबंधित प्राधिकरणास कायदेशीर कारवाई करण्याचा अधिकार राहील. हे शपथपत्र मी स्वखुशीने व कोणत्याही दबावाशिवाय देत आहे."
                                        }
                                    ].map((item, index) => (
                                        <div key={index} className="grid grid-cols-1 gap-3 border-b pb-3 md:grid-cols-2">
                                            <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                                                {item.en}
                                            </p>
                                            <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                                                {item.mr}
                                            </p>
                                        </div>
                                    ))}

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">Gat No. / Survey No. / CTS No.</Label>
                                            <Input
                                                value={values.gatSurveyCtsNumber}
                                                onChange={(e) => setFieldValue("gatSurveyCtsNumber", e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">गट क्र. / सर्व्हे क्र. / सी.टी.एस. क्र.</Label>
                                            <Input
                                                value={values.gatSurveyCtsNumberMr}
                                                onChange={(e) => setFieldValue("gatSurveyCtsNumberMr", e.target.value)}
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">Property Location</Label>
                                            <Textarea
                                                value={values.propertyLocation}
                                                onChange={(e) => setFieldValue("propertyLocation", e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">मालमत्तेचे ठिकाण</Label>
                                            <Textarea
                                                value={values.propertyLocationMr}
                                                onChange={(e) => setFieldValue("propertyLocationMr", e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <FieldPair
                                        label="Applicant Aadhaar Number"
                                        marathiLabel="अर्जदाराचा आधार कार्ड क्रमांक"
                                        name="ownerAadhaar"
                                        nameMr="ownerAadhaarMr"
                                        values={values}
                                        setFieldValue={setFieldValue}
                                        required
                                    />

                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label className="font-medium whitespace-nowrap">Applicant Signature</Label>
                                            <Input
                                                value={values.applicantSignature}
                                                onChange={(e) => setFieldValue("applicantSignature", e.target.value)}
                                            />
                                            <Label className="font-medium whitespace-nowrap">Date</Label>
                                            <Input
                                                type="date"
                                                value={values.affidavitDate}
                                                onChange={(e) => setFieldValue("affidavitDate", e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>अर्जदाराची स्वाक्षरी</Label>
                                            <Input
                                                value={values.applicantSignatureMr}
                                                onChange={(e) => setFieldValue("applicantSignatureMr", e.target.value)}
                                            />
                                            <Label>दिनांक</Label>
                                            <Input
                                                type="date"
                                                value={values.affidavitDate}
                                                onChange={(e) => setFieldValue("affidavitDate", e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-3 rounded-md border p-4">
                                        <input
                                            type="checkbox"
                                            checked={values.declarationAccepted}
                                            onChange={(e) => setFieldValue("declarationAccepted", e.target.checked)}
                                            className="mt-1 h-4 w-4"
                                        />
                                        <div className="grid flex-1 grid-cols-1 gap-2 text-sm md:grid-cols-2">
                                            <span>I accept the declaration and affidavit.</span>
                                            <span>मी स्वयंघोषणापत्र व शपथपत्र स्वीकारले आहे.</span>
                                        </div>
                                    </div>
                                </div>
                            </section> */}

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

export default DrainageConnectionForm;
