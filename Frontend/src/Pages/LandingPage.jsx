
import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import Swal from "sweetalert2";
import { useAuth } from "@/context/AuthContext";
import {
    ChevronRight,
    FileText,
    Search,
    Building2,
    ArrowLeft,
    Info,
} from "lucide-react";
import { motion } from "framer-motion";

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
    Popover,
    PopoverContent,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
} from "@/components/ui/popover";

const LandingPage = () => {
    const { user, token, isTokenExpired } = useAuth();
    const navigate = useNavigate();
    const { selectedDepartment } = useOutletContext();

    const ulbId = selectedDepartment?.ulbId ?? user?.ulbId;

    const [services, setServices] = useState([]);
    const [selectedService, setSelectedService] = useState(null);
    const [documents, setDocuments] = useState([]);
    const [downloadDocs, setDownloadDocs] = useState([]);
    const [instruction, setInstruction] = useState("");
    const [search, setSearch] = useState("");
    const [mobileDetails, setMobileDetails] = useState(false);

    // Convert configured documents into objects for the UI.
    const normalizeDocuments = (items = []) => {
        return items.map((item, index) => {
            if (typeof item === "string") {
                return {
                    id: `${index}-${item}`,
                    name: item,
                };
            }

            return {
                ...item,
                id: item.id ?? `${index}-${item.name || "document"}`,
                name: item.name || "Document",
            };
        });
    };

    // Load services directly from departmentConfig.
    useEffect(() => {
        if (!selectedDepartment) {
            setServices([]);
            setSelectedService(null);
            setDocuments([]);
            setDownloadDocs([]);
            setInstruction("");
            setSearch("");
            setMobileDetails(false);
            return;
        }

        const departmentServices = selectedDepartment.services || [];

        setServices(departmentServices);
        setSelectedService(null);
        setDocuments([]);
        setDownloadDocs([]);
        setInstruction("");
        setSearch("");
        setMobileDetails(false);
    }, [selectedDepartment]);

    // Select a service and load its configured details.
    const handleServiceSelect = (service) => {
        setSelectedService(service);

        setDocuments(
            normalizeDocuments(service.documents || [])
        );

        setDownloadDocs(
            normalizeDocuments(service.downloadDocs || [])
        );

        setInstruction(
            typeof service.instruction === "string"
                ? service.instruction.trim()
                : ""
        );

        setMobileDetails(true);
    };

    const filteredServices = useMemo(() => {
        if (!search.trim()) {
            return services;
        }

        const value = search.toLowerCase();

        return services.filter((service) =>
            service.name?.toLowerCase().includes(value)
        );
    }, [services, search]);

    // Apply using the selected service configuration.
    const handleApply = async () => {
        if (!selectedDepartment || !selectedService) {
            return;
        }

        try {
            const serviceUrl = selectedService.serviceUrl
                ? selectedService.serviceUrl
                    .replace(/^~\/?/, "/")
                    .replace(/\.aspx(?=\?|$)/i, "")
                : "";

            if (!serviceUrl) {
                await Swal.fire({
                    icon: "warning",
                    text: "Page endpoint is not configured for this service.",
                    confirmButtonText: "OK",
                });
                return;
            }

            if (!selectedService.serviceId) {
                await Swal.fire({
                    icon: "warning",
                    text: "Backend service ID is not configured for this service.",
                    confirmButtonText: "OK",
                });
                return;
            }

            const navigationState = {
                ulbId,
                deptId: selectedDepartment.id,
                departmentName: selectedDepartment.name,
                serviceId: selectedService.serviceId,
                serviceName: selectedService.name,
                serviceRate: selectedService.serviceRate ?? 0,
                serviceUrl,
                formName: selectedService.formName,
            };

            const currentToken =
                token || sessionStorage.getItem("accessToken");

            if (
                !currentToken ||
                (typeof isTokenExpired === "function" &&
                    isTokenExpired(currentToken))
            ) {
                navigate("/login", {
                    state: navigationState,
                });
                return;
            }

            navigate(serviceUrl, {
                state: navigationState,
            });
        } catch (error) {
            console.error("Service navigation error:", error);

            Swal.fire({
                icon: "error",
                title: "Unable to Continue",
                text: error?.message || "Unable to open service.",
                confirmButtonText: "OK",
            });
        }
    };

    const handleDownload = (document) => {
        if (!document?.url) {
            console.warn("Document URL is not configured:", document);
            return;
        }

        window.open(document.url, "_blank", "noopener,noreferrer");
    };

    const formatInstruction = (text) => {
        if (!text) {
            return "";
        }

        return text
            .replace(/<br\s*\/?>/gi, "</p><p>")
            .replace(/\r?\n/g, "<br />");
    };

    return (
        <div className="flex max-h-[calc(100vh-100px)] min-h-0 min-w-0 overflow-hidden bg-[#f4f7fb]">
            {/* Services List */}
            <section
                className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-r bg-white ${
                    mobileDetails ? "hidden md:flex" : "flex"
                }`}
            >
                <div className="shrink-0 border-b bg-[#080080] px-4 py-2">
                    <h2 className="truncate text-center text-sm font-bold text-white">
                        {selectedDepartment?.name || "Department Services"}
                    </h2>
                </div>

                <div className="shrink-0 border-b bg-white p-3">
                    <div className="relative">
                        <Search
                            size={15}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search service..."
                            disabled={!selectedDepartment}
                            className="h-9 pl-9 text-xs"
                        />
                    </div>
                </div>

                <ScrollArea className="min-h-0 flex-1 overflow-hidden">
                    <div className="p-3">
                        {!selectedDepartment ? (
                            <div className="py-20 text-center">
                                <Building2
                                    size={35}
                                    className="mx-auto mb-2 text-gray-300"
                                />
                                <p className="text-sm text-gray-400">
                                    Select a department
                                </p>
                            </div>
                        ) : filteredServices.length === 0 ? (
                            <div className="py-20 text-center">
                                <FileText
                                    size={35}
                                    className="mx-auto mb-2 text-gray-300"
                                />
                                <p className="text-sm text-gray-400">
                                    No services found
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-1">
                                {filteredServices.map((service, index) => {
                                    const active =
                                        selectedService?.id === service.id;

                                    return (
                                        <motion.button
                                            key={service.id}
                                            type="button"
                                            onClick={() =>
                                                handleServiceSelect(service)
                                            }
                                            whileHover={{ x: 3 }}
                                            whileTap={{ scale: 0.98 }}
                                            className={`group flex w-full items-start gap-2 rounded-md border-b px-2 py-2.5 text-left ${
                                                active
                                                    ? "bg-blue-50"
                                                    : "hover:bg-blue-50"
                                            }`}
                                        >
                                            <span
                                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                                    active
                                                        ? "bg-[#184aa6] text-white"
                                                        : "bg-gray-100 text-gray-500"
                                                }`}
                                            >
                                                {index + 1}
                                            </span>

                                            <div className="min-w-0 flex-1">
                                                <p
                                                    className={`text-xs font-medium leading-5 ${
                                                        active
                                                            ? "text-[#184aa6]"
                                                            : "text-gray-700"
                                                    }`}
                                                >
                                                    {service.name}
                                                </p>
                                            </div>

                                            <ChevronRight
                                                size={15}
                                                className="mt-1 shrink-0 text-gray-300"
                                            />
                                        </motion.button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </section>

            {/* Service Details */}
            <section
                className={`flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#f8fafc] ${
                    !mobileDetails ? "hidden md:flex" : "flex"
                }`}
            >
                <div className="flex shrink-0 items-center border-b bg-[#080080] px-3 py-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setMobileDetails(false)}
                        className="mr-2 h-7 w-7 text-white hover:bg-white/10 hover:text-white md:hidden"
                    >
                        <ArrowLeft size={16} />
                    </Button>

                    <h2 className="flex-1 text-center text-sm font-bold text-white">
                        Service Details
                    </h2>
                </div>

                <ScrollArea className="min-h-0 flex-1 overflow-hidden">
                    <div className="space-y-4 p-3 sm:p-4">
                        <Card className="border-blue-100 shadow-sm">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-base text-[#184aa6]">
                                    {selectedService?.name || "Select a service"}
                                </CardTitle>
                            </CardHeader>

                            <CardContent>
                                <p className="text-xs leading-5 text-gray-600">
                                    {selectedService
                                        ? "Documents required for this service."
                                        : "Select a service to view documents."}
                                </p>
                            </CardContent>
                        </Card>

                        {/* Required Documents */}
                        <Card className="border-gray-200 shadow-sm">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">
                                    Documents Required
                                </CardTitle>
                            </CardHeader>

                            <CardContent>
                                {!selectedService ? (
                                    <div className="rounded-md border border-dashed p-4 text-center">
                                        <FileText
                                            size={28}
                                            className="mx-auto mb-2 text-gray-300"
                                        />
                                        <p className="text-xs text-gray-400">
                                            Select a service to view documents.
                                        </p>
                                    </div>
                                ) : documents.length === 0 ? (
                                    <div className="rounded-md border border-dashed p-4 text-center">
                                        <FileText
                                            size={28}
                                            className="mx-auto mb-2 text-gray-300"
                                        />
                                        <p className="text-xs text-gray-400">
                                            No documents specified.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-1">
                                        {documents.map((document, index) => (
                                            <div
                                                key={document.id || index}
                                                className="flex items-start gap-2 rounded-md border border-gray-100 bg-gray-50 px-3 py-2"
                                            >
                                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#184aa6] text-[10px] font-bold text-white">
                                                    {index + 1}
                                                </span>

                                                <span className="text-xs leading-5 text-gray-600">
                                                    {document.name}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Download Documents */}
                        {selectedService && downloadDocs.length > 0 && (
                            <Card className="border-gray-200 shadow-sm">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm">
                                        Download Documents
                                    </CardTitle>
                                </CardHeader>

                                <CardContent>
                                    <div className="space-y-2">
                                        {downloadDocs.map((document, index) => (
                                            <div
                                                key={document.id || index}
                                                className="flex items-center gap-2 rounded-md border bg-white px-3 py-2"
                                            >
                                                <FileText
                                                    size={16}
                                                    className="shrink-0 text-[#184aa6]"
                                                />

                                                <span className="min-w-0 flex-1 truncate text-xs text-gray-600">
                                                    {document.name}
                                                </span>

                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        handleDownload(document)
                                                    }
                                                    className="h-7 shrink-0 text-xs"
                                                    disabled={!document.url}
                                                >
                                                    Download
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Instructions */}
                        <div className="flex flex-wrap gap-2">
                            {selectedService && instruction && (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            type="button"
                                            variant="outline"
                                        >
                                            <Info size={13} />
                                            Instruction
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent
                                        align="center"
                                        sideOffset={8}
                                        className="sm:w-full max-sm:h-96"
                                    >
                                        <PopoverHeader className="border-b bg-[#080080] px-4 py-3">
                                            <PopoverTitle className="flex items-center gap-2 text-sm font-semibold text-white">
                                                <Info size={16} />
                                                Instructions
                                            </PopoverTitle>
                                        </PopoverHeader>

                                        <div className="max-h-[60vh] max-w-4xl overflow-y-auto px-4 py-3">
                                            <div
                                                className="text-sm leading-6 text-gray-700 [&_p]:mb-2 [&_p:last-child]:mb-0"
                                                dangerouslySetInnerHTML={{
                                                    __html: `<p>${formatInstruction(
                                                        instruction
                                                    )}</p>`,
                                                }}
                                            />
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            )}

                            <Button
                                type="button"
                                onClick={handleApply}
                                disabled={
                                    !selectedDepartment || !selectedService
                                }
                            >
                                Apply Now
                                <ChevronRight size={12} />
                            </Button>
                        </div>
                    </div>
                </ScrollArea>
            </section>
        </div>
    );
};

export default LandingPage;
