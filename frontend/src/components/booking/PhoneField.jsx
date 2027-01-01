import React, { useMemo } from "react";
import { COUNTRIES, COMMON, countryOf, countryName, typePhone } from "@/lib/phone";

const optionsFor = (list) =>
  list.map((c) => <option key={c.iso} value={c.iso}>{countryName(c.iso)} (+{c.code})</option>);

/**
 * Mobile number with its country code (+91 unless the guest changes it).
 * `phone` is { country: "IN", number: "98765 43210" }; read it with readPhone().
 * The code is a real <select>, so phones show their own country list.
 */
export default function PhoneField({
  id, phone, onChange, inputClass = "", codeClass = "", wrapClass = "", invalid = false, describedBy, required = false,
}) {
  const country = countryOf(phone.country);
  const all = useMemo(
    () => COUNTRIES.filter((c) => !COMMON.includes(c.iso))
      .sort((a, b) => countryName(a.iso).localeCompare(countryName(b.iso))),
    []
  );
  return (
    <div className={`flex ${wrapClass}`}>
      <div className={`relative flex shrink-0 items-center ${codeClass}`}>
        <span aria-hidden="true" className="flex items-center gap-1.5 whitespace-nowrap">
          +{country.code}
          <svg viewBox="0 0 12 8" className="h-2 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 1.5 6 6l4.5-4.5" /></svg>
        </span>
        <select
          aria-label="Country code"
          autoComplete="tel-country-code"
          value={country.iso}
          onChange={(e) => onChange({ ...phone, country: e.target.value })}
          className="absolute inset-0 h-full w-full cursor-pointer appearance-none text-base opacity-0"
        >
          <optgroup label="Common">{optionsFor(COMMON.map(countryOf))}</optgroup>
          <optgroup label="All countries">{optionsFor(all)}</optgroup>
        </select>
      </div>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        maxLength={24}
        value={phone.number}
        onChange={(e) => onChange(typePhone(phone, e.target.value))}
        placeholder={country.iso === "IN" ? "10-digit mobile" : "Mobile number"}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        required={required}
        className={inputClass}
      />
    </div>
  );
}
