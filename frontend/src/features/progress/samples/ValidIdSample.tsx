import { Marker, Placeholder, SampleMark, SampleSvg } from '@/features/progress/samples/SampleParts'

const NAVY = '#14215b'

function Field({ x, y, label, value }: { x: number; y: number; label: string; value: string }) {
  return (
    <g>
      <text x={x} y={y} fontSize={5.6} fill="#5b638f">
        {label}
      </text>
      <text x={x} y={y + 9} fontSize={8.2} fontWeight={700} fill={NAVY}>
        {value}
      </text>
    </g>
  )
}

function Card({ y, children }: { y: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={1} y={0} width={298} height={188} rx={12} fill="#eef1fb" stroke="#aeb4d0" />
      {children}
    </g>
  )
}

export function ValidIdSample({ label }: { label: string }) {
  return (
    <SampleSvg label={label} viewBox="0 0 300 404">
      <Card y={4}>
        <path d="M13 0h274a12 12 0 0 1 12 12v22H1V12A12 12 0 0 1 13 0z" fill="#dbe1f7" />
        <circle cx={22} cy={17} r={9} fill="none" stroke="#aeb4d0" strokeDasharray="3 2" />
        <text x={38} y={13} fontSize={6.2} fontWeight={700} fill={NAVY}>
          REPUBLIKA NG PILIPINAS
        </text>
        <text x={38} y={20} fontSize={5.4} fill="#5b638f">
          Republic of the Philippines
        </text>
        <text x={38} y={28} fontSize={6.2} fontWeight={700} fill={NAVY}>
          PAMBANSANG PAGKAKAKILANLAN · Philippine Identification Card
        </text>
        <Placeholder x={14} y={46} w={66} h={84} rx={4} />
        <circle cx={47} cy={78} r={13} fill="#c4c9e2" />
        <path d="M24 128c2-18 12-26 23-26s21 8 23 26z" fill="#c4c9e2" />
        <text x={92} y={55} fontSize={5.6} fill="#5b638f">
          PhilSys Card Number
        </text>
        <text x={92} y={66} fontSize={11} fontWeight={800} fill={NAVY} letterSpacing={0.4}>
          0000-0000-0000-0000
        </text>
        <Field x={92} y={80} label="Apelyido / Last Name" value="DELA CRUZ" />
        <Field x={92} y={102} label="Mga Pangalan / Given Names" value="MARIA" />
        <Field x={190} y={102} label="Gitnang Apelyido / Middle Name" value="SANTOS" />
        <Field x={14} y={142} label="Petsa ng Kapanganakan / Date of Birth" value="JANUARY 1, 1990" />
        <text x={14} y={163} fontSize={5.6} fill="#5b638f">
          Tirahan / Address
        </text>
        <text x={14} y={172} fontSize={7.4} fontWeight={700} fill={NAVY}>
          123 SAMPLE ST., BRGY. SAMPLE, PASIG CITY
        </text>
        <SampleMark x={150} y={104} size={50} />
      </Card>
      <Marker n={3} x={286} y={62} />
      <Marker n={1} x={176} y={88} />
      <Marker n={2} x={286} y={170} />

      <Card y={208}>
        <Field x={14} y={22} label="Petsa ng Pagkaloob / Date of Issue" value="JANUARY 1, 2022" />
        <Field x={14} y={50} label="Kasarian / Sex" value="FEMALE" />
        <Field x={104} y={50} label="Uri ng Dugo / Blood Type" value="O+" />
        <Field x={14} y={78} label="Katayuang Sibil / Marital Status" value="SINGLE" />
        <Field x={14} y={106} label="Lugar ng Kapanganakan / Place of Birth" value="PASIG CITY, METRO MANILA" />
        <Placeholder x={206} y={18} w={78} h={78} rx={5} label="QR code" />
        <Placeholder x={206} y={106} w={78} h={14} rx={3} />
        <text x={14} y={166} fontSize={6} fill="#5b638f">
          Fictional sample card. Not a real ID.
        </text>
        <SampleMark x={150} y={96} size={50} />
      </Card>
      <Marker n={4} x={286} y={228} />
    </SampleSvg>
  )
}
