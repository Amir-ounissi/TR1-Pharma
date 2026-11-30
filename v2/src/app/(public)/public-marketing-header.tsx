"use client";
import {usePathname} from "next/navigation";
import type {ReactNode} from "react";
export function PublicMarketingHeader({children}:{children:ReactNode}){const path=usePathname();return path==="/vitrine"||path?.startsWith("/vitrine/")?null:<>{children}</>;}
