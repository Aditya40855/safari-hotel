// Add (/admin/safaris/new) or edit (/admin/safaris/:id/edit) a safari.
import React from "react";
import AdminItemForm from "./AdminItemForm";

export default function AdminAddSafari() {
  return <AdminItemForm kind="safari" />;
}
