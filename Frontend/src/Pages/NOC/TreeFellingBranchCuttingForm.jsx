import React, { useRef } from "react";
import { Formik, Form } from "formik";
import Swal from "sweetalert2";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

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

const initialValues = {
  // Application Details
  applicationNumber: "",
  applicationNumberMr: "",
  applicationDate: new Date().toISOString().split("T")[0],
  applicationDateMr: "",
  ulbName: "",
  ulbNameMr: "",

  // A. Applicant Details
  applicantAadhaar: "",
  applicantAadhaarMr: "",
  mobile: "",
  mobileMr: "",
  email: "",
  emailMr: "",

  // B. Tree Details
  treeLocation: "",
  treeLocationMr: "",
  treeType: "",
  treeTypeMr: "",
  totalTrees: "",
  totalTreesMr: "",
  treesToCut: "",
  treesToCutMr: "",
  gpsPhotos: [],
  reasonForCutting: "",
  reasonForCuttingMr: "",

  // E. Applicant Acceptance
  termsAccepted: false,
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

const TreeFellingBranchCuttingForm = () => {
  const handleSubmit = async (values) => {
    const requiredFields = [
      [
        "applicantAadhaar",
        "Please enter Applicant / Authorized Person's Aadhaar No. / MahaSarathi ID.",
      ],
      ["mobile", "Please enter Mobile Number."],
      ["treeLocation", "Please enter Location of trees to be cut."],
      ["treeType", "Please enter Type of trees to be cut."],
      ["totalTrees", "Please enter Total number of trees on the property."],
      ["treesToCut", "Please enter Number of trees to be cut / pruned."],
      ["reasonForCutting", "Please enter Reason for felling / pruning."],
    ];

    for (const [field, message] of requiredFields) {
      if (!String(values[field] || "").trim()) {
        await Swal.fire({ text: message });
        return;
      }
    }

    if (!/^\d{12}$/.test(values.applicantAadhaar)) {
      await Swal.fire({ text: "Please enter valid 12 digit Aadhaar Number." });
      return;
    }

    if (!/^\d{10}$/.test(values.mobile)) {
      await Swal.fire({ text: "Please enter valid 10 digit Mobile Number." });
      return;
    }

    const treeCount = parseInt(values.treesToCut, 10);
    if (isNaN(treeCount) || treeCount < 1) {
      await Swal.fire({
        text: "Please enter a valid number of trees to be cut / pruned.",
      });
      return;
    }

    for (let i = 1; i <= treeCount; i++) {
      const treeName = String(values[`treeName_${i}`] || "").trim();
      if (!treeName) {
        await Swal.fire({
          text: `Please enter Name of Tree ${i} to be cut / pruned.`,
        });
        return;
      }
    }

    if (!values.gpsPhotos || values.gpsPhotos.length === 0) {
      await Swal.fire({
        text: "Please upload GPS-tagged photographs of trees.",
      });
      return;
    }

    if (!values.termsAccepted) {
      await Swal.fire({
        text: "Please read and accept the terms, declaration and undertaking.",
      });
      return;
    }

    console.log("Tree Felling / Branch Cutting Application:", values);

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
        const parsedTreeCount = parseInt(values.treesToCut, 10);
        const treeCount =
          !isNaN(parsedTreeCount) && parsedTreeCount > 0
            ? Math.min(parsedTreeCount, 50)
            : 0;

        return (
          <Form className="w-full">
            <Card className="w-full overflow-hidden">
              <CardHeader className="border-b bg-white">
                <CardTitle className="text-center text-lg font-bold text-[#083c76]">
                  APPLICATION FOR TREE FELLING / BRANCH CUTTING PERMISSION
                </CardTitle>
                <p className="text-center text-base font-semibold text-gray-700">
                  वृक्षतोड / वृक्षछाटणी परवानगीसाठी अर्ज
                </p>
                <p className="text-center text-sm font-medium text-gray-600">
                  Municipal Corporation / Municipal Council | महानगरपालिका /
                  नगरपरिषद
                </p>
              </CardHeader>

              <CardContent className="space-y-6 p-4 sm:p-5">
                {/* APPLICATION DETAILS */}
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

                {/* A. APPLICANT DETAILS */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="A. APPLICANT DETAILS"
                    marathi="अ. अर्जदाराचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Applicant / Authorized Person’s Aadhaar No. / MahaSarathi ID"
                      marathiLabel="अर्जदार / अधिकृत व्यक्तीचा आधार क्रमांक / महा-सारथी आयडी"
                      name="applicantAadhaar"
                      nameMr="applicantAadhaarMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={12}
                      translit="digits"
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

                {/* B. TREE DETAILS */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="B. TREE DETAILS"
                    marathi="ब. वृक्षांचा तपशील"
                  />

                  <div className="px-4 bg-gray-50">
                    <FieldPair
                      label="Location of trees to be cut"
                      marathiLabel="तोडावयाच्या / छाटावयाच्या वृक्षांचे ठिकाण"
                      name="treeLocation"
                      nameMr="treeLocationMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />

                    <FieldPair
                      label="Type of trees to be cut"
                      marathiLabel="तोडावयाच्या / छाटावयाच्या वृक्षांचा प्रकार"
                      name="treeType"
                      nameMr="treeTypeMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                    />

                    <FieldPair
                      label="Total number of trees on the property"
                      marathiLabel="मालमत्तेवरील एकूण वृक्षांची संख्या"
                      name="totalTrees"
                      nameMr="totalTreesMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={5}
                      translit="digits"
                    />

                    <FieldPair
                      label="Number of trees to be cut / pruned"
                      marathiLabel="तोडावयाच्या / छाटावयाच्या वृक्षांची संख्या"
                      name="treesToCut"
                      nameMr="treesToCutMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      maxLength={4}
                      translit="digits"
                    />

                    {/* Dynamic Tree Names */}
                    <SubSectionHeader
                      english="Names of trees to be cut / pruned (One text box per tree, based on the number entered above)"
                      marathi="तोडावयाच्या / छाटावयाच्या वृक्षांची नावे (वरील संख्येनुसार प्रत्येक वृक्षासाठी स्वतंत्र मजकूर क्षेत्र)"
                    />

                    {treeCount === 0 ? (
                      <div className="grid grid-cols-1 gap-2 border-b py-4 text-sm text-gray-500 md:grid-cols-2">
                        <span>
                          Enter the number of trees to be cut / pruned above to
                          add tree names.
                        </span>
                        <span>
                          वृक्षांची नावे जोडण्यासाठी वर तोडावयाच्या /
                          छाटावयाच्या वृक्षांची संख्या प्रविष्ट करा.
                        </span>
                      </div>
                    ) : (
                      Array.from({ length: treeCount }, (_, idx) => {
                        const i = idx + 1;
                        return (
                          <FieldPair
                            key={i}
                            label={`Name of Tree ${i}`}
                            marathiLabel={`वृक्षाचे नाव ${toMarathiDigits(i)}`}
                            name={`treeName_${i}`}
                            nameMr={`treeNameMr_${i}`}
                            values={values}
                            setFieldValue={setFieldValue}
                            required
                          />
                        );
                      })
                    )}

                    {/* GPS-tagged Photographs Upload */}
                    <div className="grid grid-cols-1 gap-3 border-b py-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="font-medium whitespace-nowrap">
                          GPS-tagged photographs of trees{" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={(e) =>
                            setFieldValue(
                              "gpsPhotos",
                              Array.from(e.target.files || []),
                            )
                          }
                          className="w-full"
                        />
                        {values.gpsPhotos?.length > 0 && (
                          <p className="text-xs text-green-700">
                            {values.gpsPhotos.length} file(s) selected
                          </p>
                        )}
                      </div>

                      <div className="space-y-2 whitespace-nowrap">
                        <Label className="font-medium">
                          वृक्षांची जीपीएसयुक्त छायाचित्रे{" "}
                          <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={(e) =>
                            setFieldValue(
                              "gpsPhotos",
                              Array.from(e.target.files || []),
                            )
                          }
                          className="w-full"
                        />
                        {values.gpsPhotos?.length > 0 && (
                          <p className="text-xs text-green-700">
                            {values.gpsPhotos.length} फाइल(्स) निवडली
                          </p>
                        )}
                      </div>
                    </div>

                    <FieldPair
                      label="Reason for felling / pruning"
                      marathiLabel="वृक्षतोड / वृक्षछाटणीचे कारण"
                      name="reasonForCutting"
                      nameMr="reasonForCuttingMr"
                      values={values}
                      setFieldValue={setFieldValue}
                      required
                      multiline
                    />
                  </div>
                </section>

                {/* C. TERMS AND CONDITIONS */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="C. TERMS AND CONDITIONS"
                    marathi="क. अटी व शर्ती"
                  />

                  <div className="space-y-3 p-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                        I / We hereby consent, agree, undertake and declare
                        that:
                      </p>
                      <p className="rounded-md bg-gray-100 p-3 text-sm font-medium leading-7">
                        मी / आम्ही खालीलप्रमाणे संमती देतो / देते, सहमती
                        दर्शवितो / दर्शविते व हमी देतो / देते की:
                      </p>
                    </div>

                    {[
                      {
                        en: "1. The applicant shall be responsible for compensation for any accident, loss of life, damage to government or private property, electric wires, telephone wires, cables, etc., during tree cutting.",
                        mr: "१. वृक्षतोड / वृक्षछाटणीदरम्यान अपघात, जीवितहानी, शासकीय किंवा खाजगी मालमत्ता, विद्युत तारा, दूरध्वनी तारा, केबल इत्यादींचे नुकसान झाल्यास त्याची नुकसानभरपाई देण्याची जबाबदारी अर्जदाराची राहील.",
                      },
                      {
                        en: "2. The applicant shall be responsible for disputes regarding ownership of land or trees and objections raised by interested parties.",
                        mr: "२. जमीन किंवा वृक्षांच्या मालकीबाबत वाद अथवा हितसंबंधित व्यक्तींच्या हरकती उद्भवल्यास त्याची जबाबदारी अर्जदाराची राहील.",
                      },
                      {
                        en: "3. As stated in Section 8(3)(c) of the Maharashtra (Urban Areas) Protection and Preservation of Trees Act, 1975, tree felling permission shall be valid for one month from the date of permission.",
                        mr: "३. महाराष्ट्र (नागरी क्षेत्र) वृक्ष संरक्षण व जतन अधिनियम, १९७५ मधील कलम ८(३)(क) नुसार वृक्षतोड परवानगी मंजुरीच्या दिनांकापासून एक महिन्यासाठी वैध राहील.",
                      },
                      {
                        en: "4. Branches, leaves and wood chips shall be removed immediately after pruning.",
                        mr: "४. वृक्षछाटणीनंतर फांद्या, पाने व लाकडाचे तुकडे तात्काळ उचलून न्यावेत.",
                      },
                      {
                        en: "5. Cutting shall be carried out in the presence of the garden assistant or representative of the Garden Department.",
                        mr: "५. उद्यान विभागाच्या उद्यान सहाय्यकाच्या किंवा प्रतिनिधीच्या उपस्थितीत वृक्षतोड / वृक्षछाटणी करावी.",
                      },
                      {
                        en: "6. Cutting branches beyond the permitted extent may attract legal action under Section 21(1) of the Act.",
                        mr: "६. परवानगीपेक्षा अधिक फांद्या छाटल्यास अधिनियमाच्या कलम २१(१) अन्वये नियमानुसार कायदेशीर कारवाई होऊ शकते.",
                      },
                      {
                        en: "7. Where birds or nests are present, relocation to a suitable place shall be undertaken only with wildlife expert advice and applicable legal authorization. Biodiversity shall be protected; the applicant shall be responsible for any damage or accident.",
                        mr: "७. वृक्षांवर पक्षी किंवा घरटी असल्यास वन्यजीव तज्ज्ञांच्या सल्ल्याने व लागू कायदेशीर परवानगीनेच योग्य ठिकाणी स्थलांतर करावे. जैवविविधतेची हानी होणार नाही याची दक्षता घ्यावी. नुकसान किंवा अपघाताची जबाबदारी अर्जदाराची राहील.",
                      },
                      {
                        en: "8. Tree felling or pruning shall not be carried out on Sundays or public holidays.",
                        mr: "८. रविवारी व सार्वजनिक सुट्टीच्या दिवशी वृक्षतोड किंवा वृक्षछाटणी करू नये.",
                      },
                      {
                        en: "9. Ten new saplings shall be planted per tree felled (1:10), subject to applicable orders.",
                        mr: "९. लागू आदेशानुसार तोडलेल्या प्रत्येक वृक्षामागे १० नवीन रोपांची लागवड करावी (१:१०).",
                      },
                      {
                        en: "10. Half-yearly survival reports shall be submitted for compensatory plantations. Tree felling shall proceed only after acceptance of the conditions and grant of permission.",
                        mr: "१०. भरपाई वृक्षलागवडीच्या जिवंत वृक्षांचा अहवाल दर सहा महिन्यांनी सादर करावा. अटी स्वीकारून परवानगी प्राप्त झाल्यानंतरच वृक्षतोड करावी.",
                      },
                    ].map((item, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 gap-3 border-b pb-3 md:grid-cols-2"
                      >
                        <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                          {item.en}
                        </p>
                        <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                          {item.mr}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                {/* D. APPLICANT DECLARATION AND UNDERTAKING */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="D. APPLICANT DECLARATION AND UNDERTAKING"
                    marathi="ड. अर्जदाराचे घोषणापत्र व हमीपत्र"
                  />

                  <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      I, the applicant / authorized representative of the
                      institution, Aadhaar No.{" "}
                      <span className="font-semibold">
                        {values.applicantAadhaar || "__________"}
                      </span>{" "}
                      (fetched online), Mobile No.{" "}
                      <span className="font-semibold">
                        {values.mobile || "__________"}
                      </span>
                      , Email ID{" "}
                      <span className="font-semibold">
                        {values.email || "__________"}
                      </span>
                      , agree to pay the applicable security deposit for tree
                      felling / pruning permission.
                    </p>

                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      मी, अर्जदार / संस्थेचा अधिकृत प्रतिनिधी, आधार क्रमांक{" "}
                      <span className="font-semibold">
                        {values.applicantAadhaarMr || "__________"}
                      </span>{" "}
                      (ऑनलाइन प्रणालीद्वारे प्राप्त), मोबाईल क्रमांक{" "}
                      <span className="font-semibold">
                        {values.mobileMr || "__________"}
                      </span>
                      , ई-मेल{" "}
                      <span className="font-semibold">
                        {values.emailMr || "__________"}
                      </span>
                      , याद्वारे घोषित करतो / करते की, वृक्षतोड / वृक्षछाटणी
                      परवानगीसाठी लागू सुरक्षा अनामत रक्कम भरण्यास मी सहमत आहे.
                    </p>

                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      I undertake to strictly comply with all the above terms
                      and conditions. All information submitted is true and
                      accurate. If it is found false or incorrect, or if
                      conditions are violated, I shall be responsible and liable
                      for legal action under prevailing laws and rules.
                    </p>

                    <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                      वरील सर्व अटी व शर्तींचे काटेकोरपणे पालन करण्याची हमी देत
                      आहे. अर्जामध्ये सादर केलेली सर्व माहिती सत्य व अचूक असून,
                      माहिती खोटी अथवा चुकीची आढळल्यास किंवा अटी व शर्तींचे
                      उल्लंघन झाल्यास प्रचलित कायदे व नियमांनुसार होणाऱ्या
                      कायदेशीर कारवाईस मी स्वतः जबाबदार राहीन व त्यास पात्र
                      असेन.
                    </p>
                  </div>
                </section>

                {/* E. FORM – D: UNDERTAKING UNDER SECTION 11(2) */}
                <section className="overflow-hidden rounded-md border">
                  <SectionHeader
                    english="E. FORM – D: UNDERTAKING UNDER SECTION 11(2)"
                    marathi="इ. नमुना – ड : कलम ११(२) अन्वये हमीपत्र"
                  />

                  <SubSectionHeader
                    english="Maharashtra (Urban Areas) Protection and Preservation of Trees Act, 1975"
                    marathi="महाराष्ट्र (नागरी क्षेत्र) वृक्ष संरक्षण व जतन अधिनियम, १९७५"
                  />

                  <div className="space-y-3 p-4">
                    {[
                      {
                        en: "I hereby undertake to abide by the orders issued under Sections 8/9/10 of the Act and all their terms and conditions.",
                        mr: "मी याद्वारे हमी देतो / देते की, अधिनियमातील कलम ८ / ९ / १० अन्वये जारी आदेशांचे व त्यामधील सर्व अटी व शर्तींचे काटेकोरपणे पालन करीन.",
                      },
                      {
                        en: "I undertake to plant trees properly and preserve all existing and newly planted trees in a proper manner.",
                        mr: "नियमानुसार नवीन वृक्षांची योग्य प्रकारे लागवड करणे तसेच अस्तित्वात असलेल्या व नव्याने लागवड केलेल्या सर्व वृक्षांचे योग्य संगोपन व जतन करण्याची हमी देत आहे.",
                      },
                      {
                        en: "I undertake to furnish six-monthly survival reports to the concerned authority for the first three years from the date of plantation / transplantation.",
                        mr: "वृक्षलागवड / वृक्षप्रत्यारोपण केल्याच्या दिनांकापासून पहिल्या तीन वर्षांच्या कालावधीत दर सहा महिन्यांनी वृक्षांच्या जिवंत राहण्याबाबतचा अहवाल संबंधित प्राधिकरणास सादर करीन.",
                      },
                      {
                        en: "I agree to pay the security deposit as specified in the orders and understand that it may be forfeited for non-compliance with orders under Sections 8/9 or their conditions.",
                        mr: "संबंधित आदेशानुसार निर्धारित सुरक्षा अनामत रक्कम भरण्यास मी सहमत आहे. कलम ८ / ९ अन्वये निर्गमित आदेशांचे अथवा अटी व शर्तींचे पालन न केल्यास भरलेली सुरक्षा अनामत रक्कम जप्त करण्यात येऊ शकते, याची मला पूर्ण जाणीव आहे.",
                      },
                      {
                        en: "I understand that failure to comply with the orders may also attract legal action under the Act.",
                        mr: "सदर अधिनियमातील तरतुदींनुसार आदेशांचे पालन न केल्यास माझ्याविरुद्ध आवश्यक ती कायदेशीर कारवाई करण्यात येऊ शकते, याची मला पूर्ण जाणीव आहे.",
                      },
                    ].map((item, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 gap-3 border-b pb-3 md:grid-cols-2"
                      >
                        <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                          {item.en}
                        </p>
                        <p className="rounded-md bg-gray-50 p-3 text-sm leading-7">
                          {item.mr}
                        </p>
                      </div>
                    ))}

                    {/* Acceptance Checkbox */}
                    <div className="flex items-start gap-3 rounded-md border p-4">
                      <input
                        type="checkbox"
                        id="termsAccepted"
                        checked={values.termsAccepted}
                        onChange={(e) =>
                          setFieldValue("termsAccepted", e.target.checked)
                        }
                        className="mt-1 h-4 w-4"
                      />
                      <div className="grid flex-1 grid-cols-1 gap-2 text-sm md:grid-cols-2">
                        <label
                          htmlFor="termsAccepted"
                          className="cursor-pointer"
                        >
                          Applicant Acceptance{" "}
                          <span className="text-red-500">*</span> : I have read
                          and accepted the terms, declaration and undertaking.
                        </label>
                        <label
                          htmlFor="termsAccepted"
                          className="cursor-pointer"
                        >
                          अर्जदाराची संमती{" "}
                          <span className="text-red-500">*</span> : मी अटी व
                          शर्ती, घोषणापत्र व हमीपत्र वाचून स्वीकारले आहे.
                        </label>
                      </div>
                    </div>

                    {/* Footer Note */}
                    <div className="grid grid-cols-1 gap-2 pt-2 text-xs text-gray-600 md:grid-cols-2">
                      <span>
                        Note: <span className="text-red-500">*</span> indicates
                        mandatory fields. Upload and dynamic text boxes are
                        online portal functions.
                      </span>
                      <span>
                        टीप: <span className="text-red-500">*</span> चिन्हांकित
                        क्षेत्रे अनिवार्य आहेत. अपलोड व संख्येनुसार मजकूर
                        क्षेत्रे उपलब्ध करणे ही ऑनलाइन पोर्टलची कार्ये आहेत.
                      </span>
                    </div>
                  </div>
                </section>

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

export default TreeFellingBranchCuttingForm;
