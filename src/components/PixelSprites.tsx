import React from 'react';

interface PixelHeartProps {
  filled?: boolean;
  size?: number;
  className?: string;
}

export const PixelHeart: React.FC<PixelHeartProps> = ({
  filled = true,
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 13 12"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Dark pixel outline */}
    <path
      d="M2 0h3v1h1v1h1V1h1V0h3v1h1v1h1v4h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5v-1H4V9H3V8H2V7H1V6H0V2h1V1h1V0z"
      fill="#3B111C"
    />
    {/* Heart fill */}
    <path
      d="M2 1h3v1h1v1h1V2h1V1h3v1h1v4h-1v1h-1v1H9v1H8v1H7v1H6v-1H5V9H4V8H3V7H2V6H1V2h1V1z"
      fill={filled ? '#E53E5C' : '#EAD9C8'}
    />
    {/* Pixel highlight */}
    {filled && (
      <>
        <rect x="2" y="2" width="2" height="1" fill="#FF9EB0" />
        <rect x="2" y="3" width="1" height="1" fill="#FF9EB0" />
        <rect x="9" y="6" width="1" height="1" fill="#B51E3B" />
        <rect x="8" y="7" width="1" height="1" fill="#B51E3B" />
        <rect x="7" y="8" width="1" height="1" fill="#B51E3B" />
      </>
    )}
  </svg>
);

export const PixelEnvelope: React.FC<{ open?: boolean; size?: number; className?: string }> = ({
  open = false,
  size = 64,
  className = '',
}) => (
  <svg
    width={size}
    height={size * 0.78}
    viewBox="0 0 24 18"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="1" y="3" width="22" height="14" fill="#3B1F0E" />
    <rect x="2" y="4" width="20" height="12" fill="#FFF6E8" />
    <rect x="2" y="14" width="20" height="2" fill="#EBD8BE" />
    {open ? (
      <>
        <path d="M2 4h20v1h-2v1h-2v1h-2v1h-8V7H6V6H4V5H2V4z" fill="#F2DEC4" />
        <path d="M3 3h18V2h-3V1h-3V0H9v1H6v1H3v1z" fill="#FFFDF9" />
        <rect x="5" y="4" width="14" height="6" fill="#FFFFFF" />
        <rect x="7" y="6" width="10" height="1" fill="#C79F85" />
        <rect x="7" y="8" width="7" height="1" fill="#C79F85" />
      </>
    ) : (
      <>
        <path d="M2 4h2v1h2v1h2v1h2v1h4V7h2V6h2V5h2V4h2v1h-1v1h-2v1h-2v1h-2v1h-1v1h-4V9H9V8H7V7H5V6H3V5H2V4z" fill="#DFC5A4" />
      </>
    )}
    {/* Wax seal pixel heart */}
    <rect x="10" y="8" width="4" height="3" fill="#D93B58" />
    <rect x="11" y="11" width="2" height="1" fill="#D93B58" />
    <rect x="10" y="8" width="1" height="1" fill="#FF9EB0" />
  </svg>
);

export const PixelHollyAccent: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="30"
    height="22"
    viewBox="0 0 15 11"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Holly leaves */}
    <path d="M1 4h2V3h3v1h1v2H6v1H3V6H1V4z" fill="#235732" />
    <path d="M2 4h3v2H2V4z" fill="#3B874D" />
    <path d="M8 5h3V4h3v2h-2v1H9V6H8V5z" fill="#235732" />
    <path d="M9 5h3v1H9V5z" fill="#3B874D" />
    {/* Winter berries */}
    <rect x="6" y="5" width="2" height="2" fill="#C92A2A" />
    <rect x="8" y="6" width="2" height="2" fill="#E03131" />
    <rect x="6" y="7" width="2" height="2" fill="#A61E1E" />
    <rect x="6" y="5" width="1" height="1" fill="#FFA8A8" />
    <rect x="8" y="6" width="1" height="1" fill="#FFA8A8" />
  </svg>
);

export const PixelEdelweiss: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 10 10"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <rect x="4" y="0" width="2" height="3" fill="#F8FAFC" />
    <rect x="4" y="7" width="2" height="3" fill="#F8FAFC" />
    <rect x="0" y="4" width="3" height="2" fill="#F8FAFC" />
    <rect x="7" y="4" width="3" height="2" fill="#F8FAFC" />
    <rect x="1" y="1" width="2" height="2" fill="#E2EDF7" />
    <rect x="7" y="1" width="2" height="2" fill="#E2EDF7" />
    <rect x="1" y="7" width="2" height="2" fill="#E2EDF7" />
    <rect x="7" y="7" width="2" height="2" fill="#E2EDF7" />
    <rect x="3" y="3" width="4" height="4" fill="#FFFFFF" />
    <rect x="4" y="4" width="2" height="2" fill="#F2C94C" />
  </svg>
);

