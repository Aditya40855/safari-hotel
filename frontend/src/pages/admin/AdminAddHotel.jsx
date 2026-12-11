// Add (/admin/hotels/new) or edit (/admin/hotels/:id/edit) a hotel.
import React from "react";
import AdminItemForm from "./AdminItemForm";

export default function AdminAddHotel() {
  return <AdminItemForm kind="hotel" />;
}
