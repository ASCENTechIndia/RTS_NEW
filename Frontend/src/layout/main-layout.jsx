
import React, { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import DepartmentSidebar from "@/components/DepartmentSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Building2 } from "lucide-react";

import { DEPARTMENT_CONFIG } from "@/config/departmentConfig";

const Layout = () => {
    const { user, requestInitialized } = useAuth();

    const ulbId = user?.ulbId;

    const [departments, setDepartments] = useState([]);
    const [selectedDepartment, setSelectedDepartment] = useState(null);

    // Load departments from local configuration.
    useEffect(() => {
        if (!requestInitialized) {
            return;
        }

        const configuredDepartments = DEPARTMENT_CONFIG.map(
            (department) => ({
                ...department,
                ulbId,
            })
        );

        setDepartments(configuredDepartments);
        setSelectedDepartment(null);

    }, [requestInitialized, ulbId]);

    const handleDepartmentSelect = (department) => {
        setSelectedDepartment(department);
    };

    return (
        <SidebarProvider>
            <div className="flex min-h-screen w-full bg-[#f4f7fb]">

                <DepartmentSidebar
                    items={departments}
                    selectedId={selectedDepartment?.id}
                    onSelect={handleDepartmentSelect}
                    title="DEPARTMENTS"
                    icon={Building2}
                />

                <SidebarInset className="min-w-0 flex-1">
                    <Navbar />

                    <motion.main
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                            duration: 0.25,
                            ease: "easeOut",
                        }}
                        className="flex w-full min-w-0 flex-1 flex-col overflow-x-hidden px-2 py-2 sm:px-4 md:px-5 lg:px-6"
                    >
                        <Outlet
                            context={{
                                departments,
                                selectedDepartment,
                                setSelectedDepartment,
                                handleDepartmentSelect,
                            }}
                        />
                    </motion.main>
                </SidebarInset>
            </div>
        </SidebarProvider>
    );
};

export default Layout;
