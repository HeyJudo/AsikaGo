import { Marker, Placeholder, SampleMark, SampleSvg } from '@/features/progress/samples/SampleParts'

const NAVY = '#14215b'

function Box({ x, y, w, h, label, value }: { x: number; y: number; w: number; h: number; label: string; value?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#fff" stroke="#aeb4d0" strokeWidth={0.8} />
      <text x={x + 3} y={y + 7} fontSize={5} fill="#5b638f">
        {label}
      </text>
      {value && (
        <text x={x + 3} y={y + h - 4} fontSize={7.4} fontWeight={700} fill={NAVY}>
          {value}
        </text>
      )}
    </g>
  )
}

export function CedulaSample({ label }: { label: string }) {
  return (
    <SampleSvg label={label} viewBox="0 0 300 236">
      <rect x={1} y={1} width={298} height={234} rx={6} fill="#f6f4ee" stroke="#aeb4d0" />
      <text x={10} y={16} fontSize={6.4} fontWeight={700} fill={NAVY}>
        BIR FORM 0016
      </text>
      <text x={150} y={16} textAnchor="middle" fontSize={8.4} fontWeight={800} fill={NAVY}>
        COMMUNITY TAX CERTIFICATE
      </text>
      <text x={290} y={16} textAnchor="end" fontSize={6.4} fontWeight={700} fill={NAVY}>
        INDIVIDUAL
      </text>
      <text x={290} y={27} textAnchor="end" fontSize={7.2} fontWeight={700} fill={NAVY}>
        CCI2027 00000000
      </text>
      <Box x={8} y={32} w={50} h={20} label="YEAR" value="2027" />
      <Box x={58} y={32} w={96} h={20} label="PLACE OF ISSUE (City/Mun./Prov.)" value="PASIG CITY" />
      <Box x={154} y={32} w={72} h={20} label="DATE ISSUED" value="JAN. 5, 2027" />
      <Box x={226} y={32} w={66} h={20} label="TAXPAYER'S COPY" />
      <Box x={8} y={52} w={170} h={22} label="NAME (SURNAME) (FIRST) (MIDDLE)" value="DELA CRUZ, MARIA S." />
      <Box x={178} y={52} w={114} h={22} label="TIN (if any)" value="000-000-000" />
      <Box x={8} y={74} w={284} h={22} label="ADDRESS" value="123 SAMPLE ST., BRGY. SAMPLE, PASIG CITY" />
      <Box x={8} y={96} w={284} h={22} label="PROFESSION / OCCUPATION / BUSINESS" value="SARI-SARI STORE OWNER" />
      <rect x={8} y={118} width={284} height={54} fill="#fff" stroke="#aeb4d0" strokeWidth={0.8} />
      <text x={12} y={127} fontSize={5.4} fontWeight={700} fill={NAVY}>
        A. BASIC COMMUNITY TAX (₱5.00)
      </text>
      <text x={12} y={138} fontSize={5.4} fontWeight={700} fill={NAVY}>
        B. ADDITIONAL COMMUNITY TAX (not to exceed ₱5,000.00)
      </text>
      <text x={12} y={149} fontSize={5.4} fill="#5b638f">
        Gross receipts or earnings from business
      </text>
      <text x={12} y={160} fontSize={5.4} fill="#5b638f">
        TOTAL · INTEREST
      </text>
      <text x={12} y={169} fontSize={6} fontWeight={700} fill={NAVY}>
        TOTAL AMOUNT PAID
      </text>
      <text x={286} y={169} textAnchor="end" fontSize={8} fontWeight={800} fill={NAVY}>
        ₱0.00
      </text>
      <Placeholder x={8} y={178} w={52} h={50} rx={2} label="RIGHT THUMB PRINT" />
      <line x1={88} y1={216} x2={188} y2={216} stroke="#aeb4d0" />
      <text x={138} y={226} textAnchor="middle" fontSize={5.2} fill="#5b638f">
        TAXPAYER'S SIGNATURE
      </text>
      <line x1={206} y1={216} x2={292} y2={216} stroke="#aeb4d0" />
      <text x={249} y={226} textAnchor="middle" fontSize={5.2} fill="#5b638f">
        Municipal / City Treasurer
      </text>
      <SampleMark x={150} y={120} size={52} />
      <Marker n={1} x={226} y={24} />
      <Marker n={2} x={30} y={40} />
      <Marker n={3} x={140} y={44} />
      <Marker n={4} x={68} y={204} />
    </SampleSvg>
  )
}
