# Philippine Document Samples Research (Pasig City)

Research backing the "See sample" annotated illustration view for AsikaGo. All sample illustrations drawn from this document must use fictional owner and business details, carry a prominent "SAMPLE" stamp, and omit copy-protected security features.

Research date: 2026-12-20. Seed file checked: `database/seed/001_pasig_knowledge_base.sql`.

## Summary and Recommendations

| # | Document | Steps in Seed | Confidence | Recommendation |
|---|---|---|---|---|
| 1 | Valid government ID (PhilID primary, Driver's License and UMID alternates) | 1A, 1B, 5, 10A (and proxy IDs in 3, 5, 10A, 10B) | **High** | **Build sample.** Draw PhilID front and back as primary, plus Driver's License (and optional UMID) to show an ID with a signature. |
| 2 | Barangay Business Clearance, Pasig City | 2 (output), 3, 5, 10A (optional alternate) | **Low** | **Drop illustration.** None of Pasig's 30 barangays publishes a standard form or specimen online. Replace with a plain checklist of items to verify before leaving the barangay hall. |
| 3 | DTI Certificate of Business Name Registration (BNRS) | 1A (output), 2, 5, 10A | **Medium** | **Build sample.** Single national PDF template from BNRS, verified across consistent references. Confirm exact top logo bar against a newly issued PDF before final art. |
| 4 | Community Tax Certificate (Cedula / CTC) | 9 | **Medium** | **Build sample.** Nationally standardized BIR Form 0016 (Individual) accountable form used by all LGUs. Note BIR Form 0017 for corporations and partnerships. |
| 5 | Proof of address / business location | 2, 3, 5, 10A (ID fallback), 10B | **Low** | **Drop illustration.** Not a single document or template. Replace with a "What counts" checklist by occupancy type (renting, owning, free use, BIR ID fallback). |

---

## 1. Valid Government ID

### Seed Requirement Wording and Steps

| Step | Requirement Name (`001_pasig_knowledge_base.sql`) | Exact Description |
|---|---|---|
| Step 1A: DTI Business Name Registration | `One valid government ID` | `For example a passport, driver's license, or UMID.` |
| Step 1B: SEC Company Registration | `Valid IDs and TIN of every owner` | `Each person who starts the company needs a valid government ID and a TIN (Tax Identification Number).` |
| Step 5: Business Application Form and Documents (BPLD) | `Valid government ID` | `Bring a valid ID with your photo and signature.` |
| Step 5: Business Application Form and Documents (BPLD) | `Authorization letter and ID` | `Only if someone else applies for you. Bring a letter and a valid ID with photo and signature.` |
| Step 10A: BIR Business Registration for Sole Proprietors | `Valid government ID` | `Bring 1 photocopy of a valid ID with your photo, full name, address, and birth date. For example a PhilID, driver's license, passport, or UMID. If your ID has no address, also bring 1 photocopy of proof of your home or business address in your name. If a PRC (Professional Regulation Commission) license applies to you, bring 1 photocopy of your PRC ID and a government ID that shows your address.` |
| Step 10A / 10B: BIR Registration | `Special Power of Attorney and IDs` | Representative and owner/officer valid IDs with sample signatures (if applying through a representative). Also referenced in Step 3 (`Lease agreement`: "with IDs"). |

### Official Sources

| ID Type | Publisher | Official URL | Date / Notes |
|---|---|---|---|
| PhilID (National ID) specimen and security explainer | Philippine Statistics Authority (PSA / PhilSys) | https://philsys.gov.ph/psa-showcases-philid-design-assures-reliable-security-features/ | Published 2021-06-24. Official design showcase and security overview. |
| PhilSys QR verification portal | PSA (PhilSys Check) | https://verify.philsys.gov.ph | Active portal used by agencies to verify PhilID and ePhilID QR codes. |
| LTO Driver's License Citizen's Charter and DL Codes | Land Transportation Office (LTO) | https://lto.gov.ph/wp-content/uploads/2025/11/DL-CC-2025.pdf | Updated Nov 2025. Official licensing charter under RA 10930. |
| MySSS Card / UMID update | Social Security System (SSS) | https://www.sss.gov.ph/my-sss-card/ | Official SSS page. Legacy UMID cards remain valid, while SSS transitioned new card issuance to the MySSS Card. |

Note on PSA signature advisories: PSA published official advisories on 2021-08-23 and 2022-05-11 on `philsys.gov.ph` stating that the PhilID intentionally omits a handwritten signature and that government offices cannot reject it for that reason. Because Pasig BPLD's checklist wording mentions "photo and signature," showing Driver's License or UMID alongside PhilID helps owners avoid counter friction.

### Primary Specimen: PhilSys National ID (PhilID)

- **Card size and orientation:** ISO/IEC 7810 ID-1 (CR80), 85.60 mm x 53.98 mm, landscape, polycarbonate card. (ePhilID uses the same fields on a printed paper or digital layout.)
- **Exact title wording (front header):** `REPUBLIKA NG PILIPINAS` / `Republic of the Philippines` / `PAMBANSANG PAGKAKAKILANLAN` / `Philippine Identification Card`
- **Logos and seals:** Philippine flag motif and Coat of Arms of the Philippines in the top header area on the front. PSA official markings on the back.
- **Reference number format:** 16-digit PhilSys Card Number (`PCN`), formatted in four 4-digit groups (`0000-0000-0000-0000`), printed prominently on the front. This is distinct from the confidential 12-digit PhilSys Number (`PSN`), which is microprinted on the back and encoded in the QR code.
- **Validity / expiry:** No printed expiration date on the physical card for adult Filipino citizens (lifelong identity number under RA 11055).
- **Signature, QR, and seal:** No handwritten signature on the card. Digitally signed QR code and linear serial barcode on the back, verified via `verify.philsys.gov.ph`. No dry seal.
- **Security features to NOT replicate:** Guilloche fine-line background patterns, color-shifting optically variable ink, laser-engraved ghost photo, UV-reactive ink, microprinted 12-digit PSN, and real cryptographic QR payloads.

#### PhilID Fields in Order

| Side | Order | Field Label (Filipino / English) | Content / Format |
|---|---|---|---|
| Front | 1 | Header | `REPUBLIKA NG PILIPINAS` / `Republic of the Philippines` / `PAMBANSANG PAGKAKAKILANLAN` / `Philippine Identification Card` |
| Front | 2 | PhilSys Card Number (PCN) | 16-digit card number (`XXXX-XXXX-XXXX-XXXX`) |
| Front | 3 | Primary Photo | Front-facing portrait on left side |
| Front | 4 | `Apelyido` / `Last Name` | Cardholder surname |
| Front | 5 | `Mga Pangalan` / `Given Names` | First name(s) and suffix if applicable |
| Front | 6 | `Gitnang Apelyido` / `Middle Name` | Cardholder middle name |
| Front | 7 | `Petsa ng Kapanganakan` / `Date of Birth` | Month, Day, Year |
| Front | 8 | `Tirahan` / `Address` | Registered residential address |
| Back | 9 | `Petsa ng Pagkaloob` / `Date of Issue` | Card issuance date |
| Back | 10 | `Kasarian` / `Sex` | Male or Female |
| Back | 11 | `Uri ng Dugo` / `Blood Type` | Blood type (if declared) |
| Back | 12 | `Katayuang Sibil` / `Marital Status` | Marital status (if declared) |
| Back | 13 | `Lugar ng Kapanganakan` / `Place of Birth` | City/Municipality and Province |
| Back | 14 | QR Code and Barcode | Digitally signed verification QR code and card serial barcode |

### Alternate 1: LTO Driver's License Card (Polycarbonate, RA 10930)

- **Card size and orientation:** ISO/IEC 7810 ID-1 (CR80), 85.60 mm x 53.98 mm, landscape, pearlescent white polycarbonate card.
- **Exact title wording (front header):** `REPUBLIC OF THE PHILIPPINES` / `DEPARTMENT OF TRANSPORTATION` / `LAND TRANSPORTATION OFFICE` / `DRIVER'S LICENSE`
- **Logos and seals:** Philippine flag and LTO official seal in the top header area.
- **Reference number format:** Alphanumeric `License No.`, formatted `X00-00-000000` (letter prefix + 2-digit district code + 2-digit year + 6-digit sequence).
- **Validity / expiry:** Printed `Expiration Date` on front. Standard 5 years, or 10 years for renewals with zero demerit points under RA 10930.
- **Signature, QR, and seal:** Cardholder specimen signature printed on the front below the photo. High-density 2D barcode on the back encoding biometric and license data. No dry seal.
- **Security features to NOT replicate:** 32 overt and covert polycarbonate security elements (guilloche web patterns, optically variable hologram, UV-fluorescent green ink, microprint, laser-engraved tactile text and ghost portrait, and real 2D biometric barcode).

#### LTO Driver's License Fields in Order

| Side | Order | Field Label | Content / Format |
|---|---|---|---|
| Front | 1 | Header | `REPUBLIC OF THE PHILIPPINES` / `DEPARTMENT OF TRANSPORTATION` / `LAND TRANSPORTATION OFFICE` / `DRIVER'S LICENSE` |
| Front | 2 | Photo and Signature | Portrait photo (left) with specimen signature below |
| Front | 3 | `Last Name, First Name, Middle Name` | Full legal name |
| Front | 4 | `Nationality`, `Sex`, `Date of Birth`, `Weight (kg)`, `Height (m)` | Compact demographic row (`YYYY/MM/DD` or `MM/DD/YYYY`) |
| Front | 5 | `Address` | Registered residential address |
| Front | 6 | `License No.`, `Expiration Date`, `Agency Code` | License number, validity end date, issuing LTO office code |
| Front | 7 | `Blood Type`, `Eyes Color` | Physical and medical descriptors |
| Front | 8 | `DL Codes`, `Conditions` | Vehicle categories (e.g., A, A1, B, B1, B2) and condition numbers (1 to 5) |
| Back | 9 | Vehicle Categories Legend and Conditions Table | Reference key for DL Codes and numeric Conditions |
| Back | 10 | `Emergency Contact` and `Organ Donor` | Emergency contact name, address, phone, and donor status |
| Back | 11 | `Serial Number` and 2D Barcode | Card tracking serial number and machine-readable 2D barcode |

### Alternate 2: SSS / GSIS Unified Multi-Purpose ID (UMID)

- **Card size and orientation:** ISO/IEC 7810 ID-1 (CR80), 85.60 mm x 53.98 mm, landscape, smart card.
- **Exact title wording (front header):** `REPUBLIC OF THE PHILIPPINES` / `UNIFIED MULTI-PURPOSE ID`
- **Logos and seals:** National emblem or flag motif on front. Participating agency seals (SSS, GSIS, PhilHealth, Pag-IBIG) on the back of standard UMID cards.
- **Reference number format:** 12-digit Common Reference Number (`CRN`), formatted `CRN-0000-0000000-0`, printed on the front.
- **Validity / expiry:** No printed expiration date on standard UMID cards. Existing cards remain valid government IDs even though SSS now issues the MySSS Card and GSIS uses digital IDs.
- **Signature, QR, and seal:** Cardholder specimen signature printed on the front. Embedded contact/contactless smart card chip (or EMV chip on bank-partner cards) and magnetic stripe or barcode on back. No QR code on legacy UMID.
- **Security features to NOT replicate:** Security guilloche background, ghost photo, microprint, hologram, and smart card chip / magnetic stripe encoding.

#### UMID Fields in Order

| Side | Order | Field Label | Content / Format |
|---|---|---|---|
| Front | 1 | Header | `REPUBLIC OF THE PHILIPPINES` / `UNIFIED MULTI-PURPOSE ID` |
| Front | 2 | `CRN` | 12-digit Common Reference Number (`CRN-XXXX-XXXXXXX-X`) |
| Front | 3 | Photo and Signature | Primary photo (left) with printed specimen signature |
| Front | 4 | `SURNAME`, `GIVEN NAME`, `MIDDLE NAME` | Stacked full name fields |
| Front | 5 | `SEX`, `DATE OF BIRTH` | Sex and birth date (`MM/DD/YYYY`) |
| Front | 6 | `ADDRESS` | Registered residential address |
| Back | 7 | Agency Seals, Return Notice, Stripe/Barcode | SSS, GSIS, PhilHealth, Pag-IBIG seals, return instructions, machine-readable stripe or barcode |

### What a First-Time Owner Should Notice (5 Parts)

1. **Full legal name:** Must match the exact name you type on your DTI, Pasig UBAF, and BIR forms, including middle name and suffix.
2. **Printed residential address:** BIR Step 10A requires an ID with your address on it. PhilID, Driver's License, and UMID show it, while a passport does not.
3. **Specimen signature (or lack of one):** PhilID has no handwritten signature by design. Bring a Driver's License or UMID too if a counter asks for an ID with a signature.
4. **Card / License number (`PCN`, `License No.`, or `CRN`):** Copy this exact number into application forms when asked for your ID number.
5. **Expiry date and QR code:** Check that a Driver's License is not expired, and keep the PhilID back QR code clear when photocopying both sides.

### Confidence Rating

**High.** PSA publishes an official PhilID design and security breakdown (`philsys.gov.ph`), LTO publishes official Driver's License rules and codes (`lto.gov.ph`), and UMID layout is standardized across SSS and GSIS.

---

## 2. Barangay Business Clearance, Pasig City

### Seed Requirement Wording and Steps

| Step | Requirement Name (`001_pasig_knowledge_base.sql`) | Exact Description |
|---|---|---|
| Step 2: Barangay Business Clearance | Output of Step 2 | Step action: `Get your clearance and business plate.` (Note: `Barangay clearance for renovation` in Step 2 is a separate prerequisite document.) |
| Step 3: Certificate of Conformance | `Barangay clearance` | `The one you got in Step 2.` |
| Step 5: Business Application Form and Documents (BPLD) | `Barangay Business Clearance` | `Bring the original and a clear photocopy.` |
| Step 10A: BIR Business Registration for Sole Proprietors | `Mayor's Permit or Business Permit` | `Bring 1 photocopy of the permit from Step 9. Some Revenue District Offices may accept your Barangay Clearance instead. Ask your office.` |

### Official Sources and Availability Check

| Source | Publisher | Official URL | Finding |
|---|---|---|---|
| Pasig City Downloadable Forms Portal | City Government of Pasig | https://pasigcity.gov.ph/downloadable-forms | Hosts city-level forms (such as the BPLD UBAF), NOT barangay business clearance forms or samples. |
| Pasig BPLD Citizen's Charter (2025) | Pasig City BPLD | https://assets.pasigcity.gov.ph/storage/attachments/business_permit_and_licensing_department/686768e6a0f0a1751607526Citizen_s%20Charter%20English.pdf | Updated 2025-03-04. Lists "New Barangay Business Clearance" from the barangay with jurisdiction over the business place, with no specimen attached. |
| Local Government Code of 1991 (RA 7160, Sec. 152(c)) | Republic of the Philippines (Official Gazette) | https://www.officialgazette.gov.ph/1991/10/10/republic-act-no-7160/ | Enacted 1991-10-10. Grants each barangay authority to issue a Barangay Clearance before a city issues a business permit or license. |
| Individual Pasig Barangays (San Antonio, Kapitolyo, Ugong, Rosario, Manggahan, etc.) | Pasig Barangay Halls | No official public form or specimen URL found | Checked across Pasig barangay references. Forms and certificates are issued on-site at each barangay hall. The only verified Pasig barangay requirements list in repo research (`docs/research/requirements-pasig.md`) is a Barangay San Antonio Facebook post covering fees and prerequisites, not a certificate specimen. |

### Observed Layout Facts (Typical Metro Manila / Pasig Barangay Certificate)

Because Pasig has 30 barangays and each prints its own clearance locally, exact wording and graphic design vary by barangay hall. Typical certificates share these elements:

- **Page size and orientation:** Usually A4 or Letter (8.5" x 11"), portrait, printed on barangay letterhead stationery. Some barangays issue a smaller half-sheet or card alongside a metal/plastic business plate.
- **Title wording (varies by barangay):** Common variants include `BARANGAY BUSINESS CLEARANCE`, `BARANGAY CLEARANCE (BUSINESS PERMIT)`, or `BARANGAY CLEARANCE FOR BUSINESS`.
- **Logos and seals:** Republic of the Philippines / City of Pasig / Barangay name header at top, typically flanked by the Pasig City seal and the specific Barangay official seal.
- **Reference number format:** No uniform city-wide format. Usually includes a barangay-assigned `Control No.` / `Clearance No.` and the barangay treasurer's `O.R. No.` (Official Receipt number).
- **Validity / expiry:** Valid from date of issuance until **December 31** of the current calendar year (renewed annually every January).
- **Signature, QR, and seal:** Signed by the `Punong Barangay` (or authorized Barangay Kagawad / Committee on Trade and Industry), stamped with the **Barangay dry seal** (often with a "Not valid without official dry seal" notice). Most barangays do not have a unified QR verification system.
- **Security features to NOT replicate:** Official Pasig City and barangay official seals, dry seal embossment, and real OR or control numbers.

#### Typical Barangay Business Clearance Fields

| Order | Field / Section | Typical Content |
|---|---|---|
| 1 | Letterhead | `Republic of the Philippines`, `City of Pasig`, `Barangay [Name]`, `Office of the Punong Barangay` |
| 2 | Document Title | `BARANGAY BUSINESS CLEARANCE` (wording varies by barangay) |
| 3 | Business / Trade Name | Registered business name matching DTI or SEC certificate |
| 4 | Owner / Proprietor Name | Full name of sole proprietor or authorized corporate representative |
| 5 | Business Address | Exact street/unit address inside the barangay |
| 6 | Nature / Line of Business | Primary business activity (e.g., retail, food, services) |
| 7 | Certification Clause and Validity | Statement of no objection under RA 7160, valid until December 31 of the current year |
| 8 | Issuing Date and Place | Date signed at Barangay [Name], Pasig City |
| 9 | Signatory | Printed name and signature of the `Punong Barangay` |
| 10 | Payment and Control Footer | `Control No.`, `O.R. No.`, `Amount Paid`, `Date Issued`, and space for Barangay dry seal |

### What a First-Time Owner Should Notice (5 Parts)

1. **Exact business name and address:** Check before leaving the hall that both match your DTI or SEC certificate and lease contract, or Pasig BPLD will hold your application.
2. **Barangay dry seal:** Confirm the embossed dry seal is stamped on the paper. BPLD counters reject unsealed copies.
3. **Punong Barangay signature:** Make sure the clearance is actually signed, not just printed with the captain's name.
4. **December 31 expiry date:** Even if you register mid-year, the clearance expires at year-end and must be renewed in January.
5. **Official Receipt (`O.R. No.`) and business plate:** Keep both the original clearance and its photocopy for Step 5, and claim the barangay business plate if your barangay issues one.

### Confidence Rating and Recommendation

**Low. Recommend dropping from the "See sample" annotated illustration view.** Neither Pasig City LGU nor any Pasig barangay publishes an official specimen or uniform blank certificate template. Drawing one invented layout risks confusing owners whose barangay hall prints a different format. Instead, show a short "Before you leave the barangay hall" verification checklist in the app.

---

## 3. DTI Certificate of Business Name Registration (BNRS)

### Seed Requirement Wording and Steps

| Step | Requirement Name (`001_pasig_knowledge_base.sql`) | Exact Description |
|---|---|---|
| Step 1A: DTI Business Name Registration | Output of Step 1A | Step action: `Download your Certificate of Business Name Registration from your email.` |
| Step 2: Barangay Business Clearance | `Copy of your DTI or SEC registration` | `Bring your DTI certificate, or your SEC certificate with Articles and By-Laws.` |
| Step 5: Business Application Form and Documents (BPLD) | `DTI or SEC certificate` | `Bring your DTI certificate, or your SEC certificate with Articles. Cooperatives bring their CDA (Cooperative Development Authority) certificate.` |
| Step 10A: BIR Business Registration for Sole Proprietors | `DTI Certificate of Business Name Registration` | `Bring 1 photocopy of the certificate from Step 1A. Bring it only if you use a business name.` |

### Official Sources

| Source | Publisher | Official URL | Date / Notes |
|---|---|---|---|
| DTI BNRS Portal | Department of Trade and Industry (DTI) | https://bnrs.dti.gov.ph/ | Active official portal generating all digital sole proprietorship certificates. |
| DTI BNRS Registration Guide | DTI | https://bnrs.dti.gov.ph/resources/registration-guide | Official walkthrough of BNRS registration and digital certificate issuance. |
| DTI BNRS FAQ | DTI | https://bnrs.dti.gov.ph/resources/faq | Official rules on scope fees, ₱30 DST, 5-year validity, and digital download. |
| DTI BNRS Downloads (DAO 18-07) | DTI | https://bnrs.dti.gov.ph/resources/downloads | Hosts Department Administrative Order No. 18-07 (Revised IRR of Act No. 3883). |
| DTI BNRS Verification and Transaction Inquiry | DTI | https://bnrs.dti.gov.ph/search and https://bnrs.dti.gov.ph/transaction-inquiry | Official portals linked by the certificate QR code and used to reprint certificates. |

Note: DTI does not publish a standalone blank "SAMPLE" certificate PDF on `bnrs.dti.gov.ph`. Every certificate is generated by the same national BNRS backend template.

### Layout Facts

- **Page size and orientation:** A4 (210 mm x 297 mm), portrait, issued as a downloadable PDF emailed to the applicant.
- **Exact title wording:** `CERTIFICATE OF BUSINESS NAME REGISTRATION`
- **Logos and seals:** DTI official logo at top header (modern BNRS PDFs also include national government branding such as the Bagong Pilipinas logo alongside the DTI header).
- **Reference number format:** Numeric `Business Name No.` (7-digit or 8-digit sequential number assigned by BNRS, e.g., `0000000`). Distinct from the alphanumeric BNRS Transaction Reference Code used during payment and download.
- **Validity / expiry:** Exactly **5 years** from the date of registration (`Valid from [Date] to [Date]`).
- **Signature, QR, and seal:** Electronic/facsimile signature and printed name of the DTI Secretary (or authorized DTI official) in the lower area, plus a **QR code** that resolves to BNRS verification (`bnrs.dti.gov.ph`). No physical dry seal is required because BNRS issues electronic certificates.
- **Security features to NOT replicate:** Official DTI seal and Bagong Pilipinas emblem, actual DTI Secretary signature image, official certificate border filigree/watermark, and live scannable BNRS QR codes.

#### DTI BNRS Certificate Fields in Order

| Order | Section / Field | Exact Wording or Content |
|---|---|---|
| 1 | Agency Header | `Republic of the Philippines` / `DEPARTMENT OF TRADE AND INDUSTRY` + DTI logo |
| 2 | Document Title | `CERTIFICATE OF BUSINESS NAME REGISTRATION` |
| 3 | Certification Intro | `THIS CERTIFIES THAT` |
| 4 | Business Name and Scope | Registered Business Name in bold uppercase, with Territorial Scope in parentheses: `(BARANGAY)`, `(CITY/MUNICIPALITY)`, `(REGIONAL)`, or `(NATIONAL)` |
| 5 | Legal Basis Clause | Statement that the business name is registered under Act No. 3883 (as amended by Act No. 4147 and RA 863) and DTI rules |
| 6 | Location / Business Address | Registered physical business address (and territorial scope location) |
| 7 | Owner / Proprietor Name | `Issued to` + full legal name of the sole proprietor |
| 8 | Validity Period | `Valid from [Day Month Year] to [Day Month Year]` (5-year span) |
| 9 | Certificate Identifier | `Business Name No. [digits]` |
| 10 | Signatory Block | Electronic signature, printed name, and title of the DTI Secretary (or authorized representative) |
| 11 | QR Code and DST Notice | Verification QR code + `Documentary Stamp Tax Paid Php 30.00` |
| 12 | Mandatory Legal Disclaimer | `This certificate is not a license to engage in any kind of business and valid only at the scope indicated herein.` |

### What a First-Time Owner Should Notice (5 Parts)

1. **Business Name and Scope in parentheses:** Shows your exact legal trade name and whether it is protected at Barangay, City, Regional, or National level.
2. **Business Name No.:** Your unique DTI registration number, which you will copy onto Pasig's Unified Business Application Form and BIR Form 1901.
3. **5-year validity dates:** Shows when your business name expires so you can renew before it lapses.
4. **QR code and `Documentary Stamp Tax Paid Php 30.00`:** Proof that the certificate is genuine and already includes the ₱30 DST paid online, so you do not need a physical DTI stamp.
5. **"Not a license to engage in business" footer:** Reminds you that DTI only registers your trade name. You still need your Barangay Clearance, Pasig Mayor's Permit, and BIR registration to legally operate.

### Confidence Rating

**Medium.** DTI generates all certificates from one uniform national BNRS template documented consistently across official DTI portals and multiple real references, though DTI does not publish a public blank specimen file. Before drawing final artwork, check the exact header logo alignment against a current BNRS PDF without copying any personal data.

---

## 4. Community Tax Certificate (Cedula / CTC)

### Seed Requirement Wording and Steps

| Step | Requirement Name (`001_pasig_knowledge_base.sql`) | Exact Description |
|---|---|---|
| Step 9: Claim Business Permit and Sticker | `Application form, Tax Order of Payment, and cedula` | `Bring your own copy of the application form, the current Tax Order of Payment, and your cedula (Community Tax Certificate).` |

Note: Some Pasig barangays and notaries (for Step 3/5 lease notarization) may also ask for a current-year cedula, even though the seed only lists it as a required item in Step 9.

### Official Sources

| Source | Publisher | Official URL | Date / Notes |
|---|---|---|---|
| Local Government Code of 1991 (RA 7160, Sec. 156 to 164) | Republic of the Philippines (Official Gazette) | https://www.officialgazette.gov.ph/1991/10/10/republic-act-no-7160/ | Enacted 1991-10-10. Statutory basis for Individual and Corporate Community Tax Certificates, tax rates, caps, and City Treasurer issuance. |
| BIR Accountable Forms (`BIR Form 0016` Individual, `BIR Form 0017` Corporation) | Bureau of Internal Revenue (BIR) / APO Production Unit | No public blank PDF on `bir.gov.ph` | Printed as controlled, sequentially numbered accountable forms by BIR/APO and distributed to City/Municipal Treasurers (including Pasig City Treasurer). |

### Layout Facts (`BIR Form 0016` — Individual)

Sole proprietors use **BIR Form 0016 (Individual)**. Partnerships and corporations use **BIR Form 0017 (Corporation)**, which replaces personal bio-data with company name, principal place of business, kind of organization, and assessed value of real property / gross receipts (basic tax ₱500, additional tax up to ₱10,000). Because AsikaGo focuses on micro-entrepreneurs, the sample illustration should show **BIR Form 0016 (Individual)** and note BIR Form 0017 for companies.

- **Page size and orientation:** Compact landscape accountable form slip (approx. half-letter width/height, ~5.5" x 8.5" or narrow ~9" reel format depending on APO pad trim), printed on 3-ply carbonless paper (taxpayer receives the Original / `TAXPAYER'S COPY`).
- **Exact title wording:** `BIR FORM 0016` (top left) / `COMMUNITY TAX CERTIFICATE` (center) / `INDIVIDUAL` (right).
- **Logos and seals:** No large decorative seal. Controlled tabular financial form printed in single-color ink (typically blue/black ink with red sequential serial number).
- **Reference number format:** Pre-printed red serial number at top right beginning with `CCI` + 4-digit year + 8-digit sequence (e.g., `CCI2026 00000000`).
- **Validity / expiry:** Valid only for the **calendar year** printed in the `YEAR` box (expires December 31 of that year). Interest penalty (2% per month, up to 24% per year) applies if paid late after the end of February.
- **Signature, QR, and seal:** Dedicated `RIGHT THUMB PRINT` box at bottom left, `TAXPAYER'S SIGNATURE` line at bottom center, and `Municipal / City Treasurer` signature (or authorized revenue collector) at bottom right. No QR code on standard BIR Form 0016 slips. No dry seal.
- **Security features to NOT replicate:** Official BIR/APO red sequential serial numbering, security microprint/background tint, and official treasurer/collector signatures.

#### BIR Form 0016 (Individual) Fields in Order

| Row / Zone | Order | Field Label | Content / Format |
|---|---|---|---|
| Header Band | 1 | `BIR FORM 0016` / `COMMUNITY TAX CERTIFICATE` / `INDIVIDUAL` | Form ID, title, and `CCI20XX XXXXXXXX` serial number |
| Header Band | 2 | `YEAR`, `PLACE OF ISSUE (City/Mun./Prov.)`, `DATE ISSUED`, `TAXPAYER'S COPY` | Current year, `PASIG CITY`, issue date |
| Bio-Data Grid | 3 | `NAME (SURNAME) (FIRST) (MIDDLE)` | Taxpayer full name |
| Bio-Data Grid | 4 | `TIN (if any)` | Taxpayer Identification Number boxes |
| Bio-Data Grid | 5 | `ADDRESS` | Residential address |
| Bio-Data Grid | 6 | `SEX` (`MALE` / `FEMALE`) | Gender checkboxes |
| Bio-Data Grid | 7 | `CITIZENSHIP`, `ICR NO. (if an alien)`, `PLACE OF BIRTH`, `HEIGHT` | Nationality, alien ICR if applicable, birthplace, height |
| Bio-Data Grid | 8 | `CIVIL STATUS` (`Single`, `Married`, `Widow/Widower/Legally Separated`), `DATE OF BIRTH`, `WEIGHT` | Civil status, birth date, weight |
| Bio-Data Grid | 9 | `PROFESSION / OCCUPATION / BUSINESS` | Owner's occupation or business type |
| Tax Table | 10 | `A. BASIC COMMUNITY TAX (₱5.00) Voluntary or Exempted (₱1.00)` | Columns: `TAXABLE AMOUNT` and `COMMUNITY TAX DUE` |
| Tax Table | 11 | `B. ADDITIONAL COMMUNITY TAX (tax not to exceed ₱5,000.00)` | Three rows (₱1.00 per ₱1,000.00): (1) Gross receipts or earnings from business, (2) Salaries/gross receipts from profession or occupation, (3) Income from real property |
| Tax Table | 12 | `TOTAL`, `INTEREST`, `TOTAL AMOUNT PAID`, `(In words)` | Total community tax due, late interest if any, grand total in figures and words |
| Footer Band | 13 | `RIGHT THUMB PRINT`, `TAXPAYER'S SIGNATURE`, `Municipal / City Treasurer` | Thumbprint box (left), owner signature (center), issuing treasurer/collector signature (right) |

### What a First-Time Owner Should Notice (5 Parts)

1. **`CCI` serial number (top right):** This is your cedula number, which you will write onto Pasig forms and notarized contracts.
2. **`YEAR` and `DATE ISSUED`:** Must be for the **current year**. A cedula from last year will not be accepted when claiming your business permit.
3. **`PLACE OF ISSUE`:** Should show `Pasig City` (issued at Pasig City Hall Treasurer's Office or your barangay hall treasurer desk).
4. **Total Amount Paid (in numbers and words):** Basic tax starts at ₱5.00, plus ₱1.00 per ₱1,000 of prior-year gross earnings (capped at ₱5,000 for individuals).
5. **Your signature, right thumbprint, and Treasurer's signature:** All three must be filled in on the `TAXPAYER'S COPY` before submitting it at Step 9.

### Confidence Rating

**Medium.** BIR Form 0016 is a single nationally standardized accountable form printed for every LGU under RA 7160, with identical field structure verified across official government procurement specs and multiple consistent references. It is rated Medium rather than High only because BIR does not publish a downloadable blank specimen PDF of controlled accountable forms.

---

## 5. Proof of Address / Proof of Business Location

### Seed Requirement Wording and Steps

| Step | Requirement Name (`001_pasig_knowledge_base.sql`) | Exact Description |
|---|---|---|
| Step 2: Barangay Business Clearance | `Contract of lease or land title` | `Bring your lease contract, or the Transfer Certificate of Title (TCT) if you own the place.` |
| Step 3: Certificate of Conformance (Pasig CPDO / CLIMA) | `Tax Declaration of land and building` | `An updated copy from the owner of the place.` |
| Step 3: Certificate of Conformance (Pasig CPDO / CLIMA) | `Lease agreement` | `A notarized agreement between you and the owner, with IDs. If you rent from someone who is not the owner, bring the sub-lease and the owner's contract. If you use the place for free, bring a notarized Affidavit of No Rental from the owner.` |
| Step 5: Business Application Form and Documents (Pasig BPLD) | `Proof of business location` | `A notarized lease or sub-lease contract, or a land title or Tax Declaration.` |
| Step 10A: BIR Business Registration for Sole Proprietors | `Valid government ID` (conditional proof of address clause) | `If your ID has no address, also bring 1 photocopy of proof of your home or business address in your name.` |
| Step 10B: BIR Business Registration for Corporations and Partnerships | `Proof of business address` | `Bring 1 photocopy of your lease contract, or your Transfer Certificate of Title (TCT), under your company name.` |

### Agency Acceptance Matrix (Important Correction on DTI and Utility Bills)

Two common assumptions do not match actual Pasig and national agency rules:
- **DTI BNRS (Step 1A) does not require uploading a proof-of-address document** for standard online sole-proprietorship registration. You type your residential and business address into the BNRS form.
- **Pasig BPLD (Step 5) and Pasig CPDO/CLIMA (Step 3) do not accept a plain utility bill** as proof of business location. They require legal proof of authority to occupy the premises. A utility bill only helps at **BIR Step 10A** when your valid ID does not print your address (for example, a passport).

| Agency / Step | Accepted Documents | Utility Bill Accepted? | Official Source |
|---|---|---|---|
| **DTI BNRS (Step 1A)** | None uploaded during online registration (self-declared address in form). | Not required | https://bnrs.dti.gov.ph/resources/faq |
| **Pasig Barangay Hall (Step 2)** | Contract of Lease or Transfer Certificate of Title (TCT), or owner's consent/non-rental affidavit depending on barangay. | No (needs right to use space) | Pasig BPLD Charter and Barangay San Antonio list (`docs/research/requirements-pasig.md`) |
| **Pasig CPDO / CLIMA Zoning (Step 3)** | Updated Tax Declaration of land and building, PLUS notarized Lease Agreement (with IDs), Sub-lease + Mother Contract, or notarized Affidavit of No Rental (with owner IDs). | No | https://clima.pasigcity.gov.ph/clima/PublicConformance |
| **Pasig BPLD Business Permit (Step 5)** | Proof of Authority to Use: notarized Contract of Lease / Sub-lease, Transfer Certificate of Title (TCT) / Tax Declaration, or Certificate of Non-Rental. | No | https://assets.pasigcity.gov.ph/storage/downloadables/2024/12/27/676eb0e3d77c11735307491BPLD%20UAF%20Final.pdf and https://assets.pasigcity.gov.ph/storage/attachments/business_permit_and_licensing_department/686768e6a0f0a1751607526Citizen_s%20Charter%20English.pdf |
| **BIR Sole Proprietor (Step 10A, Form 1901)** | Only needed if your valid government ID shows no address: utility bill, barangay residency/clearance, or lease contract in your name. | **Yes**, as ID-without-address fallback | https://bir-cdn.bir.gov.ph/BIR/pdf/1901%20October%202025%20ENCS%20Final.pdf |
| **BIR Corp / Partnership (Step 10B, Form 1903)** | Photocopy of Contract of Lease or Transfer Certificate of Title (TCT) under the company name. | No | https://bir-cdn.bir.gov.ph/BIR/pdf/1903%20October%202025%20ENCS%20-%20Final.pdf |

### Layout Facts (Why No Single Template Exists)

"Proof of address" spans privately drafted contracts, LRA/city property records, and private utility bills, each with a completely different layout. If referenced as a text guide for the most common business-premises document (**Notarized Contract of Lease**):

- **Page size and orientation:** Legal (8.5" x 13" / 8.5" x 14") or A4, portrait, multi-page typed legal agreement.
- **Title wording:** `CONTRACT OF LEASE` (or `LEASE AGREEMENT`, `SUB-LEASE CONTRACT`, or `AFFIDAVIT OF NO RENTAL` for free-use premises).
- **Logos and seals:** None on the document header. Must bear a Notary Public's stamp, dry seal, signature, and notarial register block (`Doc. No.`, `Page No.`, `Book No.`, `Series of 20XX`) on the acknowledgment page.
- **Reference number format:** Notarial block numbers (`Doc. No.`, `Page No.`, `Book No.`, `Series of 20XX`).
- **Validity / expiry:** Lease term start and end dates stated in the contract (must be current/unexpired on the filing date).
- **Signature, QR, and seal:** Signatures of Lessor (property owner) and Lessee (business owner), two witnesses, attached photocopies of valid IDs with three specimen signatures (required by Pasig CLIMA), and Notary Public signature and dry seal. No QR code.
- **Security features to NOT replicate:** Real Notary Public roll/PTR/IBP numbers, notarial dry seal, and real TCT judicial form watermarks or security paper tints.

#### Typical Notarized Contract of Lease Fields

| Order | Section / Field | Typical Content |
|---|---|---|
| 1 | Document Title | `CONTRACT OF LEASE` |
| 2 | Parties (`LESSOR` and `LESSEE`) | Full legal names (or company names) and addresses of landlord and business owner |
| 3 | Leased Premises | Exact unit, building, street, barangay, Pasig City address, and floor area (sqm) |
| 4 | Lease Term | Exact start date and end date of the lease |
| 5 | Purpose / Permitted Use | Commercial or business use clause (must allow operating the business) |
| 6 | Monthly Rental and Terms | Rent amount and basic payment terms |
| 7 | Signatures | Lessor, Lessee, and two witnesses |
| 8 | Notarial Acknowledgment | Notary Public signature, dry seal, PTR/IBP/Roll numbers, and `Doc. No. / Page No. / Book No. / Series of 20XX` |

### What a First-Time Owner Should Notice (5 Parts)

1. **Exact business address matches all other papers:** Unit number, street, and barangay on your lease or title must match your DTI certificate and Barangay Clearance.
2. **Notarial seal and `Doc./Page/Book/Series` block:** Pasig CPDO (Step 3) and BPLD (Step 5) require a **notarized** lease or Affidavit of No Rental, not an unnotarized agreement.
3. **Unexpired lease dates:** Check that the lease covers the current registration year. Expired contracts are rejected.
4. **Right document for your setup:** Renters bring a notarized lease (plus the landlord's mother contract if sub-leasing). Owners bring a TCT or Tax Declaration. Free-use occupants bring a notarized Affidavit of No Rental with the owner's ID.
5. **Utility bills are for BIR ID fallback only:** A Meralco or Manila Water bill in your name helps at BIR Step 10A if your ID has no address, but it will not replace a lease or title at Pasig City Hall.

### Confidence Rating and Recommendation

**Low. Recommend dropping from the "See sample" annotated illustration view.** Proof of address is a requirement category spanning at least five distinct document types (lease contract, sub-lease + mother contract, TCT, Tax Declaration, Affidavit of No Rental, and utility bill) with no single official template. Drawing one illustration (such as a utility bill) would actively mislead Pasig applicants who need a notarized lease or title at Steps 2, 3, and 5. Replace the sample view for this item with a short "Which document should I bring?" selector.