export const PixelAvatar: React.FC<{
  who: 'sender' | 'crush';
  size?: number;
  className?: string;
}> = ({ who, size = 36, className = '' }) => {
  const isSender = who === 'sender';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Frame */}
      <rect x="0" y="0" width="14" height="14" fill="#3B1F0E" />
      <rect x="1" y="1" width="12" height="12" fill={isSender ? '#B7D9F2' : '#F8D5DE'} />
      {/* Hair / Beanie */}
      <rect x="4" y="2" width="6" height="2" fill={isSender ? '#2E5A88' : '#C93B5B'} />
      <rect x="6" y="1" width="2" height="1" fill="#FFF9F0" />
      <rect x="3" y="4" width="8" height="2" fill={isSender ? '#3D271C' : '#4A2C22'} />
      {!isSender && (
        <>
          <rect x="3" y="6" width="1" height="4" fill="#4A2C22" />
          <rect x="10" y="6" width="1" height="4" fill="#4A2C22" />
        </>
      )}
      {/* Face */}
      <rect x="4" y="5" width="6" height="4" fill="#FFD9BE" />
      {/* Eyes */}
      <rect x="5" y="6" width="1" height="1" fill="#2A1912" />
      <rect x="8" y="6" width="1" height="1" fill="#2A1912" />
      {/* Rosy cheeks */}
      <rect x="4" y="7" width="1" height="1" fill="#F48B9B" />
      <rect x="9" y="7" width="1" height="1" fill="#F48B9B" />
      {/* Cozy winter scarf */}
      <rect x="3" y="9" width="8" height="2" fill={isSender ? '#E5B84B' : '#E54B6B'} />
      <rect x="4" y="11" width="6" height="2" fill={isSender ? '#355070' : '#7D3C56'} />
    </svg>
  );
};

export const PixelLaughSticker: React.FC<{
  size?: number;
  className?: string;
}> = ({ size = 44, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 18 18"
    fill="none"
    shapeRendering="crispEdges"
    className={className}
    aria-label="Laughing sticker"
  >
    {/* Crisp white die-cut sticker outline */}
    <path
      d="M5 1h8v1h2v1h1v2h1v8h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2V1z"
      fill="#FFFFFF"
    />
    {/* Dark pixel border */}
    <path
      d="M6 2h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H6v-1H4v-1H3v-2H2V6h1V4h1V3h2V2z"
      fill="#3B1F0E"
    />
    {/* Golden yellow face fill */}
    <path
      d="M6 3h6v1h2v2h1v6h-1v2h-2v1H6v-1H4v-2H3V6h1V4h2V3z"
      fill="#FFD24C"
    />
    {/* Warm cheek/bottom shading */}
    <rect x="5" y="13" width="8" height="1" fill="#F2AE2E" />
    <rect x="4" y="12" width="1" height="1" fill="#F2AE2E" />
    <rect x="13" y="12" width="1" height="1" fill="#F2AE2E" />
    {/* Top pixel highlight */}
    <rect x="6" y="4" width="3" height="1" fill="#FFF0A8" />
    {/* Squinting laughing eyes (> <) */}
    <rect x="5" y="6" width="1" height="1" fill="#2A1912" />
    <rect x="6" y="7" width="1" height="1" fill="#2A1912" />
    <rect x="5" y="8" width="1" height="1" fill="#2A1912" />

    <rect x="12" y="6" width="1" height="1" fill="#2A1912" />
    <rect x="11" y="7" width="1" height="1" fill="#2A1912" />
    <rect x="12" y="8" width="1" height="1" fill="#2A1912" />

    {/* Joy laugh tears */}
    <rect x="2" y="8" width="2" height="2" fill="#4FC3F7" />
    <rect x="1" y="9" width="1" height="1" fill="#B3E5FC" />
    <rect x="14" y="8" width="2" height="2" fill="#4FC3F7" />
    <rect x="16" y="9" width="1" height="1" fill="#B3E5FC" />

    {/* Rosy blush */}
    <rect x="4" y="9" width="1" height="1" fill="#FF7B93" />
    <rect x="13" y="9" width="1" height="1" fill="#FF7B93" />

    {/* Big open laughing mouth */}
    <rect x="6" y="9" width="6" height="1" fill="#2A1912" />
    <rect x="6" y="10" width="6" height="1" fill="#FFFFFF" />
    <rect x="6" y="11" width="6" height="2" fill="#A6203B" />
    <rect x="7" y="12" width="4" height="1" fill="#FF7B93" />
    <rect x="5" y="10" width="1" height="2" fill="#2A1912" />
    <rect x="12" y="10" width="1" height="2" fill="#2A1912" />
    <rect x="7" y="13" width="4" height="1" fill="#2A1912" />
  </svg>
);

