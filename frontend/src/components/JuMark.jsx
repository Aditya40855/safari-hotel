// The JU monogram (same drawing as /favicon.svg): red-orange J, white U on black.
// Drawn inline so the header logo needs no extra download.
export default function JuMark({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="74 78 168 168" className={`${className} shrink-0 rounded-xl`} role="img" aria-label="Jawai Unfiltered logo">
      <rect x="74" y="78" width="168" height="168" fill="#000" />
      <path fill="#FB442C" d="M110 110H143V125H110Z" />
      <path fill="#FB442C" d="M126 141H143V177A23 23 0 0 1 120 200H104V183H120A6 6 0 0 0 126 177Z" />
      <path fill="#FFFFFF" d="M144.5 140H161V180A17 17 0 0 0 195 180V124H211.5V180A33.5 33.5 0 0 1 144.5 180Z" />
    </svg>
  );
}
