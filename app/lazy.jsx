"use client";
// Parts of the site that only some pages need, kept out of every other page.
import dynamic from "next/dynamic";

export const Dashboard = dynamic(() => import("./dashboard"));
export const AccountEntry = dynamic(() => import("./account-entry"));
export const ClaimForm = dynamic(() => import("./claim-form"));
export const ClaimSearch = dynamic(() => import("./claim-search"));
export const ListingWizard = dynamic(() => import("./listing-wizard"));
export const StayCalendar = dynamic(() => import("./stay-calendar"));
export const Tracking = dynamic(() => import("./tracking"));
