import { Lines, Marker, Placeholder, SampleMark, SampleSvg } from '@/features/progress/samples/SampleParts'

const NAVY = '#14215b'

export function DtiCertificateSample({ label }: { label: string }) {
  return (
    <SampleSvg label={label} viewBox="0 0 300 430">
      <rect x={1} y={2} width={298} height={426} rx={6} fill="#fff" stroke="#aeb4d0" />
      <circle cx={150} cy={30} r={14} fill="none" stroke="#aeb4d0" strokeDasharray="3 2" />
      <text x={150} y={57} textAnchor="middle" fontSize={6.4} fill="#5b638f">
        Republic of the Philippines
      </text>
      <text x={150} y={66} textAnchor="middle" fontSize={7.6} fontWeight={700} fill={NAVY}>
        DEPARTMENT OF TRADE AND INDUSTRY
      </text>
      <text x={150} y={92} textAnchor="middle" fontSize={10.4} fontWeight={800} fill={NAVY}>
        CERTIFICATE OF BUSINESS
      </text>
      <text x={150} y={105} textAnchor="middle" fontSize={10.4} fontWeight={800} fill={NAVY}>
        NAME REGISTRATION
      </text>
      <text x={150} y={128} textAnchor="middle" fontSize={7} fill="#5b638f">
        THIS CERTIFIES THAT
      </text>
      <text x={150} y={146} textAnchor="middle" fontSize={11} fontWeight={800} fill={NAVY}>
        KAPE NI ARIA
      </text>
      <text x={150} y={158} textAnchor="middle" fontSize={7.4} fontWeight={700} fill={NAVY}>
        (CITY/MUNICIPALITY)
      </text>
      <Lines x={40} y={172} widths={[220, 200, 214]} gap={7.5} />
      <text x={40} y={206} fontSize={5.8} fill="#5b638f">
        Business address
      </text>
      <text x={40} y={215} fontSize={7.6} fontWeight={700} fill={NAVY}>
        123 Sample St., Brgy. Sample, Pasig City
      </text>
      <text x={40} y={230} fontSize={5.8} fill="#5b638f">
        Issued to
      </text>
      <text x={40} y={239} fontSize={7.6} fontWeight={700} fill={NAVY}>
        Maria Santos Dela Cruz
      </text>
      <text x={40} y={259} fontSize={7.4} fill={NAVY}>
        Valid from 1 January 2027 to 31 December 2031
      </text>
      <text x={40} y={274} fontSize={7.4} fontWeight={700} fill={NAVY}>
        Business Name No. 0000000
      </text>
      <line x1={40} y1={322} x2={150} y2={322} stroke="#aeb4d0" />
      <text x={40} y={331} fontSize={6} fontWeight={700} fill={NAVY}>
        Name of DTI Secretary
      </text>
      <text x={40} y={339} fontSize={5.4} fill="#5b638f">
        Authorized signatory
      </text>
      <Placeholder x={206} y={298} w={54} h={54} rx={4} label="QR code" />
      <text x={150} y={372} textAnchor="middle" fontSize={7} fontWeight={600} fill={NAVY}>
        Documentary Stamp Tax Paid Php 30.00
      </text>
      <text x={150} y={394} textAnchor="middle" fontSize={5.6} fill="#5b638f">
        This certificate is not a license to engage in any kind of business
      </text>
      <text x={150} y={402} textAnchor="middle" fontSize={5.6} fill="#5b638f">
        and valid only at the scope indicated herein.
      </text>
      <SampleMark x={150} y={216} size={60} />
      <Marker n={1} x={252} y={146} />
      <Marker n={2} x={258} y={273} />
      <Marker n={3} x={284} y={258} />
      <Marker n={4} x={274} y={346} />
    </SampleSvg>
  )
}
